"""
auth.py - drop-in Flask blueprint for ResumeIQ accounts (MongoDB version).

Routes (all under /auth):
    POST /auth/signup           {name, email, password}  -> {token, user}
    POST /auth/login            {email, password}        -> {token, user}
    POST /auth/forgot-password  {email}                  -> {message}   (always 200)
    POST /auth/reset-password   {token, password}        -> {message}
    GET  /auth/me               Authorization: Bearer .. -> {user}

Setup
    pip install PyJWT pymongo python-dotenv
    # in app.py, after  app = Flask(__name__)  and  CORS(app):
    from auth import auth_bp
    app.register_blueprint(auth_bp)

Environment variables (backend/.env locally, Render -> Environment when deployed):
    JWT_SECRET         long random string:  python3 -c "import secrets; print(secrets.token_hex(32))"
    MONGO_URI          local:  mongodb://127.0.0.1:27017
                       Atlas:  mongodb+srv://<user>:<password>@<cluster>.mongodb.net/
    MONGO_DB           optional, database name, defaults to resumeiq
    MAIL_APP_PASSWORD  16-character Google App Password for the sender account
    MAIL_USER          optional, defaults to cybershelidhub26@gmail.com
    FRONTEND_URL       full URL of the page, e.g. http://127.0.0.1:5500/frontend/index.html

MongoDB Compass
    Connect with the same MONGO_URI, then open database "resumeiq" -> collection "users".
    A deployed server (Render) cannot reach a MongoDB running on your laptop, so for the
    live site use MongoDB Atlas and paste its connection string as MONGO_URI.
    In Atlas, allow the server's IP under Network Access (0.0.0.0/0 is the quick option).

Gmail note: a normal Gmail password will NOT work for SMTP. Turn on 2-Step Verification
for the sender account, then create an App Password at
Google Account -> Security -> 2-Step Verification -> App passwords.
"""

import hashlib
import html
import os
import re
import smtplib
import threading
import time
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from functools import wraps

import jwt
from bson import ObjectId
from bson.errors import InvalidId
from flask import Blueprint, current_app, g, jsonify, request
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError, PyMongoError
from werkzeug.security import check_password_hash, generate_password_hash

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")

JWT_SECRET = os.environ.get("JWT_SECRET")
if not JWT_SECRET:
    raise RuntimeError("JWT_SECRET is not set. Add it to backend/.env or your host's environment.")

MONGO_URI = os.environ.get("MONGO_URI", "mongodb://127.0.0.1:27017")
MONGO_DB = os.environ.get("MONGO_DB", "resumeiq")

MAIL_USER = os.environ.get("MAIL_USER", "cybershelidhub26@gmail.com")
MAIL_APP_PASSWORD = os.environ.get("MAIL_APP_PASSWORD", "")

_front = os.environ.get("FRONTEND_URL", "http://127.0.0.1:5500/").strip()
# Works with a folder URL (https://site.com/app/) or a file URL (https://site.com/app/index.html)
FRONTEND_URL = _front if _front.lower().endswith(".html") else _front.rstrip("/") + "/"

ACCESS_DAYS = 7
RESET_MINUTES = 30
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_DUMMY_HASH = generate_password_hash("not-a-real-password")


# ------------------------------------------------------------------ storage
# MongoClient connects lazily, so importing this file never fails if MongoDB is down.
_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=8000)
users = _client[MONGO_DB]["users"]

_indexed = False
_index_lock = threading.Lock()


@auth_bp.before_request
def _ensure_indexes():
    """Create the unique email index once, on the first request that reaches /auth."""
    global _indexed
    if _indexed:
        return
    with _index_lock:
        if not _indexed:
            users.create_index("email", unique=True)
            _indexed = True


@auth_bp.errorhandler(PyMongoError)
def _database_down(error):
    current_app.logger.error("MongoDB error: %s", error)
    return jsonify({"error": "The account service is temporarily unavailable. Please try again."}), 503


def _user_by_email(email):
    return users.find_one({"email": email})


def _user_by_id(user_id):
    try:
        return users.find_one({"_id": ObjectId(user_id)})
    except (InvalidId, TypeError):
        return None


def _public(user):
    return {"id": str(user["_id"]), "name": user["name"], "email": user["email"]}


# ------------------------------------------------------------------ helpers
def _now():
    return datetime.now(timezone.utc)


def _fingerprint(password_hash):
    # Ties a reset token to the current password: once the password changes,
    # every older reset link stops working.
    return hashlib.sha256(password_hash.encode()).hexdigest()[:16]


def _make_token(user, kind, **extra):
    lifetime = timedelta(days=ACCESS_DAYS) if kind == "access" else timedelta(minutes=RESET_MINUTES)
    payload = {"sub": str(user["_id"]), "typ": kind, "iat": _now(), "exp": _now() + lifetime, **extra}
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def _decode(token, kind):
    data = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    if data.get("typ") != kind:
        raise jwt.InvalidTokenError("wrong token type")
    return data


_hits = {}
_hits_lock = threading.Lock()


def _limited(key, limit, window_seconds):
    now = time.time()
    with _hits_lock:
        recent = [t for t in _hits.get(key, []) if now - t < window_seconds]
        if len(recent) >= limit:
            _hits[key] = recent
            return True
        recent.append(now)
        _hits[key] = recent
        return False


def _ip():
    forwarded = request.headers.get("X-Forwarded-For", "")
    return (forwarded.split(",")[0].strip() or request.remote_addr or "unknown")


def _clean_email(value):
    return (value or "").strip().lower()


def _password_problem(password):
    if not isinstance(password, str) or len(password) < 8:
        return "Use at least 8 characters."
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        return "Use both letters and numbers."
    if len(password) > 128:
        return "Password is too long."
    return None


def _error(message, status):
    return jsonify({"error": message}), status


def login_required(view):
    """Optional: decorate other routes (e.g. /upload) to require a valid session."""

    @wraps(view)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return _error("Please log in to continue.", 401)
        try:
            data = _decode(header[7:], "access")
        except jwt.PyJWTError:
            return _error("Your session has expired. Please log in again.", 401)
        user = _user_by_id(data["sub"])
        if not user:
            return _error("Account not found.", 401)
        g.user = user
        return view(*args, **kwargs)

    return wrapper


# ------------------------------------------------------------------ email
def _send_reset_email(app, to_email, name, link):
    if not MAIL_APP_PASSWORD:
        app.logger.error("MAIL_APP_PASSWORD is not set; cannot send reset email.")
        return

    safe_name = html.escape(name or "there")
    text = (
        f"Hi {name or 'there'},\n\n"
        f"We received a request to reset your ResumeIQ password.\n"
        f"Open this link within {RESET_MINUTES} minutes to choose a new one:\n\n{link}\n\n"
        f"If you didn't ask for this, you can ignore this email. Your password won't change."
    )
    page = f"""\
<div style="font-family:Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;padding:28px;color:#0f172a">
  <h2 style="margin:0 0 12px">Reset your password</h2>
  <p>Hi {safe_name},</p>
  <p>We received a request to reset your ResumeIQ password. This link works for {RESET_MINUTES} minutes.</p>
  <p style="margin:26px 0">
    <a href="{html.escape(link)}" style="background:#2f5bff;color:#fff;text-decoration:none;padding:13px 24px;border-radius:12px;font-weight:700;display:inline-block">Choose a new password</a>
  </p>
  <p style="color:#5b6479;font-size:13px">If the button doesn't work, paste this into your browser:<br>{html.escape(link)}</p>
  <p style="color:#5b6479;font-size:13px">Didn't request this? You can ignore this email. Your password won't change.</p>
</div>"""

    msg = EmailMessage()
    msg["Subject"] = "Reset your ResumeIQ password"
    msg["From"] = f"ResumeIQ <{MAIL_USER}>"
    msg["To"] = to_email
    msg.set_content(text)
    msg.add_alternative(page, subtype="html")

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=20) as server:
            server.login(MAIL_USER, MAIL_APP_PASSWORD.replace(" ", ""))
            server.send_message(msg)
    except Exception:
        app.logger.exception("Failed to send reset email")


# ------------------------------------------------------------------ routes
@auth_bp.post("/signup")
def signup():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = _clean_email(data.get("email"))
    password = data.get("password")

    if _limited(f"signup:{_ip()}", 10, 3600):
        return _error("Too many attempts. Please try again later.", 429)
    if not 2 <= len(name) <= 60:
        return _error("Enter your name (2 to 60 characters).", 400)
    if not EMAIL_RE.match(email) or len(email) > 254:
        return _error("Enter a valid email address.", 400)
    problem = _password_problem(password)
    if problem:
        return _error(problem, 400)

    document = {
        "name": name,
        "email": email,
        "password_hash": generate_password_hash(password),
        "created_at": _now(),
    }
    try:
        users.insert_one(document)  # adds "_id" to the dict
    except DuplicateKeyError:
        return _error("An account with this email already exists.", 409)

    return jsonify({"token": _make_token(document, "access"), "user": _public(document)}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = _clean_email(data.get("email"))
    password = data.get("password") or ""

    if _limited(f"login:{_ip()}:{email}", 10, 900):
        return _error("Too many attempts. Please wait a few minutes.", 429)

    user = _user_by_email(email)
    # Always run a hash check so timing doesn't reveal whether the email exists.
    valid = check_password_hash(user["password_hash"] if user else _DUMMY_HASH, password)
    if not user or not valid:
        return _error("Incorrect email or password.", 401)

    return jsonify({"token": _make_token(user, "access"), "user": _public(user)})


@auth_bp.post("/forgot-password")
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = _clean_email(data.get("email"))
    generic = {"message": "If an account exists for that email, a reset link is on its way."}

    if _limited(f"forgot-ip:{_ip()}", 10, 900):
        return _error("Too many requests. Please try again in a few minutes.", 429)
    if not EMAIL_RE.match(email):
        return _error("Enter a valid email address.", 400)

    user = _user_by_email(email)
    if user and not _limited(f"forgot-email:{email}", 3, 900):
        token = _make_token(user, "reset", ph=_fingerprint(user["password_hash"]))
        link = f"{FRONTEND_URL}?reset_token={token}"
        app = current_app._get_current_object()
        threading.Thread(
            target=_send_reset_email, args=(app, user["email"], user["name"], link), daemon=True
        ).start()

    return jsonify(generic)


@auth_bp.post("/reset-password")
def reset_password():
    data = request.get_json(silent=True) or {}
    token = data.get("token") or ""
    password = data.get("password")
    invalid = "This reset link is invalid or has expired. Request a new one."

    problem = _password_problem(password)
    if problem:
        return _error(problem, 400)

    try:
        claims = _decode(token, "reset")
    except jwt.PyJWTError:
        return _error(invalid, 400)

    user = _user_by_id(claims["sub"])
    if not user or claims.get("ph") != _fingerprint(user["password_hash"]):
        return _error(invalid, 400)

    users.update_one({"_id": user["_id"]}, {"$set": {"password_hash": generate_password_hash(password)}})
    return jsonify({"message": "Password updated. You can log in now."})


@auth_bp.get("/me")
@login_required
def me():
    return jsonify({"user": _public(g.user)})