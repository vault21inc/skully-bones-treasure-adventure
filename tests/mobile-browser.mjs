// Compare actual browser saves with the mobile input path in a fresh local
// campaign. The browser's ?playtest links intentionally skip coin payouts.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { previews } from "../apps/mobile/preview.ts";
import { advance, newVoyage, restore } from "../apps/mobile/voyage.ts";
import { fresh, mapIds, maps } from "../src/game.ts";

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  for (const { id, number } of previews) {
    const level = mapIds.indexOf(id);
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(5000);
    await page.addInitScript((run) => {
      localStorage.setItem(
        "skully-biscuit-v1",
        JSON.stringify({
          started: true,
          run,
          graduated: true,
          advancedSeen: true,
          mute: true,
        }),
      );
    }, fresh(level));
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator("#play").click();
    const cells = page.locator("#board button");
    await cells.first().waitFor();
    let mobile = { ...newVoyage(), active: id };
    const move = (input) => {
      mobile = restore(JSON.stringify(advance(mobile, input).voyage));
    };
    if (number === "15") {
      await page.locator("#askClack").click();
      await page.getByText("Spend 1 heart", { exact: true }).click();
      await page.getByText("Let’s mark them", { exact: true }).click();
      move({ type: "hint" });
    }
    // Make one mistake on Easy. The first coin should refill that heart.
    const digs =
      number === "01" ? [0, ...maps[level].solution] : maps[level].solution;
    for (const cell of digs) {
      await cells.nth(cell).press("Enter");
      move({ type: "dig", cell });
      const web = await page.evaluate(() =>
        JSON.parse(localStorage.getItem("skully-biscuit-v1")),
      );
      const { run, best, gain } = mobile.attempts[id];
      // Junk is rolled independently, so compare its coordinates.
      const comparable = (run) => ({
        ...run,
        junkByCell: Object.keys(run.junkByCell),
      });
      assert.deepEqual(comparable(run), comparable(web.run));
      assert.equal(best, web.best[level]);
      assert.equal(gain, web.gain);
    }
    const { best, gain } = mobile.attempts[id];
    assert.deepEqual([best, gain], number === "01" ? [2, 60] : [3, 100]);
    console.log(
      "Map",
      number,
      "matched browser after each dig ·",
      best,
      "stars ·",
      gain,
      "coins",
    );
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
