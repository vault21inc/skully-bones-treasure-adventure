import assert from "node:assert/strict";
import { fresh, maps } from "../src/game.ts";

export async function testRewards(browser, base) {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "no-preference",
  });
  page.setDefaultTimeout(5000);
  try {
    // The 25th clear earns a set, a hull and a promotion on the same win.
    await page.goto(base);
    await page.evaluate(
      (campaign) =>
        localStorage.setItem("skully-biscuit-v1", JSON.stringify(campaign)),
      {
        run: fresh(24),
        started: true,
        mute: true,
        best: maps.map((_, i) => (i < 24 ? 3 : 0)),
      },
    );
    await page.reload();
    await page.locator("#play").tap();
    for (const cell of maps[24].solution)
      await page.locator("#board button").nth(cell).press("Enter");
    const saved = () =>
      page.evaluate(() => localStorage.getItem("skully-biscuit-v1"));
    const won = await saved();
    assert.equal(JSON.parse(won).best[24], 3);
    const expected = [
      "find",
      "ship",
      "collection",
      "stars",
      "time",
      "coins",
      "rank",
    ];
    const step = () => page.locator(".rewardFlow").getAttribute("data-reward");
    const next = page.locator(".rewardNext");
    const buttons = page.locator("[data-step-id]");
    assert.deepEqual(
      await buttons.evaluateAll((els) => els.map((el) => el.dataset.stepId)),
      expected,
    );

    // Tap through immediately, leaving the artwork animations running.
    const area = await next.boundingBox();
    const tap = () =>
      page.touchscreen.tap(area.x + area.width / 2, area.y + area.height / 2);
    for (const [i, id] of expected.entries()) {
      if (i) await tap();
      assert.equal(await step(), id);
      assert.equal(await page.locator(".rewardCaption").count(), 1);
      assert.equal(await page.locator(".rewardArt").count(), 1);
      assert.equal(await page.locator(".celebrating").count(), 1);
    }
    await page.keyboard.press("ArrowLeft");
    assert.equal(await step(), "coins");
    await page.keyboard.press("Escape");
    assert.equal(await step(), "time");
    await page.keyboard.press("ArrowRight");
    assert.equal(await step(), "coins");
    await page.keyboard.press("Enter");
    assert.equal(await step(), "rank");
    assert.equal(await page.locator(".celebrating").count(), 0);
    await buttons.first().tap();
    await page.locator(".rewardArt").tap();
    assert.equal(await step(), "ship");
    await page.locator(".viewRepair").tap();
    await page.locator(".portBack").tap();
    assert.equal(await step(), "ship");
    await page.locator(".rewardBack").tap();
    assert.equal(await step(), "find");
    assert.equal(await page.locator(".opening").count(), 0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [width, height] of [
      [320, 480],
      [360, 640],
      [568, 320],
      [844, 390],
      [1024, 600],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      const top = (await next.boundingBox()).y;
      for (const [i, id] of expected.entries()) {
        if (i) await next.click();
        assert.equal(await step(), id);
        assert.ok(
          Math.abs((await next.boundingBox()).y - top) <= 1,
          "Moving button on " + id + " at " + width,
        );
        assert.ok(
          await page
            .locator("dialog")
            .evaluate(
              (el) =>
                el.scrollHeight <= el.clientHeight + 1 &&
                el.scrollWidth <= el.clientWidth + 1,
            ),
          "Overflow on " + id + " at " + width,
        );
      }
      await buttons.first().click();
    }
    assert.equal(await saved(), won, "Viewing rewards cannot change the win");
    await page.locator(".rewardSkip").tap();
    await page.getByText("Dig in · Map 26").waitFor();
    assert.equal(JSON.parse(await saved()).run.level, 25);
  } finally {
    await page.close();
  }
}
