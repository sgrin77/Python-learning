import { LESSONS } from "./lessons.js";
import {
  buildSummary, cleanState, dateKey, daysInWeek, goalWeeks, totalMinutes, weekStart,
} from "./progress.js";
import { renderCalendar } from "./calendar.js";
import { post } from "./api.js";

const $ = (id) => document.getElementById(id);
let state = cleanState(null);
let settings = null;

function renderProgress() {
  const goal = settings.weeklyGoal;
  const days = daysInWeek(state);
  const { sessions } = state;
  $("goal-display").textContent = goal;
  $("days-this-week").textContent = days;
  $("week-bar").style.width = `${Math.min(100, (days / goal) * 100)}%`;
  $("week-status").textContent =
    days >= goal ? "🎉 Lucas hit the weekly goal!" : `${goal - days} more to reach the goal.`;
  $("goal-weeks").textContent = goalWeeks(state, goal);
  $("lessons-done").textContent = Object.keys(state.completed).length;
  $("lessons-total").textContent = LESSONS.length;
  $("total-time").textContent = totalMinutes(sessions);
  $("last-session").textContent = sessions.at(-1)?.date ?? "none yet";
  renderCalendar($("calendar"), state, 12);

  $("session-log").replaceChildren(
    ...[...sessions].reverse().map((s) => {
      const row = document.createElement("tr");
      const title = LESSONS.find((l) => l.id === s.lessonId)?.title ?? s.lessonId;
      for (const text of [s.date, title, `${Math.max(1, Math.round(s.minutes))} min`]) {
        row.insertCell().textContent = text;
      }
      return row;
    })
  );
  $("log-empty").hidden = sessions.length > 0;
  $("summary-preview").textContent = buildSummary({
    state, goal, lessons: LESSONS, monday: weekStart(),
  });
}

function renderSettings() {
  $("parent-email").value = settings.parentEmail;
  $("weekly-goal").value = settings.weeklyGoal;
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
    weeklyGoal: Number($("weekly-goal").value),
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
  await post("password", { password: $("lucas-password").value });
  form.reset();
  return "Changed. Lucas needs to log in again with the new password.";
});

onSubmit("reset-form", async () => {
  if (!confirm("Erase Lucas's session history and finished lessons? This can't be undone.")) return "";
  state = cleanState((await post("reset")).state);
  renderProgress();
  return "Progress erased. Lucas's saved code was kept.";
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
    state = cleanState(data.state);
    settings = data.settings;
    renderSettings();
    renderProgress();
    $("dashboard").hidden = false;
  }
}
