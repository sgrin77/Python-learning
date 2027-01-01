import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays, buildSummary, cleanState, daysInWeek, goalWeeks, mergeStates, streakDays, weekStart,
} from "../js/progress.js";

const session = (date, lessonId = "loops", minutes = 10, ts = Date.parse(date)) => ({ date, lessonId, minutes, ts });
const state = (...sessions) => cleanState({ sessions });

test("weeks run Monday to Sunday, including both ends", () => {
  assert.equal(weekStart("2027-01-03"), "2026-12-28");
  assert.equal(weekStart("2027-01-04"), "2027-01-04");
  const s = state(session("2026-12-27"), session("2026-12-28"), session("2027-01-03"), session("2027-01-04"));
  assert.equal(daysInWeek(s, "2026-12-28"), 2);
});

test("several lessons in one day count as one day", () => {
  const s = state(session("2027-01-04", "loops"), session("2027-01-04", "lists"));
  assert.equal(daysInWeek(s, "2027-01-04"), 1);
});

test("date steps survive daylight saving", () => {
  assert.equal(addDays("2026-03-08", 1), "2026-03-09");
  assert.equal(addDays("2026-11-01", 1), "2026-11-02");
});

test("streak and goal weeks", () => {
  const s = state(...["2026-12-21", "2026-12-23", "2026-12-25", "2026-12-28", "2026-12-29", "2026-12-30"].map((d) => session(d)));
  assert.equal(streakDays(s, "2026-12-31"), 3);
  assert.equal(goalWeeks(s, 3, "2027-01-05"), 2);
  assert.equal(goalWeeks(s, 3, "2027-01-12"), 0);
});

test("merging two devices keeps everything, in either order, repeatably", () => {
  const a = cleanState({ sessions: [session("2027-01-04", "loops", 5)], completed: { hello: 10 }, code: { loops: { text: "old", ts: 1 } } });
  const b = cleanState({ sessions: [session("2027-01-04", "loops", 9), session("2027-01-05")], completed: { math: 20 }, code: { loops: { text: "new", ts: 2 } } });
  const ab = mergeStates(a, b);
  assert.deepEqual(ab, mergeStates(b, a));
  assert.deepEqual(mergeStates(ab, a), ab);
  assert.equal(ab.sessions.length, 2);
  assert.equal(ab.sessions[0].minutes, 9);
  assert.deepEqual(ab.completed, { hello: 10, math: 20 });
  assert.equal(ab.code.loops.text, "new");
});

test("a reset is not undone by a device that still has old progress", () => {
  const device = cleanState({ sessions: [session("2027-01-04")], completed: { hello: 10 }, code: { hello: { text: "x", ts: 5 } } });
  const merged = mergeStates(device, cleanState({ resetAt: Date.parse("2027-01-06") }));
  assert.deepEqual(merged.sessions, []);
  assert.deepEqual(merged.completed, {});
  assert.equal(merged.code.hello.text, "x");
});

test("bad data is dropped", () => {
  const s = cleanState({
    sessions: [null, { date: "<b>", lessonId: "x" }, session("2027-01-04", "<img>"), session("2027-01-04", "loops", -5)],
    completed: { "__proto__": 1, hello: "x" }, code: { hello: { text: 5 } },
  });
  assert.equal(s.sessions.length, 1);
  assert.equal(s.sessions[0].minutes, 0);
  assert.deepEqual(s.completed, {});
  assert.deepEqual(s.code, {});
});

test("summary covers only the requested week", () => {
  const text = buildSummary({
    state: state(session("2026-12-28"), session("2027-01-04")),
    name: "Ethan", goal: 3, lessons: [{ id: "loops", title: "Loops" }], monday: "2026-12-28", today: "2027-01-03",
  });
  assert.match(text, /^Ethan: week of 2026-12-28/);
  assert.match(text, /1 of 3 days/);
  assert.match(text, /2026-12-28: Loops \(10 min\)/);
  assert.doesNotMatch(text, /2027-01-04:/);
});
