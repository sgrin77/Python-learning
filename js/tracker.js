// Keeps Lucas's progress in this browser and, when logged in, syncs it to the server.
import { cleanState, dateKey, mergeStates } from "./progress.js";

const KEY = "lucas-python-progress-v2";
const IDLE_MS = 2 * 60_000;
const TICK_MS = 15_000;
const SYNC_MS = 2_500;

// "cloud": Lucas is logged in. "local": hosted without the server (e.g. GitHub Pages).
// "preview": the parent is looking around, so nothing is recorded.
let mode = "local";
let settings = { weeklyGoal: 3 };
let state = cleanState(null);
let onStatus = () => {};
let syncTimer = null;
let pendingMs = 0;
let lastActive = Date.now();
let activeLesson = null;

function loadLocal() {
  try {
    return cleanState(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return cleanState(null);
  }
}

function save() {
  if (mode === "preview") return;
  state = mergeStates(state, loadLocal());
  localStorage.setItem(KEY, JSON.stringify(state));
  if (mode === "cloud") {
    onStatus("saving");
    clearTimeout(syncTimer);
    syncTimer = setTimeout(sync, SYNC_MS);
  }
}

export async function sync({ keepalive = false } = {}) {
  clearTimeout(syncTimer);
  if (mode !== "cloud") return true;
  try {
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(state),
      keepalive,
    });
    if (res.status === 401) {
      location.href = "login.html";
      return false;
    }
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    state = mergeStates(state, cleanState(data.state));
    settings = data.settings;
    localStorage.setItem(KEY, JSON.stringify(state));
    onStatus("saved");
    return true;
  } catch {
    onStatus("offline");
    return false;
  }
}

export async function init(statusCallback) {
  onStatus = statusCallback;
  let res = null;
  try {
    res = await fetch("/api/progress");
  } catch {
    mode = "cloud";
  }
  if (res?.status === 401) {
    location.href = "login.html";
    return null;
  }
  if (res?.ok) {
    const data = await res.json();
    settings = data.settings;
    mode = data.user === "parent" ? "preview" : "cloud";
    if (mode === "preview") state = cleanState(data.state);
  } else if (res && res.status !== 404) {
    mode = "cloud";
  }
  if (mode !== "preview") state = loadLocal();
  if (mode === "cloud") await sync();
  else onStatus(mode);

  for (const event of ["keydown", "pointerdown", "scroll"]) {
    addEventListener(event, () => (lastActive = Date.now()), { passive: true });
  }
  setInterval(tick, TICK_MS);
  addEventListener("online", () => sync());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) sync({ keepalive: true });
  });
  return mode;
}

const todaySession = () =>
  state.sessions.find((s) => s.date === dateKey() && s.lessonId === activeLesson);

function tick() {
  if (document.hidden || Date.now() - lastActive > IDLE_MS) return;
  pendingMs += TICK_MS;
  const session = todaySession();
  if (session) {
    session.minutes += pendingMs / 60_000;
    pendingMs = 0;
    save();
  }
}

export function openLesson(lessonId) {
  activeLesson = lessonId;
  pendingMs = 0;
}

export function logPractice() {
  if (mode === "preview") return;
  if (!todaySession()) {
    state.sessions.push({
      date: dateKey(),
      lessonId: activeLesson,
      minutes: pendingMs / 60_000,
      ts: Date.now(),
    });
    pendingMs = 0;
  }
  save();
}

export function completeLesson() {
  if (mode === "preview") return;
  state.completed[activeLesson] ??= Date.now();
  logPractice();
}

export function saveCode(lessonId, text) {
  if (mode === "preview" || getCode(lessonId) === text) return;
  state.code[lessonId] = { text, ts: Date.now() };
  save();
}

export const getCode = (lessonId) => state.code[lessonId]?.text;
export const getState = () => state;
export const getGoal = () => settings.weeklyGoal;
export const getMode = () => mode;
