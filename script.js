
"use strict";

const STORAGE_KEY = "examly_data_v3";

const CBSE_PRESET = [
  ["Physics", "042", "2027-02-16"],
  ["Physical Education", "048", "2027-02-18"],
  ["Accountancy", "055", "2027-02-23"],
  ["Geography", "029", "2027-02-25"],
  ["Chemistry", "043", "2027-02-27"],
  ["Psychology", "037", "2027-03-02"],
  ["English Core", "301", "2027-03-05"],
  ["Mathematics", "041", "2027-03-09"],
  ["Hindi Core", "302", "2027-03-13"],
  ["Economics", "030", "2027-03-16"],
  ["Political Science", "028", "2027-03-19"],
  ["Biology", "044", "2027-03-25"],
  ["History", "027", "2027-03-27"],
  ["Sociology", "039", "2027-03-30"],
  ["Computer Science", "083", "2027-03-31"],
  ["Business Studies", "054", "2027-04-01"]
];

const emptyData = {
  exams: [],
  topics: [],
  events: []
};

let data;

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  data = saved ? JSON.parse(saved) : structuredClone(emptyData);

  if (
    !Array.isArray(data.exams) ||
    !Array.isArray(data.topics) ||
    !Array.isArray(data.events)
  ) {
    data = structuredClone(emptyData);
  }
} catch {
  data = structuredClone(emptyData);
}

// HELPERS

function $(id) {
  return document.getElementById(id);
}

function uid() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now() + Math.random().toString(36);
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    alert("Could not save data. Check browser storage settings.");
  }
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function localDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDate(value) {
  if (!value) return "No date";

  const [y, m, d] = value.split("-").map(Number);

  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function examDateTime(exam) {
  return new Date(`${exam.date}T${exam.time || "10:30"}:00`);
}

function getFutureExams() {
  return data.exams
    .filter(e => examDateTime(e) > new Date())
    .sort((a, b) => examDateTime(a) - examDateTime(b));
}

function getSubjects() {
  return [...new Set([
    ...data.exams.map(e => e.subject),
    ...data.topics.map(t => t.subject)
  ])].filter(Boolean).sort();
}

function getTopics(subject) {
  return data.topics.filter(t => t.subject === subject);
}

function percentage(subject) {
  const tasks = getTopics(subject);

  if (!tasks.length) return 0;

  return Math.round(
    tasks.filter(t => t.done).length / tasks.length * 100
  );
}

function overallPercentage() {
  if (!data.topics.length) return 0;

  return Math.round(
    data.topics.filter(t => t.done).length /
    data.topics.length * 100
  );
}

// SIDEBAR NAVIGATION

function navigate(page) {
  if (!$(page)) return;

  document.querySelectorAll(".page").forEach(p => {
    p.classList.toggle("active", p.id === page);
  });

  document.querySelectorAll("[data-page]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === page);
  });

  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("click", event => {
  const nav = event.target.closest("[data-page]");

  if (nav) {
    navigate(nav.dataset.page);
    return;
  }

  const action = event.target.closest("[data-action]");

  if (action) {
    handleAction(action.dataset.action, action.dataset.id);
  }
});

// EXAM FORM

$("examForm").addEventListener("submit", event => {
  event.preventDefault();

  const subject = $("examSubject").value.trim();
  const code = $("examCode").value.trim();
  const date = $("examDate").value;
  const time = $("examTime").value;

  if (!subject || !date || !time) return;

  data.exams.push({
    id: uid(),
    subject,
    code,
    date,
    time
  });

  save();
  event.target.reset();
  $("examTime").value = "10:30";

  render();
});

// STUDY TOPIC FORM

$("topicForm").addEventListener("submit", event => {
  event.preventDefault();

  const subject = $("topicSubject").value;
  const name = $("topicName").value.trim();

  if (!subject || !name) {
    alert("Add an examination before creating a study topic.");
    return;
  }

  data.topics.push({
    id: uid(),
    subject,
    name,
    date: $("targetDate").value,
    done: false
  });

  save();
  event.target.reset();
  render();
});

// IMPORTANT DATES FORM

$("eventForm").addEventListener("submit", event => {
  event.preventDefault();

  data.events.push({
    id: uid(),
    name: $("eventName").value.trim(),
    type: $("eventType").value,
    date: $("eventDate").value
  });

  save();
  event.target.reset();
  render();
});

// BUTTON ACTIONS

function handleAction(action, id) {
  if (action === "delete-exam") {
    if (!confirm("Delete this examination?")) return;

    data.exams = data.exams.filter(e => e.id !== id);
  }

  if (action === "edit-exam") {
    const exam = data.exams.find(e => e.id === id);
    if (!exam) return;

    const subject = prompt("Subject:", exam.subject);
    if (subject === null) return;

    const date = prompt("Date (YYYY-MM-DD):", exam.date);
    if (date === null) return;

    const time = prompt("Time (HH:MM):", exam.time);
    if (time === null) return;

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !/^\d{2}:\d{2}$/.test(time)
    ) {
      alert("Invalid date or time.");
      return;
    }

    exam.subject = subject.trim();
    exam.date = date;
    exam.time = time;
  }

  if (action === "delete-topic") {
    if (!confirm("Delete this chapter?")) return;

    data.topics = data.topics.filter(t => t.id !== id);
  }

  if (action === "delete-event") {
    if (!confirm("Delete this event?")) return;

    data.events = data.events.filter(e => e.id !== id);
  }

  if (action === "toggle-topic") {
    const topic = data.topics.find(t => t.id === id);
    if (topic) topic.done = !topic.done;
  }

  save();
  render();
}

// TOPIC CHECKBOXES

document.addEventListener("change", event => {
  if (event.target.matches("[data-topic-check]")) {
    const id = event.target.dataset.topicCheck;
    const topic = data.topics.find(t => t.id === id);

    if (topic) {
      topic.done = event.target.checked;
      save();
      render();
    }
  }
});

// CBSE PRESET

$("importPreset").addEventListener("click", () => {
  if (!confirm(
    "Import sample CBSE Class 12 dates? These are illustrative, not officially verified."
  )) return;

  let added = 0;

  CBSE_PRESET.forEach(([subject, code, date]) => {
    const existing = data.exams.find(e =>
      e.subject.toLowerCase() === subject.toLowerCase()
    );

    if (existing) {
      existing.date = date;
      existing.time = "10:30";
      existing.code = code;
    } else {
      data.exams.push({
        id: uid(),
        subject,
        code,
        date,
        time: "10:30"
      });

      added++;
    }
  });

  save();
  render();

  alert(`${added} examinations imported.`);
});

// HEADER

function renderHeader() {
  const hour = new Date().getHours();

  $("greeting").textContent =
    (hour < 12 ? "Good morning" :
    hour < 17 ? "Good afternoon" :
    "Good evening") + ", Student! 👋";

  $("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
}

// STATISTICS

function renderStats() {
  $("examCount").textContent = getFutureExams().length;
  $("overallPercent").textContent = overallPercentage() + "%";

  $("remainingCount").textContent =
    data.topics.filter(t => !t.done).length;

  $("subjectCount").textContent = getSubjects().length;
}

// LIVE COUNTDOWN

function renderCountdown() {
  const next = getFutureExams()[0];

  if (!next) {
    $("nextName").textContent = "No upcoming examination";
    $("nextDate").textContent = "Add an exam to start your countdown.";

    ["days", "hours", "minutes"].forEach(id => {
      $(id).textContent = "--";
    });

    return;
  }

  $("nextName").textContent = next.subject;

  $("nextDate").textContent =
    formatDate(next.date) + " · " + next.time + " IST";

  const ms = Math.max(0, examDateTime(next) - new Date());

  $("days").textContent = Math.floor(ms / 86400000);

  $("hours").textContent = String(
    Math.floor(ms % 86400000 / 3600000)
  ).padStart(2, "0");

  $("minutes").textContent = String(
    Math.floor(ms % 3600000 / 60000)
  ).padStart(2, "0");
}

// EXAM LIST

function renderExams() {
  const exams = [...data.exams].sort(
    (a, b) => examDateTime(a) - examDateTime(b)
  );

  $("examList").innerHTML = exams.length
    ? exams.map(e => `
      <div class="item">
        <div class="item-info">
          <strong>${escapeHTML(e.subject)}</strong>
          <small>
            ${escapeHTML(e.code || "Subject")}
            · ${formatDate(e.date)}
            · ${escapeHTML(e.time)} IST
          </small>
        </div>

        <div class="actions">
          <button class="btn small secondary"
            data-action="edit-exam"
            data-id="${e.id}">Edit</button>

          <button class="btn small danger"
            data-action="delete-exam"
            data-id="${e.id}">Delete</button>
        </div>
      </div>
    `).join("")
    : `<div class="empty">No examinations added yet.</div>`;
}

// STUDY PLANNER

function renderTopics() {
  const subjects = getSubjects();

  $("topicSubject").innerHTML = subjects.map(s => `
    <option value="${escapeHTML(s)}">${escapeHTML(s)}</option>
  `).join("");

  $("topicList").innerHTML = subjects.length
    ? subjects.map(s => {
      const tasks = getTopics(s);
      const pct = percentage(s);

      return `
        <div class="card">
          <div class="subject-top">
            <strong>${escapeHTML(s)}</strong>
            <strong>${pct}%</strong>
          </div>

          <div class="bar">
            <div style="width:${pct}%"></div>
          </div>

          ${tasks.map(t => `
            <div class="task">
              <input type="checkbox"
                data-topic-check="${t.id}"
                ${t.done ? "checked" : ""}>

              <div class="task-info ${t.done ? "done-text" : ""}">
                ${escapeHTML(t.name)}
                <small>Target: ${formatDate(t.date)}</small>
              </div>

              <button class="btn small danger"
                data-action="delete-topic"
                data-id="${t.id}">×</button>
            </div>
          `).join("")}
        </div>
      `;
    }).join("")
    : `<div class="card empty">Add an examination to begin your preparation planner.</div>`;
}

// IMPORTANT DATES

function renderEvents() {
  const events = [...data.events].sort(
    (a, b) => a.date.localeCompare(b.date)
  );

  $("eventList").innerHTML = events.length
    ? events.map(e => `
      <div class="item">
        <div class="item-info">
          <strong>${escapeHTML(e.name)}</strong>
          <small>
            ${escapeHTML(e.type)} · ${formatDate(e.date)}
          </small>
        </div>

        <button class="btn small danger"
          data-action="delete-event"
          data-id="${e.id}">Delete</button>
      </div>
    `).join("")
    : `<div class="empty">No important dates added yet.</div>`;
}

// TODAY'S AUTOMATIC STUDY PLAN

function renderStudyPlan() {
  const future = getFutureExams();

  const pending = data.topics
    .filter(t => !t.done)
    .map(t => {
      const exam = future.find(e => e.subject === t.subject);

      const days = exam
        ? Math.ceil(
            (examDateTime(exam) - new Date()) / 86400000
          )
        : 9999;

      return { ...t, days };
    })
    .sort((a, b) => a.days - b.days);

  const selected = pending.slice(0, 5);

  $("todayTasks").innerHTML = selected.length
    ? selected.map(t => `
      <div class="task">
        <input type="checkbox"
          data-topic-check="${t.id}">

        <div class="task-info">
          ${escapeHTML(t.name)}
          <small>
            ${escapeHTML(t.subject)} ·
            ${t.days === 9999
              ? "No exam date"
              : t.days + " days until exam"}
          </small>
        </div>

        <span class="tag ${t.days <= 7 ? "red" : ""}">
          ${t.days <= 7 ? "Urgent" : "Priority"}
        </span>
      </div>
    `).join("")
    : `<div class="empty">🎉 All tracked topics completed!</div>`;

  $("homeSubjects").innerHTML = getSubjects().map(s => `
    <div class="subject-progress">
      <div class="subject-top">
        <strong>${escapeHTML(s)}</strong>
        <span>${percentage(s)}%</span>
      </div>

      <div class="bar">
        <div style="width:${percentage(s)}%"></div>
      </div>
    </div>
  `).join("") || `<div class="empty">Add subjects to see progress.</div>`;
}

// WARNINGS

function getWarnings() {
  const warnings = [];
  const future = getFutureExams();

  for (let i = 0; i < future.length - 1; i++) {
    const gap = Math.ceil(
      (examDateTime(future[i + 1]) -
      examDateTime(future[i])) / 86400000
    );

    if (gap <= 2) {
      warnings.push(
        `${future[i].subject} and ${future[i + 1].subject} are only ${gap} day(s) apart.`
      );
    }
  }

  data.topics.forEach(t => {
    if (!t.done && t.date && t.date < localDate(new Date())) {
      warnings.push(
        `${t.subject}: "${t.name}" is past its target date.`
      );
    }
  });

  return warnings;
}

function renderWarnings() {
  const warnings = getWarnings();

  const html = warnings.length
    ? warnings.map(w => `
        <div class="warning">⚠ ${escapeHTML(w)}</div>
      `).join("")
    : `<div class="tag green">✓ No preparation warnings currently</div>`;

  $("warnings").innerHTML = html;
  $("dashboardWarnings").innerHTML = html;
}

// PROGRESS DASHBOARD

function renderProgress() {
  const p = overallPercentage();

  $("dashboardPercent").textContent = p + "%";
  $("dashboardBar").style.width = p + "%";

  const completed = data.topics.filter(t => t.done).length;

  $("dashboardInfo").textContent =
    `${completed} of ${data.topics.length} chapters completed.`;

  $("readiness").innerHTML = getSubjects().map(s => `
    <div class="subject-progress">
      <div class="subject-top">
        <strong>${escapeHTML(s)}</strong>
        <span>${percentage(s)}% ready</span>
      </div>

      <div class="bar">
        <div style="width:${percentage(s)}%"></div>
      </div>
    </div>
  `).join("") || `<div class="empty">No subjects available yet.</div>`;
}

// DOWNLOAD HELPER

function download(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// CALENDAR EXPORT

function icsEscape(value) {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

$("exportCalendar").addEventListener("click", () => {
  const events = [
    ...data.exams.map(e => ({
      name: e.subject + " Examination",
      date: e.date,
      time: e.time || "10:30"
    })),

    ...data.events.map(e => ({
      name: e.name,
      date: e.date,
      time: "09:00"
    }))
  ];

  let ics =
    "BEGIN:VCALENDAR\r\n" +
    "VERSION:2.0\r\n" +
    "PRODID:-//Examly//EN\r\n";

  events.forEach((e, i) => {
    const date = e.date.replaceAll("-", "");
    const time = e.time.replace(":", "") + "00";

    ics +=
      "BEGIN:VEVENT\r\n" +
      `UID:examly-${i}-${date}@examly\r\n` +
      `DTSTART;TZID=Asia/Kolkata:${date}T${time}\r\n` +
      `SUMMARY:${icsEscape(e.name)}\r\n` +
      "END:VEVENT\r\n";
  });

  ics += "END:VCALENDAR\r\n";

  download(
    ics,
    "examly-calendar.ics",
    "text/calendar"
  );
});

// BACKUP EXPORT

$("backupBtn").addEventListener("click", () => {
  download(
    JSON.stringify(data, null, 2),
    "examly-backup.json",
    "application/json"
  );
});

// BACKUP RESTORE

$("restoreBtn").addEventListener("click", () => {
  $("restoreFile").click();
});

$("restoreFile").addEventListener("change", event => {
  const file = event.target.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);

      if (
        !Array.isArray(imported.exams) ||
        !Array.isArray(imported.topics) ||
        !Array.isArray(imported.events)
      ) {
        throw new Error("Invalid backup");
      }

      data = imported;
      save();
      render();

      alert("Backup restored successfully!");
    } catch {
      alert("Invalid backup file.");
    }
  };

  reader.readAsText(file);
  event.target.value = "";
});

// RENDER EVERYTHING

function render() {
  renderHeader();
  renderStats();
  renderCountdown();
  renderExams();
  renderTopics();
  renderEvents();
  renderStudyPlan();
  renderProgress();
  renderWarnings();
}

// INITIALIZE WEBSITE

render();

setInterval(() => {
  renderCountdown();
}, 1000);
