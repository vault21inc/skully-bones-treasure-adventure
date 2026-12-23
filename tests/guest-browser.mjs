import assert from "node:assert/strict";
import { chromium } from "playwright";
import { guestPreview } from "./guest-preview.mjs";
import { maps } from "../src/game.ts";

const server = await guestPreview(4189);
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [],
    requests = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.url().includes("/api/")) requests.push([r.status(), r.url()]);
  });

  page.setDefaultTimeout(8000);
  await page.goto(server.origin);
  await page.locator("#play").click();
  await page.locator("#skip").click();
  await page.locator("#board button").first().waitFor();
  await page.locator("#home").click();
  const legacy = await page.evaluate(() =>
    localStorage.getItem("skully-biscuit-v1"),
  );
  assert.ok(legacy);
  assert.equal(requests.length, 0);
  const api = "/api/v1/";
  const response = (path) =>
    page.waitForResponse((r) => r.url().includes(api + path) && r.ok());
  const saved = response("game/saves/");
  await page.goto(server.origin + "/?sync=guest");
  await page.locator("#play").click();
  await page.locator("#skip").click();
  await saved;
  const state = () =>
    page.evaluate(async () => (await fetch("/api/v1/game/state")).json());
  assert.equal((await state()).saves.length, 1);
  assert.equal(
    (await server.db.reports.query("select presence from private.presence"))
      .rows[0].presence,
    "playing",
  );
  const labels = (
    await server.db.reports.query(
      "SELECT device,browser FROM private.play_sessions",
    )
  ).rows;
  assert.deepEqual(labels, [{ device: "Desktop", browser: "Chromium" }]);
  const cells = page.locator("#board button");
  await context.setOffline(true);
  // Force a reconnect across the 50-frame boundary with reversible X marks.
  for (let i = 0; i < 52; i++) await cells.first().click({ button: "right" });
  for (const i of maps[0].solution) await cells.nth(i).press("Enter");
  await page.waitForFunction(
    () =>
      !Object.keys(sessionStorage).some((key) =>
        key.startsWith(
          "skully-pending-" +
            localStorage.getItem("skully-local-preview-guest"),
        ),
      ),
  );
  assert.equal(
    (
      await server.db.query(
        "select count(*)::int as n from private.player_progress",
      )
    ).rows[0].n,
    0,
  );
  // Drop the acknowledgment after PostgreSQL commits and reload the browser.
  let lost;
  const interrupted = new Promise((resolve) => {
    lost = resolve;
  });
  await page.route(
    "**/game/attempts/*/complete",
    async (route) => {
      const res = await route.fetch();
      await route.abort();
      lost(res.status());
    },
    { times: 1 },
  );
  await context.setOffline(false);
  assert.equal(
    await Promise.race([interrupted, page.waitForTimeout(6000)]),
    200,
  );
  const confirmed = response("game/attempts/");
  await page.reload();
  await confirmed;
  const result = await state();
  assert.equal(result.coins, 100);
  assert.equal(
    (await server.db.query("SELECT count(*)::int AS n FROM private.activity"))
      .rows[0].n,
    61,
  );
  assert.equal(
    (await server.db.query("SELECT count(*)::int AS n FROM private.players"))
      .rows[0].n,
    1,
  );
  assert.equal(result.saves.length, 0);
  assert.equal(result.progress.length, 1);
  assert.equal(result.progress[0].best_stars, 3);
  const localTime = await page.evaluate(() => {
    const guest = localStorage.getItem("skully-local-preview-guest");
    return JSON.parse(localStorage.getItem("skully-biscuit-v1-" + guest))
      .solveBests.level_0001;
  });
  assert.ok(localTime > 0);
  assert.equal(result.progress[0].best_solve_ms, localTime);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("skully-biscuit-v1")),
    legacy,
  );
  assert.deepEqual(errors, []);
  assert.ok(
    requests.every(([status]) => status < 400),
    JSON.stringify(requests),
  );
  console.log(
    "Guest preview passed: offline baseline, live guest, save, offline win, reconnect, verified rewards and isolated legacy progress",
  );
} finally {
  await browser?.close();
  await server.close();
}
