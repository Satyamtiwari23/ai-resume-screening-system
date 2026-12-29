const fileInput = document.getElementById("resume");
const circle = document.querySelector(".circle");
const jobRequirements = document.getElementById("jobRequirements");


// ===============================
// Backend API URL
// ===============================

const API_BASE =
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "localhost"
        ? "http://127.0.0.1:5001"
        : "https://ai-resume-screening-system-iv0e.onrender.com";

if (jobRequirements) {
    jobRequirements.style.display = "block";
}
// MODE SWITCH
let currentMode = "hr";
let viewingCandidate = false;
let uploadedFiles = [];

function clearUploadedFiles() {

    uploadedFiles = [];
    fileInput.value = "";

    document.getElementById("selectedFile").innerHTML =
        "No Resume Selected";

    // Reset Timeline
    document.querySelectorAll(".timeline-step").forEach(step => {

        step.classList.remove("done");

    });

    document.getElementById("statusText").innerHTML = "";

    document.getElementById("statusText").innerHTML = "";

}

const uploadHeading = document.getElementById("uploadHeading");
const uploadButton = document.querySelector(".drop-area button");
const analyzeBtn = document.querySelector(".analyzeBtn");
const hrDashboard = document.getElementById("hrDashboard");

const analysisCard = document.getElementById("candidateModal");

const tableBody = document.getElementById("candidateTableBody");
function animateScore(score) {

    clearInterval(window.scoreTimer);

    let current = 0;

    document.getElementById("atsScore").innerHTML = "0%";

    circle.style.background =
        "conic-gradient(var(--accent) 0deg,var(--track) 0deg)";

    window.scoreTimer = setInterval(() => {

        current++;

        document.getElementById("atsScore").innerHTML = current + "%";

        circle.style.background =
            `conic-gradient(var(--accent) ${current * 3.6}deg,var(--track) ${current * 3.6}deg)`;

        if (current >= score) {

            clearInterval(window.scoreTimer);

        }

    }, 18);

}

fileInput.addEventListener("change", () => {

    const newFiles = Array.from(fileInput.files);

    if (currentMode === "student") {

        uploadedFiles = newFiles.slice(0, 1);

    } else {

        newFiles.forEach(file => {

            if (!uploadedFiles.some(f =>
                f.name === file.name &&
                f.size === file.size
            )) {
                uploadedFiles.push(file);
            }
        });

    }

    document.getElementById("uploadTitle").innerHTML = "Resume Selected";
    document.getElementById("uploadSubtitle").innerHTML = "Ready to Analyze";

    if (currentMode === "student") {

        document.getElementById("selectedFile").innerHTML =
            "📄 " + uploadedFiles[0].name;

    } else {

        document.getElementById("selectedFile").innerHTML =
            `📂 ${uploadedFiles.length} resumes selected`;

    }

    // Reset input so selecting the same file again triggers change
    fileInput.value = "";

});

async function uploadResume() {

    if (uploadedFiles.length === 0) {
        (window.notify ? notify("Select at least one resume first") : alert("Please select resume(s)"));
        return;
    }

    const analyzeBtn = document.querySelector(".analyzeBtn");
    const loader = document.getElementById("loader");

    loader.classList.remove("hidden");

    const status = document.getElementById("statusText");

    analyzeBtn.disabled = true;
    analyzeBtn.innerHTML = "⏳ Analyzing...";
    status.innerHTML = "📤 Uploading Resume...";
    document.getElementById("step1").classList.add("done");

    const formData = new FormData();


    uploadedFiles.forEach((file, index) => {
    });


    for (const file of uploadedFiles) {
        formData.append("resumes", file);
    }
    formData.append(
        "requiredSkills",
        document.getElementById("requiredSkills").value
    );

    formData.append(
        "department",
        document.getElementById("department").value
    );

    formData.append(
        "jobRole",
        document.getElementById("jobRole").value
    );

    formData.append(
        "experience",
        document.getElementById("experience").value
    );

    formData.append(
        "education",
        document.getElementById("education").value
    );

    try {
        const response = await fetch(`${API_BASE}/upload`, {
            method: "POST",
            body: formData
        });
        status.innerHTML = "📄 Reading PDF...";
        document.getElementById("step2").classList.add("done");

        const data = await response.json();
        const toast = document.getElementById("toast");

        toast.classList.remove("hidden");

        setTimeout(() => {

            toast.classList.add("hidden");

        }, 2500);
        status.innerHTML = "🧠 Extracting Information...";
        document.getElementById("step3").classList.add("done");

        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = currentMode === "hr" ? "Analyze Candidates" : "Analyze Resume";


        const resultDiv = document.getElementById("results");

        resultDiv.innerHTML = "";

        // ======================
        // HR MODE
        // ======================

        document.getElementById("step4").classList.add("done");
        document.getElementById("step5").classList.add("done");
        document.getElementById("step6").classList.add("done");
        if (data.candidates) {

            hrDashboard.classList.remove("hidden");
            analysisCard.classList.add("hidden");
            document.getElementById("downloadBtn").classList.add("hidden");
            document.getElementById("exportCSVBtn").classList.remove("hidden");

            tableBody.innerHTML = "";

            data.candidates.forEach((candidate, index) => {

                tableBody.innerHTML += `

        <tr>

            <td>${index + 1}</td>

            <td>${candidate.candidate.name}</td>

            <td><span class="score-pill" style="--s:${candidate.score}">${candidate.score}%</span></td>

            <td>${candidate.predictedRole}</td>

            <td>${candidate.recommendation}</td>

            <td>

                <button

                    class="viewBtn"

                    onclick="showCandidate(${index})"

                >

                    View

                </button>

            </td>

        </tr>

        `;

            });

            window.hrCandidates = data.candidates;

            document.getElementById("totalCandidates").innerHTML =
                data.candidates.length;

            const avg =
                Math.round(
                    data.candidates.reduce((a, c) => a + c.score, 0)
                    / data.candidates.length
                );

            document.getElementById("averageATS").innerHTML =
                avg + "%";

            document.getElementById("topCandidate").innerHTML =
                data.candidates[0].candidate.name;

            document.getElementById("recommendedCount").innerHTML =
                data.candidates.filter(c => c.score >= 80).length;

            document.getElementById("topCandidateCard").innerHTML = `

            <div class="top-profile">
            
                <h2>${data.candidates[0].candidate.name}</h2>
            
                <div class="top-stat">
                    <span>ATS Score</span>
                    <strong>${data.candidates[0].score}%</strong>
                </div>
            
                <div class="top-stat">
                    <span>Role</span>
                    <strong>${data.candidates[0].predictedRole}</strong>
                </div>
            
                <div class="top-stat">
                    <span>Recommendation</span>
                    <strong>${data.candidates[0].recommendation}</strong>
                </div>


                <button
                    class="viewBtn"
                    onclick="showCandidate(0)"
                    style="margin-top:20px;width:100%;">
                    View Profile
                </button>
            
            </div>
            
            `;

            document.getElementById("recentAnalysis").innerHTML =
                `
            ${new Date().toLocaleString()}<br>

            ${data.candidates.length} candidates analyzed.
            `;

            loader.classList.add("hidden");

            status.innerHTML = "";

            return;

        }
        if (data.candidate) {
            renderCandidate(data);
        }
        else {

            resultDiv.innerHTML = `

        <div class="resume-card">

            <h3>No Resume Data Received</h3>

        </div>

    `;

        }
        document.getElementById("step4").classList.add("done");

        document.getElementById("step5").classList.add("done");

        document.getElementById("step6").classList.add("done");
        status.innerHTML = "✅ Analysis Complete";

        setTimeout(() => {

            loader.classList.add("hidden");

        }, 1000);

    } catch (error) {

        loader.classList.add("hidden");

        analyzeBtn.disabled = false;

        analyzeBtn.innerHTML = "Analyze Resume";

        console.error(error);

        status.innerHTML = "❌ Analysis Failed";
        if (window.notify) notify("Analysis failed. Check that the backend is running.");

    }

}

function renderCandidate(data) {
    analysisCard.style.display = "block";
    const backBtn = document.getElementById("backDashboard");

    if (currentMode === "student") {
        backBtn.style.display = "none";
    } else {
        backBtn.style.display = "inline-block";
    }
    hrDashboard.classList.add("hidden");

    window.scrollTo({
        top: analysisCard.offsetTop - 90,
        behavior: "smooth"
    });

    document.getElementById("candidateName").innerHTML =
        data.candidate?.name || "Not Found";

    document.getElementById("candidateEmail").innerHTML =
        data.candidate?.email || "Not Found";

    document.getElementById("candidatePhone").innerHTML =
        data.candidate?.phone || "Not Found";

    document.getElementById("candidateExperience").innerHTML =
        data.candidate?.experience || "Not Found";

    document.getElementById("candidateEducation").innerHTML =
        data.candidate?.education || "Not Found";

    document.getElementById("resumeFile").innerHTML =
        data.candidate?.resume || "Not Found";

    document.getElementById("predictedRole").innerHTML =
        data.predictedRole || "Not Available";

    let summary = data.summary || "";

    if (Array.isArray(summary)) {
        summary = summary.join("\n");
    }

    summary = summary

        .replace(
            /👤 Overview/g,
            "<div class='summary-title overview'><i class='fa-solid fa-user'></i> Overview</div>"
        )

        .replace(
            /⭐ Final Verdict/g,
            "<div class='summary-title verdict'><i class='fa-solid fa-star'></i> Final Verdict</div>"
        )

        .replace(/\n/g, "<br>");

    document.getElementById("resumeSummary").innerHTML = summary;

    animateScore(data.score || 0);

    const breakdown = data.atsBreakdown || {};

    const sections = [

        ["skills", "skill"],

        ["experience", "experience"],

        ["education", "education"],

        ["projects", "project"],

        ["resume_quality", "quality"],

        ["certifications", "certificate"]

    ];

    sections.forEach(([key, id]) => {

        const value = breakdown[key] || 0;

        document.getElementById(id + "Score").innerHTML = value + "%";

        document.getElementById(id + "Bar").style.width = value + "%";

    });
    const strengths = document.getElementById("strengths");
    strengths.innerHTML = "";

    const weaknesses = document.getElementById("weaknesses");
    weaknesses.innerHTML = "";

    (data.weaknesses || []).forEach(item => {
        weaknesses.innerHTML += `<li>${item}</li>`;
    });

    (data.strengths || []).forEach(item => {
        strengths.innerHTML += `<li>${item}</li>`;
    });


    const feedbackCards = document.querySelectorAll(".feedback-card");

    if (currentMode === "hr") {

        feedbackCards[2].style.display = "none"; // Suggestions

        // Hiring Verdict
        feedbackCards[3].style.display = "";

        feedbackCards[4].style.display = "none"; // Interview Questions

    }
    else {

        feedbackCards[2].style.display = "";
        feedbackCards[3].style.display = "";

        feedbackCards[4].style.display = "";

    }
    const suggestions = document.getElementById("suggestions");
    suggestions.innerHTML = "";

    const hiring = data.hiring || {};
    document.getElementById("hiringConfidence").innerHTML =
        (hiring.confidence || 0) + "%";

    document.getElementById("hiringRisk").innerHTML =
        hiring.risk || "-";

    document.getElementById("hiringNotes").innerHTML =
        hiring.notes || "-";

    document.getElementById("hiringStatus").innerHTML =
        `${hiring.icon || ""} ${hiring.status || "-"}`;

    document.getElementById("hiringDecision").innerHTML =
        hiring.decision || "-";

    const hiringReasons =
        document.getElementById("hiringReasons");

    hiringReasons.innerHTML = "";

    (hiring.reason || []).forEach(reason => {

        hiringReasons.innerHTML +=
            `<li>${reason}</li>`;

    });

    const questions = document.getElementById("interviewQuestions");
    questions.innerHTML = "";

    (data.interviewQuestions || []).forEach(item => {
        questions.innerHTML += `<li>${item}</li>`;
    });

    (data.suggestions || []).forEach(item => {
        suggestions.innerHTML += `<li>${item}</li>`;
    });

    document.getElementById("recommendation").innerHTML =
        data.recommendation || "Not Available";

    const matched = document.getElementById("matchedSkills");
    matched.innerHTML = "";

    data.matchedSkills.forEach(skill => {

        matched.innerHTML +=

            `<span class="skill">${skill}</span>`;

    });

    const missing = document.getElementById("missingSkills");

    missing.innerHTML = "";

    data.missingSkills.forEach(skill => {

        missing.innerHTML +=

            `<span class="skill missing">${skill}</span>`;

    });
}
// Drag and Drop Feature

const dropArea = document.getElementById("dropArea");

dropArea.addEventListener("dragover", (e) => {

    e.preventDefault();

    dropArea.classList.add("dragover");

    document.getElementById("uploadTitle").innerHTML =
        "Drop Resume Here";

});

dropArea.addEventListener("dragleave", () => {

    dropArea.classList.remove("dragover");

    document.getElementById("uploadTitle").innerHTML =
        "Drag & Drop Resume Here";

});

dropArea.addEventListener("drop", (e) => {

    e.preventDefault();

    dropArea.classList.remove("dragover");

    const files = Array.from(e.dataTransfer.files);

    if (currentMode === "student") {

        uploadedFiles = [files[0]];

        document.getElementById("selectedFile").innerHTML =
            "📄 " + files[0].name;

    } else {

        files.forEach(file => {

            if (!uploadedFiles.some(f =>
                f.name === file.name &&
                f.size === file.size
            )) {
                uploadedFiles.push(file);
            }

        });

        document.getElementById("selectedFile").innerHTML =
            `📂 ${uploadedFiles.length} resumes selected`;

    }

});


// Theme

const themeBtn = document.getElementById("themeBtn");

if (localStorage.getItem("theme") == "dark") {

    document.body.classList.add("dark");

    themeBtn.innerHTML = "☀️";

}

themeBtn.addEventListener("click", () => {

    document.body.classList.toggle("dark");

    if (document.body.classList.contains("dark")) {

        themeBtn.innerHTML = "☀️";

        localStorage.setItem("theme", "dark");

    }

    else {

        themeBtn.innerHTML = "🌙";

        localStorage.setItem("theme", "light");

    }

});

function switchStudentMode() {

    currentMode = "student";

    renderModeSwitch();

    document.getElementById("downloadBtn").classList.remove("hidden");
    document.getElementById("exportCSVBtn").classList.add("hidden");

    uploadHeading.innerHTML = "Upload Resume";

    uploadButton.innerHTML = "📄 Choose Resume";

    analyzeBtn.innerHTML = "Analyze Resume";

    fileInput.removeAttribute("multiple");

    jobRequirements.style.display = "none";

    analysisCard.style.display = "none";

    hrDashboard.classList.add("hidden");

    clearUploadedFiles();

}

function switchHRMode() {

    currentMode = "hr";

    renderModeSwitch();

    document.getElementById("downloadBtn").classList.add("hidden");
    document.getElementById("exportCSVBtn").classList.remove("hidden");

    uploadHeading.innerHTML = "Upload Resumes";

    uploadButton.innerHTML = "📂 Choose Resumes";

    analyzeBtn.innerHTML = "Analyze Candidates";

    fileInput.setAttribute("multiple", true);

    jobRequirements.style.display = "block";

    analysisCard.style.display = "none";

    hrDashboard.classList.add("hidden");

    clearUploadedFiles();

}

function showCandidate(index) {

    const data = window.hrCandidates[index];
    viewingCandidate = true;
    hrDashboard.classList.add("hidden");

    analysisCard.style.display = "block";
    document.getElementById("downloadBtn").classList.remove("hidden");
    document.getElementById("exportCSVBtn").classList.add("hidden");

    renderCandidate(data);

    window.scrollTo({

        top: analysisCard.offsetTop - 90,

        behavior: "smooth"

    });

}

document.getElementById("backDashboard").onclick = () => {
    viewingCandidate = false;
    analysisCard.style.display = "none";

    hrDashboard.classList.remove("hidden");

    document.getElementById("downloadBtn").classList.add("hidden");
    document.getElementById("exportCSVBtn").classList.remove("hidden");

    window.scrollTo({
        top: hrDashboard.offsetTop - 90,
        behavior: "smooth"
    });

};


// =========================
// DOWNLOAD ATS REPORT
// =========================

document.getElementById("downloadBtn").addEventListener("click", () => {

    // Student Mode
    if (currentMode === "student") {

        downloadCandidateReport();
        return;
    }

    // HR Mode -> Individual Candidate
    if (viewingCandidate) {

        downloadCandidateReport();
        return;
    }

    // HR Dashboard
    downloadHRReport();

});

function downloadCandidateReport() {

    const { jsPDF } = window.jspdf;

    const doc = new jsPDF();

    const blue = [37, 99, 235];
    const dark = [40, 40, 40];
    const green = [22, 163, 74];
    const red = [220, 38, 38];

    const PAGE_HEIGHT = doc.internal.pageSize.height;

    function checkPage(space = 35) {

        if (y + space > PAGE_HEIGHT - 20) {

            doc.addPage();

            y = 20;

            doc.setTextColor(...dark);

        }

    }

    //=========================
    // HEADER
    //=========================

    doc.setFillColor(...blue);
    doc.rect(0, 0, 210, 22, "F");

    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);
    doc.text("AI Resume Screening System", 14, 14);

    doc.setFontSize(12);
    doc.text("ATS REPORT", 165, 14);

    let y = 35;

    doc.setTextColor(...dark);

    doc.setFontSize(16);
    doc.text("Candidate Profile", 14, y);

    y += 8;

    doc.autoTable({

        startY: y,

        theme: "grid",

        styles: {
            fontSize: 10
        },

        head: [["Field", "Value"]],

        body: [

            ["Name", document.getElementById("candidateName").innerText],

            ["Email", document.getElementById("candidateEmail").innerText],

            ["Phone", document.getElementById("candidatePhone").innerText],

            ["Education", document.getElementById("candidateEducation").innerText],

            ["Experience", document.getElementById("candidateExperience").innerText],

            ["Predicted Role", document.getElementById("predictedRole").innerText]

        ]

    });

    y = doc.lastAutoTable.finalY + 12;

    //=========================
    // ATS SCORE
    //=========================

    doc.setFontSize(16);

    doc.text("ATS Evaluation", 14, y);

    y += 12;

    doc.setFillColor(240, 245, 255);

    doc.roundedRect(14, y - 6, 180, 16, 3, 3, "F");

    doc.setFontSize(13);

    doc.text("ATS Score", 20, y + 4);

    doc.setTextColor(...blue);

    doc.setFontSize(18);

    doc.text(document.getElementById("atsScore").innerText, 165, y + 4);

    y += 24;

    //=========================
    // Recommendation
    //=========================

    doc.setTextColor(...dark);

    doc.setFontSize(15);

    doc.text("Recommendation", 14, y);

    y += 8;

    doc.setTextColor(...green);

    doc.setFontSize(14);

    doc.text(document.getElementById("recommendation").innerText, 18, y);

    y += 15;


    //=========================
    // ATS BREAKDOWN
    //=========================

    doc.setTextColor(...dark);
    doc.setFontSize(15);
    doc.text("ATS Breakdown", 14, y);

    y += 8;

    doc.autoTable({
        startY: y,
        head: [["Criteria", "Score"]],
        body: [
            ["Skills", document.getElementById("skillScore").innerText],
            ["Experience", document.getElementById("experienceScore").innerText],
            ["Education", document.getElementById("educationScore").innerText],
            ["Projects", document.getElementById("projectScore").innerText],
            ["Resume Quality", document.getElementById("qualityScore").innerText],
            ["Certificates", document.getElementById("certificateScore").innerText]
        ],
        theme: "striped"
    });

    y = doc.lastAutoTable.finalY + 10;

    //=========================
    // Hiring Verdict
    //=========================

    doc.setTextColor(...dark);

    doc.setFontSize(15);

    doc.text("AI Hiring Verdict", 14, y);

    y += 10;

    doc.autoTable({

        startY: y,

        theme: "plain",

        body: [

            [
                "Status",
                document.getElementById("hiringStatus")
                    .innerText
                    .replace(/[^\x00-\x7F]/g, "")
                    .trim()
            ],

            ["Confidence", document.getElementById("hiringConfidence").innerText],

            ["Risk Level", document.getElementById("hiringRisk").innerText],

            ["Decision", document.getElementById("hiringDecision").innerText],

            ["Recruiter Notes", document.getElementById("hiringNotes").innerText]

        ]

    });

    y = doc.lastAutoTable.finalY + 10;

    doc.setFontSize(13);

    doc.text("Reasons", 14, y);

    y += 8;

    const reasons = [];

    document.querySelectorAll("#hiringReasons li").forEach(li => {

        reasons.push(["• " + li.innerText]);

    });

    doc.autoTable({

        startY: y,

        body: reasons,

        theme: "plain"

    });

    y = doc.lastAutoTable.finalY + 10;

    //=========================
    // Matched Skills
    //=========================

    doc.setFontSize(15);

    doc.text("Matched Skills", 14, y);

    y += 8;

    doc.setTextColor(...dark);

    doc.setFontSize(11);

    const matchedSkills = Array.from(
        document.querySelectorAll("#matchedSkills .skill")
    ).map(e => e.innerText).join(", ");

    doc.text(
        matchedSkills || "None",
        18,
        y,
        { maxWidth: 170 }
    );

    y += 20;

    //=========================
    // Missing Skills
    //=========================

    doc.setTextColor(...dark);

    doc.setFontSize(15);

    doc.text("Missing Skills", 14, y);

    y += 8;

    doc.setTextColor(...dark);

    doc.setFontSize(11);

    doc.text(

        Array.from(
            document.querySelectorAll("#missingSkills .skill")
        ).map(e => e.innerText).join(", "),

        18,

        y,

        { maxWidth: 170 }

    );

    y += 20;



    doc.setTextColor(...dark);
    doc.setFontSize(15);
    doc.text("Strengths", 14, y);

    y += 8;

    const strengths = [];

    document.querySelectorAll("#strengths li").forEach(li => {
        strengths.push(["✓ " + li.innerText]);
    });

    doc.autoTable({
        startY: y,
        body: strengths,
        theme: "plain"
    });

    y = doc.lastAutoTable.finalY + 10;


    //=========================
    // Weaknesses
    //=========================
    checkPage(45);
    doc.setFontSize(15);
    doc.text("Weaknesses", 14, y);

    y += 8;

    const weaknesses = [];

    document.querySelectorAll("#weaknesses li").forEach(li => {
        weaknesses.push(["• " + li.innerText]);
    });

    doc.autoTable({
        startY: y,
        body: weaknesses,
        theme: "plain"
    });

    y = doc.lastAutoTable.finalY + 10;

    if (currentMode === "student") {

        const suggestions = document.querySelectorAll("#suggestions li");

        if (suggestions.length) {
            checkPage(55);
            doc.setFontSize(15);

            doc.text("Suggestions", 14, y);

            y += 8;

            const suggestionRows = [];

            suggestions.forEach(li => {

                suggestionRows.push(["• " + li.innerText]);

            });

            doc.autoTable({

                startY: y,

                body: suggestionRows,

                theme: "plain"

            });

            y = doc.lastAutoTable.finalY + 10;

        }
    }

    //=========================
    // Summary
    //=========================

    checkPage(80);

    doc.setTextColor(...dark);

    doc.setFontSize(15);

    doc.text("AI Resume Summary", 14, y);

    y += 8;

    doc.setFontSize(11);

    const summaryText =
        document.getElementById("resumeSummary").innerText;

    const summaryLines =
        doc.splitTextToSize(summaryText, 175);

    doc.text(summaryLines, 18, y, {
        lineHeightFactor: 1.6
    });

    y += summaryLines.length * 6;

    //=========================
    // Footer
    //=========================

    function drawFooter() {

        const pageHeight =
            doc.internal.pageSize.height;

        doc.setFillColor(...blue);

        doc.rect(0, pageHeight - 12, 210, 12, "F");

        doc.setTextColor(255, 255, 255);

        doc.setFontSize(9);

        doc.text(
            "Generated by AI Resume Screening System",
            14,
            pageHeight - 5
        );

        doc.text(
            new Date().toLocaleString(),
            145,
            pageHeight - 5
        );

    }

    const pages = doc.getNumberOfPages();

    for (let i = 1; i <= pages; i++) {

        doc.setPage(i);

        drawFooter();

    }

    doc.save("ATS_Report.pdf");

}

function downloadHRReport() {

    if (!window.hrCandidates) {

        alert("No HR Report Available");

        return;

    }

    let report =
        `========================================
AI RESUME SCREENING REPORT
========================================

`;

    window.hrCandidates.forEach((candidate, index) => {

        report +=
            `
Rank : ${index + 1}

Name : ${candidate.candidate.name}

ATS : ${candidate.score}%

Role : ${candidate.predictedRole}

Recommendation : ${candidate.recommendation}

----------------------------------------

`;

    });

    const blob = new Blob([report], { type: "text/plain" });

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;

    a.download = "ATS_HR_Report.txt";

    a.click();

    URL.revokeObjectURL(url);

}

// =========================
// EXPORT Excel
// =========================

document.getElementById("exportCSVBtn").addEventListener("click", exportCSV);

async function exportCSV() {

    if (!window.hrCandidates) {
        alert("No Candidates Available");
        return;
    }

    const workbook = new ExcelJS.Workbook();

    const sheet = workbook.addWorksheet("ATS Report");

    // Title
    sheet.mergeCells("A1:E1");
    sheet.getCell("A1").value = "AI Resume Screening System";
    sheet.getCell("A1").font = {
        bold: true,
        size: 18,
        color: { argb: "FFFFFF" }
    };

    sheet.getCell("A1").fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "2563EB" }
    };

    sheet.getCell("A1").alignment = {
        horizontal: "center"
    };

    // Subtitle

    sheet.mergeCells("A2:E2");

    sheet.getCell("A2").value = "ATS Candidate Report";

    sheet.getCell("A2").font = {
        bold: true,
        size: 14
    };

    sheet.getCell("A2").alignment = {
        horizontal: "center"
    };

    // Header

    sheet.addRow([]);

    sheet.addRow([
        "Rank",
        "Candidate Name",
        "ATS Score",
        "Role",
        "Recommendation"
    ]);

    const header = sheet.getRow(4);

    header.font = {
        bold: true,
        color: { argb: "FFFFFF" }
    };

    header.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "2563EB" }
    };

    // Candidate rows

    window.hrCandidates.forEach((c, index) => {

        sheet.addRow([
            index + 1,
            c.candidate.name,
            c.score + "%",
            c.predictedRole,
            c.recommendation
        ]);

    });

    // Auto Width

    sheet.columns.forEach(column => {

        let max = 15;

        column.eachCell(cell => {

            max = Math.max(
                max,
                cell.value ? cell.value.toString().length : 10
            );

        });

        column.width = max + 4;

    });

    // Footer

    const last = sheet.lastRow.number + 2;

    sheet.mergeCells(`A${last}:E${last}`);

    sheet.getCell(`A${last}`).value =
        "Generated by AI Resume Screening System";

    sheet.getCell(`A${last}`).font = {
        italic: true
    };

    sheet.mergeCells(`A${last + 1}:E${last + 1}`);

    sheet.getCell(`A${last + 1}`).value =
        new Date().toLocaleString();

    // Download

    const buffer = await workbook.xlsx.writeBuffer();

    const blob = new Blob(
        [buffer],
        {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        }
    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;

    a.download = "ATS_Candidate_Report.xlsx";

    a.click();

    URL.revokeObjectURL(url);

}


// =====================================================================
// UI LAYER (presentation only: no network calls, no data sent to backend)
// =====================================================================

const $ = (id) => document.getElementById(id);
const fieldVal = (id) => ($(id) ? $(id).value.trim() : "");

const MODE_COPY = {
    hr: {
        title: "Screen candidates",
        sub: "Upload several resumes, define the role, and get a ranked shortlist."
    },
    student: {
        title: "Check your resume",
        sub: "Upload one resume to get an ATS score, skill gaps and fixes you can act on."
    }
};

const SKILL_SUGGESTIONS = {
    "Engineering": ["Python", "Java", "Git", "REST APIs", "Docker"],
    "Information Technology": ["Networking", "Linux", "Cloud", "SQL", "Troubleshooting"],
    "Data Science": ["Python", "SQL", "Pandas", "Machine Learning", "Statistics"],
    "Artificial Intelligence": ["Python", "PyTorch", "TensorFlow", "NLP", "Machine Learning"],
    "Human Resources": ["Recruitment", "Onboarding", "Communication", "HRIS", "Payroll"],
    "Finance": ["Excel", "Accounting", "Financial Modeling", "Budgeting", "Taxation"],
    "Marketing": ["SEO", "Content Marketing", "Google Analytics", "Copywriting", "Social Media"],
    "Operations": ["Logistics", "Process Improvement", "Supply Chain", "Excel", "Project Management"]
};

function skillList() {
    return fieldVal("requiredSkills").split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
}

// ---- Mode switch (rendered into #sidebarMode, which now lives in the top nav)
function renderModeSwitch() {

    const mount = $("sidebarMode");

    if (!mount.firstElementChild) {

        mount.innerHTML = `
            <div class="seg" role="group" aria-label="Choose mode">
                <button type="button" class="seg-btn" data-mode="hr"><i class="fa-solid fa-user-tie"></i> Recruiter</button>
                <button type="button" class="seg-btn" data-mode="student"><i class="fa-solid fa-graduation-cap"></i> Candidate</button>
                <span class="seg-thumb"></span>
            </div>`;

        mount.querySelectorAll(".seg-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                if (btn.dataset.mode === currentMode) return;
                btn.dataset.mode === "hr" ? switchHRMode() : switchStudentMode();
            });
        });
    }

    mount.querySelectorAll(".seg-btn").forEach(btn => {
        const on = btn.dataset.mode === currentMode;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-pressed", on);
    });

    document.body.dataset.mode = currentMode;
    $("studioTitle").textContent = MODE_COPY[currentMode].title;
    $("studioSub").textContent = MODE_COPY[currentMode].sub;

    refreshReady();
}

// ---- Selected files as removable chips
function syncSelected() {

    if (uploadedFiles.length === 0) {
        $("selectedFile").innerHTML = "No Resume Selected";
        $("uploadTitle").innerHTML = "Drag & Drop Resume Here";
        $("uploadSubtitle").innerHTML = "or";
        return;
    }

    $("selectedFile").innerHTML = currentMode === "student"
        ? "📄 " + uploadedFiles[0].name.replace(/</g, "&lt;")
        : `📂 ${uploadedFiles.length} resumes selected`;
}

function renderFiles() {

    const list = $("fileList");
    list.innerHTML = "";

    uploadedFiles.forEach((file, i) => {

        const li = document.createElement("li");
        li.className = "file-chip";
        li.style.setProperty("--i", i);

        const name = document.createElement("span");
        name.className = "fc-name";
        name.textContent = file.name;

        const size = document.createElement("small");
        size.textContent = Math.max(1, Math.round(file.size / 1024)) + " KB";

        const remove = document.createElement("button");
        remove.type = "button";
        remove.setAttribute("aria-label", "Remove " + file.name);
        remove.textContent = "×";
        remove.addEventListener("click", () => {
            uploadedFiles.splice(i, 1);
            syncSelected();
            renderFiles();
            refreshReady();
        });

        li.append(name, size, remove);
        list.appendChild(li);
    });

    dropArea.classList.toggle("has-files", uploadedFiles.length > 0);
}

// ---- Readiness: step pills, progress meter and the action bar text
function refreshReady() {

    const hr = currentMode === "hr";
    const files = uploadedFiles.length;
    const skills = skillList().length;

    const roleFields = ["jobRole", "department", "experience", "education"].filter(id => fieldVal(id)).length + (skills ? 1 : 0);
    const roleDone = roleFields === 5;
    const ready = files > 0 && (!hr || roleDone);

    const mark = (step, done) => {
        const el = document.querySelector(`.flow-step[data-step="${step}"]`);
        if (el) el.classList.toggle("done", done);
    };
    mark("upload", files > 0);
    mark("role", hr && roleDone);
    mark("go", ready);

    const pct = hr ? (files > 0 ? 50 : 0) + (roleFields / 5) * 50 : (files > 0 ? 100 : 0);
    document.querySelector(".flow-meter i").style.width = pct + "%";

    $("skillCount").textContent = skills ? `${skills} listed` : "one per line";

    let text;
    if (!files) text = hr ? "Add one or more PDF resumes to begin" : "Add your PDF resume to begin";
    else if (hr && !roleDone) text = `${files} resume${files > 1 ? "s" : ""} added · fill in the job details for sharper matching`;
    else text = hr ? `Ready: ${files} resume${files > 1 ? "s" : ""} against ${skills} required skills` : "Ready to analyze";

    $("readyText").textContent = text;
    document.querySelector(".action-bar").dataset.ready = ready ? "1" : "0";

    markSuggestions();
}

// ---- Skill suggestions based on department
function renderSuggestions() {

    const box = $("skillSuggest");
    const list = SKILL_SUGGESTIONS[fieldVal("department")] || [];

    box.innerHTML = "";
    box.hidden = list.length === 0;

    list.forEach(skill => {

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chip-btn";
        btn.dataset.skill = skill;
        btn.textContent = "+ " + skill;

        btn.addEventListener("click", () => {
            if (skillList().some(s => s.toLowerCase() === skill.toLowerCase())) return;
            const area = $("requiredSkills");
            area.value = (area.value.trim() ? area.value.replace(/\s+$/, "") + "\n" : "") + skill;
            area.dispatchEvent(new Event("input", { bubbles: true }));
        });

        box.appendChild(btn);
    });
}

function markSuggestions() {

    const have = skillList().map(s => s.toLowerCase());

    document.querySelectorAll("#skillSuggest .chip-btn").forEach(btn => {
        const on = have.includes(btn.dataset.skill.toLowerCase());
        btn.classList.toggle("on", on);
        btn.textContent = (on ? "✓ " : "+ ") + btn.dataset.skill;
    });
}

// ---- Everything else
(function initUI() {

    // Theme: follow the system until the user chooses
    if (!localStorage.getItem("theme") && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        document.body.classList.add("dark");
        themeBtn.innerHTML = "☀️";
    }

    // Toast helper
    const toast = $("toast");
    let toastTimer;
    window.notify = (message) => {
        toast.textContent = message;
        toast.classList.remove("hidden");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.add("hidden"), 2800);
    };

    // Nav shadow on scroll
    const nav = document.querySelector(".nav");
    const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Hero buttons: pick a mode and jump to the workspace
    document.querySelectorAll("[data-go]").forEach(btn => {
        btn.addEventListener("click", () => {
            if (btn.dataset.go !== currentMode) {
                btn.dataset.go === "hr" ? switchHRMode() : switchStudentMode();
            }
            $("analyze").scrollIntoView({ behavior: "smooth", block: "start" });
        });
    });

    // Hero: cursor spotlight + gentle tilt on the sample resume
    const hero = document.querySelector(".hero");
    const sheet = document.querySelector(".sheet-wrap");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm) {
        hero.addEventListener("pointermove", (e) => {
            if (document.body.classList.contains("calm")) return;
            const r = hero.getBoundingClientRect();
            hero.style.setProperty("--mx", (e.clientX - r.left) + "px");
            hero.style.setProperty("--my", (e.clientY - r.top) + "px");
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            sheet.style.setProperty("--ry", (nx * 10).toFixed(2));
            sheet.style.setProperty("--rx", (-ny * 8).toFixed(2));
        });
        hero.addEventListener("pointerleave", () => {
            sheet.style.setProperty("--ry", 0);
            sheet.style.setProperty("--rx", 0);
        });
    }

    // Reveal workspace on scroll
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("in");
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });
    document.querySelectorAll("[data-reveal]").forEach(el => revealObserver.observe(el));

    // Click anywhere on the drop area to browse
    dropArea.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        fileInput.click();
    });

    // Keep chips and readiness in sync whenever script.js updates the file label
    new MutationObserver(() => { renderFiles(); refreshReady(); })
        .observe($("selectedFile"), { childList: true, characterData: true, subtree: true });

    // Form fields drive readiness; department drives skill suggestions
    ["jobRole", "department", "experience", "education", "requiredSkills"].forEach(id => {
        $(id).addEventListener("input", refreshReady);
        $(id).addEventListener("change", refreshReady);
    });
    $("department").addEventListener("change", renderSuggestions);

    // Loader: rotate status messages while it is visible
    const loader = $("loader");
    const steps = ["Reading PDFs", "Extracting candidate details", "Matching skills to the role", "Scoring and writing the verdict"];
    let loadTimer;
    new MutationObserver(() => {
        clearInterval(loadTimer);
        if (loader.classList.contains("hidden")) return;
        let i = 0;
        $("loaderText").textContent = steps[0];
        loadTimer = setInterval(() => {
            i = (i + 1) % steps.length;
            $("loaderText").textContent = steps[i];
        }, 1500);
    }).observe(loader, { attributes: true, attributeFilter: ["class"] });

    // Bring the dashboard into view when results arrive
    new MutationObserver(() => {
        if (!hrDashboard.classList.contains("hidden")) {
            $("results-area").scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }).observe(hrDashboard, { attributes: true, attributeFilter: ["class"] });

    // Count-up for dashboard numbers
    ["totalCandidates", "averageATS", "recommendedCount"].forEach(id => {
        const el = $(id);
        new MutationObserver(() => {
            const raw = el.textContent.trim();
            const m = raw.match(/^(\d+)(%?)$/);
            if (!m || el.dataset.busy || raw === el.dataset.last || +m[1] === 0) return;
            el.dataset.busy = "1";
            el.dataset.last = raw;
            const target = +m[1], start = performance.now();
            (function frame(now) {
                const t = Math.min((now - start) / 800, 1);
                el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3))) + m[2];
                if (t < 1) requestAnimationFrame(frame);
                else delete el.dataset.busy;
            })(start);
        }).observe(el, { childList: true, characterData: true, subtree: true });
    });

    // New analysis: clear inputs and results, stay in the current mode
    $("resetAnalysis").addEventListener("click", () => {
        ["jobRole", "department", "experience", "education", "requiredSkills"].forEach(id => { $(id).value = ""; });
        $("results").innerHTML = "";
        window.hrCandidates = undefined;
        viewingCandidate = false;
        renderSuggestions();
        currentMode === "hr" ? switchHRMode() : switchStudentMode();
        $("analyze").scrollIntoView({ behavior: "smooth", block: "start" });
    });

})();


// ---- Settings drawer (theme, animations, reset, version)
(function initDrawer() {

    const body = document.body;
    const drawer = $("drawer");
    const menuBtn = $("menuBtn");
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    function setDrawer(open) {
        body.classList.toggle("drawer-open", open);
        drawer.inert = !open;
        menuBtn.setAttribute("aria-expanded", open);
        if (open) $("closeDrawer").focus(); else if (drawer.contains(document.activeElement)) menuBtn.focus();
    }

    menuBtn.addEventListener("click", () => setDrawer(!body.classList.contains("drawer-open")));
    $("closeDrawer").addEventListener("click", () => setDrawer(false));
    $("scrim").addEventListener("click", () => setDrawer(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setDrawer(false); });

    // Theme: light / dark / system
    const savedTheme = () => localStorage.getItem("theme") || "system";

    function paintTheme() {
        themeBtn.innerHTML = body.classList.contains("dark") ? "☀️" : "🌙";
        drawer.querySelectorAll("[data-theme]").forEach(b => b.classList.toggle("active", b.dataset.theme === savedTheme()));
    }

    function setTheme(mode) {
        if (mode === "system") {
            localStorage.removeItem("theme");
            body.classList.toggle("dark", media.matches);
        } else {
            localStorage.setItem("theme", mode);
            body.classList.toggle("dark", mode === "dark");
        }
        paintTheme();
    }

    drawer.querySelectorAll("[data-theme]").forEach(b => b.addEventListener("click", () => setTheme(b.dataset.theme)));
    themeBtn.addEventListener("click", paintTheme);
    media.addEventListener("change", () => { if (savedTheme() === "system") setTheme("system"); });

    // Reduce animations
    const calmToggle = $("calmToggle");
    function setCalm(on) {
        body.classList.toggle("calm", on);
        calmToggle.checked = on;
        on ? localStorage.setItem("calm", "1") : localStorage.removeItem("calm");
    }
    calmToggle.addEventListener("change", () => setCalm(calmToggle.checked));
    setCalm(localStorage.getItem("calm") === "1");

    // Reset
    $("drawerReset").addEventListener("click", () => {
        setDrawer(false);
        $("resetAnalysis").click();
        if (window.notify) notify("Analysis reset");
    });

    $("drawerPrefs").addEventListener("click", () => {
        setCalm(false);
        setTheme("system");
        if (window.notify) notify("Preferences restored");
    });

    paintTheme();
})();

// ---- Accounts: login, signup, forgot / reset password
(function initAuth() {

    const TOKEN_KEY = "auth_token";
    const USER_KEY = "auth_user";
    const body = document.body;
    const card = $("authCard");
    const tabs = $("authTabs");
    const views = [...card.querySelectorAll(".view")];

    const getStore = () => (localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage.getItem(TOKEN_KEY) ? sessionStorage : null);
    const getToken = () => (getStore() ? getStore().getItem(TOKEN_KEY) : null);
    const getUser = () => { try { return JSON.parse((getStore() || localStorage).getItem(USER_KEY)) || null; } catch { return null; } };

    function clearSession() {
        [localStorage, sessionStorage].forEach(s => { s.removeItem(TOKEN_KEY); s.removeItem(USER_KEY); });
    }

    function saveSession(data, remember) {
        clearSession();
        const store = remember ? localStorage : sessionStorage;
        store.setItem(TOKEN_KEY, data.token);
        store.setItem(USER_KEY, JSON.stringify(data.user));
    }

    // ---------- Views
    function show(name, focus = true) {
        views.forEach(v => {
            const on = v.dataset.view === name;
            v.hidden = !on;
            if (on) { v.classList.remove("enter"); void v.offsetWidth; v.classList.add("enter"); }
        });
        card.dataset.show = name;
        tabs.dataset.tab = name === "signup" ? "signup" : "login";

        card.querySelectorAll(".err").forEach(e => { e.textContent = ""; });
        card.querySelectorAll("input[aria-invalid]").forEach(i => i.removeAttribute("aria-invalid"));
        card.querySelectorAll(".form-msg").forEach(m => { m.textContent = ""; m.className = "form-msg"; });

        if (focus) {
            const first = card.querySelector(`.view[data-view="${name}"] input:not([type="checkbox"])`);
            if (first) setTimeout(() => first.focus({ preventScroll: true }), 60);
        }
    }

    card.querySelectorAll("[data-view-go]").forEach(btn => {
        btn.addEventListener("click", () => {
            const target = btn.dataset.viewGo;
            if (target === "forgot" && fieldVal("loginEmail") && !fieldVal("forgotEmail")) $("forgotEmail").value = fieldVal("loginEmail");
            if (target === "login" && card.dataset.show === "done") history.replaceState(null, "", location.pathname);
            show(target);
        });
    });

    // ---------- Field helpers
    const emailOk = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
    const passwordProblem = (v) => v.length < 8 ? "Use at least 8 characters." : !/[A-Za-z]/.test(v) || !/\d/.test(v) ? "Use both letters and numbers." : "";

    function setErr(input, message) {
        const box = input.closest(".field").querySelector(".err");
        box.textContent = message || "";
        message ? input.setAttribute("aria-invalid", "true") : input.removeAttribute("aria-invalid");
    }

    function formMsg(form, text, kind = "error") {
        const el = form.querySelector(".form-msg");
        el.textContent = text;
        el.className = text ? "form-msg " + kind : "form-msg";
    }

    function shake(form) {
        const btn = form.querySelector(".auth-btn");
        btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake");
    }

    card.querySelectorAll(".field input").forEach(input => {
        input.addEventListener("input", () => setErr(input, ""));
    });

    // Show / hide password
    card.querySelectorAll(".pw-toggle").forEach(btn => {
        btn.addEventListener("click", () => {
            const input = btn.parentElement.querySelector("input");
            const reveal = input.type === "password";
            input.type = reveal ? "text" : "password";
            btn.textContent = reveal ? "Hide" : "Show";
            btn.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
        });
    });

    // Caps Lock hint on the login password
    const loginPw = $("loginPassword");
    const caps = card.querySelector(".caps");
    ["keydown", "keyup"].forEach(evt => loginPw.addEventListener(evt, (e) => {
        caps.hidden = !(e.getModifierState && e.getModifierState("CapsLock"));
    }));
    loginPw.addEventListener("blur", () => { caps.hidden = true; });

    // Password strength meter
    function strength(value) {
        if (!value) return { level: 0, text: "Use 8+ characters with letters and numbers." };
        let score = 0;
        if (value.length >= 8) score++;
        if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
        if (/\d/.test(value)) score++;
        if (/[^A-Za-z0-9]/.test(value) || value.length >= 12) score++;
        if (value.length < 8) score = Math.min(score, 1);
        return { level: score, text: ["Too short", "Weak", "Fair", "Good", "Strong"][score] };
    }
    [["signupPassword", "signupStrength", "signupHint"], ["resetPassword", "resetStrength", "resetHint"]].forEach(([inputId, barId, hintId]) => {
        $(inputId).addEventListener("input", () => {
            const s = strength($(inputId).value);
            $(barId).dataset.level = s.level;
            $(hintId).textContent = s.text;
        });
    });

    // ---------- API
    function setWaking(form, on) {
        if (!form) return;
        if (on) formMsg(form, "Waking up the server. The first request can take up to 30 seconds.", "info");
        else if (form.querySelector(".form-msg").classList.contains("info")) formMsg(form, "");
    }

    async function api(path, { method = "POST", payload, token, form } = {}) {

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 45000);
        const slow = setTimeout(() => setWaking(form, true), 4000);

        try {
            const res = await fetch(`${API_BASE}${path}`, {
                method,
                headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
                body: payload ? JSON.stringify(payload) : undefined,
                signal: controller.signal
            });

            let data = {};
            try { data = await res.json(); } catch { /* non-JSON response */ }

            if (!res.ok) {
                const err = new Error(data.error || (res.status === 404 ? "The account service isn't available on the server yet." : "Something went wrong. Please try again."));
                err.status = res.status;
                throw err;
            }
            return data;

        } catch (e) {
            if (e.name === "AbortError") throw new Error("The server took too long to respond. Please try again.");
            if (e instanceof TypeError) throw new Error("Can't reach the server. Check your connection and try again.");
            throw e;
        } finally {
            clearTimeout(timeout);
            clearTimeout(slow);
            setWaking(form, false);
        }
    }

    async function submit(form, work) {
        const btn = form.querySelector(".auth-btn");
        formMsg(form, "");
        btn.disabled = true;
        btn.classList.add("loading");
        try {
            await work();
        } catch (e) {
            formMsg(form, e.message);
            shake(form);
        } finally {
            btn.disabled = false;
            btn.classList.remove("loading");
        }
    }

    // ---------- Enter / leave the app
    function paintAccount() {
        const user = getUser();
        if (!user) return;
        $("acctName").textContent = user.name || "Account";
        $("acctEmail").textContent = user.email || "";
        $("acctAvatar").textContent = (user.name || user.email || "?").trim().charAt(0).toUpperCase();
    }

    function enterApp() {
        paintAccount();
        body.classList.add("authed");
        window.scrollTo(0, 0);
    }

    function leaveApp(message) {
        clearSession();
        body.classList.remove("authed");
        body.classList.remove("drawer-open");
        $("drawer").inert = true;
        $("resetAnalysis").click();
        window.scrollTo(0, 0);
        ["loginPassword", "signupPassword", "signupConfirm", "resetPassword", "resetConfirm"].forEach(id => { $(id).value = ""; });
        show("login", false);
        if (message && window.notify) notify(message);
    }

    // ---------- Log in
    $("loginForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const email = fieldVal("loginEmail").toLowerCase();
        const password = $("loginPassword").value;

        let bad = false;
        if (!emailOk(email)) { setErr($("loginEmail"), "Enter a valid email address."); bad = true; }
        if (!password) { setErr($("loginPassword"), "Enter your password."); bad = true; }
        if (bad) return shake(form);

        submit(form, async () => {
            const data = await api("/auth/login", { payload: { email, password }, form });
            saveSession(data, $("rememberMe").checked);
            $("loginPassword").value = "";
            enterApp();
        });
    });

    // ---------- Sign up
    $("signupForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const name = fieldVal("signupName");
        const email = fieldVal("signupEmail").toLowerCase();
        const password = $("signupPassword").value;

        let bad = false;
        if (name.length < 2) { setErr($("signupName"), "Enter your name."); bad = true; }
        if (!emailOk(email)) { setErr($("signupEmail"), "Enter a valid email address."); bad = true; }
        const problem = passwordProblem(password);
        if (problem) { setErr($("signupPassword"), problem); bad = true; }
        if (!problem && password !== $("signupConfirm").value) { setErr($("signupConfirm"), "Passwords don't match."); bad = true; }
        if (bad) return shake(form);

        submit(form, async () => {
            const data = await api("/auth/signup", { payload: { name, email, password }, form });
            saveSession(data, true);
            ["signupPassword", "signupConfirm"].forEach(id => { $(id).value = ""; });
            $("signupStrength").dataset.level = 0;
            enterApp();
            if (window.notify) notify("Account created. Welcome to ResumeIQ!");
        });
    });

    // ---------- Forgot password
    let resendTimer;
    function startResendCountdown(seconds = 60) {
        const btn = $("resendBtn");
        let left = seconds;
        clearInterval(resendTimer);
        btn.disabled = true;
        const tick = () => {
            btn.firstElementChild.textContent = left > 0 ? `Resend in ${left}s` : "Resend link";
            if (left <= 0) { btn.disabled = false; clearInterval(resendTimer); }
            left--;
        };
        tick();
        resendTimer = setInterval(tick, 1000);
    }

    async function requestLink(email, form) {
        await api("/auth/forgot-password", { payload: { email }, form });
    }

    $("forgotForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const email = fieldVal("forgotEmail").toLowerCase();

        if (!emailOk(email)) { setErr($("forgotEmail"), "Enter a valid email address."); return shake(form); }

        submit(form, async () => {
            await requestLink(email, form);
            $("sentEmail").textContent = email;
            show("sent", false);
            startResendCountdown();
        });
    });

    $("resendBtn").addEventListener("click", async () => {
        const email = $("sentEmail").textContent;
        const btn = $("resendBtn");
        const msg = $("sentMsg");
        btn.disabled = true;
        msg.className = "form-msg"; msg.textContent = "";
        try {
            await requestLink(email, null);
            msg.textContent = "Sent again. Check your inbox and spam folder.";
            msg.className = "form-msg ok";
            startResendCountdown();
        } catch (e) {
            msg.textContent = e.message;
            msg.className = "form-msg error";
            btn.disabled = false;
        }
    });

    // ---------- Reset password (arrives from the emailed link)
    const params = new URLSearchParams(location.search);
    const resetToken = params.get("reset_token");

    $("resetForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const password = $("resetPassword").value;

        let bad = false;
        const problem = passwordProblem(password);
        if (problem) { setErr($("resetPassword"), problem); bad = true; }
        if (!problem && password !== $("resetConfirm").value) { setErr($("resetConfirm"), "Passwords don't match."); bad = true; }
        if (bad) return shake(form);

        submit(form, async () => {
            await api("/auth/reset-password", { payload: { token: resetToken, password }, form });
            history.replaceState(null, "", location.pathname);
            ["resetPassword", "resetConfirm"].forEach(id => { $(id).value = ""; });
            show("done", false);
        });
    });

    // ---------- Log out (drawer) and cross-tab sync
    $("logoutBtn").addEventListener("click", () => leaveApp("You've been logged out."));
    window.addEventListener("storage", (e) => {
        if (e.key === TOKEN_KEY && !e.newValue && body.classList.contains("authed")) leaveApp();
    });

    // ---------- Theme button on the account screen reuses the main toggle
    $("authTheme").addEventListener("click", () => themeBtn.click());
    new MutationObserver(() => { $("authTheme").innerHTML = body.classList.contains("dark") ? "☀️" : "🌙"; })
        .observe(body, { attributes: true, attributeFilter: ["class"] });
    $("authTheme").innerHTML = body.classList.contains("dark") ? "☀️" : "🌙";

    // ---------- Rotating tips on the account screen
    const tips = [...document.querySelectorAll("#authTips .tip")];
    const dots = [...document.querySelectorAll("#tipDots i")];
    let tipIndex = 0;
    setInterval(() => {
        if (document.hidden) return;
        tipIndex = (tipIndex + 1) % tips.length;
        tips.forEach((t, i) => t.classList.toggle("active", i === tipIndex));
        dots.forEach((d, i) => d.classList.toggle("on", i === tipIndex));
    }, 3600);

    // ---------- Initial state
    if (resetToken) {
        // A reset link always wins: sign out of any old session and show the reset form.
        clearSession();
        body.classList.remove("authed");
        show("reset", false);
    } else if (getToken()) {
        paintAccount();
        body.classList.add("authed");
        // Quietly confirm the session. Only an explicit 401 logs the user out;
        // a sleeping or unreachable server must not.
        api("/auth/me", { method: "GET", token: getToken() }).catch((e) => {
            if (e.status === 401) leaveApp("Your session has expired. Please log in again.");
        });
    } else {
        body.classList.remove("authed");
        show("login", false);
    }
})();

renderModeSwitch();
switchHRMode();