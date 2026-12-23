import { store } from "./app.mjs";
import { pool, productionApp } from "./production.mjs";

const game = pool("game");
const adminAccountId = process.env.ADMIN_ACCOUNT_ID || undefined;
const reports = adminAccountId ? pool("reports") : undefined;
try {
  await game.query("SELECT digest FROM game_login.sessions LIMIT 0");
  await reports?.query(
    "SELECT mail_attempts FROM private.account_visits LIMIT 0",
  );
  const appleEnabled = process.env.SKULLY_APPLE_SIGN_IN === "enabled";
  if (appleEnabled) {
    await game.query("SELECT provider FROM game_login.sessions LIMIT 0");
    await game.query("SELECT provider FROM private.account_visits LIMIT 0");
  }
  const app = productionApp({
    db: store(game),
    reports,
    adminAccountId,
    appleEnabled,
  });
  app.addHook("onClose", async () => {
    await Promise.all([game.end(), reports?.end()]);
  });
  for (const signal of ["SIGTERM", "SIGINT"])
    process.once(signal, () => void app.close());
  await app.listen({ host: "0.0.0.0", port: 3100 });
} catch {
  console.error(
    "Web startup failed. Check database, migration, owner settings and assets.",
  );
  await Promise.allSettled([game.end(), reports?.end()]);
  process.exitCode = 1;
}
