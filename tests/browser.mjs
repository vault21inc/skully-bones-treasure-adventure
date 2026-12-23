import { testTradingPost } from "./trading-post.mjs";
import { testMyRecord } from "./my-record.mjs";
import { testSolveTime } from "./solve-time.mjs";
import { testRewards } from "./rewards.mjs";
import { scores } from "../src/scores.ts";
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
async function reward(page, step) {
  await page.locator(`[data-step-id="${step}"]`).click();
  assert.equal(
    await page.locator(".rewardFlow").getAttribute("data-reward"),
    step,
  );
}

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
try {
  // Deep links work on a completely fresh phone. The campaign remains separate.
  const tester = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  tester.setDefaultTimeout(5000);
  const base = server.resolvedUrls.local[0];
  const doubleTap = async (cell) => {
    await cell.tap();
    await cell.tap();
  };
  const waitForMark = (cell) =>
    cell.locator("xpath=self::*[@data-state='mark']").waitFor();
  // Decode every Skelly frame from the production build, including gestures
  // that short playthroughs and reduced motion would otherwise skip.
  const art = ["skelly-chart", "skelly-lookout", "skelly-title"];
  for (let i = 0; i < 30; i++) {
    const id = String(i).padStart(2, "0");
    if (i !== 17 && i !== 28) art.push("skelly/f" + id);
    if (i > 0 && i < 10 && i !== 4) art.push("skelly/e" + id);
    if (i < 5) art.push("skelly/r" + i);
  }
  const artPage = await browser.newPage();
  await artPage.goto(base);
  await artPage.evaluate(async (names) => {
    for (const name of names) {
      const image = new Image();
      image.src = "/" + name + ".webp";
      await image.decode();
      if (
        image.naturalHeight < 850 ||
        image.naturalWidth < (name.startsWith("skelly/r") ? 580 : 850)
      )
        throw Error("Undersized Skelly drawing " + name);
    }
  }, art);
  // The inspection points are calibrated to a full 3:2 canvas, including
  // the intermediate sail, skull and crow's nest drawings.
  await artPage.evaluate(async () => {
    for (const name of [
      "00",
      "01",
      "03",
      "05",
      "06",
      "10",
      "11",
      "15",
      "20",
      "21",
      "25",
      "fleet",
    ]) {
      const image = new Image();
      image.src = "/ships/" + name + ".webp";
      await image.decode();
      const aspect = name === "fleet" ? 3 : 1.5;
      if (image.naturalWidth !== aspect * image.naturalHeight)
        throw Error("Incorrect ship proportions " + name);
    }
  });
  await artPage.close();
  await testTradingPost(browser, base);
  await testMyRecord(browser, base);
  await testSolveTime(browser, base);
  await testRewards(browser, base);
  const campaign = () =>
    tester.evaluate(() => localStorage.getItem("skully-biscuit-v1"));
  const testCells = tester.locator("#board button");
  const testMap = async (num, hearts) => {
    await tester
      .locator("#maps")
      .filter({ hasText: "Map " + num })
      .waitFor();
    assert.equal(await testCells.count(), num === "09" ? 100 : 144);
    assert.equal(await tester.locator("#lives .full").count(), hearts);
    assert.equal(await tester.locator("#book").innerText(), "⚑ Playtest");
    assert.equal(await tester.locator("dialog[open]").count(), 0);
  };
  // On phones the browser zooms the entire page, even over puzzle cells.
  const phone = await browser.newPage({
    viewport: { width: 360, height: 640 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await phone.goto(base + "?playtest=10");
  const gridBox = await phone.locator("#board").boundingBox();
  const device = await phone.context().newCDPSession(phone);
  const pinch = (type, radius) =>
    device.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: radius
        ? [-1, 1].map((sign, id) => ({
            x: gridBox.x + gridBox.width / 2 + sign * radius,
            y: gridBox.y + gridBox.height / 2,
            id,
          }))
        : [],
    });
  await pinch("touchStart", 35);
  await phone.waitForTimeout(520);
  for (let r = 45; r <= 125; r += 10) await pinch("touchMove", r);
  await pinch("touchEnd");
  await phone.waitForFunction(() => window.visualViewport.scale > 1.1, null, {
    timeout: 3000,
  });
  assert.equal(
    await phone
      .locator("#board")
      .evaluate((el) => getComputedStyle(el).transform),
    "none",
  );
  assert.equal(await phone.locator("#board button:not(.empty)").count(), 0);
  assert.equal(await phone.locator("#lives .full").count(), 2);
  await phone.close();
  await tester.goto(base + "?playtest=09");
  await testMap("09", 3);
  await testCells.first().press("x");
  await tester.locator("#mode").tap();
  await tester.locator("#maps").tap();
  await tester.getByText("Map 10 · Master 12×12", { exact: true }).tap();
  await testMap("10", 2);
  assert.equal(await tester.locator("#board .mark").count(), 0);
  assert.equal(await campaign(), null);
  await tester.locator("#home").tap();
  await tester.locator("#play").waitFor();
  await tester.locator("#play").tap();
  await tester.locator("#skip").tap();
  await tester.locator("#board").waitFor();
  await tester.locator("#home").tap();
  const prior = await campaign();
  assert.ok(prior);
  await tester.goto(base + "?playtest=10");
  await testMap("10", 2);
  for (const letter of ["K", "L"])
    assert.ok(
      await testCells
        .locator("xpath=self::*[@data-region='" + letter + "']")
        .count(),
    );
  await testCells.first().press("x");
  await tester.getByRole("button", { name: "Switch to Focus Mode" }).tap();
  assert.equal(await tester.locator("#board .mark").count(), 1);
  assert.ok(await tester.locator("#crew").isHidden());
  assert.ok(await tester.locator("#chest").isHidden());
  assert.equal(
    await tester
      .locator("#game")
      .evaluate((game) => getComputedStyle(game).backgroundColor),
    "rgb(244, 247, 246)",
  );
  await tester.reload();
  await testMap("10", 2);
  assert.equal(await tester.locator("#mode").innerText(), "Adventure");
  await tester.locator("#undo").tap();
  assert.equal(await tester.locator("#board .mark").count(), 0);
  await tester.locator("#mode").tap();
  assert.ok(await tester.locator("#crew").isVisible());
  await testCells.nth(131).press("ArrowDown");
  assert.equal(
    await testCells.nth(143).evaluate((c) => document.activeElement === c),
    true,
  );
  assert.match(
    await testCells.last().getAttribute("aria-label"),
    /Row 12, column 12, region [A-L]/,
  );
  await testCells.last().press("x");
  await tester.reload();
  await testMap("10", 2);
  assert.equal(await testCells.last().getAttribute("data-state"), "mark");
  await testCells.last().press("x");
  const proof = JSON.parse(
    readFileSync("docs/phase-1k/resistance/traces/level_0010.json"),
  );
  for (const { placed } of proof)
    if (placed) await testCells.nth(placed[0] * 12 + placed[1]).press("Enter");
  assert.equal(await tester.locator("#chest i:visible").count(), 12);
  await tester.getByText("Map 10 complete!", { exact: true }).waitFor();
  assert.equal(await tester.locator(".finishTime").count(), 0);
  await tester.getByText("Map 09 · Hard 10×10", { exact: true }).tap();
  await testMap("09", 3);
  assert.equal(await testCells.first().getAttribute("data-state"), "mark");
  assert.ok(await tester.locator("#chest").isHidden());
  await tester.locator("#undo").tap();
  const hardProof = JSON.parse(
    readFileSync("docs/phase-1k/resistance/traces/level_0009.json"),
  );
  for (const { placed } of hardProof)
    if (placed) await testCells.nth(placed[0] * 10 + placed[1]).press("Enter");
  await tester.getByText("Map 09 complete!", { exact: true }).waitFor();
  assert.equal(await tester.locator("#panel .reveal").count(), 0);
  assert.match(await tester.locator("#panel").innerText(), /Unassisted/);
  assert.equal(await campaign(), prior);
  await tester.goto(base + "?playtest=25");
  await testMap("25", 2);
  assert.ok(await tester.locator(".harbor").isHidden());
  await tester.locator("#maps").tap();
  await tester.getByText("Map 11 · Hard 8×8", { exact: true }).tap();
  await tester.locator("#maps").filter({ hasText: "Map 11" }).waitFor();
  assert.equal(await testCells.count(), 64);
  assert.equal(await campaign(), prior);
  for (let n = 26; n <= 50; n++) {
    await tester.goto(base + "?playtest=" + n);
    await tester
      .locator("#maps")
      .filter({ hasText: "Map " + n })
      .waitFor();
    const harbor = tester.locator(".harbor");
    assert.ok(await harbor.isVisible());
    assert.ok(await tester.locator("#game .beach").isHidden());
    assert.equal(
      await harbor.evaluate((el) => el.getAnimations({ subtree: true }).length),
      0,
    );
    if (n === 26) {
      await tester.emulateMedia({ reducedMotion: "no-preference" });
      const motion = () =>
        harbor.evaluate((el) =>
          el
            .getAnimations({ subtree: true })
            .map((a) => [a.animationName, a.currentTime]),
        );
      await tester.waitForTimeout(180);
      const loops = await motion();
      assert.deepEqual([...new Set(loops.map(([name]) => name))].sort(), [
        "harborBob",
        "parcelSwing",
        "postalFlight",
        "warmLight",
      ]);
      await tester.waitForTimeout(300);
      assert.ok((await motion()).every(([, time], i) => time > loops[i][1]));
      await tester.locator("#maps").tap();
      await tester.waitForTimeout(180);
      const paused = await motion();
      await tester.waitForTimeout(300);
      assert.deepEqual(await motion(), paused);
      await tester.getByText("Back", { exact: true }).click();
      await tester.locator("#mode").tap();
      assert.ok(await harbor.isHidden());
      await tester.locator("#mode").tap();
      await tester.emulateMedia({ reducedMotion: "reduce" });
    }
    if (n >= 31) {
      assert.equal(
        await tester
          .locator(".portSky")
          .evaluate((el) => Number(getComputedStyle(el, "::before").opacity)),
        (((n - 31) % 5) + 1) / 5,
      );
      if (n >= 46)
        assert.equal(
          await tester
            .locator(".portSky")
            .evaluate(
              (el) => getComputedStyle(el, "::before").backgroundBlendMode,
            ),
          "color",
        );
      if (n === 35 || n === 40 || n === 45 || n === 50)
        await tester.evaluate(
          async (phase) => {
            for (const [target, pseudo, file] of [
              [".portSky", "::before", "harbor"],
              [".harbor", "::after", "harbor-pier"],
            ]) {
              const src = "/" + file + "-" + phase + ".webp";
              if (
                !getComputedStyle(
                  document.querySelector(target),
                  pseudo,
                ).backgroundImage.includes(src)
              )
                throw Error("Missing " + src);
              const img = new Image();
              img.src = src;
              await img.decode();
            }
          },
          n === 35 ? "late" : n === 40 ? "gold" : "sunset",
        );
    }
    assert.equal(await testCells.count(), n === 30 ? 144 : 100);
    assert.equal(
      await tester.locator("#lives .full").count(),
      [28, 30, 32, 35, 37, 40, 45, 50].includes(n) ? 2 : 3,
    );
    assert.equal(await campaign(), prior);
  }
  // Master can simulate a one-star win despite the two-heart limit.
  await tester.keyboard.press("Alt+Shift+k");
  await tester.getByLabel("Mistakes", { exact: true }).fill("3");
  await tester.keyboard.press("Enter");
  await tester.getByText("Map 50 complete!", { exact: true }).waitFor();
  assert.match(await tester.locator("#panel").innerText(), /★☆☆.*3 mistakes/s);
  assert.equal(await campaign(), prior);
  await tester.goto(base + "?playtest=08");
  await tester.locator("#play").waitFor();
  assert.equal(await tester.locator("#game").isHidden(), true);
  assert.equal(await campaign(), prior);
  await tester.close();
  const page = await browser.newPage({
    hasTouch: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    window.digCues = [];
    window.musicTimers = new Map();
    const schedule = window.setInterval.bind(window);
    const cancel = window.clearInterval.bind(window);
    window.setInterval = (callback, ms, ...args) => {
      const id = schedule(callback, ms, ...args);
      if (ms >= 200) window.musicTimers.set(id, ms);
      return id;
    };
    window.clearInterval = (id) => {
      window.musicTimers.delete(id);
      cancel(id);
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!this.loop && this.buffer && this.buffer.duration < 1) {
        const samples = this.buffer.getChannelData(0);
        if (
          !samples.every(Number.isFinite) ||
          !samples.some((v) => Math.abs(v) > 0.08)
        )
          throw Error("Invalid dig audio");
        window.digCues.push(Math.round(this.buffer.duration * 1000));
      }
      return start.apply(this, args);
    };
  });
  const digCues = () => page.evaluate(() => window.digCues);
  await page.goto(server.resolvedUrls.local[0]);
  const coach = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  coach.setDefaultTimeout(4500);
  coach.on("pageerror", (e) => errors.push(e.message));
  // Count only long-running surf sources, excluding individual dig effects.
  await coach.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    window.washes = 0;
    window.renderedWaves = 0;
    const render = OfflineAudioContext.prototype.startRendering;
    OfflineAudioContext.prototype.startRendering = async function () {
      window.renderedWaves++;
      const result = await render.call(this);
      const samples = result.getChannelData(0);
      if (!samples.some((sample) => Math.abs(sample) > 0.01))
        throw Error("Silent surf");
      return result;
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) window.washes++;
      return start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      if (this.loop) window.washes--;
      return stop.apply(this, args);
    };
  });
  const washes = () => coach.evaluate(() => window.washes);
  await coach.clock.install();
  await coach.goto(server.resolvedUrls.local[0]);
  await coach.locator("#landing.intro").waitFor();
  const press = (id) => coach.locator("#" + id).click();
  // Autoplay may already be allowed. Test both ways without leaving the title.
  if ((await coach.locator("#titleSound").innerText()).includes("Play sound"))
    await press("titleSound");
  await coach.waitForFunction(() => window.washes === 2);
  await press("titleSound");
  assert.equal(await washes(), 0);
  await press("titleSound");
  await coach.waitForFunction(() => window.washes === 2);
  assert.ok(await coach.locator("#landing.intro").isVisible());
  await press("play");
  await coach.waitForFunction(() => window.washes === 2);
  assert.equal(await coach.locator("#camp .beach").count(), 1);
  await press("skip");
  assert.ok(await coach.locator("#game .beach").isHidden());
  const speech = coach.locator(".speech");
  await coach.clock.fastForward(30100);
  assert.match(await speech.innerText(), /1 heart/);
  assert.equal(await coach.locator("#lives .full").count(), 3);
  assert.equal(await coach.locator("dialog[open]").count(), 0);
  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [680, 768],
    [1280, 720],
    [844, 390],
  ]) {
    await coach.setViewportSize({ width, height });
    const bubble = await speech.boundingBox(),
      grid = await coach.locator("#board").boundingBox();
    assert.ok(
      bubble.x >= 0 && bubble.y >= 0 && bubble.x + bubble.width <= width + 1,
    );
    assert.ok(
      bubble.x >= grid.x + grid.width || bubble.y + bubble.height <= grid.y,
    );
    if (process.env.SHOTS)
      await coach.screenshot({
        path: process.env.SHOTS + "/clack" + width + ".png",
      });
  }
  await coach.clock.fastForward(6600);
  assert.match(await speech.innerText(), /Skelly/);
  await coach.setViewportSize({ width: 390, height: 844 });
  if (process.env.SHOTS)
    await coach.screenshot({ path: process.env.SHOTS + "/reply.png" });
  await press("askClack");
  assert.ok(await speech.isHidden());
  await coach.getByText("Spend 1 heart").click();
  await coach.getByText("Show me on the map", { exact: true }).click();
  await coach.locator("#board .clue").click();
  assert.equal(await coach.locator(".spray").count(), 0);
  assert.equal(await coach.locator(".fresh-dig,.gold-coast").count(), 0);
  await coach.clock.fastForward(5000);
  assert.ok(await speech.isHidden());
  await press("settings");
  await coach.getByText("Crew chatter", { exact: false }).click();
  assert.ok(await coach.getByLabel("Island music").isChecked());
  await coach.getByLabel("Island music").uncheck();
  assert.equal(await washes(), 2);
  await coach.getByLabel("Beach sounds").uncheck();
  assert.equal(await washes(), 0);
  await coach.getByLabel("Beach sounds").check();
  await coach.waitForFunction(() => window.washes === 2);
  assert.equal(await coach.evaluate(() => window.renderedWaves), 2);
  await coach.getByLabel("Beach sounds").uncheck();
  await coach.getByText("Done", { exact: true }).click();
  await coach.emulateMedia({ reducedMotion: "no-preference" });
  // The ambient clock advances paused CSS timelines in batches. Inspect
  // their actual progress, since playState alone cannot show motion.
  const ambientTimes = () =>
    coach.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.effect.getTiming().iterations === Infinity)
        .map((a) => a.currentTime),
    );
  const expectAmbient = async (state) => {
    await coach.clock.runFor(110);
    const before = await ambientTimes();
    await coach.clock.runFor(210);
    const after = await ambientTimes();

    assert.ok(before.length > 0);
    assert.equal(before.length, after.length);
    assert.ok(
      after.every((time, i) =>
        state === "paused" ? time === before[i] : time > before[i],
      ),
      state,
    );
  };
  await coach.waitForFunction(() =>
    document
      .querySelector("#game .sea")
      .getAnimations({ subtree: true })
      .some((a) => a.playState === "paused" && a.currentTime > 0),
  );
  await expectAmbient("running");
  await coach.clock.fastForward(31000);
  await expectAmbient("paused");
  await coach.keyboard.press("Shift");
  await expectAmbient("running");
  await press("settings");
  await expectAmbient("paused");
  await coach.getByText("Done", { exact: true }).click();
  await expectAmbient("running");
  await coach.emulateMedia({ reducedMotion: "reduce" });
  assert.ok(await speech.isHidden());
  await coach.reload();
  await press("play");
  await press("settings");
  assert.equal(await coach.getByLabel("Island music").isChecked(), false);
  assert.equal(
    await coach.getByLabel("Crew chatter", { exact: false }).isChecked(),
    false,
  );
  assert.equal(await coach.getByLabel("Beach sounds").isChecked(), false);
  assert.equal(await washes(), 0);
  await coach.getByLabel("Beach sounds").check();
  await coach.waitForFunction(() => window.washes === 2);
  await coach.getByText("Mute sounds").click();
  assert.equal(await washes(), 0);
  await coach.getByText("Done", { exact: true }).click();
  const path = JSON.parse(readFileSync("docs/phase-0a/traces/level_0001.json"));
  for (const {
    placed: [r, c],
  } of path.slice(1))
    await coach
      .locator("#board button")
      .nth(8 * r + c)
      .press("Enter");
  await reward(coach, "stars");
  assert.equal(await coach.locator(".soloSeal").count(), 0);
  assert.equal(await coach.locator(".earnedStar").count(), 3);
  await coach.close();
  const cells = page.locator("#board button");
  // Check the actual background layer and its alignment with every cell.
  async function checkIslands(selector, visible = true) {
    const result = await page.locator(selector).evaluate((grid, visible) => {
      const layer = getComputedStyle(grid, "::before");
      if (!visible) return layer.backgroundImage === "none";
      if (
        layer.pointerEvents !== "none" ||
        !layer.backgroundImage.includes("image/svg+xml")
      )
        return false;
      const svg = decodeURIComponent(
        layer.backgroundImage.split(",").slice(1).join(",").split('")')[0],
      );
      const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
      const outlines = Array.from(
        doc.querySelectorAll("path[id^=land]"),
        (p) => new Path2D(p.getAttribute("d")),
      );
      const ctx = document.createElement("canvas").getContext("2d");
      const buttons = Array.from(grid.querySelectorAll("button"));
      const size = Math.sqrt(buttons.length);
      return buttons.every((button, i) => {
        const x = ((i % size) + 0.5) * 100,
          y = (Math.floor(i / size) + 0.5) * 100;
        const land = outlines.filter((path) => ctx.isPointInPath(path, x, y));
        return (
          land.length === 1 &&
          land[0] === outlines[button.dataset.region.charCodeAt(0) - 65]
        );
      });
    }, visible);
    assert.ok(
      result,
      selector + " island artwork matches the playable regions",
    );
  }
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
    Array(50).fill(0),
  );
  const attempt = guest.locator("#board button");
  const dig = async (i) => attempt.nth(i).press("Enter");
  await dig(0);
  await dig(1);
  assert.equal(await guest.locator("#lives .full").count(), 1);
  await guest.locator("#askClack").click();
  assert.equal(await guest.getByText("Spend 1 heart").count(), 0);
  await guest.getByText("Back", { exact: true }).click();
  assert.equal(await guest.locator("#lives .full").count(), 1);
  await dig(53);
  assert.equal(await guest.locator("#lives .full").count(), 3);
  assert.match(
    await guest.locator("#note").innerText(),
    /2 hearts · 2 mistakes/,
  );
  assert.equal(await guest.locator(".flyingHeart").count(), 0);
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
  await reward(guest, "stars");
  assert.equal(await guest.locator(".earnedStar").count(), 1);
  assert.equal(await guest.locator(".emptyStar").count(), 2);
  assert.match(await guest.locator("#panel").innerText(), /3 mistakes/);
  await reward(guest, "coins");
  assert.equal(await guest.locator(".windfall").count(), 0);
  assert.match(await guest.locator("#panel").innerText(), /\+30 coins/);
  await reward(guest, "rank");
  await guest.getByText("Replay", { exact: true }).click();
  await dig(0);
  await guest.keyboard.press("Alt+Shift+k");
  const mistakes = guest.getByLabel("Mistakes", { exact: true });
  assert.equal(await mistakes.inputValue(), "1");
  await mistakes.fill("-1");
  await guest.keyboard.press("Enter");
  assert.ok(await mistakes.isVisible());
  await guest.getByText("Cancel", { exact: true }).click();
  assert.equal(await guest.locator("#lives .full").count(), 2);
  await guest.keyboard.press("Alt+Shift+k");
  await mistakes.fill("2");
  await guest.getByText("Complete map", { exact: true }).click();
  await reward(guest, "stars");
  assert.match(await guest.locator("#panel").innerText(), /2 mistakes/);
  await reward(guest, "rank");
  const simulated = await guest.evaluate(() =>
    JSON.parse(localStorage.getItem("skully-biscuit-v1")),
  );
  assert.equal(simulated.best[0], 2);
  assert.equal(simulated.gain, 30);
  assert.equal(simulated.run.assisted, true);
  await guest.getByText("Replay", { exact: true }).click();
  await guest.getByRole("button", { name: "Switch to Focus Mode" }).click();
  for (const i of route) await dig(i);
  await guest.getByText("Chest opened!", { exact: true }).waitFor();
  assert.match(await guest.locator("#panel").innerText(), /Dripping sock/);
  await reward(guest, "time");
  assert.equal(await guest.locator(".finishTime").count(), 1);
  assert.equal(
    await guest
      .locator(".finishTime")
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  assert.equal(await guest.locator(".reveal").count(), 0);
  assert.equal(await guest.getByText("View ship", { exact: true }).count(), 0);
  await reward(guest, "rank");
  await guest.getByText("Main menu", { exact: true }).click();
  await guest.locator("#myShip").click();
  assert.equal(await guest.locator("[data-repair]").count(), 1);
  assert.equal(await guest.locator("#hullName").innerText(), "Patched wreck");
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
  await tap("askClack");
  assert.match(await page.locator("#panel").innerText(), /3 hearts → 2 hearts/);
  await page.getByText("Cancel", { exact: true }).click();
  assert.equal(await page.locator("#lives .full").count(), 3);
  await tap("askActor");
  await page.getByText("Spend 1 heart").click();
  assert.equal(await page.locator("#lives .full").count(), 2);
  await page.reload();
  await resume();
  assert.equal(await page.locator("#board .clue").count(), 1);
  await tap("askClack");
  await page.getByText("Show me on the map", { exact: true }).click();
  assert.equal(await page.locator("#lives .full").count(), 2);
  await page.locator("#board .clue").click();
  assert.equal(await page.locator("#lives .full").count(), 3);
  assert.equal(await page.locator("#board .clue").count(), 0);
  await tap("restart");
  await page.getByText("Restart map", { exact: true }).click();
  await tap("home");
  await tap("help");
  const instructions = await page.locator("#panel").innerText();
  assert.match(instructions, /Tap once.*Double-tap.*to dig/);
  assert.match(instructions, /Drag from an empty square/);
  assert.match(instructions, /Left-click to dig.*Right-click/);
  await page.getByText("Bootcamp Beach", { exact: true }).click();
  await tap("train");
  await tourShot("rules");
  await tap("tryIt");
  assert.match(await page.locator("#lesson").innerText(), /Double-tap/);
  await tap("recap");
  assert.match(await page.locator("#lesson").innerText(), /Tap or right-click/);
  await tap("coachClack");
  assert.match(await page.locator("#lesson").innerText(), /Double-tap/);
  assert.equal(await page.locator("#trainingGrid .clue").count(), 1);
  await tourShot("practice");
  await checkIslands("#trainingGrid");
  const practice = page.locator("#trainingGrid button");
  const outline = (cell) =>
    cell.evaluate((node) => getComputedStyle(node).outlineStyle);
  assert.equal(await outline(practice.first()), "none");
  await practice.first().press("ArrowRight");
  assert.equal(await outline(practice.nth(1)), "dashed");
  const beforeMiss = (await digCues()).length;
  await doubleTap(practice.first());
  assert.equal(await outline(practice.first()), "none");
  assert.deepEqual((await digCues()).slice(beforeMiss), [450, 470]);
  assert.equal(await practice.nth(0).locator("svg[data-junk]").count(), 1);
  assert.equal(await practice.nth(0).getAttribute("data-state"), "miss");
  await practice.nth(0).click({ button: "right" });
  assert.equal(await practice.nth(0).getAttribute("data-state"), "miss");
  assert.equal((await digCues()).length, beforeMiss + 2);
  await tap("again");
  await practice.first().tap();
  await waitForMark(practice.first());
  assert.match(await page.locator("#lesson").innerText(), /drag from an X/);
  assert.equal(await practice.first().locator("svg.pencil").count(), 1);
  assert.equal(await practice.first().getAttribute("data-state"), "mark");
  await practice.first().tap();
  assert.equal(await practice.first().getAttribute("data-state"), "empty");
  await practice.first().click({ button: "right" });
  await tap("pUndo");
  assert.equal(await practice.first().getAttribute("data-state"), "empty");
  await doubleTap(practice.nth(1));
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
  await practice.nth(11).tap();
  await waitForMark(practice.nth(11));
  assert.match(await page.locator("#lesson").innerText(), /Exactly/);
  await doubleTap(practice.nth(7));
  assert.equal(await practice.nth(11).getAttribute("data-state"), "seal");
  for (const i of [8, 14]) await practice.nth(i).press("Enter");
  await tap("advance");
  await tap("coachClack");
  assert.equal(await page.locator("#trainingGrid .clue").count(), 1);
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
  await tap("museum");
  assert.match(await page.locator("#panel").innerText(), /0 \/ 50 finds/);
  assert.equal(await page.locator(".entries .unknown").count(), 5);
  await page.locator(".portBack").click();
  await tap("myShip");
  assert.equal(await page.locator("[data-repair]").count(), 0);
  await page.locator(".portBack").click();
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
    [900, 1000],
    [360, 640],
    [390, 844],
    [340, 1043],
    [510, 1565],
    [1024, 768],
    [2560, 1080],
    [3000, 1544],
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
          Array.from(actor.querySelectorAll(".rest, .reaction")).length === 2 &&
          Array.from(actor.querySelectorAll(".rest, .reaction")).every(
            (layer) =>
              layer.offsetWidth === actor.offsetWidth &&
              layer.offsetHeight === actor.offsetHeight &&
              layer.offsetWidth > 0,
          ) &&
          rect.top >= box.top - 1 &&
          Math.abs(rect.width - rect.height) < 1 &&
          getComputedStyle(actor).pointerEvents === "none"
        );
      });
    });
    assert.deepEqual(cast, [true, true]);
    const chest = await page.locator("#chest").boundingBox();
    const grid = await page.locator("#board").boundingBox();
    const skelly = await page.locator("#crew .skully").boundingBox();
    const clack = await page.locator("#crew .clack").boundingBox();
    assert.ok(clack.height < skelly.height * 0.7);
    assert.ok(
      Math.abs(clack.y + clack.height - skelly.y - skelly.height) <
        grid.height * 0.03,
    );
    assert.ok(Math.abs(chest.x + chest.width / 2 - width / 2) < 1);
    if (width / height > 1.1) {
      const tools = await page.locator("#tools").boundingBox();
      const ask = await page.locator("#askClack").boundingBox();
      assert.ok(chest.y >= grid.y + grid.height);
      assert.ok(
        chest.x >= tools.x + tools.width && chest.x + chest.width <= ask.x,
      );
      assert.ok(chest.y + chest.height <= tools.y + tools.height + 1);
    } else {
      assert.ok(chest.y + chest.height <= grid.y + 1);
      assert.ok(chest.x + chest.width <= clack.x);
    }
    const sizing = await page.evaluate(
      () => getComputedStyle(document.querySelector("main")).backgroundSize,
    );
    assert.match(sizing, /cover|auto|^100%$/);
    if (width / height <= 1.1) {
      const background = await page
        .locator("main")
        .evaluate((el) => getComputedStyle(el).backgroundImage);
      assert.match(background, /lagoon\.webp/);
      assert.equal(await page.locator("#game .coffer").count(), 1);
    }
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
  assert.equal(await page.locator("#crew .rest svg:visible").count(), 0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const scenery = page.locator("#game .beach");
  const scene = await scenery.evaluate((el) => ({
    pointer: getComputedStyle(el).pointerEvents,
    hidden: el.getAttribute("aria-hidden"),
    effects: el.getAnimations({ subtree: true }).map((a) => a.animationName),
    order: getComputedStyle(el).zIndex,
  }));
  assert.equal(scene.pointer, "none");
  assert.equal(scene.hidden, "true");
  assert.ok(Number(scene.order) < 0);
  for (const effect of [
    "glide",
    "wash",
    "breeze",
    "glimmer",
    "wings",
    "tide",
    "ripple",
  ])
    assert.ok(scene.effects.includes(effect), effect);
  assert.equal(scene.effects.filter((name) => name === "wings").length, 1);
  await page.setViewportSize({ width: 1920, height: 1080 });
  const central = scenery.locator(".sparkles .central");
  assert.equal(await central.count(), 5);
  assert.equal(
    await central.evaluateAll((nodes) =>
      nodes.every((node) => node.getAnimations().length === 0),
    ),
    true,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await central.evaluateAll((nodes) =>
      nodes.every((node) => node.getAnimations().length === 1),
    ),
    true,
  );
  await scenery.locator(".gull").evaluate((el) => {
    const glide = el.getAnimations()[0];
    glide.pause();
    glide.currentTime = 0;
    if (getComputedStyle(el).opacity !== "0")
      throw Error("Gull must start out of sight");
    glide.currentTime = 5500;
    if (Number(getComputedStyle(el).opacity) < 0.4)
      throw Error("Gull never arrived");
  });
  // A running animation can still be hidden by the HUD or indistinguishable
  // from the background. Compare the exposed water above the phone chest.
  const waterFrames = [];
  for (const delay of [150, 2500]) {
    await page.waitForTimeout(delay);
    waterFrames.push(
      (
        await page.screenshot({
          clip: { x: 130, y: 70, width: 130, height: 42 },
        })
      ).toString("base64"),
    );
  }
  const movingPixels = await page.evaluate(async (frames) => {
    const pixels = await Promise.all(
      frames.map(async (frame) => {
        const image = new Image();
        image.src = "data:image/png;base64," + frame;
        await image.decode();
        const ctx = document.createElement("canvas").getContext("2d");
        ctx.drawImage(image, 0, 0);
        return ctx.getImageData(0, 0, 130, 42).data;
      }),
    );
    let count = 0;
    for (let i = 0; i < pixels[0].length; i += 4)
      if (Math.abs(pixels[0][i] - pixels[1][i]) > 20) count++;
    return count;
  }, waterFrames);
  assert.ok(
    movingPixels > 200,
    "Surf must visibly move in the exposed water strip: " + movingPixels,
  );
  const seenFrames = [new Set(), new Set()];
  async function checkStance(n) {
    const frames = await page.locator("#crew .rest").evaluateAll((nodes) =>
      nodes.map((node) => {
        const style = getComputedStyle(node);
        return {
          sheet: style.backgroundImage,
          position: style.backgroundPosition.split(",")[0],
        };
      }),
    );
    assert.equal(frames.length, 2);
    frames.forEach((frame, i) => {
      // Skelly swaps images and Clack moves within his sheet.
      seenFrames[i].add(frame.sheet + frame.position);
      assert.equal(seenFrames[i].size, n, "Distinct crew stance on Map " + n);
    });
    return frames.map((frame) => frame.sheet + frame.position);
  }
  async function checkRest(originalFrames) {
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll("#crew .rest")).every(
        (el) => getComputedStyle(el).opacity === "1",
      ),
    );
    const rest = page.locator("#crew .rest");
    const poses = await rest.evaluateAll((nodes) =>
      nodes.map((node) => {
        const style = getComputedStyle(node);
        return [
          style.backgroundImage + style.backgroundPosition.split(",")[0],
          style.transform,
        ];
      }),
    );
    assert.deepEqual(
      poses.map((p) => p[1]),
      ["none", "none"],
    );
    if (originalFrames)
      assert.deepEqual(
        poses.map((p) => p[0]),
        originalFrames,
      );
    if (poses[0][0].includes("skelly-chart.webp")) {
      const blinks = await rest.evaluateAll((nodes) =>
        nodes.map((node) => {
          const lid = node.querySelector("svg");
          const blink = lid.getAnimations()[0];
          const { duration, delay } = blink.effect.getTiming();
          const original = blink.currentTime;
          const states = [0.1, 0.5, 0.9].map((f) => {
            blink.currentTime = delay + duration * (1 + f);
            return getComputedStyle(lid).clipPath;
          });
          blink.currentTime = original;
          return { duration, states };
        }),
      );
      assert.notEqual(blinks[0].duration, blinks[1].duration);
      for (const { states } of blinks) {
        assert.equal(states[0], states[2]);
        assert.notEqual(states[0], states[1]);
      }
    }
    assert.equal(await page.locator(".spray,.boot,.flyingHeart").count(), 0);
  }
  async function checkAction(actor) {
    const active = page.locator("#crew ." + actor + " .gesture.shown");
    await active.waitFor({ timeout: 16000 });
    const first = await active.evaluate(
      (el) => el.style.backgroundImage || el.style.backgroundPosition,
    );
    if (actor === "skully") assert.match(first, /skelly\/e0[1-3]\.webp/);
    await page.waitForFunction(
      ({ actor, first }) => {
        const layer = document.querySelector(
          "#crew ." + actor + " .gesture.shown",
        );
        return (
          layer &&
          (layer.style.backgroundImage || layer.style.backgroundPosition) !==
            first &&
          getComputedStyle(layer).opacity === "1"
        );
      },
      { actor, first },
    );
    assert.equal(await page.locator("#crew .acting").count(), 1);
    await checkRest();
  }
  // Start a fresh cycle after the viewport and surf checks.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await checkAction("skully");
  await checkAction("clack");
  async function checkReaction(actor) {
    const target = page.locator("#crew ." + actor + " .reaction");
    await page.waitForFunction(
      (name) =>
        getComputedStyle(
          document.querySelector("#crew ." + name + " .reaction"),
        ).opacity === "1",
      actor,
    );
    assert.equal(await page.locator('#crew [data-pose="miss"]').count(), 1);
    assert.equal(
      await target.evaluate((el) => getComputedStyle(el).animationName),
      "surprise",
    );
    if (actor === "skully")
      assert.match(
        await target.evaluate((el) => getComputedStyle(el).backgroundImage),
        /skelly\/f12\.webp/,
      );
    else
      assert.equal(
        await target.evaluate((el) => getComputedStyle(el).backgroundPosition),
        "75% 40%",
      );
  }
  await checkRest();
  const click = (s) => page.locator(s).click();
  await click("#maps");
  assert.equal(await page.locator("dialog button:disabled").count(), 49);
  await page.getByText("Back", { exact: true }).click();
  assert.deepEqual(
    await page
      .locator("nav button")
      .allTextContents()
      .then((a) => a.map((s) => s.trim())),
    ["Undo", "Tools", "−1 ♥Ask Clack", "Restart"],
  );
  await click("#tools");
  assert.match(
    await page.locator("#panel").innerText(),
    /Guild will give you a brass spyglass/,
  );
  await page.getByRole("button", { name: "Done", exact: true }).click();
  // A quick out-and-back stroke must visit each square once, without a hold.
  const touch = await page.context().newCDPSession(page);
  const stroke = async () => {
    const box = await cells.first().boundingBox();
    for (const i of [0, 4, 2]) {
      await touch.send("Input.dispatchTouchEvent", {
        type: i === 0 ? "touchStart" : "touchMove",
        touchPoints: [
          { x: box.x + (i + 0.5) * box.width, y: box.y + box.height / 2 },
        ],
      });
    }
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  };
  await cells.nth(2).tap();
  await waitForMark(cells.nth(2));
  await stroke();
  assert.equal(await page.locator("#board .mark").count(), 5);
  await stroke();
  assert.equal(await page.locator("#board .mark").count(), 0);
  assert.equal(await page.locator("#board .miss,#board .token").count(), 0);
  // Interleaved taps aren't a double tap. Undo sees the last tap immediately.
  for (const i of [0, 13, 0, 42]) await cells.nth(i).tap();
  await page.locator("#undo").tap();
  assert.equal(await page.locator("#board .mark").count(), 1);
  assert.equal(await cells.nth(13).getAttribute("data-state"), "mark");
  await cells.nth(13).tap();
  assert.equal(await page.locator("#board .mark").count(), 0);
  await cells.first().tap();
  await waitForMark(cells.first());
  await cells.first().click();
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
  assert.equal(await outline(cells.first()), "none");
  await page.keyboard.press("ArrowRight");
  assert.equal(await outline(cells.nth(1)), "dashed");
  await cells.nth(1).click({ button: "right" });
  assert.equal(await outline(cells.nth(1)), "none");
  await click("#undo");
  await cells.first().focus();
  await page.keyboard.press("ArrowRight");
  const changes = await page.evaluateHandle(() => {
    const touched = new Set();
    const observer = new MutationObserver((records) => {
      for (const { target } of records)
        touched.add(target.closest("button") || target);
    });
    for (const id of ["board", "lives", "maps", "book", "note"]) {
      observer.observe(document.getElementById(id), {
        childList: true,
        attributes: true,
        subtree: true,
      });
    }
    return { touched, observer };
  });
  await page.keyboard.press("x");
  assert.equal(
    await changes.evaluate(({ touched, observer }) => {
      observer.disconnect();
      return (
        touched.size === 1 &&
        touched.has(document.querySelectorAll("#board button")[1])
      );
    }),
    true,
    "Only the penciled square should change",
  );
  await changes.dispose();
  const effects = (locator) =>
    locator.evaluate((el) =>
      el.getAnimations({ subtree: true }).map((a) => a.animationName),
    );
  assert.equal(
    (await effects(cells.nth(1))).filter((name) => name === "pencil-line")
      .length,
    2,
  );
  assert.equal(await cells.nth(1).getAttribute("data-state"), "mark");
  await page.keyboard.press("Control+z");
  for (let i = 0; i < 3; i++) {
    await doubleTap(cells.nth(i));
    assert.equal(await cells.nth(i).getAttribute("data-state"), "miss");
    assert.equal(await page.locator("#lives .full").count(), 2 - i);
    if (i === 2) await pose("defeat");
    if (i === 0) {
      const junkName = await cells
        .first()
        .locator("svg")
        .getAttribute("data-junk");
      assert.ok(junkName);
      const missEffects = await effects(cells.first());
      assert.ok(
        missEffects.includes("miss-stamp") && missEffects.includes("sand-puff"),
      );
      await checkReaction("skully");
      await page.reload();
      await resume();
      // Hit the locked square directly, as a second accidental tap would.
      const missed = cells.first();
      assert.equal(await missed.getAttribute("aria-disabled"), "true");
      assert.equal(
        await missed.locator("svg").getAttribute("data-junk"),
        junkName,
      );
      const { x, y, width, height } = await missed.boundingBox();
      await page.touchscreen.tap(x + width / 2, y + height / 2);
      await page.mouse.click(x + width / 2, y + height / 2, {
        button: "right",
      });
      await page.keyboard.press("Control+z");
      assert.equal(await cells.first().getAttribute("data-state"), "miss");
      assert.deepEqual(await digCues(), []);
      assert.equal(await page.locator("#lives .full").count(), 2);
      if (process.env.SHOTS)
        await page.screenshot({ path: process.env.SHOTS + "/miss.png" });
    }
    if (i === 1) {
      await checkReaction("clack");
      await checkRest();
    }
  }
  assert.equal(
    await page
      .locator(".bill .invoice")
      .evaluate((el) => getComputedStyle(el).animationName),
    "unroll",
  );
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
  const activeBeats = () =>
    page.evaluate(() => [...window.musicTimers.values()]);
  await click("#settings");
  assert.deepEqual(await activeBeats(), [scores[0].beat]);
  const attemptBefore = await page.evaluate(
    () => JSON.parse(localStorage.getItem("skully-biscuit-v1")).run,
  );
  await page.getByRole("checkbox", { name: /Focus Mode/ }).check();
  assert.deepEqual(await activeBeats(), []);
  assert.ok(await page.getByLabel("Island music").isChecked());
  await page.getByText("Done", { exact: true }).click();
  assert.ok(await page.locator("#game .beach").isHidden());
  await page.locator("#mode").click();
  assert.deepEqual(await activeBeats(), [scores[0].beat]);
  assert.deepEqual(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("skully-biscuit-v1")).run,
    ),
    attemptBefore,
  );
  await click("#settings");
  await page.getByLabel("Island music").uncheck();
  assert.deepEqual(await activeBeats(), []);
  await page.getByLabel("Island music").check();
  await page.getByText("Done").click();
  for (let n = 1; n <= 3; n++) {
    assert.deepEqual(await activeBeats(), [scores[n - 1].beat]);
    const frames = await checkStance(n);
    await locks(0);
    await checkIslands("#board");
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
        await doubleTap(cell);
      }
      if (n === 1 && i === 0) {
        const active = await effects(page.locator("#board"));
        for (const name of [
          "sand-puff",
          "coin-turn",
          "coin-glint",
          "shore-light",
          "settle-ink",
        ])
          assert.ok(active.includes(name), name);
        const delays = await page
          .locator("#board .seal svg")
          .evaluateAll((icons) => icons.map((el) => el.style.animationDelay));
        assert.ok(new Set(delays).size > 1);
        assert.equal(
          await page
            .locator(".gold-coast")
            .evaluate((el) => getComputedStyle(el).pointerEvents),
          "none",
        );
        await page.waitForFunction(
          () => !document.querySelector("#board .gold-coast,#board .fresh-dig"),
        );
        const box = await cell.boundingBox();
        await page.touchscreen.tap(
          box.x + box.width / 2,
          box.y + box.height / 2,
        );
        assert.deepEqual(await effects(cell), []);
      }
      await locks(i + 1);
      if (i === 6 && n === 1) {
        assert.ok(
          await page
            .locator("#chest .coffer")
            .evaluate((el) => getComputedStyle(el).animationName === "none"),
        );
        if (process.env.SHOTS)
          await page.screenshot({ path: process.env.SHOTS + "/seven.png" });
      }
      await pose(i === 7 ? "victory" : "idle");
      if (i < 7) {
        await checkRest(frames);
        assert.equal(await page.locator("#benefits").count(), 0);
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
    // The winning double tap must not advance the new dialog as well.
    assert.equal(
      await page.locator(".rewardFlow").getAttribute("data-reward"),
      "find",
    );
    const scene = page.locator(".reveal img");
    await scene.evaluate((img) => img.decode());
    assert.equal(await scene.getAttribute("src"), "/find" + n + ".webp");
    const verdict = ["WORTHLESS", "NOT DEDUCTIBLE", "PERSONAL EXPENSE"][n - 1];
    assert.equal(await page.locator("#panel .verdict").innerText(), verdict);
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
      assert.equal(await page.locator(".windfall").count(), 0);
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
    if (n === 1) {
      assert.equal(await page.locator("#title").innerText(), "Chest opened!");
      assert.match(
        await page.locator(".appraisal").innerText(),
        /Clack’s verdict/,
      );
    }
    assert.equal(
      await page.locator(".finishTime, .payout, .award, .starLine").count(),
      0,
    );
    const advance = () =>
      page.getByRole("button", { name: "Continue" }).click();
    await advance();
    await page.locator(".repairScene .inspection").waitFor();
    await advance();
    assert.equal(await page.locator(".earnedStar").count(), 3);
    assert.equal(await page.locator(".soloSeal").count(), 1);
    await advance();
    assert.equal(
      await page
        .locator(".finishTime.newBest")
        .evaluate((el) => getComputedStyle(el).animationName),
      "certify",
    );
    await advance();
    assert.equal(
      await page
        .locator(".windfall .tax")
        .evaluate((el) => getComputedStyle(el).animationName),
      "recoil",
    );
    if (n === 1 && process.env.SHOTS) {
      await page.locator(".windfall").evaluate((el) =>
        el.getAnimations({ subtree: true }).forEach((a) => {
          a.pause();
          a.currentTime = 3300;
        }),
      );
      await page.screenshot({ path: process.env.SHOTS + "/tax.png" });
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(
      await page
        .locator(".windfall")
        .evaluate((el) => getComputedStyle(el).opacity),
      "0",
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    assert.equal(
      await page.locator(".payout.paid strong").last().innerText(),
      n * 100 + " coins",
    );
    assert.equal(await page.locator("#title").innerText(), "Guild pay");
    assert.match(await page.locator(".payout").innerText(), /\+100 coins/);
    await advance();
    assert.equal(
      await page.locator(".uniformChange .portrait").count(),
      n === 2 ? 0 : 2,
    );
    assert.equal(
      await page.locator("#title").innerText(),
      n === 2 ? "Guild rank" : "Promoted!",
    );
    assert.equal(
      await page.locator(".award h3").innerText(),
      n === 3 ? "Treasure Scout" : "Beachcomber",
    );
    if (n === 1)
      assert.match(
        await page.locator(".award").innerText(),
        /Brass spyglass unlocked/,
      );
    await reward(page, "ship");
    await page.getByRole("button", { name: "View ship", exact: true }).click();
    assert.equal(await page.locator("[data-repair]").count(), n);
    assert.equal(
      await page
        .locator('[data-repair="' + (n - 1) + '"]')
        .getAttribute("aria-pressed"),
      "true",
    );
    await page.locator(".portBack").click();
    if (n < 3) await page.getByText("Next map").click();
    if (n === 1) {
      assert.equal(await page.locator(".sampleLine svg").count(), 7);
      assert.match(
        await page.locator("#panel").innerText(),
        /one possible spot/,
      );
      if (process.env.SHOTS)
        await page.screenshot({ path: process.env.SHOTS + "/spyglass.png" });
      await page.getByText("Try spyglass").click();
      await cells.nth(18).tap();
      assert.equal(await page.locator("#board .lit").count(), 15);
      assert.equal(await page.locator("#lives .full").count(), 3);
      assert.equal(
        await page.locator("#board .mark,#board .token,#board .miss").count(),
        0,
      );
      assert.equal(await page.locator("#toolLabel").innerText(), "Done");
      await tap("tools");
      assert.equal(await page.locator("#board .lit").count(), 0);
      await tap("tools");
      assert.match(
        await page.locator("#panel").innerText(),
        /outline its row and column/,
      );
      await page.getByText("Brass spyglass", { exact: true }).click();
      await cells.nth(4).tap();
      assert.equal(await page.locator("#board .lit").count(), 15);
      assert.equal(await page.locator("#board .mark").count(), 0);
      await tap("tools");
    }
  }
  await reward(page, "coins");
  assert.match(await page.locator("dialog").innerText(), /300 coins/);
  await page.reload();
  await page.locator("#purse").waitFor();
  assert.equal(await page.locator("#purse").innerText(), "300 coins");
  const campaignSave = () =>
    page.evaluate(() => localStorage.getItem("skully-biscuit-v1"));
  const beforeMuseum = await campaignSave();
  const previousViewport = page.viewportSize();
  const checkPort = async () => {
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [390, 844],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      assert.ok(
        await page
          .locator("dialog")
          .evaluate(
            (el) =>
              el.scrollHeight <= el.clientHeight + 1 &&
              el.scrollWidth <= el.clientWidth + 1,
          ),
        "Port overflow at " + width,
      );
    }
    await page.setViewportSize(previousViewport);
  };
  await tap("museum");
  await checkPort();
  assert.match(await page.locator("#panel").innerText(), /2 \/ 5 collected/);
  await page.locator('[data-entry="6"]').click();
  assert.equal(await page.locator("#viewShip").count(), 0);
  await page.locator('[data-step="1"]').click();
  assert.match(await page.locator("#panel").innerText(), /Portrait of Skelly/);
  await tap("viewShip");
  await checkPort();
  assert.equal(
    await page.locator('[data-repair="2"]').getAttribute("aria-pressed"),
    "true",
  );
  await page.locator('[data-repair="0"]').click();
  assert.match(await page.locator("#panel").innerText(), /plugs the leak/);
  await page.keyboard.press("Escape");
  assert.equal(
    await page.locator('[data-entry="2"]').getAttribute("aria-pressed"),
    "true",
  );
  await page.locator(".portBack").click();
  assert.equal(await campaignSave(), beforeMuseum);
  await tap("lastChest");
  await locks(8);
  assert.equal(
    await page.locator("#panel .verdict").innerText(),
    "PERSONAL EXPENSE",
  );
  assert.equal(await page.locator(".opening").count(), 0);
  await reward(page, "coins");
  assert.match(await page.locator("dialog").innerText(), /300 coins/);
  assert.equal(await page.locator(".windfall").count(), 0);
  await reward(page, "rank");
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
  assert.ok(await scenery.isHidden());
  await checkIslands("#board", false);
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
  await reward(page, "stars");
  assert.equal(await page.locator(".earnedStar").count(), 2);
  await reward(page, "coins");
  assert.equal(await page.locator(".payout.paid").count(), 0);
  assert.match(await page.locator("dialog").innerText(), /\+0 coins/);

  await pose("victory");
  assert.equal(await page.locator(".windfall").count(), 0);
  assert.match(await page.locator("dialog").innerText(), /300 coins/);
  // Simulate a completed save from the three-map release.
  await page.evaluate(() => {
    const key = "skully-biscuit-v1";
    const save = JSON.parse(localStorage.getItem(key));
    save.best = save.best.slice(0, 3);
    save.contrast = false;
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  assert.match(await page.locator("#action").innerText(), /Map 04/);
  await tap("play");
  for (let n = 4; n <= 25; n++) {
    if (n !== 4) await page.getByText("Next map").click();
    if (n === 4) {
      await page.getByText("Skip to Map 04").waitFor();
      assert.equal(await practice.count(), 0);
      await page.getByText("Start practice").click();
      await page.locator("#camp .campBanner").waitFor();
      assert.equal(await page.locator("#skip").innerText(), "Skip to Map 04");
      assert.match(
        await page.locator(".campBanner").innerText(),
        /Optional practice/,
      );
      await checkIslands("#trainingGrid");
      await practice.nth(2).press("Enter");
      assert.match(await page.locator("#lesson").innerText(), /Don’t dig/);
      await practice.nth(0).press("x");
      assert.equal(await page.locator("#trainingGrid .mark").count(), 0);
      await practice.nth(1).press("x");
      await tap("pUndo");
      for (const i of [1, 8, 10, 6, 14]) {
        await tap("coachClack");
        assert.ok((await page.locator("#trainingGrid .evidence").count()) >= 2);
        assert.equal(
          await practice.nth(i).evaluate((c) => c.classList.contains("clue")),
          true,
        );
        await practice.nth(i).tap();
        await waitForMark(practice.nth(i));
      }
      assert.equal(await page.locator("#trainingGrid .mark").count(), 5);
      assert.match(await page.locator("#lesson").innerText(), /Double-tap/);
      await doubleTap(page.locator("#trainingGrid .safeDig"));
      await page.getByText("Play Map 04").click();
      assert.equal(
        await page.locator("#board .mark, #board .token").count(),
        0,
      );
    }
    assert.deepEqual(await activeBeats(), [scores[n - 1].beat]);
    await checkStance(n);
    const num = String(n).padStart(2, "0");
    const chapter =
      n <= 6
        ? "Shipwreck Shore"
        : n <= 9 || (n >= 11 && n <= 18)
          ? "Crooked Cove"
          : "Dead Man’s Lagoon";
    assert.ok((await page.locator("#home").innerText()).includes(chapter));
    if ([4, 7, 10, 11, 19].includes(n)) {
      assert.equal(await page.locator("#title").innerText(), chapter);
      await page.locator(".arrival img").evaluate((img) => img.decode());
      assert.match(
        await page.locator(".arrival + p + p").innerText(),
        n === 4 ? /restores one/ : /No refills/,
      );
      await page.getByText("Dig in · Map " + num).click();
    }
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.ok(await scenery.isHidden());
    if ([4, 7, 10, 11, 19].includes(n)) {
      const toggleMotion = async () => {
        await click("#settings");
        await page.getByText("Reduce motion").click();
        await page.getByText("Done").click();
      };
      await toggleMotion();
      const currents = scenery.locator(".current");
      const positions = () =>
        currents.evaluateAll((nodes) =>
          nodes.map((node) => {
            const style = getComputedStyle(node);
            return [style.backgroundImage, style.transform, node.offsetWidth];
          }),
        );
      const initial = await positions();
      assert.equal(initial.length, 2);
      await page.waitForTimeout(550);
      const moved = await positions();
      const scene = await page.locator("#game").getAttribute("data-chapter");
      for (const [i, [image, transform, width]] of moved.entries()) {
        assert.ok(image.includes(scene + ".webp") && width > 0);
        assert.notEqual(transform, initial[i][1]);
      }
      await toggleMotion();
      assert.ok(await scenery.isHidden());
    }
    assert.ok(
      await page.locator("#game").evaluate((el) =>
        getComputedStyle(el)
          .getPropertyValue("--scene")
          .includes(el.dataset.chapter + ".webp"),
      ),
    );
    assert.match(
      await page.locator("#maps").innerText(),
      new RegExp("Map " + num),
    );
    await checkIslands("#board");
    const lives = n === 10 || n >= 19 ? 2 : 3;
    assert.equal(await page.locator("#lives .full").count(), lives);
    await tap("maps");
    assert.equal(await page.locator("dialog button:disabled").count(), 50 - n);
    assert.deepEqual(await page.locator("#panel h3").allTextContents(), [
      "Biscuit Beach",
      "Shipwreck Shore",
      "Crooked Cove",
      "Dead Man’s Lagoon",
      "Encore · Crooked Cove",
      "Encore · Dead Man’s Lagoon",
      "Buccaneer Isles · The Misplaced Mail",
    ]);
    await page.getByText("Back", { exact: true }).click();
    if (n <= 10) {
      await tap("askClack");
      await page.getByText("Spend 1 heart").click();
      if (n === 8) {
        assert.match(
          await page.locator("#panel").innerText(),
          /Island B has 5 possible spots/,
        );
        await page.getByText("Let’s mark them").waitFor();
      }
      if (n === 4) {
        const locator = page.locator(".islandLocator");
        await locator.waitFor();
        assert.deepEqual(
          await locator
            .locator("span")
            .evaluateAll((nodes) =>
              nodes.flatMap((node, i) => (node.textContent === "E" ? [i] : [])),
            ),
          [24, 32, 40],
        );
      }
      await page.getByText(/Let’s mark them|Show me on the map/).click();
      if (n === 4) {
        assert.equal(await page.locator("#board .namedIsland").count(), 3);
        for (const i of [24, 32, 40])
          assert.equal(
            await cells
              .nth(i)
              .evaluate((cell) => getComputedStyle(cell, "::after").content),
            '"E"',
          );
      }
      const targets = page.locator("#board .clue");
      assert.ok(await targets.count());
      assert.ok((await page.locator("#board .evidence").count()) >= 2);
      for (const target of await targets.all()) await target.press("x");
      await tap("askClack");
      await page.getByText(/Let’s mark them|Show me on the map/).click();
      assert.equal(await page.locator("#lives .full").count(), lives - 1);
    }
    const trace = JSON.parse(
      readFileSync(
        (n >= 7
          ? "docs/phase-1k/resistance/"
          : n === 4
            ? "docs/phase-1f/"
            : "docs/phase-1h/") +
          "traces/level_00" +
          num +
          ".json",
      ),
    );
    for (const { placed } of trace)
      if (placed)
        await cells
          .nth(
            (n === 10 || n >= 23 ? 12 : n === 9 || n >= 15 ? 10 : 8) *
              placed[0] +
              placed[1],
          )
          .press("Enter");
    assert.equal(await page.locator("#board .namedIsland").count(), 0);
    await page
      .getByText(n === 25 ? "Voyage complete!" : "Chest opened!")
      .waitFor();

    assert.ok(
      await page
        .locator(".reveal img")
        .first()
        .evaluate(async (img) => {
          await img.decode();
          return img.naturalWidth > 0;
        }),
    );
    await reward(page, "coins");
    assert.match(
      await page.locator("dialog").innerText(),
      new RegExp(n * 100 + " coins"),
    );
    if ([5, 10, 15, 20, 25].includes(n)) {
      await reward(page, "ship");
      assert.equal(await page.locator("#title").innerText(), "Ship upgraded!");
      if ([5, 15, 20].includes(n)) {
        await reward(page, "rank");
        assert.equal(await page.locator(".award.promoted").count(), 0);
      }
    }
    if ([17, 22, 23, 24, 25].includes(n)) {
      await reward(page, "collection");
      assert.match(
        await page.locator(".rewardCaption").innerText(),
        /Unlocked/,
      );
      await page.locator(".setPrize").evaluate((img) => img.decode());
    }
  }
  await reward(page, "rank");
  assert.equal(await page.locator("#title").innerText(), "Promoted!");
  assert.equal(await page.locator(".award h3").innerText(), "Captain");
  await page.setViewportSize({ width: 390, height: 844 });
  await reward(page, "ship");
  await page.getByRole("button", { name: "View ship", exact: true }).click();
  assert.equal(await page.locator("#hullName").innerText(), "Captain’s sloop");
  assert.equal(await page.locator("[data-repair]").count(), 25);
  assert.match(
    await page.locator(".shipInfo .bookPage").innerText(),
    /Paper ship/,
  );
  await checkPort();
  const model = page.locator(".shipyard .model");
  const box = await model.boundingBox();
  await model.click({
    position: { x: box.width * 0.74, y: box.height * 0.735 },
  });
  assert.equal(
    await page.locator('[data-repair="0"]').getAttribute("aria-pressed"),
    "true",
  );
  assert.match(
    await page.locator(".shipInfo .bookPage").innerText(),
    /better view/,
  );
  await page.locator(".sockDetail img").evaluate((img) => img.decode());
  await checkPort();
  await tap("nameShip");
  await page.locator(".ceremony").evaluate((img) => img.decode());
  await checkPort();
  const shipName = "The <b>Ledger</b>";
  await page.fill("#shipName", "  " + shipName + " ");
  await page.locator(".christen button").click();
  assert.equal(await page.locator("#hullName").textContent(), shipName);
  await page.keyboard.press("Escape");
  await reward(page, "rank");
  await page.getByText("Main menu", { exact: true }).click();
  const beforeTrim = JSON.parse(await campaignSave());
  await tap("museum");
  const visited = new Set();
  for (let set = 0; set < 5; set++) {
    const ids = await page
      .locator("[data-entry]")
      .evaluateAll((nodes) => nodes.map((node) => node.dataset.entry));
    assert.equal(ids.length, 5);
    for (const id of ids) {
      visited.add(id);
      await page.locator(`[data-entry="${id}"]`).click();
      await page.locator(".appraised .relic").evaluate((img) => img.decode());
      assert.equal(await page.locator(".entries .unknown").count(), 0);
    }
    await tap("decoration");
    assert.equal(
      await page.locator("#decoration").getAttribute("aria-pressed"),
      "true",
    );
    await page.locator('[data-step="1"]').click();
  }
  assert.equal(visited.size, 25);
  // Pass all five locked mail collections to wrap back to the first find.
  await page.locator('[data-step="1"]').click();
  await page.locator('[data-step="1"]').click();
  await page.locator('[data-step="1"]').click();
  await page.locator('[data-step="1"]').click();
  await page.locator('[data-step="1"]').click();
  await checkPort();
  await tap("viewShip");
  assert.equal(await page.locator(".shipyard [data-decoration]").count(), 5);
  await page.locator(".portBack").click();
  await page.locator(".portBack").click();
  await page.reload();
  assert.equal(await page.locator("#shipProgress").textContent(), shipName);
  assert.equal(await page.locator("#purse").innerText(), "2500 coins");
  assert.equal(await page.locator("#mooring [data-decoration]").count(), 5);
  await tap("myShip");
  await tap("nameShip");
  assert.equal(await page.locator("#shipName").inputValue(), shipName);
  await page.fill("#shipName", "Change my mind");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#hullName").textContent(), shipName);
  await page.locator(".portBack").click();
  await tap("museum");
  await tap("decoration");
  await page.locator(".portBack").click();
  const afterTrim = JSON.parse(await campaignSave());
  assert.deepEqual(afterTrim.decorations, [1, 2, 3, 4]);
  assert.deepEqual(afterTrim.best, beforeTrim.best);
  assert.deepEqual(afterTrim.run, beforeTrim.run);
  assert.equal(await page.locator("#mooring [data-decoration]").count(), 4);

  // Resume the 25-map release with a named ship and equipped rewards.
  await page.evaluate(() => {
    const key = "skully-biscuit-v1";
    const data = JSON.parse(localStorage.getItem(key));
    data.best = data.best.slice(0, 25);
    localStorage.setItem(key, JSON.stringify(data));
  });
  await page.reload();
  assert.match(await page.locator("#action").innerText(), /Map 26/);
  await tap("play");
  await page.getByText("Dig in · Map 26").click();
  for (let n = 26; n <= 50; n++) {
    if (n > 26) await page.getByText("Next map").click();
    assert.match(await page.locator("#home").innerText(), /Buccaneer Isles/);
    const level = JSON.parse(
      readFileSync("docs/phase-2/mail/levels/level_00" + n + ".json"),
    );
    for (const [r, c] of level.solution)
      await cells.nth(r * level.size + c).press("Enter");
    await page
      .getByText(n === 50 ? "Mail run complete!" : "Chest opened!")
      .waitFor();
    await page
      .locator(".reveal img")
      .first()
      .evaluate((img) => img.decode());
    await reward(page, "coins");
    assert.match(
      await page.locator("dialog").innerText(),
      new RegExp(n * 100 + " coins"),
    );
  }
  await reward(page, "ship");
  await page.getByRole("button", { name: "View ship", exact: true }).click();
  assert.equal(await page.locator("#hullName").textContent(), shipName);
  await page
    .locator('.shipyard img[src="/finds/30.svg"]')
    .evaluate((img) => img.decode());
  await page.locator(".portBack").click();
  await reward(page, "rank");
  await page.getByText("Main menu", { exact: true }).click();
  await tap("museum");
  await page.locator('[data-step="-1"]').click();
  await tap("decoration");
  await page.locator('[data-step="-1"]').click();
  await tap("decoration");
  await page.locator('[data-step="-1"]').click();
  await tap("decoration");
  await page.locator('[data-step="-1"]').click();
  await tap("decoration");
  await page.locator('[data-step="-1"]').click();
  await tap("decoration");
  await tap("viewShip");
  for (const selector of [
    'img[src="/finds/50.svg"]',
    '[data-decoration="9"]',
    'img[src="/finds/45.svg"]',
    '[data-decoration="8"]',
    'img[src="/finds/40.svg"]',
    '[data-decoration="7"]',
    'img[src="/finds/35.svg"]',
    '[data-decoration="6"]',
    '[data-decoration="5"]',
  ])
    await page.locator(".shipyard " + selector).evaluate((img) => img.decode());
  assert.deepEqual(errors, []);
  console.log("Browser playthrough passed");
} finally {
  await browser.close();
  await server.close();
}
