import { KIDS, cleanState, mergeStates, weekStart } from "../../js/progress.js";
import {
  HttpError, body, checkKid, clearCookie, handler, hashPassword, json, loadProgress, loadSettings,
  parentSettings, progressKey, read, requireUser, sendSummary, write,
} from "../lib/server.js";

const routes = {
  "GET /api/progress": async (req) => {
    const user = await requireUser(req);
    const settings = await loadSettings();
    if (user !== "parent") {
      return json({ user, state: await loadProgress(user), goal: settings.goals[user] });
    }
    const kids = await Promise.all(
      Object.keys(KIDS).map(async (kid) => [kid, await loadProgress(kid)])
    );
    return json({ user, kids: Object.fromEntries(kids), settings: parentSettings(settings) });
  },

  "POST /api/sync": async (req) => {
    const user = await requireUser(req);
    const data = await body(req);
    // A tab left open by one child must not save into the login that replaced it.
    if (user === "parent" || data.user !== user) throw new HttpError(409, "Someone else is logged in now.");
    const incoming = { ...cleanState(data.state), resetAt: 0 };
    const state = mergeStates(await loadProgress(user), incoming);
    await write(progressKey(user), state);
    return json({ state, goal: (await loadSettings()).goals[user] });
  },

  "POST /api/settings": async (req) => {
    await requireUser(req, "parent");
    const { goals, parentEmail, resendKey } = await body(req);
    const settings = await loadSettings();
    for (const kid of Object.keys(KIDS)) {
      const goal = goals?.[kid];
      if (!Number.isInteger(goal) || goal < 1 || goal > 7) {
        throw new HttpError(400, "Weekly goals must be 1 to 7 days.");
      }
      settings.goals[kid] = goal;
    }
    if (typeof parentEmail !== "string" || (parentEmail && !/^[^\s@]+@[^\s@]+$/.test(parentEmail))) {
      throw new HttpError(400, "That email address doesn't look right.");
    }
    settings.parentEmail = parentEmail;
    if (resendKey) {
      if (!/^re_\w+$/.test(resendKey)) throw new HttpError(400, "Resend keys start with re_");
      settings.resendKey = resendKey;
    }
    await write("settings", settings);
    return json({ settings: parentSettings(settings) });
  },

  "POST /api/password": async (req) => {
    await requireUser(req, "parent");
    const { kid, password } = await body(req);
    const auth = await read("auth");
    auth.users[checkKid(kid)] = hashPassword(password);
    await write("auth", auth);
    return json({ ok: true });
  },

  "POST /api/reset": async (req) => {
    await requireUser(req, "parent");
    const kid = checkKid((await body(req)).kid);
    const state = mergeStates(await loadProgress(kid), { ...cleanState({}), resetAt: Date.now() });
    await write(progressKey(kid), state);
    return json({ state });
  },

  "POST /api/send-update": async (req) => {
    await requireUser(req, "parent");
    const { today } = await body(req);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw new HttpError(400, "Missing date.");
    await sendSummary(weekStart(today));
    return json({ ok: true });
  },

  "POST /api/logout": async () => json({ ok: true }, 200, { "set-cookie": clearCookie() }),
};

export default handler(async (req) => {
  const route = routes[`${req.method} ${new URL(req.url).pathname}`];
  if (!route) throw new HttpError(404, "Not found.");
  return route(req);
});

export const config = {
  path: [
    "/api/progress", "/api/sync", "/api/settings", "/api/password",
    "/api/reset", "/api/send-update", "/api/logout",
  ],
};
