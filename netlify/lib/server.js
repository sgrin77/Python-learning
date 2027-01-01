import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { KIDS, addDays, buildSummary, cleanState } from "../../js/progress.js";
import { LESSONS } from "../../js/lessons.js";

const COOKIE = "lab_session";
const SESSION_DAYS = 30;
const MAX_BODY = 1_000_000;

const store = () => getStore({ name: "game-lab", consistency: "strong" });

export const read = (key) => store().get(key, { type: "json" });
export const write = (key, value) => store().setJSON(key, value);

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const json = (body, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });

export const handler = (fn) => async (req) => {
  try {
    return await fn(req);
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    console.error(err);
    return json({ error: "Something went wrong on the server." }, 500);
  }
};

// Requiring JSON blocks cross-site form posts, on top of the SameSite cookie.
export async function body(req) {
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    throw new HttpError(415, "Expected JSON.");
  }
  const text = await req.text();
  if (text.length > MAX_BODY) throw new HttpError(413, "Too much data.");
  try {
    return JSON.parse(text) ?? {};
  } catch {
    throw new HttpError(400, "Invalid JSON.");
  }
}

export function safeEqual(a, b) {
  const digest = (v) => createHmac("sha256", "compare").update(String(v)).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function hashSecret(secret) {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: scryptSync(secret, salt, 32).toString("hex") };
}

export function hashPassword(password) {
  if (typeof password !== "string" || password.length < 8 || password.length > 200) {
    throw new HttpError(400, "Passwords need at least 8 characters.");
  }
  return hashSecret(password);
}

export const checkPassword = (password, account) =>
  typeof password === "string" &&
  password.length <= 200 &&
  safeEqual(scryptSync(password, account.salt, 32).toString("hex"), account.hash);

// The password hash is part of the signature, so changing a password ends its sessions.
const sign = (auth, user, expires) =>
  createHmac("sha256", auth.secret)
    .update(`${user}.${expires}.${auth.users[user].hash}`)
    .digest("hex");

const cookie = (value, maxAge) =>
  `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

export function sessionCookie(auth, user) {
  const expires = Date.now() + SESSION_DAYS * 86_400_000;
  return cookie(`${user}.${expires}.${sign(auth, user, expires)}`, SESSION_DAYS * 86_400);
}

export const clearCookie = () => cookie("", 0);

// role is "parent", "kid", or nothing for any login.
export async function requireUser(req, role) {
  const raw = req.headers.get("cookie")?.match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`))?.[1];
  const auth = await read("auth");
  if (!auth) throw new HttpError(401, "setup-needed");
  const [user, expires, signature] = (raw ?? "").split(".");
  const valid =
    Object.hasOwn(auth.users, user) &&
    Number(expires) > Date.now() &&
    safeEqual(signature, sign(auth, user, expires));
  if (!valid) throw new HttpError(401, "Please log in.");
  if (role && (user === "parent") !== (role === "parent")) throw new HttpError(403, "Not allowed for this login.");
  return user;
}

export const progressKey = (kid) => `progress-${kid}`;

export const loadProgress = async (kid) => cleanState(await read(progressKey(kid)));

export function checkKid(kid) {
  if (typeof kid !== "string" || !Object.hasOwn(KIDS, kid)) throw new HttpError(400, "Unknown child.");
  return kid;
}

export async function loadSettings() {
  const saved = (await read("settings")) ?? {};
  const goals = Object.fromEntries(Object.keys(KIDS).map((kid) => [kid, saved.goals?.[kid] ?? 3]));
  return { parentEmail: "", resendKey: "", ...saved, goals };
}

export const parentSettings = ({ goals, parentEmail, resendKey }) => ({
  goals,
  parentEmail,
  emailReady: Boolean(parentEmail && resendKey),
});

export async function sendSummary(monday) {
  const settings = await loadSettings();
  if (!settings.parentEmail || !settings.resendKey) {
    throw new HttpError(400, "Add your email address and Resend key first.");
  }
  const summaries = await Promise.all(
    Object.entries(KIDS).map(async ([kid, name]) =>
      buildSummary({
        name,
        state: await loadProgress(kid),
        goal: settings.goals[kid],
        lessons: LESSONS,
        monday,
        today: addDays(monday, 6),
      })
    )
  );
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${settings.resendKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: "Python Game Lab <onboarding@resend.dev>",
      to: [settings.parentEmail],
      subject: `Coding update: ${Object.values(KIDS).join(" and ")} (week of ${monday})`,
      text: summaries.join("\n\n"),
    }),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new HttpError(502, `Resend refused the email: ${detail.message ?? res.status}`);
  }
}
