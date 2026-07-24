const BASE_URL = "http://127.0.0.1:8000";

async function getCourses(userId) {
    const response = await fetch(`${BASE_URL}/courses?user_id=${userId}`);
    return response.json();
}

async function getCourseStats(courseId) {
    const response = await fetch(`${BASE_URL}/courses/${courseId}/stats`);
    return response.json();
}

async function createCourse(courseData) {
    const response = await fetch(`${BASE_URL}/courses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(courseData)
    });
    return response.json();
}

async function logAttendance(courseId, attendanceData) {
    const response = await fetch(`${BASE_URL}/courses/${courseId}/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(attendanceData)
    });
    return response.json();
}

async function deleteCourse(courseId) {
    const response = await fetch(`${BASE_URL}/courses/${courseId}`, {
        method: "DELETE"
    });
    return response.json();
}

async function getAttendanceCalendar(userId) {
    const response = await fetch(`${BASE_URL}/users/${userId}/attendance-calendar`);
    return response.json();
}

const statusIcons = {
    safe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    at_risk: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    below_target: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
};

function buildRing(percentage, status, size = 72, stroke = 7, fontSize = "1.05rem") {
    const radius = (size / 2) - (stroke / 2);
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.max(0, Math.min(100, percentage));
    const offset = circumference - (clamped / 100) * circumference;
    return `
        <div class="ring-wrap ${status}" style="width:${size}px; height:${size}px;">
            <svg class="ring-svg" width="${size}" height="${size}">
                <circle class="ring-track" cx="${size/2}" cy="${size/2}" r="${radius}" stroke-width="${stroke}"></circle>
                <circle class="ring-progress ${status}" cx="${size/2}" cy="${size/2}" r="${radius}" stroke-width="${stroke}"
                    stroke-dasharray="${circumference}" stroke-dashoffset="${circumference}" data-target-offset="${offset}"></circle>
            </svg>
            <div class="ring-label" style="font-size:${fontSize};">0%</div>
        </div>
    `;
}

function animateRingsAndCounters(container) {
    container.querySelectorAll(".ring-progress").forEach(circle => {
        const target = circle.getAttribute("data-target-offset");
        requestAnimationFrame(() => { circle.style.strokeDashoffset = target; });
    });
    container.querySelectorAll(".ring-label[data-value]").forEach(label => {
        animateCounter(label, parseFloat(label.getAttribute("data-value")));
    });
}

function animateCounter(el, target, suffix = "%", duration = 700) {
    const start = 0;
    const startTime = performance.now();
    function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const value = Math.round(start + (target - start) * progress);
        el.textContent = `${value}${suffix}`;
        if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function attachRipple(button) {
    button.addEventListener("click", function (e) {
        const rect = button.getBoundingClientRect();
        const ripple = document.createElement("span");
        const size = Math.max(rect.width, rect.height);
        ripple.className = "ripple";
        ripple.style.width = ripple.style.height = `${size}px`;
        ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
        ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
        button.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
    });
}

function initTheme() {
    const toggle = document.getElementById("theme-toggle");
    if (!toggle) return;
    toggle.addEventListener("click", () => {
        const isLight = document.documentElement.getAttribute("data-theme") === "light";
        document.documentElement.setAttribute("data-theme", isLight ? "dark" : "light");
    });
}

function initSidebar() {
    const sidebar = document.getElementById("sidebar");
    const toggle = document.getElementById("sidebar-toggle");
    if (!sidebar || !toggle) return;
    toggle.addEventListener("click", () => sidebar.classList.toggle("collapsed"));
}

function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
}

function injectBlobs() {
    const blobWrap = document.createElement("div");
    blobWrap.innerHTML = `<div class="blob blob1"></div><div class="blob blob2"></div><div class="blob blob3"></div>`;
    document.body.prepend(...blobWrap.childNodes);

    for (let i = 0; i < 18; i++) {
        const p = document.createElement("div");
        p.className = "particle";
        p.style.left = `${Math.random() * 100}vw`;
        p.style.top = `${Math.random() * 100}vh`;
        p.style.animationDelay = `${Math.random() * 6}s`;
        document.body.appendChild(p);
    }
}

let calendarViewDate = new Date();
let attendanceByDate = {};

function renderCalendar() {
    const grid = document.getElementById("calendar-grid");
    if (!grid) return;
    const monthLabel = document.getElementById("calendar-month-label");
    const todayLabel = document.getElementById("calendar-today-label");

    const today = new Date();
    todayLabel.textContent = today.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    const year = calendarViewDate.getFullYear();
    const month = calendarViewDate.getMonth();
    monthLabel.textContent = calendarViewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    grid.innerHTML = "";
    ["S","M","T","W","T","F","S"].forEach(d => {
        const label = document.createElement("div");
        label.className = "cal-daylabel";
        label.textContent = d;
        grid.appendChild(label);
    });

    for (let i = startOffset - 1; i >= 0; i--) {
        grid.appendChild(makeCell(daysInPrevMonth - i, true, null));
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        const isToday = dateStr === today.toISOString().split('T')[0];
        grid.appendChild(makeCell(d, false, attendanceByDate[dateStr], isToday));
    }

    const remaining = (7 - (grid.children.length - 7) % 7) % 7;
    for (let d = 1; d <= remaining; d++) {
        grid.appendChild(makeCell(d, true, null));
    }
}

function makeCell(day, isOtherMonth, status, isToday = false) {
    const cell = document.createElement("div");
    cell.className = `cal-cell${isOtherMonth ? " other-month" : ""}${isToday ? " today" : ""}`;
    cell.textContent = day;
    if (status) {
        const dot = document.createElement("span");
        dot.className = `cal-dot ${status}`;
        cell.appendChild(dot);
    }
    return cell;
}

async function initCalendar(userId) {
    const logs = await getAttendanceCalendar(userId);
    attendanceByDate = {};
    logs.forEach(log => { attendanceByDate[log.date] = log.status; });

    renderCalendar();

    document.getElementById("cal-prev").addEventListener("click", () => {
        calendarViewDate.setMonth(calendarViewDate.getMonth() - 1);
        renderCalendar();
    });
    document.getElementById("cal-next").addEventListener("click", () => {
        calendarViewDate.setMonth(calendarViewDate.getMonth() + 1);
        renderCalendar();
    });
}

document.addEventListener("DOMContentLoaded", () => {
    injectBlobs();
    initTheme();
    initSidebar();
    document.querySelectorAll(".btn-primary, .btn-danger").forEach(attachRipple);
});
