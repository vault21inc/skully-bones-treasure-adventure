import assert from "node:assert/strict";
import { maps, mapIds } from "../src/game.ts";

// Advance the game's monotonic clock without waiting or changing animation timers.
export async function testSolveTime(browser, base) {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(5000);
  try {
    await page.addInitScript(() => {
      window.elapsed = 0;
      Object.defineProperty(performance, "now", {
        value: () => window.elapsed,
      });
    });
    const advance = (ms) =>
      page.evaluate((ms) => {
        window.elapsed += ms;
      }, ms);
    const visibility = (hidden) =>
      page.evaluate((hidden) => {
        Object.defineProperty(document, "hidden", {
          value: hidden,
          configurable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const game = () =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem("skully-biscuit-v1")),
      );
    const best = async () => (await game()).solveBests[mapIds[0]];
    const goTo = (step) => page.locator(`[data-step-id="${step}"]`).click();
    const replay = async () => {
      await goTo("rank");
      await click("Replay");
    };
    const finish = page.locator("#panel .finishTime");
    const checkResult = async (time, comparison) => {
      assert.equal(await finish.locator("strong").innerText(), time);
      assert.equal(await finish.locator(".bestLabel").innerText(), comparison);
      assert.equal(
        await page.locator(".finishTime.newBest").count(),
        comparison === "New personal best!" ? 1 : 0,
      );
    };
    const dig = async (cells) => {
      for (const i of cells)
        await page.locator("#board button").nth(i).press("Enter");
    };
    const solution = maps[0].solution;
    await page.goto(base);
    await page.locator("#play").click();
    await advance(10000);
    await page.locator("#skip").click();
    await page.locator("#board").waitFor();
    await advance(45000);
    await dig(solution.slice(0, 1));
    await page.locator("#settings").click();
    await advance(70000);
    await click("Done");
    await advance(2000);
    await visibility(true);
    await advance(90000);
    await visibility(false);
    await advance(3000);
    await page.locator("#home").click();
    await advance(60000);
    await page.locator("#play").click();
    await advance(1000);
    await page.reload();
    await page.locator("#play").click();
    await advance(11234);
    await dig(solution.slice(1));
    assert.equal(await best(), 62234);
    await goTo("time");
    await checkResult("1:02.234", "New personal best!");
    assert.equal(
      await finish.evaluate((el) => getComputedStyle(el).animationName),
      "none",
    );
    await goTo("ship");
    await click("View ship");
    await page.locator(".portBack").click();
    await page.locator('[data-reward="ship"]').waitFor();
    await goTo("time");
    await checkResult("1:02.234", "New personal best!");
    assert.equal(await page.locator(".celebrating").count(), 0);
    await page.reload();
    await page.locator("#lastChest").click();
    await goTo("time");
    await checkResult("1:02.234", "Personal best");
    await replay();
    await advance(62234);
    await dig(solution);
    await goTo("time");
    await checkResult("1:02.234", "Matched your best");
    await replay();
    await advance(80000);
    await dig(solution);
    assert.equal(await best(), 62234);
    await goTo("time");
    await checkResult("1:20.000", "Best 1:02.234");
    await replay();
    await advance(30000);
    await page.locator("#restart").click();
    await click("Restart map");
    await advance(40005);
    await dig(solution);
    assert.equal(await best(), 40005);
    await goTo("time");
    await checkResult("0:40.005", "New personal best!");
    assert.equal((await game()).gain, 0);
    await replay();
    await advance(100);
    await page.keyboard.press("Alt+Shift+k");
    await page.locator("#testCompletion button").click();
    assert.equal(await best(), 40005);
    assert.equal(await page.locator('[data-step-id="time"]').count(), 0);
    await click("Next map");
    await advance(55000);
    await click("Start digging");
    await advance(20000);
    await page.locator("#askClack").click();
    await click("Spend 1 heart");
    await advance(60000);
    await page.locator("#panel button").click();
    await advance(51012);
    await dig(maps[1].solution);
    assert.equal((await game()).run.assisted, true);
    assert.equal((await game()).solveBests[mapIds[1]], 71012);
    await goTo("time");
    await checkResult("1:11.012", "New personal best!");
    await goTo("rank");
    await click("Main menu");
    await page.reload();
    await page.locator("#myRecord").click();
    // The count beside the button is also part of the Maps cleared target.
    const count = await page.locator(".recordMaps dd").boundingBox();
    await page.mouse.click(
      count.x + count.width / 2,
      count.y + count.height / 2,
    );
    await page.locator(".solveBook").waitFor();
    const rows = page.locator(".solvePages tbody tr");
    assert.equal(await rows.count(), maps.length);
    assert.equal(
      await rows.first().locator("td").last().innerText(),
      "0:40.005",
    );
    assert.equal(
      await rows.nth(1).locator("td").last().innerText(),
      "1:11.012",
    );
    assert.equal(
      await rows.last().locator("td").last().innerText(),
      "Not cleared",
    );
    await click("Back to My Record");
    assert.ok(await page.locator(".ledger").isVisible());
  } finally {
    await page.close();
  }
}
