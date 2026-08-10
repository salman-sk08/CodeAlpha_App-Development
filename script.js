// ---------- Pulse: Fitness Tracker App ----------
// Entries stored in localStorage, keyed by ISO date, so history persists across days.

const STORAGE_KEY = "pulse_fitness_v1";
const GOALS = { steps: 8000, calories: 500, workout: 30 };

const todayKey = () => new Date().toISOString().slice(0, 10);

let data = loadData();

// ---- DOM refs ----
const todayLabel = document.getElementById("todayLabel");
const stepsValue = document.getElementById("stepsValue");
const calValue = document.getElementById("calValue");
const minValue = document.getElementById("minValue");
const stepsRing = document.getElementById("stepsRing");
const calRing = document.getElementById("calRing");
const minRing = document.getElementById("minRing");
const barChart = document.getElementById("barChart");
const entriesList = document.getElementById("entriesList");
const noEntries = document.getElementById("noEntries");

const activityType = document.getElementById("activityType");
const activityDetail = document.getElementById("activityDetail");
const activityValue = document.getElementById("activityValue");
const unitLabel = document.getElementById("unitLabel");
const addEntryBtn = document.getElementById("addEntryBtn");

// ---- Storage ----
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* fall through */ }
  return {}; // { "2026-07-27": [ {type, detail, amount, time}, ... ] }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getDayEntries(key) {
  return data[key] || [];
}

// ---- Unit label per activity type ----
const unitMap = { steps: "steps", workout: "min", calories: "kcal" };
activityType.addEventListener("change", () => {
  unitLabel.textContent = unitMap[activityType.value];
  activityDetail.placeholder =
    activityType.value === "steps" ? "e.g. Evening walk" :
    activityType.value === "workout" ? "e.g. Leg day" : "e.g. HIIT session";
});

// ---- Add entry ----
addEntryBtn.addEventListener("click", () => {
  const type = activityType.value;
  const detail = activityDetail.value.trim();
  const amount = parseFloat(activityValue.value);

  if (!amount || amount <= 0) {
    alert("Please enter a positive amount.");
    return;
  }

  const key = todayKey();
  if (!data[key]) data[key] = [];
  data[key].push({
    type,
    detail: detail || defaultDetail(type),
    amount,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  });

  saveData();
  activityDetail.value = "";
  activityValue.value = "";
  render();
});

function defaultDetail(type) {
  if (type === "steps") return "Walking";
  if (type === "workout") return "Workout session";
  return "Activity";
}

// ---- Totals ----
function totalsFor(key) {
  const entries = getDayEntries(key);
  return entries.reduce(
    (acc, e) => {
      if (e.type === "steps") acc.steps += e.amount;
      if (e.type === "calories") acc.calories += e.amount;
      if (e.type === "workout") acc.workout += e.amount;
      return acc;
    },
    { steps: 0, calories: 0, workout: 0 }
  );
}

// ---- Rendering ----
function render() {
  const key = todayKey();
  todayLabel.textContent = new Date().toLocaleDateString([], {
    weekday: "long", month: "short", day: "numeric",
  });

  const totals = totalsFor(key);
  stepsValue.textContent = totals.steps.toLocaleString();
  calValue.textContent = Math.round(totals.calories);
  minValue.textContent = Math.round(totals.workout);

  stepsRing.style.setProperty("--pct", Math.min(100, (totals.steps / GOALS.steps) * 100));
  calRing.style.setProperty("--pct", Math.min(100, (totals.calories / GOALS.calories) * 100));
  minRing.style.setProperty("--pct", Math.min(100, (totals.workout / GOALS.workout) * 100));

  renderChart();
  renderEntries(key);
}

function renderChart() {
  barChart.innerHTML = "";
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }

  const maxSteps = Math.max(GOALS.steps, ...days.map((k) => totalsFor(k).steps), 1);

  days.forEach((key, i) => {
    const steps = totalsFor(key).steps;
    const height = Math.max(4, (steps / maxSteps) * 100);
    const isToday = i === days.length - 1;

    const col = document.createElement("div");
    col.className = "bar-col";

    const bar = document.createElement("div");
    bar.className = "bar" + (isToday ? " today" : "");
    bar.style.height = height + "%";
    bar.title = `${steps.toLocaleString()} steps`;

    const label = document.createElement("span");
    label.className = "bar-day-label";
    label.textContent = new Date(key).toLocaleDateString([], { weekday: "narrow" });

    col.appendChild(bar);
    col.appendChild(label);
    barChart.appendChild(col);
  });
}

function renderEntries(key) {
  const entries = getDayEntries(key);
  entriesList.innerHTML = "";
  noEntries.classList.toggle("hidden", entries.length > 0);

  entries
    .slice()
    .reverse()
    .forEach((entry) => {
      const originalIndex = entries.indexOf(entry);
      const li = document.createElement("li");
      li.className = "entry-item";

      const dot = document.createElement("span");
      dot.className = `entry-dot ${entry.type}`;

      const text = document.createElement("span");
      text.className = "entry-text";
      text.innerHTML = `${entry.detail} — ${entry.amount} ${unitMap[entry.type]}<small>${entry.time}</small>`;

      const removeBtn = document.createElement("button");
      removeBtn.className = "entry-remove";
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", () => {
        data[key].splice(originalIndex, 1);
        saveData();
        render();
      });

      li.appendChild(dot);
      li.appendChild(text);
      li.appendChild(removeBtn);
      entriesList.appendChild(li);
    });
}

// ---- Init ----
render();
