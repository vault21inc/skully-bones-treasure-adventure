import assert from "node:assert/strict";
import { fresh, maps } from "../src/game.ts";

export async function testTradingPost(browser, base) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(5000);
  const tap = (selector) => page.locator(selector).tap();
  const read = (selector) => page.locator(selector).innerText();
  const campaign = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("skully-biscuit-v1")));
  const seed = async (data) => {
    await page.evaluate(
      (data) => localStorage.setItem("skully-biscuit-v1", JSON.stringify(data)),
      data,
    );
    await page.reload();
    await page.locator("#tradingPost").waitFor();
    await page.evaluate(() => document.fonts.ready);
  };
  const checkFit = async () => {
    for (const [width, height] of [
      [320, 480],
      [320, 568],
      [568, 320],
      [844, 390],
      [1280, 720],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      assert.ok(
        await page
          .locator("dialog")
          .evaluate(
            (d) =>
              d.scrollHeight <= d.clientHeight + 1 &&
              d.scrollWidth <= d.clientWidth + 1,
          ),
        "Trading Post overflow at " + width,
      );
    }
  };
  await page.goto(base);
  // An existing save has an unfinished map and no purchase ledger.
  const run = fresh(10);
  run.marks.push(0);
  const guest = {
    started: true,
    run,
    best: maps.map((_, i) => (i < 6 ? 3 : i < 10 ? 2 : 0)),
    decorations: [0],
  };
  await seed(guest);
  const before = await campaign();
  assert.equal(await read("#purse"), "840 coins");
  await page.setViewportSize({ width: 568, height: 320 });
  assert.ok(
    await page
      .locator("#tradingPost")
      .evaluate(
        (button) => button.getBoundingClientRect().bottom <= innerHeight,
      ),
  );
  await tap("#tradingPost");
  await page.evaluate(async () => {
    for (const [name, ratio] of [
      ["goods", 3 / 4],
      ["counter", 2],
    ]) {
      const image = new Image();
      image.src = "/trade/" + name + ".webp";
      await image.decode();
      if (image.naturalWidth !== ratio * image.naturalHeight)
        throw Error("Unexpected Trading Post artwork dimensions for " + name);
    }
  });
  await checkFit();
  assert.equal(await read(".wallet"), "840");
  await tap("#tryOn");
  assert.equal(await page.locator('.tryOn [data-fitting="duck"]').count(), 1);
  assert.equal(await page.locator("#mooring [data-fitting]").count(), 0);
  await tap("#trade");
  await checkFit();
  assert.deepEqual(await page.locator(".receipt dd").allTextContents(), [
    "840 coins",
    "−350 coins",
    "490 coins",
  ]);
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "cancelTrade",
  );
  await tap("#cancelTrade");
  await tap("#trade");
  await page.keyboard.press("Escape");
  await page.locator("#trade").waitFor();
  assert.deepEqual(await campaign(), before);
  await page.keyboard.press("Enter");
  await page.locator("#confirmTrade").evaluate((button) => {
    button.click();
    button.click();
  });
  assert.equal(await read("#purse"), "490 coins");
  assert.match(await read('[data-item="duck"]'), /Equipped/);
  const saved = await campaign();
  assert.deepEqual(saved.shop, {
    paid: { duck: 350 },
    equipped: { figurehead: "duck" },
  });
  for (const key of ["run", "best", "decorations"])
    assert.deepEqual(saved[key], before[key]);
  await page.reload();
  await page.locator('#mooring [data-fitting="duck"]').waitFor();
  assert.equal(await read("#purse"), "490 coins");
  await tap("#museum");
  assert.match(await read("#panel"), /840 coins earned/);
  await tap("#viewShip");
  await tap("#customize");
  await tap("#trade");
  assert.match(await read('[data-item="duck"]'), /Owned/);
  assert.equal(await page.locator("#mooring [data-fitting]").count(), 0);
  await tap("#trade");
  await tap('[data-slot="hull"]');
  await tap('[data-item="amethyst"]');
  assert.equal(
    await page.locator('.tryOn [data-fitting="amethyst"]').count(),
    1,
  );
  await tap(".portBack");
  assert.equal(
    await page.locator('.shipyard [data-fitting="duck"]').count(),
    1,
  );
  assert.equal(
    await page.locator('.shipyard [data-fitting="amethyst"]').count(),
    0,
  );
  assert.match(await read(".shipInfo"), /Dripping sock/);
  await tap(".portBack");
  assert.match(await read("#title"), /Treasure Museum/);
  assert.deepEqual(await campaign(), saved);

  await seed({ started: true, run: fresh(1), best: [2] });
  await tap("#tradingPost");
  assert.ok(await page.locator("#trade").isDisabled());
  assert.match(await read("#trade"), /290 more coins/);
  await tap('[data-slot="sail"]');
  await tap("#tryOn");
  assert.match(await read(".tryOn"), /Sample raft/);
  await tap('[data-slot="flag"]');
  await tap("#trade");
  await tap("#confirmTrade");
  assert.equal(await read(".wallet"), "0");
  assert.deepEqual((await campaign()).shop.paid, { cutlasses: 60 });

  await seed({ started: true, run: fresh(3), best: [3, 3, 3] });
  await tap("#tradingPost");
  await tap('[data-slot="sail"]');
  await tap("#trade");
  await tap("#confirmTrade");
  assert.equal(await read(".wallet"), "50");
  assert.equal(
    await page.locator('#mooring [data-fitting="sunshine"]').count(),
    0,
  );
  assert.equal((await campaign()).shop.equipped.sail, "sunshine");

  await seed(guest);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error("Full");
    };
  });
  await tap("#tradingPost");
  await tap("#trade");
  await tap("#confirmTrade");
  assert.match(await read(".product"), /Couldn’t save/);
  assert.equal(await read(".wallet"), "840");
  assert.equal(await page.locator("#mooring [data-fitting]").count(), 0);
  assert.deepEqual(await campaign(), before);
  await page.close();
}
