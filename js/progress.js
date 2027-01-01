// Progress rules shared by the browser and the Netlify functions.
// state: {
//   sessions:  [{ date: "YYYY-MM-DD", lessonId, minutes, ts }]  one per lesson per day
//   completed: { [lessonId]: ts }
//   code:      { [lessonId]: { text, ts } }
//   resetAt:   ts of the last parent reset
// }

export const KIDS = { lucas: "Lucas", ethan: "Ethan" };

const MAX_CODE = 20_000;
const MAX_SESSIONS = 5_000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const LESSON_ID = /^[a-z][a-z0-9-]{0,39}$/;

export const emptyState = () => ({ sessions: [], completed: {}, code: {}, resetAt: 0 });

const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
const entries = (o) => (o && typeof o === "object" ? Object.entries(o) : []);

export function cleanState(raw) {
  const state = emptyState();
  if (!raw || typeof raw !== "object") return state;
  state.resetAt = num(raw.resetAt);
  if (Array.isArray(raw.sessions)) {
    state.sessions = raw.sessions
      .filter((s) => s && DATE.test(s.date) && LESSON_ID.test(s.lessonId))
      .slice(-MAX_SESSIONS)
      .map((s) => ({
        date: s.date,
        lessonId: s.lessonId,
        minutes: Math.min(1440, num(s.minutes)),
        ts: num(s.ts),
      }));
  }
  for (const [id, ts] of entries(raw.completed)) {
    if (LESSON_ID.test(id) && num(ts)) state.completed[id] = num(ts);
  }
  for (const [id, c] of entries(raw.code)) {
    if (LESSON_ID.test(id) && c && typeof c.text === "string") {
      state.code[id] = { text: c.text.slice(0, MAX_CODE), ts: num(c.ts) };
    }
  }
  return state;
}

// Order-independent and repeatable, so devices can sync in any order, any number of times.
export function mergeStates(a, b) {
  const resetAt = Math.max(a.resetAt, b.resetAt);
  const out = { ...emptyState(), resetAt };

  const byKey = new Map();
  for (const s of [...a.sessions, ...b.sessions]) {
    if (s.ts <= resetAt) continue;
    const key = `${s.date}|${s.lessonId}`;
    const prev = byKey.get(key);
    byKey.set(
      key,
      prev
        ? { ...prev, minutes: Math.max(prev.minutes, s.minutes), ts: Math.min(prev.ts, s.ts) }
        : s
    );
  }
  out.sessions = [...byKey.values()].sort(
    (x, y) => x.ts - y.ts || x.lessonId.localeCompare(y.lessonId)
  );

  for (const src of [a, b]) {
    for (const [id, ts] of Object.entries(src.completed)) {
      if (ts > resetAt) out.completed[id] = Math.min(ts, out.completed[id] ?? Infinity);
    }
    for (const [id, c] of Object.entries(src.code)) {
      const prev = out.code[id];
      if (!prev || c.ts > prev.ts || (c.ts === prev.ts && c.text > prev.text)) out.code[id] = c;
    }
  }
  return out;
}

export function dateKey(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Noon avoids daylight-saving shifts when stepping by whole days.
export function addDays(key, n) {
  const [y, m, d] = key.split("-").map(Number);
  return dateKey(new Date(y, m - 1, d + n, 12));
}

export function weekStart(key = dateKey()) {
  const [y, m, d] = key.split("-").map(Number);
  const weekday = new Date(y, m - 1, d, 12).getDay();
  return addDays(key, -((weekday + 6) % 7));
}

export function daysInWeek(state, monday = weekStart()) {
  const end = addDays(monday, 7);
  return new Set(state.sessions.map((s) => s.date).filter((d) => d >= monday && d < end)).size;
}

export function streakDays(state, today = dateKey()) {
  const days = new Set(state.sessions.map((s) => s.date));
  let cursor = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

// Consecutive weeks that reached the goal; the current week counts once it gets there.
export function goalWeeks(state, goal, today = dateKey()) {
  let monday = weekStart(today);
  let weeks = 0;
  if (daysInWeek(state, monday) >= goal) weeks += 1;
  monday = addDays(monday, -7);
  while (daysInWeek(state, monday) >= goal) {
    weeks += 1;
    monday = addDays(monday, -7);
  }
  return weeks;
}

export const totalMinutes = (sessions) =>
  Math.round(sessions.reduce((sum, s) => sum + s.minutes, 0));

export function buildSummary({ name, state, goal, lessons, monday, today = dateKey() }) {
  const sunday = addDays(monday, 6);
  const week = state.sessions.filter((s) => s.date >= monday && s.date <= sunday);
  const days = daysInWeek(state, monday);
  const title = (id) => lessons.find((l) => l.id === id)?.title ?? id;
  const lines = week.map(
    (s) =>
      `  - ${s.date}: ${title(s.lessonId)} (${Math.max(1, Math.round(s.minutes))} min)` +
      (state.completed[s.lessonId] ? " [lesson finished]" : "")
  );
  const weeks = goalWeeks(state, goal, today);
  const status =
    days >= goal
      ? `Goal reached: ${days} of ${goal} days`
      : `${days} of ${goal} days`;

  return [
    `${name}: week of ${monday} to ${sunday}`,
    ``,
    status,
    `Time coding this week: ${totalMinutes(week)} min`,
    `Weeks in a row on goal: ${weeks}`,
    `Lessons finished: ${Object.keys(state.completed).length} of ${lessons.length}`,
    ``,
    `What ${name} worked on:`,
    ...(lines.length ? lines : ["  Nothing recorded this week."]),
    ``,
  ].join("\n");
}
