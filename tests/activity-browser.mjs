import assert from "node:assert/strict";
import { chromium } from "playwright";
import { build, preview } from "vite";

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
try {
  const context = await browser.newContext({
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  context.on("page", (page) =>
    page.on("pageerror", (error) => errors.push(error.message)),
  );
  const game = await context.newPage();
  game.setDefaultTimeout(4000);
  const viewer = await context.newPage();
  viewer.setDefaultTimeout(4000);
  await viewer.goto(base + "?activity=local");
  await viewer.getByText(/No local moves/).waitFor();
  await game.goto(base + "?playtest=09");
  const cell = game.locator("#board button").first();
  await cell.tap();
  await game.locator("#undo").tap();
  await cell.tap();
  await cell.tap();
  assert.equal(
    await game.locator("#undo").getAttribute("aria-disabled"),
    "true",
  );
  await game.reload();
  await cell.waitFor();
  await game.waitForFunction(
    () =>
      !Object.keys(sessionStorage).some((k) => k.startsWith("skully-pending")),
  );
  const saved = await game.evaluate(() =>
    JSON.stringify([localStorage, sessionStorage]),
  );
  await viewer.reload();
  await viewer.locator("#grid span").first().waitFor();
  assert.equal(await viewer.locator("#grid span").count(), 100);
  assert.equal(await viewer.locator("#attempt option").count(), 1);
  const rows = await viewer
    .locator("#grid span")
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().height),
    );
  assert.ok(Math.max(...rows) - Math.min(...rows) < 1);
  await viewer.locator("#breakdown summary").click();
  assert.match(await viewer.locator("#rows").innerText(), /Playtest 9/);
  await viewer.locator("#breakdown summary").click();
  await viewer.locator("#next").click();
  assert.match(await viewer.locator("#move").innerText(), /mark/);
  assert.equal(await viewer.locator("#grid span").first().innerText(), "×");
  await viewer.locator("#next").click();
  assert.match(await viewer.locator("#move").innerText(), /undo/);
  // The two taps must produce one dig, without a temporary mark in the log.
  await viewer.locator("#next").click();
  assert.match(await viewer.locator("#move").innerText(), /found|miss/);
  await viewer.locator("#prev").click();
  await viewer.locator("#speed").selectOption("4");
  await viewer.locator("#playbackToggle").click();
  await viewer.getByRole("button", { name: "Play", exact: true }).waitFor();
  assert.equal(await viewer.locator("#next").isDisabled(), true);
  assert.equal(
    await game.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
    saved,
  );
  for (const width of [320, 390, 1024]) {
    await viewer.setViewportSize({ width, height: 800 });
    assert.equal(
      await viewer.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    if (process.env.SHOTS)
      await viewer.screenshot({
        path: process.env.SHOTS + "/activity-" + width + ".png",
        fullPage: true,
      });
  }
  await game.locator("#restart").click();
  await game.getByRole("button", { name: "Restart map" }).click();
  await game.waitForFunction(
    () =>
      !Object.keys(sessionStorage).some((k) => k.startsWith("skully-pending")),
  );
  await game.close();
  await viewer.reload();
  await viewer
    .locator("#attempt option:nth-child(2)")
    .waitFor({ state: "attached" });
  await viewer.selectOption("#attempt", { index: 1 });
  await viewer.getByRole("heading", { name: /restart/ }).waitFor();
  // Exercise the transport boundary against real IndexedDB, never the network.
  const bundle = await build({
    logLevel: "silent",
    build: {
      write: false,
      lib: { entry: "src/activity.ts", name: "activity", formats: ["iife"] },
    },
  });
  const [{ output }] = [bundle].flat();
  await viewer.addScriptTag({ content: output[0].code });
  const result = await viewer.evaluate(async () => {
    const db = await activity.openActivity();
    const before = await activity.readActivity(db);
    const { deliverBatch } = activity;
    let sent;
    try {
      await deliverBatch(db, async (frames) => {
        sent = frames.map((f) => f.id);
        throw Error("lost reply");
      });
    } catch (error) {
      if (error.message !== "lost reply") throw error;
    }
    let retry;
    const accepted = await deliverBatch(db, async (frames) => {
      retry = frames.map((f) => f.id);
      return [retry[0], retry[0], "not-in-this-batch"];
    });
    const remaining = await deliverBatch(db, async (frames) =>
      frames.map((f) => f.id),
    );
    const empty = await deliverBatch(db, async () => {
      throw Error("Resent acknowledged event");
    });
    const after = await activity.readActivity(db);
    db.close();
    return {
      count: before.length,
      kept: after.length,
      sent,
      retry,
      accepted,
      remaining,
      empty,
      guests: new Set(before.map((f) => f.guest)).size,
    };
  });
  assert.deepEqual(result.sent, result.retry);
  assert.equal(result.guests, 1);
  assert.equal(result.accepted, 1);
  assert.equal(result.remaining, result.count - 1);
  assert.equal(result.empty, 0);
  assert.equal(result.kept, result.count);
  assert.deepEqual(errors, []);
  console.log(
    "Passed local recording, reload, playback, save isolation, responsive layout and restart",
  );
} finally {
  await browser.close();
  await server.close();
}
