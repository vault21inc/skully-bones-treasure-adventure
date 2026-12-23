import fastify from "fastify";
import pg from "pg";
import { createApp, store } from "./app.mjs";

// Guest-only entry point. Never fall back to the system PostgreSQL login.
const { SKULLY_DATABASE_URL: url, SKULLY_ORIGIN: origin } = process.env;
if (
  !url ||
  !origin ||
  !new URL(url).username ||
  ["postgres", "supabase_admin"].includes(new URL(url).username)
)
  throw Error("A dedicated game database login and HTTPS origin are required");
const pool = new pg.Pool({
  connectionString: url,
  max: 4,
  connectionTimeoutMillis: 3000,
  statement_timeout: 5000,
});
pool.on("error", () => console.error("Game database connection interrupted"));
const app = createApp(fastify, { origin, db: store(pool) });
app.addHook("onClose", async () => pool.end());
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => void app.close());
await app.listen({ host: "127.0.0.1", port: 3100 });
