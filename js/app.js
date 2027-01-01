import { LESSONS as ALL_LESSONS } from "./lessons.js";
import { KIDS, daysInWeek, goalWeeks, totalMinutes } from "./progress.js";
import { renderCalendar } from "./calendar.js";
import * as Tracker from "./tracker.js";
import * as Runner from "./runner.js";
import { post } from "./api.js";

const $ = (id) => document.getElementById(id);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

let LESSONS = ALL_LESSONS;
let current = 0;
let running = false;
let saveTimer = null;

const STATUS = {
  saving: "Saving…",
  saved: "Saved ✓",
  offline: "Offline: saved on this device",
  local: "Saved on this browser only",
  preview: "Parent preview: nothing is recorded",
};

function keepCode() {
  clearTimeout(saveTimer);
  const lesson = LESSONS[current];
  const known = Tracker.getCode(lesson.id) ?? lesson.starter;
  if ($("editor").value !== known) Tracker.saveCode(lesson.id, $("editor").value);
}

function openLesson(index) {
  Runner.stop();
  current = Math.max(0, Math.min(LESSONS.length - 1, index));
  const lesson = LESSONS[current];
  Tracker.setLastLesson(lesson.id);
  Tracker.openLesson(lesson.id);

  $("lesson-content").innerHTML =
    lesson.body + `<p class="challenge"><strong>🌟 Bonus challenge:</strong> ${lesson.challenge}</p>`;
  $("editor").value = Tracker.getCode(lesson.id) ?? lesson.starter;
  $("canvas-wrap").hidden = !lesson.showCanvas;
  $("output").textContent = 'Click "Run" to try your code!';
  $("btn-prev").disabled = current === 0;
  $("btn-next").disabled = current === LESSONS.length - 1;
  renderLessons();
}

function goTo(index) {
  keepCode();
  openLesson(index);
  if (matchMedia("(max-width: 800px)").matches) $("lesson-content").scrollIntoView();
  else scrollTo(0, 0);
}

function renderLessons() {
  const { completed } = Tracker.getState();
  $("lesson-index").innerHTML = LESSONS.map(
    (l, i) => `
    <li class="${i === current ? "current" : ""} ${completed[l.id] ? "completed" : ""}">
      <button data-i="${i}">
        <span class="lesson-emoji">${l.emoji}</span>
        <span class="lesson-title">${l.title}</span>
        ${completed[l.id] ? '<span class="lesson-check" aria-label="finished">✓</span>' : ""}
      </button>
    </li>`
  ).join("");
}

function renderProgress() {
  const state = Tracker.getState();
  const goal = Tracker.getGoal();
  const days = daysInWeek(state);
  const left = goal - days;

  $("week-badge").textContent = `${days}/${goal}`;
  $("days-this-week").textContent = days;
  $("goal").textContent = goal;
  $("week-bar").style.width = `${Math.min(100, (days / goal) * 100)}%`;
  $("week-message").textContent =
    left <= 0
      ? "🎉 Weekly goal hit! You're a champion."
      : `${plural(left, "more day")} to hit your goal.`;
  $("goal-weeks").textContent = goalWeeks(state, goal);
  $("lessons-done").textContent = Object.keys(state.completed).length;
  $("lessons-total").textContent = LESSONS.length;
  $("total-time").textContent = totalMinutes(state.sessions);
  renderCalendar($("calendar"), state, 8);

  const items = state.sessions.slice(-12).reverse().map((s) => {
    const li = document.createElement("li");
    const title = LESSONS.find((l) => l.id === s.lessonId)?.title ?? s.lessonId;
    li.textContent = `${s.date}: ${title} (${Math.max(1, Math.round(s.minutes))} min)`;
    return li;
  });
  $("session-log").replaceChildren(...(items.length ? items : ["No sessions yet. Run some code!"]));
}

function show(view) {
  for (const name of ["learn", "progress"]) {
    $(`view-${name}`).classList.toggle("active", name === view);
    $(`nav-${name}`).classList.toggle("active", name === view);
  }
  renderProgress();
}

$("lesson-index").addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (button) goTo(Number(button.dataset.i));
});

$("editor").addEventListener("input", () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(keepCode, 400);
});

$("btn-run").addEventListener("click", async () => {
  if (running) return Runner.stop();
  keepCode();
  running = true;
  $("btn-run").textContent = "■ Stop";
  try {
    const canvas = LESSONS[current].showCanvas ? $("game-canvas") : null;
    if (await Runner.run($("editor").value, { output: $("output"), canvas })) {
      Tracker.logPractice();
      renderProgress();
    }
  } finally {
    running = false;
    $("btn-run").textContent = "▶ Run";
  }
});

$("btn-reset").addEventListener("click", () => {
  if (!confirm("Go back to the original starter code? Your changes to this lesson will be lost.")) return;
  $("editor").value = LESSONS[current].starter;
  clearTimeout(saveTimer);
  Tracker.saveCode(LESSONS[current].id, LESSONS[current].starter);
});

$("btn-clear").addEventListener("click", () => ($("output").textContent = ""));
$("btn-prev").addEventListener("click", () => goTo(current - 1));
$("btn-next").addEventListener("click", () => goTo(current + 1));

$("btn-complete").addEventListener("click", () => {
  Tracker.completeLesson();
  renderProgress();
  renderLessons();
  const days = daysInWeek(Tracker.getState());
  const goal = Tracker.getGoal();
  alert(
    days >= goal
      ? `Awesome work! 🎉 You hit your weekly goal of ${plural(goal, "day")}!`
      : `Awesome work! Days this week: ${days}/${goal}.`
  );
  if (current < LESSONS.length - 1) goTo(current + 1);
});

$("nav-learn").addEventListener("click", () => show("learn"));
$("nav-progress").addEventListener("click", () => show("progress"));

$("btn-logout").addEventListener("click", async () => {
  keepCode();
  if (!(await Tracker.sync())) {
    alert("Your latest work hasn't synced yet. Connect to the internet, then log out.");
    return;
  }
  Tracker.forgetUser();
  await post("logout");
  location.href = "login.html";
});

addEventListener("pagehide", keepCode);

// The lessons use Lucas's name in their examples; swap in whoever is logged in.
function personalize(name) {
  document.title = $("title").textContent = `${name}'s Python Game Lab`;
  LESSONS = ALL_LESSONS.map((lesson) =>
    Object.fromEntries(
      Object.entries(lesson).map(([key, value]) => [
        key,
        typeof value === "string" ? value.replaceAll("Lucas", name) : value,
      ])
    )
  );
}

const asked = new URLSearchParams(location.search).get("kid");
const mode = await Tracker.init(
  (status) => ($("save-status").textContent = STATUS[status]),
  Object.hasOwn(KIDS, asked) ? asked : Object.keys(KIDS)[0]
);
if (mode) {
  const name = KIDS[Tracker.getUser()];
  if (name) personalize(name);
  $("btn-logout").hidden = mode === "local";
  $("nav-parent").hidden = mode !== "preview";
  const last = LESSONS.findIndex((l) => l.id === Tracker.getLastLesson());
  openLesson(Math.max(0, last));
  renderProgress();
  document.body.classList.add("ready");
  Runner.ensureReady().catch(() => {});
}
