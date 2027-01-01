import { LESSONS as ALL_LESSONS } from "./lessons.js";
import { KIDS, daysInWeek, goalWeeks, totalMinutes } from "./progress.js";
import { renderCalendar } from "./calendar.js";
import * as Tracker from "./tracker.js";
import * as Runner from "./runner.js";
import { post } from "./api.js";
import { DEFAULT_PLAN, PLANS, UNITS, LEVELS, inPlacement, isOpen, lessonDone, lessonsDone, passed, points, rank } from "./tests.js";
import { indentWithTab, renderMission, renderTest, touchKeys } from "./quiz.js";

const $ = (id) => document.getElementById(id);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

let LESSONS = ALL_LESSONS;
let STEPS = [];
let plan = DEFAULT_PLAN;
let current = 0;
let running = false;
let testOpen = false;
let saveTimer = null;
let missionTimer = null;
let pendingMission = null;

const STATUS = {
  saving: "Saving…",
  saved: "Saved ✓",
  offline: "Offline: saved on this device",
  local: "Saved on this browser only",
  preview: "Parent preview: nothing is recorded",
};

function keepMission() {
  clearTimeout(missionTimer);
  pendingMission?.();
  pendingMission = null;
}

function keepCode() {
  keepMission();
  clearTimeout(saveTimer);
  const lesson = STEPS[current];
  if (lesson.unit) return;
  const known = Tracker.getCode(lesson.id) ?? lesson.starter;
  if ($("editor").value !== known) Tracker.saveCode(lesson.id, $("editor").value);
}

const canOpen = (index) =>
  Tracker.getMode() === "preview" || isOpen(Tracker.getState(), plan, STEPS[index]);

const stepIndex = (id) => STEPS.findIndex((s) => s.id === id);

// Each group of lessons is followed by its test.
function buildSteps() {
  STEPS = LESSONS.flatMap((lesson) => {
    const unit = UNITS.find((u) => u.lessons.at(-1) === lesson.id);
    return unit ? [lesson, { id: unit.id, title: unit.title, emoji: "📝", unit }] : [lesson];
  });
}

// The furthest open step that isn't finished yet.
function nextStep() {
  const state = Tracker.getState();
  const todo = STEPS.findIndex(
    (s, i) => canOpen(i) && !(s.unit ? passed(state, s.unit) : lessonDone(state, s.id))
  );
  return todo === -1 ? STEPS.length - 1 : todo;
}

function openTest({ unit }) {
  $("lesson-content").innerHTML = "";
  renderTest($("lesson-content"), {
    unit,
    plan,
    placing: Tracker.getMode() !== "preview" && inPlacement(Tracker.getState(), plan),
    lessons: LESSONS,
    lastKeys: Tracker.getLastQuestions(unit.id),
    onStart: (keys) => {
      testOpen = true;
      Tracker.setLastQuestions(unit.id, keys);
    },
    onDone: (result) => {
      testOpen = false;
      reward(() => Tracker.logTest(unit.id, result));
      const next = STEPS[Tracker.getMode() === "preview" ? Math.min(current + 1, STEPS.length - 1) : nextStep()];
      const all = UNITS.every((u) => passed(Tracker.getState(), u));
      return { id: next.id, message: all ? "That was the last test. Time to design your own game!" : `Next up: ${next.title}` };
    },
    onOpen: (id) => goTo(stepIndex(id)),
  });
}

// Runs something that may earn points, then shows what it earned.
function reward(action) {
  const before = points(Tracker.getState());
  action();
  const after = points(Tracker.getState());
  renderProgress();
  renderLessons();
  $("btn-next").disabled = current === STEPS.length - 1 || !canOpen(current + 1);
  if (after === before) return;
  const now = rank(after).name;
  $("toast").textContent =
    `⭐ +${after - before} points` + (now === rank(before).name ? "" : `\nNew rank: ${now}!`);
  $("toast").classList.remove("show");
  void $("toast").offsetWidth;
  $("toast").classList.add("show");
}

function openMission(lesson) {
  const done = lessonDone(Tracker.getState(), lesson.id);
  $("btn-complete").hidden = !done;
  renderMission($("mission"), {
    mission: lesson.mission,
    done,
    text: Tracker.getCode(`${lesson.id}-mission`),
    onEdit: (text) => {
      clearTimeout(missionTimer);
      pendingMission = () => Tracker.saveCode(`${lesson.id}-mission`, text);
      missionTimer = setTimeout(keepMission, 400);
    },
    onPass: () => {
      keepMission();
      reward(() => Tracker.completeLesson());
      $("btn-complete").hidden = false;
    },
  });
}

function openLesson(index) {
  Runner.stop();
  testOpen = false;
  current = index;
  const lesson = STEPS[current];
  for (const el of document.querySelectorAll(".editor-wrap, #btn-complete")) el.hidden = Boolean(lesson.unit);
  $("mission").hidden = !lesson.mission;
  if (lesson.mission) openMission(lesson);
  Tracker.setLastLesson(lesson.id);
  Tracker.openLesson(lesson.id);

  $("btn-prev").disabled = current === 0 || !canOpen(current - 1);
  $("btn-next").disabled = current === STEPS.length - 1 || !canOpen(current + 1);
  renderLessons();
  if (lesson.unit) return openTest(lesson);

  $("lesson-content").innerHTML =
    lesson.body + `<p class="challenge"><strong>🌟 Bonus challenge:</strong> ${lesson.challenge}</p>`;
  $("keys-wrap").hidden = !lesson.keys;
  $("btn-complete").textContent = lesson.mission ? "Next up ▶" : "I finished my project! ✓";
  $("editor").value = Tracker.getCode(lesson.id) ?? lesson.starter;
  $("canvas-wrap").hidden = !lesson.showCanvas;
  $("output").textContent = 'Click "Run" to try your code!';
}

function goTo(index) {
  if (!canOpen(index)) return;
  if (testOpen && !confirm("Leave this test? Your answers won't be saved.")) return;
  keepCode();
  openLesson(index);
  if (matchMedia("(max-width: 800px)").matches) $("lesson-content").scrollIntoView();
  else scrollTo(0, 0);
}

function renderLessons() {
  const state = Tracker.getState();
  let number = 0;
  $("lesson-index").innerHTML = STEPS.map((l, i) => {
    const done = l.unit ? passed(state, l.unit) : lessonDone(state, l.id);
    const open = canOpen(i);
    const level = LEVELS.find((v) => v.first === l.id);
    return `${level ? `<li class="level">${level.title}</li>` : ""}
    <li class="${i === current ? "current" : ""} ${done ? "completed" : ""} ${l.unit ? "test" : ""}">
      <button data-i="${i}" ${open ? "" : 'disabled title="Pass the test before this to unlock it"'}>
        <span class="lesson-number">${l.unit ? "" : ++number}</span>
        <span class="lesson-emoji">${l.emoji}</span>
        <span class="lesson-title">${l.title}</span>
        ${done ? '<span class="lesson-check" aria-label="finished">✓</span>' : open ? "" : '<span aria-label="locked">🔒</span>'}
      </button>
    </li>`;
  }).join("");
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
  $("lessons-done").textContent = lessonsDone(state, LESSONS);
  $("lessons-total").textContent = LESSONS.length;
  const total = points(state);
  const { name, next } = rank(total);
  $("points-badge").textContent = `⭐ ${total}`;
  $("points-badge").title = name;
  $("rank").textContent = name;
  $("rank-next").textContent = next
    ? `⭐ ${total} points. ${next.needed - total} more to become a ${next.name}.`
    : `⭐ ${total} points. That's the top rank!`;
  $("total-time").textContent = totalMinutes(state.sessions);
  renderCalendar($("calendar"), state, 8);

  const items = state.sessions.slice(-12).reverse().map((s) => {
    const li = document.createElement("li");
    const title = STEPS.find((l) => l.id === s.lessonId)?.title ?? s.lessonId;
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
    const { showCanvas, world } = STEPS[current];
    const canvas = showCanvas ? $("game-canvas") : null;
    if (canvas && matchMedia("(max-width: 800px)").matches) $("canvas-wrap").scrollIntoView({ block: "nearest" });
    if (await Runner.run($("editor").value, { output: $("output"), canvas, world })) {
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
  $("editor").value = STEPS[current].starter;
  clearTimeout(saveTimer);
  Tracker.saveCode(STEPS[current].id, STEPS[current].starter);
});

$("btn-clear").addEventListener("click", () => ($("output").textContent = ""));
$("btn-prev").addEventListener("click", () => goTo(current - 1));
$("btn-next").addEventListener("click", () => goTo(current + 1));

$("btn-complete").addEventListener("click", () => {
  if (!STEPS[current].mission) return reward(() => Tracker.completeLesson());
  const following = current + 1;
  goTo(canOpen(following) ? following : nextStep());
});

indentWithTab($("editor"));
$("keys-wrap").append(touchKeys());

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
addEventListener("beforeunload", (e) => testOpen && e.preventDefault());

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
  plan = PLANS[Tracker.getUser()] ?? DEFAULT_PLAN;
  buildSteps();
  $("btn-logout").hidden = mode === "local";
  $("nav-parent").hidden = mode !== "preview";
  const last = stepIndex(Tracker.getLastLesson());
  const placing = mode !== "preview" && inPlacement(Tracker.getState(), plan);
  openLesson(placing || last === -1 || !canOpen(last) ? nextStep() : last);
  renderProgress();
  document.body.classList.add("ready");
  Runner.ensureReady().catch(() => {});
}
