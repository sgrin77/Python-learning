import { LESSONS } from "./lessons.js";
import {
  KIDS, buildSummary, cleanState, dateKey, daysInWeek, goalWeeks, totalMinutes, weekStart,
} from "./progress.js";
import { UNITS, lessonsDone, passed, points, rank } from "./tests.js";
import { renderCalendar } from "./calendar.js";
import { post } from "./api.js";

const $ = (id) => document.getElementById(id);
let kids = {};
let kid = Object.keys(KIDS)[0];
let settings = null;

function renderProgress() {
  const state = kids[kid];
  const name = KIDS[kid];
  const goal = settings.goals[kid];
  for (const tab of $("kid-tabs").children) tab.classList.toggle("active", tab.dataset.kid === kid);
  for (const el of document.querySelectorAll(".kid-name")) el.textContent = name;
  $("see-lessons").href = `index.html?kid=${kid}`;
  const days = daysInWeek(state);
  const { sessions } = state;
  $("goal-display").textContent = goal;
  $("days-this-week").textContent = days;
  $("week-bar").style.width = `${Math.min(100, (days / goal) * 100)}%`;
  $("week-status").textContent =
    days >= goal ? `🎉 ${name} hit the weekly goal!` : `${goal - days} more to reach the goal.`;
  $("goal-weeks").textContent = goalWeeks(state, goal);
  $("rank").textContent = `${rank(points(state)).name} (${points(state)} points)`;
  $("lessons-done").textContent = lessonsDone(state, LESSONS);
  $("lessons-total").textContent = LESSONS.length;
  $("total-time").textContent = totalMinutes(sessions);
  $("last-session").textContent = sessions.at(-1)?.date ?? "none yet";
  renderCalendar($("calendar"), state, 12);

  $("session-log").replaceChildren(
    ...[...sessions].reverse().map((s) => {
      const row = document.createElement("tr");
      const title = [...LESSONS, ...UNITS].find((l) => l.id === s.lessonId)?.title ?? s.lessonId;
      for (const text of [s.date, title, `${Math.max(1, Math.round(s.minutes))} min`]) {
        row.insertCell().textContent = text;
      }
      return row;
    })
  );
  $("test-log").replaceChildren(
    ...UNITS.map((unit) => {
      const attempts = state.tests[unit.id] ?? [];
      const row = document.createElement("tr");
      const best = Math.max(0, ...attempts.map((t) => Math.round((t.score / t.total) * 100)));
      const status = passed(state, unit) ? "✅ Passed" : attempts.length ? "Not yet" : "Not taken";
      for (const text of [unit.title, status, attempts.length ? `${best}%` : "", attempts.length || ""]) {
        row.insertCell().textContent = text;
      }
      return row;
    })
  );
  $("log-empty").hidden = sessions.length > 0;
  $("summary-preview").textContent = Object.entries(KIDS)
    .map(([id, kidName]) =>
      buildSummary({
        name: kidName, state: kids[id], goal: settings.goals[id], lessons: LESSONS, monday: weekStart(),
      })
    )
    .join("\n\n");
}

function renderSettings() {
  $("parent-email").value = settings.parentEmail;
  for (const id of Object.keys(KIDS)) $(`goal-${id}`).value = settings.goals[id];
  $("resend-key").value = "";
  $("email-status").textContent = settings.emailReady
    ? "✅ Weekly emails are on. They arrive every Monday morning."
    : "Weekly emails are off until you add your email address and Resend key.";
  $("btn-send").disabled = !settings.emailReady;
}

function onSubmit(formId, action) {
  $(formId).addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const message = form.querySelector(".form-message");
    const button = form.querySelector("button");
    button.disabled = true;
    message.textContent = "Working…";
    try {
      message.textContent = await action(form);
    } catch (err) {
      message.textContent = err.message;
    } finally {
      button.disabled = false;
    }
  });
}

onSubmit("settings-form", async () => {
  const reply = await post("settings", {
    goals: Object.fromEntries(Object.keys(KIDS).map((id) => [id, Number($(`goal-${id}`).value)])),
    parentEmail: $("parent-email").value.trim(),
    resendKey: $("resend-key").value.trim(),
  });
  settings = reply.settings;
  renderSettings();
  renderProgress();
  return "Saved.";
});

onSubmit("send-form", async () => {
  await post("send-update", { today: dateKey() });
  return "Sent. Check your inbox (and the spam folder the first time).";
});

onSubmit("password-form", async (form) => {
  await post("password", { kid, password: $("kid-password").value });
  form.reset();
  return `Changed. ${KIDS[kid]} needs to log in again with the new password.`;
});

onSubmit("reset-form", async () => {
  if (!confirm(`Erase ${KIDS[kid]}'s session history and finished lessons? This can't be undone.`)) return "";
  kids[kid] = cleanState((await post("reset", { kid })).state);
  renderProgress();
  return `Progress erased. ${KIDS[kid]}'s saved code was kept.`;
});

$("kid-tabs").addEventListener("click", (e) => {
  if (!e.target.dataset.kid) return;
  kid = e.target.dataset.kid;
  for (const id of ["password-form", "reset-form"]) {
    $(id).reset();
    $(id).querySelector(".form-message").textContent = "";
  }
  renderProgress();
});

$("btn-logout").addEventListener("click", async () => {
  await post("logout");
  location.href = "login.html";
});

const res = await fetch("/api/progress").catch(() => null);
if (res?.status === 401) {
  location.href = "login.html";
} else if (!res?.ok) {
  $("load-error").hidden = false;
} else {
  const data = await res.json();
  if (data.user !== "parent") {
    location.href = "index.html";
  } else {
    kids = Object.fromEntries(Object.keys(KIDS).map((id) => [id, cleanState(data.kids[id])]));
    settings = data.settings;
    renderSettings();
    renderProgress();
    $("dashboard").hidden = false;
  }
}
