# ResumeIQ: AI Resume Screening System

Upload PDF resumes, describe the role, and get an ATS score, matched and missing skills,
a hiring verdict and interview questions for every candidate.

- **Recruiter mode:** batch-upload resumes against a job description and get a ranked shortlist.
- **Candidate mode:** upload one resume and get a report with fixes you can act on.
- **Accounts:** sign up, log in, and reset your password by email.
- **Exports:** download the ATS report as PDF, or the ranking as Excel.
- Light and dark themes, responsive, and a reduce-animations option.

## Project structure

```
frontend/
  index.html     page structure (landing, workspace, results, account screens)
  style.css      design system, light and dark themes
  script.js      app logic, API calls, UI behaviour
backend/
  app.py         Flask app (resume analysis, /upload)
  auth.py        accounts: signup, login, forgot and reset password (MongoDB)
```

## Run locally

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
python3 -m pip install -r requirements.txt
cp .env.example .env        # then add the values listed below
python3 app.py              # backend on http://127.0.0.1:5001
```

Open the frontend through Flask so VS Code Live Server doesn't reload the page when uploads are saved.
Add this to `app.py` after `app = Flask(__name__)`:

```python
from flask import send_from_directory

FRONTEND_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend")

@app.route("/app/")
@app.route("/app/<path:name>")
def serve_frontend(name="index.html"):
    return send_from_directory(FRONTEND_DIR, name)
```

Then visit **http://127.0.0.1:5001/app/**.

`app.py` must load `.env` before importing `auth`, and register the blueprint after `app` exists:

```python
from dotenv import load_dotenv
load_dotenv()

from auth import auth_bp
# ...
app = Flask(__name__)
CORS(app)
app.register_blueprint(auth_bp)
```

## Environment variables

| Variable | Purpose |
|---|---|
| `JWT_SECRET` | Long random string. Generate with `python3 -c "import secrets; print(secrets.token_hex(32))"` |
| `MONGO_URI` | `mongodb://127.0.0.1:27017` locally, or your MongoDB Atlas `mongodb+srv://...` string |
| `MONGO_DB` | Optional. Database name, default `resumeiq` |
| `MAIL_USER` | Sender address, default `cybershelidhub26@gmail.com` |
| `MAIL_APP_PASSWORD` | 16-character Google App Password for the sender account (needs 2-Step Verification) |
| `FRONTEND_URL` | Full URL of the page, used in the reset-password link |

See `backend/.env.auth.example`. **Never commit `.env`.**

Add to `requirements.txt`: `PyJWT`, `pymongo`, `python-dotenv`.
Add to `.gitignore`: `.env`, `backend/uploads/`, `.venv/`, `__pycache__/`.

## Viewing users

Open MongoDB Compass, connect with the same `MONGO_URI`, then open database `resumeiq`, collection `users`.
Passwords are stored as salted hashes.

## Deploy

- **Backend (Render):** set the environment variables above in the service settings. For production use MongoDB Atlas
  (a laptop database isn't reachable from Render) and allow Render in Atlas Network Access.
- **Frontend (GitHub Pages or any static host):** publish the `frontend/` folder. `script.js` talks to
  `http://127.0.0.1:5001` on localhost and to the Render URL everywhere else. Set `FRONTEND_URL` to the deployed page.

## Reset-password flow

1. The user requests a link. The backend always replies with the same message, so account existence isn't revealed.
2. The email contains `FRONTEND_URL?reset_token=...`, valid for 30 minutes.
3. The link works once. Changing the password invalidates older links.

## Troubleshooting

- **Page refreshes right after Analyze:** Live Server is reloading because a PDF was saved into `backend/uploads`.
  Use the Flask URL above, or add `**/backend/**` to `liveServer.settings.ignoreFiles`.
- **`ModuleNotFoundError: bson`:** run `python3 -m pip install pymongo` inside the virtual environment.
- **`JWT_SECRET is not set`:** call `load_dotenv()` before `from auth import auth_bp`.
- **No reset email:** check `MAIL_APP_PASSWORD` (an App Password, not the normal Gmail password) and the server logs.