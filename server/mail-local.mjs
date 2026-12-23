import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { setTimeout as wait } from "node:timers/promises";
import pg from "pg";
import { notifyOwner } from "./notifications.mjs";
import { resend } from "./resend.mjs";

const mode = process.argv[2] ?? "--status";
if (!["--status", "--once", "--watch"].includes(mode))
  throw Error("Use --status, --once or --watch");
const read = (name) =>
  readFileSync(
    homedir() + "/.skully-bones/google-local/" + name,
    "utf8",
  ).trim();
const send =
  mode === "--status" ? null : resend(read("resend-development.key"), true);
const db = new pg.Pool({
  host: "127.0.0.1",
  port: 54322,
  database: "postgres",
  user: "skully_mail_local",
  password: read("mail-db-password"),
  ssl: false,
  max: 1,
  connectionTimeoutMillis: 5000,
  statement_timeout: 10000,
});
const stop = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => stop.abort());
db.on("error", () => console.error("Mail database connection interrupted"));
try {
  do {
    try {
      const {
        rows: [counts],
      } = await db.query(
        "SELECT count(*) FILTER(WHERE sent_at IS NULL) AS pending, count(sent_at) AS accepted, (SELECT count(*) FROM local_mail.mail_review) AS review FROM private.account_visits",
      );
      if (mode !== "--watch" || Number(counts.review)) console.log(counts);
      if (send && (await notifyOwner(db, send, null)))
        console.log("Resend accepted the development notification.");
    } catch {
      console.error(
        "Mail worker failed. Check local database, credentials and queue status.",
      );
      if (mode !== "--watch") process.exitCode = 1;
    }
    if (mode !== "--watch") break;
    await wait(30000, null, { signal: stop.signal }).catch(() => {});
  } while (!stop.signal.aborted);
} finally {
  await db.end();
}
