import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import fastify from "fastify";
import { preview } from "vite";
import { createApp } from "../server/app.mjs";

/** Use only the disposable API test fixture. Never issue a real Google session. */
export async function checkDashboard(db, owner, player, attempt) {
  const host = "127.0.0.1",
    port = 4191,
    origin = "http://" + host + ":" + port;
  let current = null;
  const app = createApp(fastify, {
    origin,
    localPreview: true,
    db,
    reports: db.reports,
    adminAccountId: owner.accountId,
    adminPage: readFileSync("dist/admin.html", "utf8"),
    verify: async () => current,
  });
  await app.ready();
  const server = await preview({
    configFile: false,
    envFile: false,
    preview: { host, port, strictPort: true },
    plugins: [
      {
        name: "admin-tests",
        configurePreviewServer(v) {
          v.middlewares.use((req, res, next) => {
            if (req.headers.host !== host + ":" + port) {
              res.statusCode = 403;
              res.end();
              return;
            }
            if (req.url.startsWith("/admin") || req.url.startsWith("/api/"))
              app.routing(req, res);
            else next();
          });
        },
      },
    ],
  });
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH,
    });
    const page = await browser.newPage({
      viewport: { width: 1380, height: 920 },
    });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));

    for (const user of [
      null,
      { ...owner, accountId: crypto.randomUUID() },
      { ...owner, provider: "apple" },
    ]) {
      current = user;
      for (const path of [
        "/admin",
        "/admin/players/" + player,
        "/api/v1/admin/snapshot",
        "/api/v1/admin/heat/" + attempt,
      ]) {
        assert.equal((await app.inject({ url: path })).statusCode, 403);
      }
    }
    current = owner;
    await db.query("SELECT private.heartbeat($1,$2)", [
      player,
      crypto.randomUUID(),
    ]);
    await page.goto(origin + "/admin");
    const link = (name) => page.getByRole("link", { name, exact: true });
    const text = (t) => page.getByText(t, { exact: true });
    await text("Daily players").waitFor();
    assert.equal(await page.locator("article strong").first().innerText(), "0");
    await page.locator("#self").check();
    assert.equal(await page.locator("article strong").first().innerText(), "1");
    if (process.env.ADMIN_SCREEN)
      await page.screenshot({ path: process.env.ADMIN_SCREEN });
    await page.locator("#period").selectOption({ label: "Custom" });
    await page.locator("#from").fill("2030-12-22");
    await text("Choose a valid start and end date.").waitFor();
    await page.locator("#period").selectOption({ label: "All time" });
    await link("Players").click();
    await page.locator("#search").fill("example");
    await page.locator("td a").first().click();
    await text("Campaign progress").waitFor();
    assert.equal(await page.locator("#content script").count(), 0);
    await page
      .locator('a[href="#replay/' + attempt + '"]')
      .first()
      .click();
    await page.locator("#next").click();
    assert.equal(await page.locator("#seek").inputValue(), "1");
    await page.locator("#original").check();
    await page.locator("#speed").selectOption("4");
    await page.locator("#play").click();
    await page.waitForFunction(
      () => document.querySelector("#seek").value === "8",
    );
    await link("Live activity").click();
    await link("Watch →").click();
    await page.locator("#board span").first().waitFor();
    await page.waitForResponse(
      (r) =>
        r.url().includes("/attempts/") && r.url().includes("/replay") && r.ok(),
      { timeout: 15000 },
    );
    await link("Maps & difficulty").click();
    await page.locator("td a").first().click();
    await page.locator("#layer").selectOption("found");
    await page.locator("#samples").filter({ hasText: "1 recorded" }).waitFor();
    await page.locator("#refresh").click();
    await page.locator("#samples").filter({ hasText: "1 recorded" }).waitFor();
    await link("Engagement").click();
    await text("Campaign reach · unique players").waitFor();
    await link("Notifications").click();
    await page.locator("td .Accepted").waitFor();
    await page.locator("td a").first().click();
    await text("Campaign progress").waitFor();
    await page.goto(origin + "/admin/accounts/" + owner.accountId);
    await text("Campaign progress").waitFor();
    await page.setViewportSize({ width: 375, height: 800 });
    for (const name of [
      "Overview",
      "Players",
      "Maps & difficulty",
      "Engagement",
      "Notifications",
    ]) {
      await link(name).click();
      await page.locator("h1").filter({ hasText: name }).waitFor();
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name,
      );
    }
    assert.deepEqual(errors, []);
    current = null;
    await page.locator("#refresh").click();
    await page.waitForURL(origin + "/");
    console.log(
      "Dashboard authorization, reports, heatmap, replay, links, watch, revocation and responsive layout passed",
    );
  } finally {
    await browser?.close();
    await server.close();
    await app.close();
  }
}
