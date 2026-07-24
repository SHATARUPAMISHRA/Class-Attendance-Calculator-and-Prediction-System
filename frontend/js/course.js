function getCourseIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id");
}

let currentCourseId = null;
let currentStats = null;

async function loadCourseDetail() {
    currentCourseId = getCourseIdFromUrl();

    if (!currentCourseId) {
        document.getElementById("course-header").innerHTML = "<p>No course selected.</p>";
        return;
    }

    currentStats = await getCourseStats(currentCourseId);
    renderCourseHeader(currentStats);
    renderWarningBanner(currentStats);
    updateWhatIf();

    document.getElementById("attendance-date").valueAsDate = new Date();
}

function renderCourseHeader(stats) {
    const header = document.getElementById("course-header");
    header.innerHTML = `
        <div class="header-info">
            <div class="card-top">
                <div class="icon-badge ${stats.status}">${statusIcons[stats.status]}</div>
                <span class="status-pill ${stats.status}">${stats.status.replace('_', ' ')}</span>
            </div>
            <h1>${stats.course_name}</h1>
            <p class="course-meta" style="text-align:left;">
                ${stats.attended_classes} / ${stats.total_classes} classes attended &middot;
                Target: ${stats.target_percentage}%
            </p>
            <p class="course-meta" style="text-align:left;">Can miss: ${stats.can_miss} more</p>
        </div>
        ${buildRing(stats.current_percentage, stats.status, 130, 10, "1.8rem").replace('<div class="ring-label"', `<div class="ring-label" data-value="${stats.current_percentage}"`)}
    `;
    animateRingsAndCounters(header);
}

function renderWarningBanner(stats) {
    const banner = document.getElementById("warning-banner");

    if (stats.status === "below_target") {
        banner.className = "warning-banner danger";
        banner.textContent = `⚠️ You're below your ${stats.target_percentage}% target. Attend your next ${stats.must_attend} class${stats.must_attend === 1 ? '' : 'es'} in a row to recover.`;
    } else if (stats.status === "at_risk") {
        banner.className = "warning-banner caution";
        banner.textContent = `⚠️ You're at ${stats.current_percentage}%. One more miss will drop you below your ${stats.target_percentage}% target.`;
    } else {
        banner.className = "warning-banner hidden";
        banner.textContent = "";
    }
}

function updateWhatIf() {
    if (!currentStats) return;

    const extraMisses = parseInt(document.getElementById("whatif-misses").value) || 0;
    const newTotal = currentStats.total_classes + extraMisses;
    const newPercentage = newTotal === 0
        ? 0
        : ((currentStats.attended_classes / newTotal) * 100).toFixed(2);

    const resultDiv = document.getElementById("whatif-result");
    resultDiv.textContent = `${newPercentage}%`;
    resultDiv.style.color = newPercentage >= currentStats.target_percentage ? "#34c759" : "#ff3b30";
}

document.getElementById("whatif-misses").addEventListener("input", updateWhatIf);

document.getElementById("log-attendance-form").addEventListener("submit", async (event) => {
    event.preventDefault();

    const date = document.getElementById("attendance-date").value;
    const status = document.getElementById("attendance-status").value;

    await logAttendance(currentCourseId, { class_date: date, status: status });

    loadCourseDetail();
});

loadCourseDetail();
document.getElementById("delete-course-btn").addEventListener("click", async () => {
    const confirmed = confirm("Are you sure you want to delete this course? This will also delete all its attendance history.");
    if (!confirmed) return;

    await deleteCourse(currentCourseId);
    window.location.href = "index.html";
});
const presentBtn = document.getElementById("status-present");
const absentBtn = document.getElementById("status-absent");
const statusInput = document.getElementById("attendance-status");

presentBtn.addEventListener("click", () => {
    statusInput.value = "present";
    presentBtn.classList.add("active");
    absentBtn.classList.remove("active");
});

absentBtn.addEventListener("click", () => {
    statusInput.value = "absent";
    absentBtn.classList.add("active");
    presentBtn.classList.remove("active");
});
