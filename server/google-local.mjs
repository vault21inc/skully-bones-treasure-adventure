import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import pg from "pg";
import fastify from "fastify";
import { preview } from "vite";
import { createApp, store } from "./app.mjs";
import { socialAuth } from "./oauth.ts";

const host = "127.0.0.1",
  port = 54324,
  origin = "http://" + host + ":" + port;
const keys = JSON.parse(
  readFileSync(homedir() + "/.skully-bones/google-local/keys.json", "utf8"),
);
if (!keys.GAME_PASS) throw Error("Run local setup first");
const pool = new pg.Pool({
  host,
  port: 54322,
  database: "postgres",
  user: "skully_local",
  password: keys.GAME_PASS,
  ssl: false,
  max: 5,
});
const db = store(pool);
await db.query("SELECT digest FROM local_login.sessions LIMIT 0");
const appleEnabled = process.env.SKULLY_APPLE_SIGN_IN === "enabled";
if (appleEnabled)
  await db.query("SELECT provider FROM local_login.sessions LIMIT 0");
const oauth = socialAuth(db, origin, "http://127.0.0.1:54323", {
  appleEnabled,
});
// Keep Google preview usable before the owner has been pinned.
const home = homedir() + "/.skully-bones/google-local/";
const adminAccountId = existsSync(home + "admin-uuid")
  ? readFileSync(home + "admin-uuid", "utf8").trim()
  : undefined;
const reports = adminAccountId
  ? new pg.Pool({
      host,
      port: 54322,
      database: "postgres",
      user: "skully_reports_local",
      password: readFileSync(home + "reports-db-password", "utf8").trim(),
      max: 2,
      ssl: false,
      statement_timeout: 10000,
    })
  : undefined;
if (reports)
  await reports.query(
    "SELECT mail_attempts FROM private.account_visits LIMIT 0",
  );
const app = createApp(fastify, {
  db,
  origin,
  localPreview: true,
  verify: oauth.verify,
  appleEnabled,
  adminAccountId,
  reports,
  adminPage: readFileSync(
    new URL("../dist/admin.html", import.meta.url),
    "utf8",
  ),
});
oauth.mount(app);
await app.ready();
const server = await preview({
  configFile: false,
  envFile: false,
  preview: { host, port, strictPort: true },
  plugins: [
    {
      name: "local-google",
      configurePreviewServer(vite) {
        vite.middlewares.use((req, res, next) => {
          if (req.headers.host !== host + ":" + port) {
            res.statusCode = 403;
            res.end();
            return;
          }
          if (req.url.split("?")[0] === "/admin.html") {
            res.writeHead(302, { location: "/admin" });
            res.end();
            return;
          }
          if (/^\/(api|auth|admin)(\/|$)/.test(req.url.split("?")[0]))
            app.routing(req, res);
          else next();
        });
      },
    },
  ],
});
console.log("Google preview " + origin);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, async () => {
    await server.close();
    await app.close();
    await reports?.end();
    await pool.end();
  });
