const loggedInUserId = localStorage.getItem("attendance_user_id");
const loggedInUserName = localStorage.getItem("attendance_user_name");
if (!loggedInUserId) {
    window.location.href = "login.html";
}

let allCourses = [];

document.getElementById("greeting").textContent = `${getGreeting()}, ${loggedInUserName} — ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`;
document.getElementById("sidebar-username").textContent = loggedInUserName;
document.getElementById("sidebar-avatar").textContent = loggedInUserName ? loggedInUserName[0].toUpperCase() : "?";

async function loadDashboard() {
    const courses = await getCourses(loggedInUserId);
    allCourses = await Promise.all(
        courses.map(async (course) => await getCourseStats(course.course_id))
    );
renderStats(allCourses);
    renderCourses(allCourses);
    renderSummary(allCourses);
}
function renderWeeklyChart(logs) {
    const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const counts = [0, 0, 0, 0, 0, 0, 0];

    logs.forEach(log => {
        const day = new Date(log.date + "T00:00:00").getDay();
        counts[day]++;
    });

    const maxCount = Math.max(1, ...counts);
    const chart = document.getElementById("weekly-chart");
    chart.innerHTML = "";

    // Show Mon–Sat to match the reference layout
    [1, 2, 3, 4, 5, 6].forEach(dayIndex => {
        const heightPct = (counts[dayIndex] / maxCount) * 100;
        const col = document.createElement("div");
        col.className = "weekly-bar-col";
        col.innerHTML = `
            <div class="weekly-bar" style="height: 0%;" data-target-height="${heightPct}%"></div>
            <span class="weekly-bar-label">${dayLabels[dayIndex]}</span>
        `;
        chart.appendChild(col);
    });

    requestAnimationFrame(() => {
        chart.querySelectorAll(".weekly-bar").forEach(bar => {
            bar.style.height = bar.getAttribute("data-target-height");
        });
    });
}
function renderSummary(courses) {
    const totalAttended = courses.reduce((sum, c) => sum + c.attended_classes, 0);
    const totalClasses = courses.reduce((sum, c) => sum + c.total_classes, 0);
    const totalAbsent = totalClasses - totalAttended;

    const presentPct = totalClasses === 0 ? 0 : (totalAttended / totalClasses) * 100;
    const absentPct = 100 - presentPct;

    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (presentPct / 100) * circumference;

    const donut = document.getElementById("donut-present");
    donut.setAttribute("stroke-dasharray", circumference);
    donut.setAttribute("stroke-dashoffset", circumference);
    requestAnimationFrame(() => { donut.style.strokeDashoffset = offset; });

    document.getElementById("donut-present-label").textContent = `${totalAttended} (${Math.round(presentPct)}%)`;
    document.getElementById("donut-absent-label").textContent = `${totalAbsent} (${Math.round(absentPct)}%)`;

    const subjectList = document.getElementById("subject-comparison");
    subjectList.innerHTML = "";
    courses.forEach(c => {
        const row = document.createElement("div");
        row.className = "subject-row";
        row.innerHTML = `
            <span>${c.course_name}</span>
            <div class="subject-bar-track">
                <div class="subject-bar-fill ${c.status}" style="width: ${Math.min(100, c.current_percentage)}%"></div>
            </div>
            <span>${Math.round(c.current_percentage)}%</span>
        `;
        subjectList.appendChild(row);
    });
}

function renderStats(courses) {
    const total = courses.length;
    const overall = total === 0 ? 0 : (courses.reduce((sum, c) => sum + c.current_percentage, 0) / total);
    const safeToMiss = courses.reduce((sum, c) => sum + c.can_miss, 0);
    const critical = courses.filter(c => c.status !== "safe").length;

    animateCounter(document.getElementById("stat-overall"), Math.round(overall), "%");
    animateCounter(document.getElementById("stat-total"), total, "");
    animateCounter(document.getElementById("stat-safe"), safeToMiss, "");
    animateCounter(document.getElementById("stat-critical"), critical, "");
}

function renderCourses(courses) {
    const grid = document.getElementById("course-grid");
    grid.innerHTML = "";

    if (courses.length === 0) {
        grid.innerHTML = `<p>No courses yet — add your first one!</p>`;
        return;
    }

    courses.forEach(course => {
        const card = document.createElement("div");
        card.className = `course-card`;
        card.dataset.name = course.course_name.toLowerCase();

        const absent = course.total_classes - course.attended_classes;

        card.innerHTML = `
            <div class="card-top">
                <div class="icon-badge ${course.status}">${statusIcons[course.status]}</div>
                <span class="status-pill ${course.status}">${course.status.replace('_', ' ')}</span>
            </div>
            <h3>${course.course_name}</h3>
            ${buildRing(course.current_percentage, course.status).replace('0%', '').replace('<div class="ring-label"', `<div class="ring-label" data-value="${course.current_percentage}"`)}
            <div class="pa-row">
                <span class="pa-present">Present<b>${course.attended_classes}</b></span>
                <span class="pa-absent">Absent<b>${absent}</b></span>
                <span>Can Miss<b>${course.can_miss}</b></span>
            </div>
            <div class="course-meta">Target: ${course.target_percentage}%</div>
            <button class="view-details-btn">View Details</button>
        `;

        card.querySelector(".view-details-btn").addEventListener("click", () => {
            window.location.href = `course.html?id=${course.course_id}`;
        });

        grid.appendChild(card);
    });

    animateRingsAndCounters(grid);
}

document.getElementById("search-input").addEventListener("input", (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = allCourses.filter(c => c.course_name.toLowerCase().includes(term));
    renderCourses(filtered);
});

const modal = document.getElementById("add-course-modal");
const addCourseBtn = document.getElementById("add-course-btn");
const cancelBtn = document.getElementById("cancel-btn");
const addCourseForm = document.getElementById("add-course-form");

addCourseBtn.addEventListener("click", () => modal.classList.remove("hidden"));
cancelBtn.addEventListener("click", () => { modal.classList.add("hidden"); addCourseForm.reset(); });

addCourseForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const courseName = document.getElementById("course-name").value;
    const targetPercentage = document.getElementById("target-percentage").value;

    await createCourse({
        user_id: parseInt(loggedInUserId),
        course_name: courseName,
        target_percentage: parseFloat(targetPercentage)
    });

    modal.classList.add("hidden");
    addCourseForm.reset();
    loadDashboard();
});

document.getElementById("logout-btn").addEventListener("click", () => {
    localStorage.removeItem("attendance_user_id");
    localStorage.removeItem("attendance_user_name");
    window.location.href = "login.html";
});
document.getElementById("settings-nav-item").addEventListener("click", () => {
    document.getElementById("settings-panel").classList.toggle("hidden");
});
loadDashboard();
initCalendar(loggedInUserId).then(() => {
    renderWeeklyChart(Object.entries(attendanceByDate).map(([date, status]) => ({ date, status })));
});
