"use strict";

var hour = 3600000;
var storageKey = "personal-fasting-board.v1";
var form = document.getElementById("fast-form");
var startedInput = document.getElementById("started");
var goalInput = document.getElementById("goal");
var warning = document.getElementById("form-warning");
var storageNote = document.getElementById("storage-note");
var elapsedDisplay = document.getElementById("elapsed");
var remainingDisplay = document.getElementById("remaining");
var endDisplay = document.getElementById("ends-at");
var statusDisplay = document.getElementById("clock-status");
var progress = document.getElementById("progress");
var saveButton = document.getElementById("save-button");
var stopButton = document.getElementById("stop-button");
var clearButton = document.getElementById("clear-button");
var sources = document.getElementById("sources");
var dateFormat = window.Intl ? new Intl.DateTimeFormat("he-IL", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false
}) : null;
var stationList = document.getElementById("stations");
var stagePanel = document.querySelector(".live-stage");
var stageLabel = document.getElementById("stage-label");
var stageContent = document.getElementById("stage-content");
var stageTitle = document.getElementById("stage-title");
var stageCopy = document.getElementById("stage-copy");
var stageSource = document.getElementById("stage-source");
var stageBack = document.getElementById("back-current");
var nextLabel = document.getElementById("next-label");
var nextTime = document.getElementById("next-time");
var route = document.getElementById("route");
var routeTrack = route.querySelector(".route-track");
var routeFill = document.getElementById("route-fill");
var timelineGuide = document.getElementById("timeline-guide");
var goalPercent = document.getElementById("goal-percent");
var setupLink = document.getElementById("setup-link");
var tvLink = document.getElementById("tv-mode");
var quickButtons = document.querySelectorAll(".quick-controls button");
var milestones = [
  { hours: 0, name: "גלוקוז", title: "גלוקוז מהארוחה", ref: "ref-meal",
    copy: "בשעות הראשונות אחרי הארוחה גלוקוז עדיין מגיע לדם. הגוף משתמש בו לאנרגיה ואוגר חלק ממנו כגליקוגן." },
  { hours: 5, name: "גליקוגן", title: "הכבד משחרר גלוקוז", ref: "ref-phys",
    copy: "ככל שספיגת הארוחה דועכת, פירוק הגליקוגן בכבד עוזר לשמור על רמת הגלוקוז בדם. הגוף מייצר גם גלוקוז חדש." },
  { hours: 12, name: "קיטונים", title: "יותר שומן וקיטונים", ref: "ref-switch",
    copy: "בהמשך הצום הכבד עשוי להגביר ייצור קיטונים מחומצות שומן. המעבר לשימוש רב יותר בשומן ובקיטונים הדרגתי, והקצב תלוי בין היתר בארוחה האחרונה ובפעילות. יחס גבוה יותר של גלוקגון לאינסולין מסייע לכבד לייצר קיטונים." },
  { hours: 16, name: "אוטופאגיה", title: "אוטופאגיה ומחזור תאי", ref: "ref-auto",
    copy: "בשעות האלה הגוף עשוי להסתמך יותר על שומן וקיטונים. אוטופאגיה היא מחזור רכיבים בתאים שמתרחש גם בשגרה. המחקר בבני אדם עדיין לא קבע מתי צום מגביר אותו." },
  { hours: 24, name: "יממה", title: "גליקוגן והורמון גדילה", ref: "ref-gh",
    copy: "סביב יממה, חלק ניכר מהגליקוגן שבכבד כבר עשוי לשמש את הגוף. מחקרים קטנים בבני אדם מצאו גם שינויים בדפוס ההפרשה של הורמון הגדילה במהלך הצום." },
  { hours: 36, name: "שומן וקיטונים", title: "המשך שימוש בשומן ובקיטונים", ref: "ref-phys",
    copy: "בצום ממושך יותר, הכבד ממשיך לייצר קיטונים, והגוף ממשיך לייצר גלוקוז עבור רקמות שזקוקות לו. השינוי הדרגתי ומשתנה בין אנשים." },
  { hours: 48, name: "יומיים", title: "קיטונים והפרשה הורמונלית", ref: "ref-gh",
    copy: "מחקר קטן בגברים בריאים מצא עלייה בהפרשת הורמון גדילה ביום השני לצום. השעה בציר היא נקודת תצפית, והתגובה משתנה בין אנשים." },
  { hours: 72, name: "שלושה ימים", title: "צום ממושך", ref: "ref-hopkins",
    copy: "שלושה ימים ללא מזון הם צום ממושך, שעלול להיות מסוכן. נקודת הזמן מתארת את משך הצום בלבד. הארכת צום דורשת ייעוץ רפואי." }
];
var stations = [];
var timelineGoal = null;
var stationButtons = [];
var currentIndex = 0;
var hoveredIndex = null;
var focusedIndex = null;
var pinnedIndex = null;
var lastStage = "";
var lastView = "";
var tracked = false;
var tv = /(?:[?&])tv=1(?:&|$)/.test(location.search) ||
  (!/(?:[?&])tv=0(?:&|$)/.test(location.search) && /Android TV|MiBOX|SmartTV|HbbTV|AFT[A-Z]/i.test(navigator.userAgent));
var fast = readFast();
var tick;

function isFiniteNumber(value) {
  return typeof value === "number" && isFinite(value);
}

function validGoal(hours) {
  return isFiniteNumber(hours) && hours >= 0.25 && hours <= 720 && hours * 4 % 1 === 0;
}

function readFast() {
  try {
    var saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && isFiniteNumber(saved.started) && Math.abs(saved.started) < 8.63e15 &&
        validGoal(saved.hours) && (saved.stopped === null ||
        (isFiniteNumber(saved.stopped) && saved.stopped >= saved.started))) {
      return saved;
    }
  } catch (error) {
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
  } catch (error) {
    storageNote.textContent = "הדפדפן לא שמר את המעקב. הנתונים עלולים להיעלם בסגירת הדף.";
  }
}

function pad(value) {
  return value < 10 ? "0" + value : String(value);
}

function dateInputValue(date) {
  return [("0000" + date.getFullYear()).slice(-Math.max(4, String(date.getFullYear()).length)), pad(date.getMonth() + 1), pad(date.getDate())].join("-") +
    "T" + [pad(date.getHours()), pad(date.getMinutes())].join(":");
}

function formatDuration(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(pad).join(":");
}

function display(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function renderClock() {
  var now = Date.now();
  var duration = fast ? fast.hours * hour : 0;
  var effectiveEnd = fast && fast.stopped !== null ? fast.stopped : now;
  var elapsed = fast ? Math.max(0, effectiveEnd - fast.started) : 0;
  var reachedGoal = Boolean(fast && elapsed >= duration);
  var waiting = Boolean(fast && fast.started > now && fast.stopped === null);

  var status = "ממתין להתחלה";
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
    ? formatDuration(Math.ceil(Math.max(0, fast.started + duration - effectiveEnd) / 1000)) : "—");
  var plannedEnd = fast ? new Date(fast.started + duration) : null;
  display(endDisplay, plannedEnd ? (dateFormat ? dateFormat.format(plannedEnd) : plannedEnd.toLocaleString()) : "—");
  progress.value = duration ? Math.min(100, elapsed / duration * 100) : 0;
  display(goalPercent, Math.floor(progress.value) + "%");
  stopButton.hidden = !fast || fast.stopped !== null;
  display(stopButton, waiting ? "ביטול צום מתוזמן" : "סיום צום");
  clearButton.hidden = !fast || fast.stopped === null;
  saveButton.disabled = Boolean(fast && fast.stopped !== null);
  display(saveButton, fast && fast.stopped === null ? "עדכון מעקב" : "התחלת מעקב");

  for (var i = 0; i < quickButtons.length; i++) {
    quickButtons[i].disabled = saveButton.disabled;
  }
  renderTimeline(elapsed, waiting);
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

goalInput.addEventListener("input", function () {
  warning.hidden = !(Number(goalInput.value) >= 24);
});

startedInput.addEventListener("input", function () { startedInput.setCustomValidity(""); });

form.addEventListener("submit", function (event) {
  event.preventDefault();
  var started = new Date(startedInput.value);
  var hours = Number(goalInput.value);
  if (!isFiniteNumber(started.getTime()) || startedInput.value !== dateInputValue(started)) {
    startedInput.setCustomValidity("בחר תאריך ושעה תקינים לפי שעון המכשיר.");
    if (startedInput.reportValidity) startedInput.reportValidity();
    return;
  }
  if (!validGoal(hours)) return;
  fast = { started: started.getTime(), hours: hours, stopped: null };
  resetInspection();
  lastView = "";
  saveFast();
  restartClock();
  setupLink.focus();
  document.getElementById("tracker").scrollIntoView();
});

stopButton.addEventListener("click", function () {
  if (!fast || fast.stopped !== null) return;
  var now = Date.now();
  if (fast.started > now) {
    fast = null;
    resetInspection();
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

clearButton.addEventListener("click", function () {
  fast = null;
  resetInspection();
  saveFast();
  resetForm();
  restartClock();
  startedInput.focus();
});

function revealSource() {
  if (location.hash === "#sources" || location.hash.indexOf("#ref-") === 0) {
    sources.open = true;
  }
}

window.addEventListener("hashchange", revealSource);
document.addEventListener("click", function (event) {
  var href = event.target.getAttribute && event.target.getAttribute("href");
  if (href && (href === "#sources" || href.indexOf("#ref-") === 0)) sources.open = true;
});
if (tv) {
  document.body.className += " tv";
  tvLink.setAttribute("aria-pressed", "true");
  tvLink.textContent = "יציאה ממצב טלוויזיה";
  tvLink.href = "?tv=0";
}
wireStationNavigation();
wireControls();
wireFullscreen();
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

function resetInspection() {
  hoveredIndex = null;
  focusedIndex = null;
  pinnedIndex = null;
}

function renderTimeline(elapsed, waiting) {
  var goal = fast ? fast.hours : null;
  if (timelineGoal !== goal) setTimelineGoal(goal);
  tracked = Boolean(fast && !waiting);
  currentIndex = 0;
  while (currentIndex < stations.length - 1 && elapsed >= stations[currentIndex + 1].hours * hour) {
    currentIndex++;
  }

  var next = stations[currentIndex + 1];
  var position = currentIndex;
  if (next && tracked) {
    var startHour = stations[currentIndex].hours;
    position += (elapsed / hour - startHour) / (next.hours - startHour);
  }
  routeFill.style.width = (stations.length ? position * 100 / (stations.length - 1) : 0) + "%";
  var view = [tracked, currentIndex, waiting, Boolean(fast && fast.stopped !== null)].join("/");
  if (view !== lastView) {
    lastView = view;
    renderStage();
  }

  if (next && fast && fast.stopped === null && !waiting) {
    display(nextLabel, next.hours === goal ? "זמן עד סוף הציר" : "זמן לתחנה הבאה בציר");
    display(nextTime, formatDuration(Math.ceil((next.hours * hour - elapsed) / 1000)));
  } else {
    display(nextLabel, "התחנה הבאה בציר");
    display(nextTime, next && waiting ? formatHours(next.hours) + " מתחילת הצום" : "—");
  }
}

function renderStage() {
  var inspected = hoveredIndex !== null ? hoveredIndex : focusedIndex !== null ? focusedIndex : pinnedIndex;
  var index = inspected === null ? currentIndex : inspected;
  var station = stations[index];
  if (!station) {
    display(stageLabel, "מעקב אחר שלב הצום");
    display(stageTitle, "ממתין להגדרת צום");
    display(stageCopy, "לאחר הגדרת היעד, כאן יוצג השלב לפי הזמן שעבר מתחילת הצום.");
    stageSource.hidden = true;
    stageBack.hidden = true;
    lastStage = "";
    return;
  }

  var label;
  var atGoal = index === stations.length - 1;
  if (atGoal && tracked && index === currentIndex) {
    label = "היעד הושג · " + formatHours(station.hours);
  } else if (atGoal) {
    label = "יעד הצום · " + formatHours(station.hours);
  } else if (!tracked) {
    label = "תחנה בציר · " + formatHours(station.hours);
  } else if (index < currentIndex) {
    label = "תחנה קודמת · " + formatHours(station.hours);
  } else if (index > currentIndex) {
    label = "תחנה בהמשך · " + formatHours(station.hours);
  } else {
    label = fast.stopped === null ? "השלב הנוכחי בציר" : "השלב שבו המעקב הסתיים";
    var next = stations[currentIndex + 1];
    label += " · " + station.hours + "–" + next.hours + " שעות";
  }

  var stageKey = index + "/" + label;
  if (lastStage !== stageKey) {
    lastStage = stageKey;
    display(stageLabel, label);
    display(stageTitle, station.title);
    display(stageCopy, station.copy);
    stageSource.hidden = !station.ref;
    if (station.ref) stageSource.href = "#" + station.ref;
    stageContent.classList.remove("stage-enter");
    // Restart the short transition only when the displayed station changes.
    void stageContent.offsetWidth;
    stageContent.classList.add("stage-enter");
  }
  stageBack.hidden = pinnedIndex === null || pinnedIndex === currentIndex;

  stationButtons.forEach(function (button, position) {
    if (position === currentIndex) {
      button.setAttribute("aria-current", "step");
    } else {
      button.removeAttribute("aria-current");
    }
    button.classList.toggle("past", tracked && position < currentIndex);
    button.classList.toggle("preview", position === index && index !== currentIndex);
    button.setAttribute("aria-pressed", String(position === pinnedIndex));
  });
}

function formatHours(hours) {
  var total = Math.round(hours * 60);
  var wholeHours = Math.floor(total / 60);
  var minutes = total % 60;
  if (!minutes) return wholeHours === 1 ? "שעה אחת" : wholeHours + " שעות";
  return (wholeHours ? wholeHours + " ש׳ ו־" : "") + minutes + " דק׳";
}

function setTimelineGoal(goal) {
  timelineGoal = goal;
  resetInspection();
  lastStage = "";
  lastView = "";
  stationList.textContent = "";
  stationButtons = [];
  stations = goal === null ? [] : milestones.filter(function (station) { return station.hours <= goal; });

  route.hidden = goal === null;
  display(timelineGuide, goal === null
    ? "הגדר משך צום כדי להציג את התחנות עד היעד."
    : "מתחילת הצום עד היעד שהוגדר · " + formatHours(goal));
  if (goal === null) return;

  if (stations[stations.length - 1].hours !== goal) {
    stations.push({
      hours: goal, name: "יעד הצום", title: "יעד הצום האישי",
      copy: "זו נקודת הסיום שהגדרת למעקב. אפשר לסיים את הצום גם לפני היעד."
    });
  }

  var inset = (50 / stations.length) + "%";
  routeTrack.style.left = inset;
  routeTrack.style.right = inset;
  routeFill.style.width = "0";
  addStations();
}

function addStations() {
  stations.forEach(function (station, index) {
    var item = document.createElement("li");
    var button = document.createElement("button");
    var label = document.createElement("span");
    var dot = document.createElement("span");
    var name = document.createElement("span");
    button.type = "button";
    var goalStation = index === stations.length - 1;
    button.className = goalStation ? "station goal-station" : "station";
    button.setAttribute("aria-controls", "stage-content");
    label.className = "station-hour";
    label.textContent = formatHours(station.hours);
    dot.className = "station-dot";
    dot.setAttribute("aria-hidden", "true");
    name.className = "station-name";
    name.textContent = goalStation && station.ref ? station.name + " · יעד" : station.name;
    button.appendChild(label);
    button.appendChild(dot);
    button.appendChild(name);
    item.appendChild(button);
    stationList.appendChild(item);
    stationButtons.push(button);

    button.addEventListener("mouseenter", function () {
      if (tv || window.innerWidth <= 540 || (window.matchMedia && !window.matchMedia("(hover: hover)").matches)) return;
      hoveredIndex = index;
      renderStage();
    });
    button.addEventListener("mouseleave", function () {
      hoveredIndex = null;
      renderStage();
    });
    button.addEventListener("focus", function () {
      focusedIndex = index;
      renderStage();
    });
    button.addEventListener("blur", function () {
      focusedIndex = null;
      renderStage();
    });
    button.addEventListener("click", function () {
      pinnedIndex = index === currentIndex ? null : index;
      renderStage();
      if (!tv && window.innerWidth <= 540) stagePanel.scrollIntoView();
    });
  });
}

function wireStationNavigation() {
  stageBack.addEventListener("click", function () {
    resetInspection();
    renderStage();
    stationButtons[currentIndex].focus();
  });
  stationList.addEventListener("keydown", function (event) {
    var index = stationButtons.indexOf(event.target);
    if (index === -1) return;
    var key = arrowKey(event);
    if (key === "Escape") {
      resetInspection();
      stationButtons[currentIndex].focus();
      renderStage();
      return;
    }
    if (key !== "ArrowLeft" && key !== "ArrowRight") return;
    var next = index + (key === "ArrowLeft" ? 1 : -1);
    if (!stationButtons[next]) return;
    event.preventDefault();
    stationButtons[next].focus();
  });
}

function arrowKey(event) {
  var keys = {27: "Escape", 37: "ArrowLeft", 38: "ArrowUp", 39: "ArrowRight", 40: "ArrowDown"};
  return keys[event.keyCode] || event.key;
}

function wireControls() {
  Array.prototype.forEach.call(quickButtons, function (button) {
    button.addEventListener("click", function () {
      var start = button.getAttribute("data-start");
      if (start === null) {
        goalInput.value = button.getAttribute("data-goal");
        warning.hidden = Number(goalInput.value) < 24;
        return;
      }
      var date = new Date(startedInput.value);
      if (start === "now" || !isFiniteNumber(date.getTime())) date = new Date();
      if (start !== "now") date.setMinutes(date.getMinutes() + Number(start));
      startedInput.value = dateInputValue(date);
      startedInput.setCustomValidity("");
    });
  });

  if (!tv) return;
  document.addEventListener("click", function (event) {
    if (!event.target.getAttribute || event.target.getAttribute("href") !== "#settings" || saveButton.disabled) return;
    event.preventDefault();
    quickButtons[0].focus();
    document.getElementById("settings").scrollIntoView();
  });
  document.addEventListener("keydown", function (event) {
    var key = arrowKey(event);
    var origin = event.target;
    if (event.defaultPrevented || origin.tagName === "INPUT") return;
    var axis = {ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0]}[key];
    if (!axis) return;
    if (origin === document.body || !origin.getBoundingClientRect) {
      event.preventDefault();
      setupLink.focus();
      return;
    }
    var originBox = origin.getBoundingClientRect();
    var chosen;
    var best = Infinity;
    var candidates = document.querySelectorAll("a[href], button:not([disabled]), summary");
    Array.prototype.forEach.call(candidates, function (candidate) {
      if (candidate === origin || !candidate.getClientRects().length) return;
      var box = candidate.getBoundingClientRect();
      var dx = (box.left + box.right - originBox.left - originBox.right) / 2;
      var dy = (box.top + box.bottom - originBox.top - originBox.bottom) / 2;
      var ahead = dx * axis[0] + dy * axis[1];
      if (ahead <= 2) return;
      var cross = Math.abs(dx * axis[1] + dy * axis[0]);
      var distance = ahead + 3 * cross;
      if (distance < best) {
        best = distance;
        chosen = candidate;
      }
    });
    if (chosen) {
      event.preventDefault();
      chosen.focus();
    }
  });
}


function wireFullscreen() {
  var button = document.getElementById("fullscreen-toggle");
  var label = document.getElementById("fullscreen-label");
  var message = document.getElementById("fullscreen-status");
  var root = document.documentElement;
  var enter = root.requestFullscreen || root.webkitRequestFullscreen;
  var leave = document.exitFullscreen || document.webkitExitFullscreen;

  function sync() {
    display(label, document.fullscreenElement || document.webkitFullscreenElement
      ? "יציאה ממסך מלא" : "מסך מלא");
    message.hidden = true;
  }

  function showError() {
    display(message, "הדפדפן לא אפשר לעבור למצב מסך מלא.");
    message.hidden = false;
  }

  button.hidden = false;
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("webkitfullscreenchange", sync);
  document.addEventListener("fullscreenerror", showError);
  document.addEventListener("webkitfullscreenerror", showError);
  button.addEventListener("click", function () {
    var active = document.fullscreenElement || document.webkitFullscreenElement;
    var action = active ? leave : enter;
    if (!action) {
      showError();
      return;
    }
    try {
      var result = action.call(active ? document : root);
      if (result && typeof result.catch === "function") result.catch(showError);
    } catch (error) {
      showError();
    }
  });
}
