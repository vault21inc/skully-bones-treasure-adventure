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
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  const cells = page.locator("#board button");
  const resume = async () => {
    await page.locator("#play").click();
    await cells.first().waitFor();
  };
  const inspect = async (name) => {
    for (const [width, height] of [
      [1280, 720],
      [390, 844],
      [360, 640],
      [680, 768],
      [340, 1043],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      const rects = await page
        .locator("#logo,.choices button:visible")
        .evaluateAll((nodes) =>
          nodes.map((node) => node.getBoundingClientRect().toJSON()),
        );
      assert.ok(
        rects.every(
          (r) => r.x >= 0 && r.right <= width + 1 && r.bottom <= height,
        ),
      );
      assert.ok(rects[0].bottom <= rects[1].top);
      if (process.env.SHOTS)
        await page.screenshot({
          path: process.env.SHOTS + "/" + name + width + ".png",
        });
    }
  };
  await page.getByText("Play", { exact: true }).waitFor();
  await inspect("title");
  // Verify a clean guest can graduate straight into the first map without getting a seal.
  const guest = await browser.newPage({
    reducedMotion: "no-preference",
    viewport: { width: 390, height: 844 },
  });
  guest.setDefaultTimeout(6000);
  await guest.goto(server.resolvedUrls.local[0]);
  for (const id of ["play", "train", "tryIt"])
    await guest.locator("#" + id).click();
  const tutorialCells = guest.locator("#trainingGrid button");
  assert.match(
    await guest.locator("#lesson").innerText(),
    /Every island needs a coin/,
  );
  await tutorialCells.nth(1).press("Enter");
  assert.match(await guest.locator("#lesson").innerText(), /guaranteed coin/);
  await guest.getByText("Skull sweep · 2 of 3").waitFor();
  await guest.locator("#advance").click();
  await guest.locator("#advance").click();
  for (const moves of [
    [7, 8, 14],
    [4, 2, 13, 11],
  ]) {
    for (const i of moves) await tutorialCells.nth(i).press("Enter");
    await guest.locator("#advance").click();
  }
  await guest.locator("#sail").click();
  assert.equal(await guest.locator("#board .token, #board .hint").count(), 0);
  assert.match(await guest.locator("#book").innerText(), /Apprentice/);
  assert.deepEqual(
    await guest.evaluate(
      () => JSON.parse(localStorage.getItem("skully-biscuit-v1")).best,
    ),
    [0, 0, 0],
  );
  const attempt = guest.locator("#board button");
  const dig = async (i) => attempt.nth(i).press("Enter");
  await dig(0);
  await dig(1);
  assert.equal(await guest.locator("#lives .full").count(), 1);
  await dig(53);
  assert.equal(await guest.locator("#lives .full").count(), 3);
  assert.match(
    await guest.locator("#note").innerText(),
    /2 hearts · 2 mistakes/,
  );
  assert.equal(await guest.locator(".flyingHeart").count(), 2);
  await guest.waitForTimeout(2100);
  assert.equal(
    await guest
      .locator("#benefits")
      .innerText()
      .then((s) => s.replace(/\s+/g, " ")),
    "HEALTH BENEFITS APPROVED",
  );
  if (process.env.SHOTS)
    await guest.screenshot({ path: process.env.SHOTS + "/benefits.png" });
  await guest.reload();
  await guest.locator("#play").click();
  assert.match(await guest.locator("#note").innerText(), /2 mistakes/);
  assert.equal(await guest.locator("#benefits").count(), 0);
  assert.equal(await guest.locator("#lives .full").count(), 3);
  await dig(2);
  const route = JSON.parse(
    readFileSync("docs/phase-0a/traces/level_0001.json"),
  ).map(({ placed: [r, c] }) => r * 8 + c);
  for (const i of route.slice(1)) await dig(i);
  assert.equal(await guest.locator("#panel b").innerText(), "★☆☆");
  assert.equal(await guest.locator(".windfall").count(), 0);
  assert.match(await guest.locator("#panel").innerText(), /3 mistakes/);
  assert.match(await guest.locator("#panel").innerText(), /\+30 coins/);
  await guest.close();
  const tourShot = async (name) => {
    for (const [width, height] of [
      [1280, 720],
      [390, 844],
      [844, 390],
      [360, 640],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(160);
      if (process.env.SHOTS)
        await page.screenshot({
          path: process.env.SHOTS + "/" + name + width + ".png",
        });
      const dims = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ]);
      assert.ok(
        dims[0] <= width && dims[1] <= height + 1,
        name + " overflow at " + width + " " + dims,
      );
    }
  };
  const tap = async (id) => page.locator("#" + id).click();
  await tap("play");
  await tourShot("welcome");
  await tap("skip");
  await tap("home");
  await tap("help");
  await page.getByText("Bootcamp Beach", { exact: true }).click();
  await tap("train");
  await tourShot("rules");
  await tap("tryIt");
  await tourShot("practice");
  const practice = page.locator("#trainingGrid button");
  // Use a real emulated touchscreen so release generates a native click.
  const touch = await page.context().newCDPSession(page);
  const hold = async (cell, move = false) => {
    const box = await cell.boundingBox();
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [point],
    });
    if (move)
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ ...point, x: point.x + 16 }],
      });
    await page.waitForTimeout(620);
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await page.waitForTimeout(80);
  };
  await practice.nth(0).tap();
  assert.equal(await practice.nth(0).getAttribute("data-state"), "miss");
  await practice.nth(0).click({ button: "right" });
  assert.equal(await practice.nth(0).getAttribute("data-state"), "miss");
  await tap("again");
  await hold(practice.first());
  assert.equal(await practice.first().getAttribute("data-state"), "mark");
  await hold(practice.first());
  assert.equal(await practice.first().getAttribute("data-state"), "empty");
  await practice.first().click({ button: "right" });
  await tap("pUndo");
  assert.equal(await practice.first().getAttribute("data-state"), "empty");
  await practice.nth(1).tap();
  assert.equal(await page.locator("#trainingGrid .seal").count(), 3);
  await tap("advance");
  assert.equal(await page.locator("#trainingGrid .seal").count(), 6);
  await tap("advance");
  await tourShot("sweep");
  assert.equal(await page.locator("#trainingGrid .seal").count(), 8);
  await tap("advance");
  await practice.nth(4).tap();
  assert.match(await page.locator("#lesson").innerText(), /corners/);
  await tap("sweep");
  for (let i = 0; i < 3; i++) await tap("advance");
  await practice.nth(11).click({ button: "right" });
  assert.match(await page.locator("#lesson").innerText(), /Exactly/);
  await practice.nth(7).press("Enter");
  assert.equal(await practice.nth(11).getAttribute("data-state"), "seal");
  for (const i of [8, 14]) await practice.nth(i).press("Enter");
  await tap("advance");
  for (const i of [4, 2, 13, 11]) await practice.nth(i).press("Enter");
  await tap("advance");
  await tourShot("grad");
  await tap("sail");
  await tap("membership");
  await tourShot("guild");
  assert.equal(await page.locator(".rankCard").count(), 5);
  assert.match(
    await page.locator(".rankCard.current").innerText(),
    /Apprentice/,
  );
  await page.getByText("Done", { exact: true }).click();
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("skully-biscuit-v1")).graduated,
    ),
    true,
  );

  await resume();
  await page.locator("#home").click();
  await inspect("menu");
  await page.locator("#help").click();
  await page.locator("dialog button").first().click();
  await page.locator("#select").click();
  await page.getByText("Back", { exact: true }).click();
  await page.locator("#options").click();
  await page.getByText("Done").click();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("#logo").click();
  assert.ok(
    await page
      .locator("#logo")
      .evaluate((el) =>
        el
          .getAnimations({ subtree: true })
          .some((a) => a.animationName === "drop"),
      ),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await resume();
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
    const cast = await page.locator("#crew").evaluate((el) => {
      const box = el.getBoundingClientRect();
      return [...el.children].map((actor) => {
        const rect = actor.getBoundingClientRect();
        return (
          rect.top >= box.top - 1 &&
          Math.abs(rect.width - rect.height) < 1 &&
          getComputedStyle(actor).pointerEvents === "none"
        );
      });
    });
    assert.deepEqual(cast, [true, true]);
    const chest = await page.locator("#chest").boundingBox();
    const grid = await page.locator("#board").boundingBox();
    assert.ok(
      chest.y + chest.height <= grid.y + 1 || chest.x >= grid.x + grid.width,
      "Chest covers grid at " + width,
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
  const pose = async (expected) =>
    page.locator(`#crew .skully[data-pose="${expected}"]`).waitFor();
  const animations = () =>
    page
      .locator("#crew")
      .evaluate((el) =>
        el.getAnimations({ subtree: true }).map((a) => a.animationName),
      );
  await pose("idle");
  assert.deepEqual(await animations(), []);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.deepEqual(await animations(), ["map-reading", "study"]);
  // Seek each sequence to its five poses without relying on wall-clock delays.
  const checkFrames = async (
    name,
    row,
    fractions,
    selector = "#crew > div",
  ) => {
    const actors = page.locator(selector);
    assert.equal(await actors.count(), 2);
    for (const [index, sheet] of [
      "skully-reactions",
      "clack-accountant",
    ].entries()) {
      const actor = actors.nth(index);
      const skully = [
        ["map-reading", 10700, [0, 0.2, 0.35, 0.53, 0.8]],
        ["coin-toss", 3500, [0, 0.18, 0.32, 0.51, 0.78]],
        ["jaw-drop", 3500, [0, 0.19, 0.3, 0.51, 0.76]],
        ["guard-heart", 8600, [0, 0.26, 0.46, 0.63, 0.8]],
        ["read-bill", 3900, [0, 0.22, 0.42, 0.65, 0.81]],
        ["polish", 3800, [0, 0.29, 0.5, 0.69, 0.89]],
      ][row];
      const [animation, ms, samples] =
        index === 0
          ? skully
          : [name, [9000, 3200, 3200, 7000, 3600, 4200][row], fractions];
      await page.waitForFunction(
        ({ selector, index, animation }) =>
          document
            .querySelectorAll(selector)
            [index]?.getAnimations()
            .some((a) => a.animationName === animation),
        { selector, index, animation },
      );
      assert.ok(
        (
          await actor.evaluate((el) => getComputedStyle(el).backgroundImage)
        ).includes(sheet),
      );
      const { positions, duration } = await actor.evaluate(
        (el, { name, fractions }) => {
          const anim = el.getAnimations().find((a) => a.animationName === name);
          const duration = anim.effect.getTiming().duration;
          const positions = fractions.map((f) => {
            anim.currentTime = anim.effect.getTiming().delay + duration * f;
            const style = getComputedStyle(el);
            return [
              style.backgroundPositionX,
              style.backgroundPositionY.replace("0px", "0%"),
            ];
          });
          anim.currentTime = 0;
          return { positions, duration };
        },
        { name: animation, fractions: samples },
      );
      assert.equal(duration, ms);
      assert.deepEqual(
        positions,
        [0, 25, 50, 75, 100].map((x) => [x + "%", row * 20 + "%"]),
        name,
      );
    }
  };
  await checkFrames("study", 0, [0, 0.48, 0.55, 0.65, 0.84]);
  const click = (s) => page.locator(s).click();
  await click("#maps");
  assert.equal(await page.locator("dialog button:disabled").count(), 2);
  await page.getByText("Back", { exact: true }).click();
  assert.deepEqual(
    await page
      .locator("nav button")
      .allTextContents()
      .then((a) => a.map((s) => s.trim())),
    ["Undo", "Tools", "Restart"],
  );
  await hold(cells.first(), true);
  assert.equal(await cells.first().getAttribute("data-state"), "empty");
  await hold(cells.first());
  await cells.first().tap();
  assert.equal(await cells.first().getAttribute("data-state"), "mark");
  await cells.first().click({ button: "right" });
  assert.equal(await cells.first().getAttribute("data-state"), "empty");
  assert.equal(await page.locator("#lives .full").count(), 3);
  await cells.first().click({ button: "right" });
  // Simulate a guest save from before the title screen.
  await page.evaluate(() => {
    const key = "skully-biscuit-v1";
    const saved = JSON.parse(localStorage.getItem(key));
    delete saved.started;
    delete saved.run.misses;
    delete saved.run.mistakes;
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await page.reload();
  await page.getByText("Biscuit Beach · Map 01").waitFor();
  await resume();
  await page.locator(".mark").waitFor();
  await click("#undo");
  await cells.first().focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("x");
  assert.equal(await cells.nth(1).getAttribute("data-state"), "mark");
  await page.keyboard.press("Control+z");
  for (let i = 0; i < 3; i++) {
    await cells.nth(i).tap();
    assert.equal(await cells.nth(i).getAttribute("data-state"), "miss");
    assert.equal(await page.locator("#lives .full").count(), 2 - i);
    await pose(["miss", "miss", "defeat"][i]);
    if (i === 0) {
      await checkFrames("mistake", 2, [0, 0.23, 0.36, 0.54, 0.85]);
      await page.reload();
      await resume();
      // Hit the locked square directly, as a second accidental tap would.
      const missed = cells.first();
      assert.equal(await missed.getAttribute("aria-disabled"), "true");
      const { x, y, width, height } = await missed.boundingBox();
      await page.touchscreen.tap(x + width / 2, y + height / 2);
      await page.mouse.click(x + width / 2, y + height / 2, {
        button: "right",
      });
      await page.keyboard.press("Control+z");
      assert.equal(await cells.first().getAttribute("data-state"), "miss");
      assert.equal(await page.locator("#lives .full").count(), 2);
      if (process.env.SHOTS)
        await page.screenshot({ path: process.env.SHOTS + "/miss.png" });
    }
    if (i === 1) {
      await pose("worried");
      await checkFrames("last-heart", 3, [0, 0.2, 0.32, 0.5, 0.76]);
    }
  }
  await checkFrames("invoice", 4, [0, 0.25, 0.4, 0.58, 0.83], ".bill > div");
  await page
    .locator(".bill")
    .evaluate((el) =>
      el.getAnimations({ subtree: true }).forEach((a) => a.finish()),
    );
  if (process.env.SHOTS)
    await page.screenshot({ path: process.env.SHOTS + "/invoice.png" });
  await page.getByText("Try again").click();
  await pose("idle");
  const locks = async (count) => {
    assert.equal(await page.locator("#chest i:visible").count(), count);
    assert.equal(
      await page.locator("#chest").getAttribute("data-count"),
      String(count),
    );
  };
  for (let n = 1; n <= 3; n++) {
    await locks(0);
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
        await cell.tap();
      }
      await locks(i + 1);
      if (i === 6 && n === 1) {
        assert.ok(
          await page
            .locator("#chest .coffer")
            .evaluate((el) => getComputedStyle(el).animationName === "jiggle"),
        );
        if (process.env.SHOTS)
          await page.screenshot({ path: process.env.SHOTS + "/seven.png" });
      }
      await pose(i === 7 ? "victory" : "found");
      if (i === 0 && n === 1) {
        assert.deepEqual(await animations(), ["coin-toss", "study"]);
        await checkFrames("discovery", 1, [0, 0.21, 0.35, 0.48, 0.85]);
        await page.waitForTimeout(2100);
        assert.equal(
          await page.locator("#crew .skully").getAttribute("data-pose"),
          "found",
        );
        assert.equal(
          await page
            .locator(".clack")
            .evaluate((el) => getComputedStyle(el).backgroundPositionX),
          "100%",
        );
        await pose("idle");
        await page.locator('#crew .clack[data-pose="idle"]').waitFor();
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
        await page.getByText("Biscuit Beach · Map 0" + n).waitFor();
        await resume();
        await page.locator(".token").first().waitFor();
        await locks(3);
        assert.equal(await page.locator(".token").count(), 3);
      }
    }
    for (const portrait of ["Skully", "Clack"]) {
      assert.equal(
        await page.locator(`.token [data-portrait="${portrait}"]`).count(),
        4,
      );
    }
    await checkFrames("tax", 5, [0, 0.2, 0.4, 0.6, 0.78], ".windfall > div");
    if (n === 1 && process.env.SHOTS) {
      await page.locator(".windfall").evaluate((el) =>
        el.getAnimations({ subtree: true }).forEach((a) => {
          a.pause();
          a.currentTime = 3300;
        }),
      );
      await page.screenshot({ path: process.env.SHOTS + "/tax.png" });
    }
    const scene = page.locator(".reveal img");
    await scene.evaluate((img) => img.decode());
    assert.equal(await scene.getAttribute("src"), "/find" + n + ".webp");
    const verdict = ["WORTHLESS", "NOT DEDUCTIBLE", "PERSONAL EXPENSE"][n - 1];
    assert.equal(await page.locator("#panel strong").innerText(), verdict);
    assert.match(
      await page.locator("#panel").innerText(),
      [/dripping sock/i, /golden toilet plunger/i, /portrait of Skelly/i][
        n - 1
      ],
    );
    assert.ok(await scene.getAttribute("alt"));
    {
      assert.equal(
        await page
          .locator(".opening .lid")
          .evaluate((el) => getComputedStyle(el).animationName),
        "fly-open",
      );
      await page.emulateMedia({ reducedMotion: "reduce" });
      assert.equal(
        await page
          .locator(".opening")
          .evaluate((el) => getComputedStyle(el).opacity),
        "0",
      );
      assert.equal(
        await page
          .locator(".windfall")
          .evaluate((el) => getComputedStyle(el).opacity),
        "0",
      );
      for (const [width, height] of [
        [360, 640],
        [844, 390],
        [1280, 720],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height });
        if (process.env.SHOTS)
          await page.screenshot({
            path: process.env.SHOTS + "/win" + n + "-" + width + ".png",
          });
        assert.ok(
          await page
            .locator("dialog")
            .evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
          "Results overflow at " + width,
        );
      }
      await page.emulateMedia({ reducedMotion: "no-preference" });
    }
    assert.match(
      await page.locator(".award").innerText(),
      [
        /Promoted! Beachcomber/,
        /Verified · Beachcomber/,
        /Promoted! Treasure Scout/,
      ][n - 1],
    );
    if (n < 3) await page.getByText("Next map").click();
    if (n === 1) {
      await tap("tools");
      await page.getByText("Brass spyglass", { exact: true }).click();
      await cells.nth(4).tap();
      assert.equal(await page.locator("#board .lit").count(), 15);
      assert.equal(await page.locator("#board .mark").count(), 0);
      await tap("tools");
    }
  }
  await page.getByText("Voyage complete!").waitFor();
  assert.match(await page.locator("dialog").innerText(), /300 coins/);
  await page.reload();
  await resume();
  await locks(8);
  assert.equal(
    await page.locator("#panel strong").innerText(),
    "PERSONAL EXPENSE",
  );
  assert.equal(await page.locator(".opening").count(), 0);
  assert.match(await page.locator("dialog").innerText(), /300 coins/);
  assert.equal(await page.locator(".windfall").count(), 0);
  await page.getByText("Replay").click();
  await locks(0);
  if (process.env.SHOTS) {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: process.env.SHOTS + "/scout.png" });
    await tap("home");
    await page.screenshot({ path: process.env.SHOTS + "/scoutmenu.png" });
    await resume();
    await page.setViewportSize({ width: 390, height: 844 });
  }
  await tap("tools");
  await page.getByText("Surveyor’s chalk", { exact: true }).click();
  await cells.nth(3).tap();
  const region = await cells.nth(3).getAttribute("data-region");
  assert.equal(
    await page.locator("#board .lit").count(),
    await page.locator('#board [data-region="' + region + '"]').count(),
  );
  await tap("tools");
  await cells.first().click({ button: "right" });
  await tap("book");
  await page.getByText(/Replay Bootcamp/).click();
  await tap("skip");
  assert.equal(await cells.first().getAttribute("data-state"), "mark");
  await tap("undo");
  await click("#settings");
  await page.getByText("High contrast", { exact: false }).click();
  await page.getByText("Reduce motion").click();
  await page.getByText("Done").click();
  assert.deepEqual(await animations(), []);
  // Imperfect replay: neither taxes nor a second payout.
  const solved = JSON.parse(
    readFileSync("docs/phase-0a/traces/level_0003.json"),
  ).map(({ placed: [r, c] }) => 8 * r + c);
  const miss = solved.includes(0) ? 1 : 0;
  await cells.nth(miss).press("Enter");
  await cells.nth(solved[0]).press("Enter");
  assert.equal(await page.locator(".flyingHeart").count(), 0);
  await page.locator("#benefits").waitFor();
  assert.equal(await page.locator("#lives .full").count(), 3);
  for (const i of solved.slice(1)) await cells.nth(i).press("Enter");
  assert.equal(await page.locator("#panel b").innerText(), "★★☆");
  assert.match(await page.locator("dialog").innerText(), /\+0 coins/);

  await pose("victory");
  assert.equal(await page.locator(".windfall").count(), 0);
  assert.match(await page.locator("dialog").innerText(), /300 coins/);
  assert.deepEqual(errors, []);
  console.log("Browser playthrough passed");
} finally {
  await browser.close();
  await server.close();
}
