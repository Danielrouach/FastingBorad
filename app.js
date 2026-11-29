"use strict";

const hour = 3_600_000;
const storageKey = "personal-fasting-board.v1";
const form = document.getElementById("fast-form");
const startedInput = document.getElementById("started");
const goalInput = document.getElementById("goal");
const warning = document.getElementById("form-warning");
const storageNote = document.getElementById("storage-note");
const elapsedDisplay = document.getElementById("elapsed");
const remainingDisplay = document.getElementById("remaining");
const endDisplay = document.getElementById("ends-at");
const statusDisplay = document.getElementById("clock-status");
const progress = document.getElementById("progress");
const saveButton = document.getElementById("save-button");
const stopButton = document.getElementById("stop-button");
const clearButton = document.getElementById("clear-button");
const milestones = [...document.querySelectorAll(".milestone[data-from]")];
const sources = document.getElementById("sources");
const dateFormat = new Intl.DateTimeFormat("he-IL", {
  dateStyle: "short",
  timeStyle: "short",
  hourCycle: "h23",
});
let fast = readFast();
let tick;

function validGoal(hours) {
  return Number.isFinite(hours) && hours >= 0.25 && hours <= 720 && hours * 4 % 1 === 0;
}

function readFast() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Number.isFinite(saved.started) && Math.abs(saved.started) < 8.63e15 &&
        validGoal(saved.hours) && (saved.stopped === null ||
        (Number.isFinite(saved.stopped) && saved.stopped >= saved.started))) {
      return saved;
    }
  } catch {
    storageNote.textContent = "לא ניתן לקרוא את המעקב השמור בדפדפן.";
  }
  return null;
}

function saveFast() {
  try {
    if (fast) {
      localStorage.setItem(storageKey, JSON.stringify(fast));
    } else {
      localStorage.removeItem(storageKey);
    }
  } catch {
    storageNote.textContent = "הדפדפן לא שמר את המעקב. הנתונים עלולים להיעלם בסגירת הדף.";
  }
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function dateInputValue(date) {
  return [String(date.getFullYear()).padStart(4, "0"), pad(date.getMonth() + 1), pad(date.getDate())].join("-") +
    "T" + [pad(date.getHours()), pad(date.getMinutes())].join(":");
}

function formatDuration(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(pad).join(":");
}

function display(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function renderClock() {
  const now = Date.now();
  const duration = fast ? fast.hours * hour : 0;
  const elapsed = fast ? Math.max(0, (fast.stopped ?? now) - fast.started) : 0;
  const reachedGoal = Boolean(fast && elapsed >= duration);
  const waiting = Boolean(fast && fast.started > now && fast.stopped === null);

  let status = "ממתין להתחלה";
  if (fast && fast.stopped !== null) {
    status = reachedGoal ? "הצום הסתיים · היעד הושג" : "הצום הסתיים";
  } else if (waiting) {
    status = "הצום מתוזמן";
  } else if (reachedGoal) {
    status = "היעד הושג";
  } else if (fast) {
    status = "הצום במעקב";
  }

  display(statusDisplay, status);
  display(elapsedDisplay, formatDuration(Math.floor(elapsed / 1000)));
  display(remainingDisplay, fast && (fast.stopped === null || reachedGoal)
    ? formatDuration(Math.ceil(Math.max(0, fast.started + duration - (fast.stopped ?? now)) / 1000)) : "—");
  display(endDisplay, fast ? dateFormat.format(fast.started + duration) : "—");
  progress.value = duration ? Math.min(100, elapsed / duration * 100) : 0;
  stopButton.hidden = !fast || fast.stopped !== null;
  display(stopButton, waiting ? "ביטול צום מתוזמן" : "סיום צום");
  clearButton.hidden = !fast || fast.stopped === null;
  saveButton.disabled = Boolean(fast && fast.stopped !== null);
  display(saveButton, fast && fast.stopped === null ? "עדכון מעקב" : "התחלת מעקב");

  const elapsedHours = elapsed / hour;
  for (const milestone of milestones) {
    milestone.toggleAttribute("data-current", Boolean(fast && !waiting && fast.stopped === null &&
      elapsedHours >= Number(milestone.dataset.from) && elapsedHours < Number(milestone.dataset.until)));
  }
}

function restartClock() {
  clearInterval(tick);
  renderClock();
  if (fast && fast.stopped === null) tick = setInterval(renderClock, 250);
}

function resetForm() {
  startedInput.value = dateInputValue(new Date());
  goalInput.value = "";
  startedInput.disabled = false;
  goalInput.disabled = false;
  warning.hidden = true;
}

goalInput.addEventListener("input", () => {
  warning.hidden = !(goalInput.valueAsNumber >= 24);
});

startedInput.addEventListener("input", () => startedInput.setCustomValidity(""));

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const started = new Date(startedInput.value);
  const hours = goalInput.valueAsNumber;
  if (!Number.isFinite(started.getTime()) || startedInput.value !== dateInputValue(started)) {
    startedInput.setCustomValidity("בחר תאריך ושעה תקינים לפי שעון המכשיר.");
    startedInput.reportValidity();
    return;
  }
  if (!validGoal(hours)) return;
  fast = { started: started.getTime(), hours, stopped: null };
  saveFast();
  restartClock();
});

stopButton.addEventListener("click", () => {
  if (!fast || fast.stopped !== null) return;
  const now = Date.now();
  if (fast.started > now) {
    fast = null;
    resetForm();
  } else {
    fast.stopped = now;
    startedInput.disabled = true;
    goalInput.disabled = true;
  }
  saveFast();
  restartClock();
  (fast ? clearButton : startedInput).focus();
});

clearButton.addEventListener("click", () => {
  fast = null;
  saveFast();
  resetForm();
  restartClock();
  startedInput.focus();
});

function revealSource() {
  if (location.hash === "#sources" || location.hash.startsWith("#ref-")) {
    sources.open = true;
  }
}

window.addEventListener("hashchange", revealSource);
for (const link of document.querySelectorAll('a[href="#sources"], a[href^="#ref-"]')) {
  link.addEventListener("click", () => { sources.open = true; });
}
revealSource();
if (fast) {
  startedInput.value = dateInputValue(new Date(fast.started));
  goalInput.value = fast.hours;
  warning.hidden = fast.hours < 24;
  startedInput.disabled = fast.stopped !== null;
  goalInput.disabled = fast.stopped !== null;
} else {
  resetForm();
}
restartClock();
