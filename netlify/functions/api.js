import { cleanState, mergeStates, weekStart } from "../../js/progress.js";
import {
  HttpError, body, clearCookie, handler, hashPassword, json, loadProgress, loadSettings,
  publicSettings, read, requireUser, sendSummary, write,
} from "../lib/server.js";

const routes = {
  "GET /api/progress": async (req) => {
    const user = await requireUser(req);
    const [state, settings] = await Promise.all([loadProgress(), loadSettings()]);
    return json({ user, state, settings: publicSettings(settings, user) });
  },

  "POST /api/sync": async (req) => {
    const user = await requireUser(req, "lucas");
    const incoming = { ...cleanState(await body(req)), resetAt: 0 };
    const state = mergeStates(await loadProgress(), incoming);
    await write("progress", state);
    return json({ user, state, settings: publicSettings(await loadSettings(), user) });
  },

  "POST /api/settings": async (req) => {
    const user = await requireUser(req, "parent");
    const { weeklyGoal, parentEmail, resendKey } = await body(req);
    const settings = await loadSettings();
    if (!Number.isInteger(weeklyGoal) || weeklyGoal < 1 || weeklyGoal > 7) {
      throw new HttpError(400, "The weekly goal must be 1 to 7 days.");
    }
    if (typeof parentEmail !== "string" || (parentEmail && !/^[^\s@]+@[^\s@]+$/.test(parentEmail))) {
      throw new HttpError(400, "That email address doesn't look right.");
    }
    settings.weeklyGoal = weeklyGoal;
    settings.parentEmail = parentEmail;
    if (resendKey) {
      if (!/^re_\w+$/.test(resendKey)) throw new HttpError(400, "Resend keys start with re_");
      settings.resendKey = resendKey;
    }
    await write("settings", settings);
    return json({ settings: publicSettings(settings, user) });
  },

  "POST /api/password": async (req) => {
    await requireUser(req, "parent");
    const { password } = await body(req);
    const auth = await read("auth");
    auth.users.lucas = hashPassword(password);
    await write("auth", auth);
    return json({ ok: true });
  },

  "POST /api/reset": async (req) => {
    await requireUser(req, "parent");
    await body(req);
    const state = mergeStates(await loadProgress(), { ...cleanState({}), resetAt: Date.now() });
    await write("progress", state);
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
