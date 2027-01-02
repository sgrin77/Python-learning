import { addDays, dateKey, weekStart } from "./progress.js";

export function renderCalendar(container, state, weeks) {
  const days = new Set(state.sessions.map((s) => s.date));
  const today = dateKey();
  const start = addDays(weekStart(today), -7 * (weeks - 1));
  const grid = document.createElement("div");
  grid.className = "cal-grid";

  const cell = (className, text, title = "") => {
    const el = document.createElement("div");
    el.className = className;
    el.textContent = text;
    el.title = title;
    grid.append(el);
  };

  for (const label of ["M", "T", "W", "T", "F", "S", "S"]) cell("cal-h", label);
  for (let i = 0; i < weeks * 7; i++) {
    const day = addDays(start, i);
    const classes = ["cal-cell"];
    if (day > today) classes.push("future");
    if (days.has(day)) classes.push("done");
    cell(classes.join(" "), Number(day.slice(8)), days.has(day) ? `${day}: coded` : day);
  }
  container.replaceChildren(grid);
}
