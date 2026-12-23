import assert from "node:assert/strict";
import { fresh, maps } from "../src/game.ts";

export async function testMyRecord(browser, base) {
  const page = await browser.newPage({
    hasTouch: true,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(5000);
  const ledger = page.locator(".ledger");
  const preview = page.locator(".recordPreview");
  const dock = page.locator("#myRecord");
  const save = () =>
    page.evaluate(() => localStorage.getItem("skully-biscuit-v1"));
  try {
    await page.goto(base);
    await page.locator("#landing.intro").waitFor();
    assert.equal(await dock.isVisible(), false);
    // Only test doubles receive copy and share requests.
    await page.addInitScript(() => {
      window.sent = [];
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async (payload) => window.sent.push(payload),
      });
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (text) => window.sent.push(text) },
      });
    });
    await page.evaluate(
      (campaign) =>
        localStorage.setItem("skully-biscuit-v1", JSON.stringify(campaign)),
      {
        run: fresh(35),
        best: maps.map((_, i) => (i < 28 ? 3 : i < 35 ? 2 : 0)),
        solo: Array.from({ length: 29 }, (_, i) => i),
        mute: true,
        started: true,
        shipName: "Do not share",
        shop: { paid: { sunshine: 250 } },
      },
    );
    await page.reload();
    await dock.waitFor();
    const before = await save();
    assert.equal(await page.locator("#purse").innerText(), "2970 coins");
    await dock.tap();
    assert.equal(await ledger.locator(".recordRank").textContent(), "Captain");
    assert.equal(await ledger.locator(".recordLevel").textContent(), "Level 8");
    assert.deepEqual(await ledger.locator("dd").allTextContents(), [
      "3,220",
      "35 / 50",
      "98",
      "28",
      "29",
    ]);
    await ledger.locator(".crewTab").tap();
    assert.match(
      await ledger.locator(".crewNotice").innerText(),
      /connected game/,
    );
    assert.equal(await ledger.locator(".crewRow").count(), 0);
    await ledger.locator(".recordTab").tap();
    await ledger.locator(".recordTimes").tap();
    assert.equal(
      await page
        .locator(".solvePages tbody tr:first-child td:last-child")
        .textContent(),
      "No time yet",
    );
    await page.keyboard.press("Escape");
    await page.locator(".solveBook").waitFor({ state: "hidden" });
    await page.evaluate(async () => {
      const image = new Image();
      image.src = "/my-record.webp";
      await Promise.all([
        image.decode(),
        document.querySelector(".recordHeader img").decode(),
        document.fonts.ready,
      ]);
    });
    for (const [width, height] of [
      [320, 480],
      [320, 568],
      [568, 320],
      [844, 390],
      [1280, 720],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      const issues = await ledger.evaluate((node) =>
        [
          node,
          ...node.querySelectorAll(
            "dt,dd,button,.recordRank,.recordLevel,.recordFooter span",
          ),
        ]
          .filter(
            (el) =>
              el.scrollWidth > el.clientWidth + 1 ||
              el.scrollHeight > el.clientHeight + 1,
          )
          .map((el) => el.className || el.innerText),
      );
      assert.deepEqual(
        issues,
        [],
        "Record overflow at " + width + "×" + height + ": " + issues,
      );
    }
    await ledger.locator(".recordShare").tap();
    const text = await preview.locator("p").textContent();
    assert.match(text, /3,220 lifetime coins/);
    assert.doesNotMatch(text, /Do not share|sunshine|http|@/);
    await preview.locator(".cancelRecord").tap();
    assert.deepEqual(await page.evaluate(() => window.sent), []);
    await ledger.locator(".recordShare").tap();
    await preview.locator(".copyRecord").tap();
    await preview.getByText("Record copied!").waitFor();
    await preview.locator(".sendRecord").tap();
    await preview.waitFor({ state: "hidden" });
    assert.deepEqual(await page.evaluate(() => window.sent), [text, { text }]);
    await page.keyboard.press("Escape");
    await ledger.waitFor({ state: "hidden" });
    assert.equal(await save(), before);

    // The Guild book can open a record over a live puzzle. Back restores
    // that dialog and closing the book keeps the active attempt intact.
    await page.locator("#play").click();
    await page.locator("#book").click();
    const inGame = await save();
    const open = page.getByRole("button", { name: "My Record", exact: true });
    await open.press("Enter");
    await ledger.locator(".recordBack").press("Enter");
    await page.getByRole("button", { name: "Done", exact: true }).click();
    assert.ok(await page.locator("#board").isVisible());
    assert.equal(await save(), inGame);
    await page.goto(base + "?playtest=09");
    await page.locator("#game").waitFor();
    assert.equal(await dock.isVisible(), false);
    assert.equal(await page.locator("#book").textContent(), "⚑ Playtest");
  } finally {
    await page.close();
  }
}
