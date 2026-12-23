import { setTimeout as wait } from "node:timers/promises";
import { notifyOwner } from "./notifications.mjs";
import { resend } from "./resend.mjs";
import { origin, pool, required } from "./production.mjs";

if (required("ENABLE_DELIVERY") !== "yes") throw Error("Delivery disabled");
const send = resend(required("RESEND_KEY"), false);
const db = pool("mail");
const stop = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => stop.abort());
try {
  await db.query("SELECT 1 FROM game_mail.mail_review LIMIT 0");
  while (!stop.signal.aborted) {
    try {
      if (await notifyOwner(db, send, origin))
        console.log("Notification accepted");
      const result = await db.query(
        "SELECT 1 FROM game_mail.mail_review LIMIT 1",
      );
      if (result.rowCount) console.warn("Notification requires review");
    } catch {
      console.error("Notification attempt failed. Check queue status.");
    }
    await wait(30000, null, { signal: stop.signal }).catch(() => {});
  }
} catch {
  console.error("Worker startup failed");
  process.exitCode = 1;
} finally {
  await db.end();
}
