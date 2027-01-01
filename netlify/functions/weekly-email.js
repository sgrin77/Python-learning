import { addDays, weekStart } from "../../js/progress.js";
import { loadSettings, sendSummary } from "../lib/server.js";

export default async () => {
  const { parentEmail, resendKey } = await loadSettings();
  if (!parentEmail || !resendKey) {
    console.log("Weekly email is not set up yet; skipping.");
    return;
  }
  await sendSummary(addDays(weekStart(), -7));
};

// Monday 13:00 UTC, so the whole previous Monday-Sunday week is finished.
export const config = { schedule: "0 13 * * 1" };
