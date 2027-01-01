import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { GRADER } from "../js/grader.js";
import { MISSION_SOLUTIONS, SOLUTIONS } from "./solutions.js";
import { LESSONS } from "../js/lessons.js";
import { cleanState, mergeStates } from "../js/progress.js";
import { PASS_SCORE, PLANS, TEST_SIZE, UNITS, drawTest, inPlacement, isOpen, isPass, lessonsDone, points, rank } from "../js/tests.js";

const python = (code, data) => {
  const run = spawnSync("python3", ["-c", code], { input: JSON.stringify(data), encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout);
};

const GRADE_ALL = `
_watch = None
def _restart_clock(): pass
${GRADER}
print(json.dumps([_grade(s, t) for s, t in json.load(sys.stdin)]))`;

const grade = (pairs) => python(GRADE_ALL, pairs.map(([s, t]) => [s, JSON.stringify(t)]));
const passes = (pairs) => grade(pairs).map((problem) => problem === "");

test("answers to 'what does this print' match real Python", () => {
  const items = UNITS.flatMap((u) => u.questions).filter((q) => q.code && (!q.q || q.typed));
  const printed = python(
    `import contextlib, io, json, sys
out = []
for code, typed in json.load(sys.stdin):
    answers = iter(typed)
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec(code, {"input": lambda m: next(answers)})
    out.append(buf.getvalue().strip())
print(json.dumps(out))`,
    items.map((q) => [q.code, q.typed ?? []])
  );
  items.forEach((q, i) => assert.equal(q.a, printed[i], q.code));
});

test("questions have four different options and a real lesson", () => {
  for (const u of UNITS) {
    for (const q of u.questions) {
      assert.equal(new Set([q.a, ...q.x]).size, 4, q.a);
      assert.ok(u.lessons.includes(q.l));
    }
    for (const t of u.tasks) assert.ok(u.lessons.includes(t.l));
  }
  const ids = LESSONS.map((l) => l.id);
  assert.deepEqual(UNITS.flatMap((u) => u.lessons), ids.slice(0, -1));
});

test("correct code passes every test task and mission", () => {
  const tasks = UNITS.flatMap((u) => u.tasks.map((t, i) => [SOLUTIONS[u.id][i], t]));
  const missions = LESSONS.filter((l) => l.mission).map((l) => [MISSION_SOLUTIONS[l.id], l.mission]);
  assert.equal(missions.length, LESSONS.length - 1);
  for (const pairs of [tasks, missions]) {
    grade(pairs).forEach((problem, i) => assert.equal(problem, "", pairs[i][0]));
    passes(pairs.map(([, t]) => [t.starter, t])).forEach((ok, i) => assert.ok(!ok, `starter passes: ${pairs[i][1].q}`));
    passes(pairs.map(([, t], i) => [pairs[(i + 4) % pairs.length][0], t])).forEach((ok, i) =>
      // A robot program can rightly solve more than one map.
      assert.ok(!ok || pairs[i][1].cases[0].world, pairs[i][1].q)
    );
  }
});

test("the example on the lesson page doesn't already solve its mission", () => {
  const pairs = LESSONS.filter((l) => l.mission).map((l) => [l.starter, l.mission]);
  passes(pairs).forEach((ok, i) => assert.ok(!ok, pairs[i][1].q));
});

test("hard-coded answers and wrong robots fail with a helpful message", () => {
  const [mia, hits] = UNITS[0].tasks;
  const wave = UNITS[1].tasks[2];
  const maze = LESSONS.find((l) => l.id === "maze").mission;
  const robot = LESSONS.find((l) => l.id === "robot").mission;
  const messages = grade([
    [mia.starter + `print("Mia reached level 4!")`, mia],
    [hits.starter + "print(40)", hits],
    [`print("Wave 1\\nWave 2\\nWave 3\\nWave 4\\nWave 5") # for`, wave],
    ["robot.move()\nrobot.move()", robot],
    ["robot.turn_left()", robot],
    ["while not robot.at_goal():\n    robot.wall_left()\n    robot.turn_left()", maze],
    ["print(oops)", mia],
    ["print('a'", mia],
  ]);
  const expected = [/different one/, /different one/, /haven't used/, /bumped into a wall/, /before it reached/, /battery/, /line 1.*oops/, /can't read line 1/];
  messages.forEach((m, i) => assert.match(m, expected[i]));
});

test("points and ranks grow with progress", () => {
  const s = cleanState({});
  assert.equal(points(s), 0);
  assert.equal(rank(0).name, "Rookie");
  for (const l of LESSONS) s.completed[l.id] = 1;
  for (const u of UNITS) s.tests[u.id] = [{ ts: 1, score: 11, total: 12 }];
  assert.equal(rank(points(s)).name, "Robot Commander");
  assert.equal(rank(points(s)).next, undefined);
});

test("each draw has 12 questions covering every lesson, and retakes change", () => {
  for (const unit of UNITS) {
    for (const plan of Object.values(PLANS)) {
      for (let i = 0; i < 50; i++) {
        const first = drawTest(unit, plan);
        assert.equal(first.length, TEST_SIZE);
        assert.equal(new Set(first.map((q) => q.key)).size, TEST_SIZE);
        assert.deepEqual(new Set(first.map((q) => q.l)), new Set(unit.lessons));
        assert.equal(first.some((q) => q.hard), plan.advanced);
        const again = drawTest(unit, plan, first.map((q) => q.key)).map((q) => q.key);
        assert.ok(first.filter((q) => !again.includes(q.key)).length >= 3);
      }
    }
  }
});

test("passing takes more than 90%", () => {
  assert.equal(PASS_SCORE, 11);
  assert.ok(!isPass({ score: 9, total: 10 }));
});

const open = (state, kid) =>
  [...LESSONS, ...UNITS].filter((s) => isOpen(state, PLANS[kid], s)).map((s) => s.id);
const attempt = (score, ts = 1) => ({ ts, score, total: 12 });

test("Lucas works through lessons, then the test, then the next group", () => {
  const s = cleanState({});
  assert.deepEqual(open(s, "lucas"), UNITS[0].lessons);
  for (const id of UNITS[0].lessons) s.completed[id] = 1;
  assert.ok(open(s, "lucas").includes("test-1"));
  s.tests["test-1"] = [attempt(10)];
  assert.ok(!open(s, "lucas").includes("input"));
  s.tests["test-1"].push(attempt(11, 2));
  assert.ok(open(s, "lucas").includes("input"));
  assert.ok(!open(s, "lucas").includes("test-2"));
});

test("Ethan is placed by tests, then follows the same rules", () => {
  const s = cleanState({});
  assert.deepEqual(open(s, "ethan"), ["test-1"]);
  s.tests["test-1"] = [attempt(12)];
  assert.deepEqual(open(s, "ethan"), [...UNITS[0].lessons, "test-1", "test-2"]);
  assert.equal(lessonsDone(s, LESSONS), 4);
  s.tests["test-2"] = [attempt(6)];
  assert.ok(!inPlacement(s, PLANS.ethan));
  assert.deepEqual(open(s, "ethan"), [...UNITS[0].lessons, ...UNITS[1].lessons, "test-1"]);
  s.tests["test-2"].push(attempt(12, 2));
  assert.ok(!open(s, "ethan").includes("test-3"));
  assert.ok(open(s, "ethan").includes("lists"));
});

test("testing out of everything opens the last lesson", () => {
  const s = cleanState({ tests: Object.fromEntries(UNITS.map((u) => [u.id, [attempt(12)]])) });
  assert.ok(open(s, "ethan").includes("next"));
});

test("test attempts merge across devices and clear on reset", () => {
  const a = cleanState({ tests: { "test-1": [attempt(5, 10)] } });
  const b = cleanState({ tests: { "test-1": [attempt(12, 20), { ts: 3, score: 99, total: 12 }] } });
  const ab = mergeStates(a, b);
  assert.deepEqual(ab, mergeStates(b, a));
  assert.deepEqual(ab.tests["test-1"].map((t) => t.score), [5, 12]);
  assert.deepEqual(mergeStates(ab, cleanState({ resetAt: 30 })).tests, {});
});
