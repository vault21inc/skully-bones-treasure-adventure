import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
try {
  const page = await browser.newPage({
    hasTouch: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(3000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  const cells = page.locator("#board button");
  await cells.first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1920, 1080],
    [680, 768],
    [360, 640],
    [390, 844],
    [340, 1043],
    [510, 1565],
    [1024, 768],
    [2560, 1080],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    const sizing = await page.evaluate(
      () => getComputedStyle(document.querySelector("main")).backgroundSize,
    );
    assert.match(sizing, /cover|auto|^100%$/);
    const dims = await page.evaluate(() =>
      ["header", "#board", "nav", "#note"].map((s) =>
        document.querySelector(s).getBoundingClientRect().toJSON(),
      ),
    );
    console.log(
      width,
      dims.map((x) => [Math.round(x.width), Math.round(x.bottom)]),
    );
    assert.ok(
      dims.every((d) => d.x >= 0 && d.right <= width && d.bottom <= height + 1),
    );
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/" + width + ".png" });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const click = (s) => page.locator(s).click();
  await click("#maps");
  assert.equal(await page.locator("dialog button:disabled").count(), 2);
  await page.getByText("Back", { exact: true }).click();
  await cells.first().tap();
  await page.reload();
  await page.locator(".mark").waitFor();
  await click("#undo");
  await cells.first().focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("x");
  assert.equal(await cells.nth(1).getAttribute("data-state"), "mark");
  await page.keyboard.press("Control+z");
  for (let i = 0; i < 3; i++) {
    await click("#dig");
    await cells.first().tap();
  }
  await page.getByText("Try again").click();
  for (let n = 1; n <= 3; n++) {
    const trace = JSON.parse(
      readFileSync("docs/phase-0a/traces/level_000" + n + ".json"),
    );
    for (const [
      i,
      {
        placed: [r, c],
      },
    ] of trace.entries()) {
      const cell = cells.nth(8 * r + c);
      if (i === 0) {
        await cell.focus();
        await page.keyboard.press("Enter");
      } else {
        await click("#dig");
        await cell.tap();
      }
      if (i === 2) {
        assert.equal(await page.locator(".token").count(), 3);
        const coins = page.locator(".token svg[data-portrait]");
        assert.equal(await coins.count(), 3);
        if (process.env.SHOTS && n === 1) {
          await page.setViewportSize({ width: 340, height: 1043 });
          await page.screenshot({ path: process.env.SHOTS + "/coins.png" });
          await page.setViewportSize({ width: 390, height: 844 });
        }
        await page.reload();
        await page.locator(".token").first().waitFor();
        assert.equal(await page.locator(".token").count(), 3);
      }
    }
    for (const portrait of ["Skully", "Clack"]) {
      assert.equal(
        await page.locator(`.token [data-portrait="${portrait}"]`).count(),
        4,
      );
    }
    if (n < 3) await page.getByText("Next map").click();
  }
  await page.getByText("Voyage complete!").waitFor();
  assert.match(await page.locator("dialog").innerText(), /300 coins/);
  await page.getByText("Replay").click();
  await click("#settings");
  await page.getByText("High contrast", { exact: false }).click();
  await page.getByText("Done").click();
  assert.deepEqual(errors, []);
  console.log("Browser playthrough passed");
} finally {
  await browser.close();
  await server.close();
}
