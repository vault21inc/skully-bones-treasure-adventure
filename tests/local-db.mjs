import { mkdtemp, rmdir } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import pg from "pg";
import { store } from "../server/app.mjs";

/** Exercise the production pg adapter without credentials or a TCP listener.
 * PGlite has one underlying session, so use exactly one checked-out connection. */
export async function localDatabase(production = false, apple = false) {
  const directory = await mkdtemp("/tmp/skully-db-");
  const db = new PGlite();
  const socket = new PGLiteSocketServer({
    db,
    path: directory + "/.s.PGSQL.5432",
  });
  const pool = new pg.Pool({
    host: directory,
    port: 5432,
    user: "postgres",
    database: "postgres",
    ssl: false,
    max: 1,
    connectionTimeoutMillis: 5000,
  });
  const sql = (name) =>
    readFileSync(new URL("../server/" + name, import.meta.url), "utf8");
  let listening = false;
  async function close() {
    await pool.end();
    if (listening) await socket.stop();
    await db.close();
    await rmdir(directory);
  }
  try {
    await db.exec(
      "CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY); CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;",
    );
    await db.exec(
      sql("tables.sql")
        .replace(/^\\set .*$/gm, "")
        .replace(/^\\ir (.*)$/gm, (_, file) => sql(file)),
    );
    if (production) {
      await db.exec(sql("migrations/002_runtime.sql"));
      if (apple) await db.exec(sql("migrations/003_session_provider.sql"));
    } else {
      await db.exec(
        readFileSync(new URL("./runtime-roles.sql", import.meta.url), "utf8"),
      );
      await db.exec(
        readFileSync(
          new URL("../deploy/local/sessions.sql", import.meta.url),
          "utf8",
        ),
      );
      await db.exec(
        readFileSync(
          new URL("../deploy/local/mail.sql", import.meta.url),
          "utf8",
        ),
      );
      await db.exec(
        readFileSync(
          new URL("../deploy/local/admin.sql", import.meta.url),
          "utf8",
        ),
      );
    }
    await db.exec(sql("migrations/004_crews.sql"));
    await db.exec(sql("migrations/005_multi_crew.sql"));
    await Promise.race([
      socket.start(),
      new Promise((_, reject) =>
        setTimeout(
          () => reject(Error("Local socket unavailable")),
          5000,
        ).unref(),
      ),
    ]);
    listening = true;
    await pool.query("SELECT 1");
    const owner = store(pool);
    // Simulate independent roles on one local socket. Every role change ends at COMMIT.
    function scope(role) {
      const transaction = (work) =>
        owner.transaction(async (tx) => {
          await tx.query("SET LOCAL ROLE " + role);
          return work(tx);
        });
      return {
        transaction,
        query: (sql, args) => transaction((tx) => tx.query(sql, args)),
      };
    }
    return {
      ...scope("skully_game"),
      reports: scope("skully_reports"),
      mail: scope("skully_mail"),
      addAccount: (id) =>
        owner.query("INSERT INTO auth.users(id) VALUES ($1)", [id]),
      close,
    };
  } catch (error) {
    await close();
    throw error;
  }
}
