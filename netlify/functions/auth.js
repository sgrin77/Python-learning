import { randomBytes } from "node:crypto";
import { KIDS } from "../../js/progress.js";
import {
  HttpError, body, checkPassword, handler, hashPassword, hashSecret, json, read, safeEqual, sessionCookie, write,
} from "../lib/server.js";

async function setup({ code, passwords }) {
  const expected = process.env.SETUP_CODE;
  const existing = await read("auth");
  // A new SETUP_CODE in Netlify allows setup to run again if the parent password is lost.
  const used = existing && checkPassword(expected ?? "", existing.usedCode);
  if (!expected || used) throw new HttpError(400, "Setup is already finished.");
  if (!safeEqual(code ?? "", expected)) throw new HttpError(400, "That setup code isn't right.");
  const names = ["parent", ...Object.keys(KIDS)];
  if (new Set(names.map((n) => passwords?.[n])).size < names.length) {
    throw new HttpError(400, "Use a different password for each person.");
  }
  const auth = {
    secret: randomBytes(32).toString("hex"),
    usedCode: hashSecret(expected),
    users: Object.fromEntries(names.map((n) => [n, hashPassword(passwords[n])])),
  };
  await write("auth", auth);
  return json({ user: "parent" }, 200, { "set-cookie": sessionCookie(auth, "parent") });
}

async function login({ user, password }) {
  const auth = await read("auth");
  if (!auth) throw new HttpError(409, "setup-needed");
  const name = String(user ?? "").trim().toLowerCase();
  const known = Object.hasOwn(auth.users, name);
  const ok = checkPassword(password, auth.users[known ? name : "parent"]);
  if (!known || !ok) throw new HttpError(401, "Wrong username or password.");
  return json({ user: name }, 200, { "set-cookie": sessionCookie(auth, name) });
}

export default handler(async (req) => {
  const data = await body(req);
  return new URL(req.url).pathname === "/api/setup" ? setup(data) : login(data);
});

export const config = {
  path: ["/api/login", "/api/setup"],
  method: "POST",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
