import { UNITS_1 } from "./units1.js";
import { UNITS_2 } from "./units2.js";
import { UNITS_3 } from "./units3.js";

// A test closes each group of lessons. Scoring above 90% unlocks the next group.
export const PLANS = {
  lucas: { advanced: false, placement: false },
  ethan: { advanced: true, placement: true },
};
export const DEFAULT_PLAN = { advanced: false, placement: false };

export const UNITS = [...UNITS_1, ...UNITS_2, ...UNITS_3];

export const TEST_SIZE = 12;
export const isPass = ({ score, total }) => score / total > 0.9;
export const PASS_SCORE = Array.from({ length: TEST_SIZE + 1 }, (_, score) => score).find((score) =>
  isPass({ score, total: TEST_SIZE })
);

export const passed = (state, unit) => (state.tests[unit.id] ?? []).some(isPass);

// A passed test covers its lessons, so testing out of a group counts as finishing it.
export const lessonDone = (state, lessonId) =>
  Boolean(state.completed[lessonId]) ||
  UNITS.some((u) => u.lessons.includes(lessonId) && passed(state, u));

export const lessonsDone = (state, lessons) =>
  lessons.filter((l) => lessonDone(state, l.id)).length;

const LEVEL_OF = (unit) => (UNITS_3.includes(unit) ? 3 : UNITS_2.includes(unit) ? 2 : 1);

export const LEVELS = [
  { title: "Level 1: Python Basics", first: UNITS_1[0].lessons[0] },
  { title: "Level 2: Real Games", first: UNITS_2[0].lessons[0] },
  { title: "Level 3: Robots", first: UNITS_3[0].lessons[0] },
];

const RANKS = [
  [0, "Rookie"],
  [60, "Code Cadet"],
  [180, "Bug Hunter"],
  [320, "Game Maker"],
  [600, "Game Master"],
  [850, "Robot Pilot"],
  [1100, "Robot Commander"],
];

// Missions and tests are worth more at higher levels; a perfect test earns a bonus.
export function points(state) {
  let total = 0;
  for (const unit of UNITS) {
    const level = LEVEL_OF(unit);
    total += unit.lessons.filter((id) => state.completed[id]).length * 10 * level;
    if (passed(state, unit)) total += 50 * level;
    if ((state.tests[unit.id] ?? []).some((t) => t.score === t.total)) total += 25;
  }
  return total;
}

export function rank(total) {
  const at = RANKS.findLastIndex(([needed]) => total >= needed);
  return { name: RANKS[at][1], next: RANKS[at + 1] && { needed: RANKS[at + 1][0], name: RANKS[at + 1][1] } };
}

// Placement runs test after test until the first miss.
export const inPlacement = (state, plan) =>
  plan.placement &&
  !Object.values(state.tests).flat().some((attempt) => !isPass(attempt)) &&
  !UNITS.every((u) => passed(state, u));

export function isOpen(state, plan, step) {
  const at = UNITS.findIndex((u) => !passed(state, u));
  const reached = at === -1 ? UNITS.length : at;
  const unit = UNITS.findIndex((u) => u.id === step.id || u.lessons.includes(step.id));
  const group = unit === -1 ? UNITS.length : unit;
  if (group !== reached) return group < reached;
  const placing = inPlacement(state, plan);
  if (!UNITS[group]) return true;
  if (step.id !== UNITS[group].id) return !placing;
  return placing || UNITS[group].lessons.every((id) => state.completed[id]);
}

export function shuffle(items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Spreads picks across the lessons, preferring questions not seen on the last try.
function pick(pool, count, seen) {
  const byLesson = new Map();
  for (const item of shuffle(pool).sort((a, b) => seen.has(a.key) - seen.has(b.key))) {
    byLesson.set(item.l, [...(byLesson.get(item.l) ?? []), item]);
  }
  const groups = shuffle([...byLesson.values()]);
  const out = [];
  while (out.length < count) {
    for (const group of groups) if (group.length && out.length < count) out.push(group.shift());
  }
  return out;
}

export function drawTest(unit, { advanced }, lastKeys = []) {
  const seen = new Set(lastKeys);
  const key = (kind) => (item, i) => ({ ...item, kind, key: `${kind}${i}` });
  const questions = unit.questions.map(key("q"));
  const tasks = unit.tasks.map(key("t"));
  const regular = (items) => items.filter((i) => !i.hard);
  const hard = (items) => items.filter((i) => i.hard);
  return advanced
    ? [
        ...shuffle([...pick(regular(questions), 6, seen), ...hard(questions)]),
        ...pick(regular(tasks), 2, seen),
        ...hard(tasks),
      ]
    : [...shuffle(pick(regular(questions), 10, seen)), ...pick(regular(tasks), 2, seen)];
}
