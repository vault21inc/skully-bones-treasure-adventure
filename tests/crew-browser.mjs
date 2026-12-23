import assert from "node:assert/strict";
import fastify from "fastify";
import { chromium } from "playwright";
import { createApp } from "../server/app.mjs";
import { signedIn } from "../server/identity.ts";
import { layoutVersion } from "../src/game.ts";
import { localDatabase } from "./local-db.mjs";

// Isolate each phone in its own context. Only the verified identity is
// simulated. All API requests go to Fastify and the same disposable database.
const origin = "http://127.0.0.1:54324";
const db = await localDatabase();
const apps = [];
const errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
const button = (page, name) => page.getByRole("button", { name, exact: true });
const capture = async (locator, name) => {
  if (process.env.CREW_SHOTS)
    await locator.screenshot({
      path: `${process.env.CREW_SHOTS}/crew-${name}.png`,
    });
};
async function phone(provider, cleared = 0, perfect = 0, solo = 0) {
  const account = provider
    ? { provider, accountId: crypto.randomUUID(), displayName: "Personal name" }
    : null;
  const app = createApp(fastify, {
    db,
    origin,
    localPreview: true,
    appleEnabled: true,
    verify: async () => account,
  });
  apps.push(app);
  let key,
    cookie = "";
  if (account) {
    await db.addAccount(account.accountId);
    await db.transaction((tx) => signedIn(tx, account, true));
    key = (await app.inject({ url: "/api/v1/me" })).json().playerId;
    await db.query(
      `INSERT INTO private.player_progress
      (player_id,map_id,best_layout,best_stars,unassisted,first_win,last_win)
      SELECT $1,map_id,layout_version,CASE WHEN map_number<=$2 THEN 3 ELSE 2 END,map_number<=$3,now(),now()
      FROM private.puzzle_versions WHERE layout_version=$4 AND map_number<=$5`,
      [key, perfect, solo, layoutVersion, cleared],
    );
  } else {
    key = crypto.randomUUID();
    const guest = await app.inject({
      method: "POST",
      url: "/api/v1/guests",
      headers: { origin },
      payload: { guestId: key },
    });
    cookie = guest.headers["set-cookie"].split(";")[0];
  }
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
    deviceScaleFactor: 2,
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(
    ({ id, pending }) => {
      localStorage.setItem(
        "skully-biscuit-v1-" + id,
        JSON.stringify({
          started: true,
          mute: true,
          ...(pending ? { best: [3] } : {}),
        }),
      );
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (text) => (window.copied = text) },
      });
      Object.defineProperty(navigator, "share", {
        value: async ({ text }) => (window.shared = text),
      });
    },
    { id: key, pending: !!account && !cleared },
  );
  await page.route(
    () => true,
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== origin) return route.abort();
      if (!url.pathname.startsWith("/api/"))
        return route.fulfill({
          path: "dist" + (url.pathname === "/" ? "/index.html" : url.pathname),
        });
      const response = await app.inject({
        method: request.method(),
        url: url.pathname,
        headers: { ...request.headers(), cookie },
        payload: request.postData() ?? undefined,
      });
      await route.fulfill({
        status: response.statusCode,
        contentType: "application/json",
        body: response.body,
      });
    },
  );
  await page.goto(origin);
  await page.locator("#myRecord").tap();
  await button(page, "My Crew").tap();
  await page
    .locator(".crewNotice")
    .filter({ hasNotText: "checking" })
    .waitFor();
  return page;
}

async function pirate(page, name, portrait, code) {
  const title = code ? "Join a crew" : "Create a crew";
  await button(page, title).tap();
  const sheet = page.locator(".crewSheet");
  await sheet.getByLabel("Pirate nickname").fill(name);
  await sheet.getByRole("radio", { name: portrait }).check();
  if (code) await sheet.getByLabel("Invitation code").fill(code);
  await button(sheet, title).tap();
  await page.locator(".crewRow.mine").waitFor();
}
async function invite(page) {
  await button(page, "Invite a pirate").tap();
  const sheet = page.locator(".crewSheet");
  await button(sheet, "Make a code").tap();
  await button(sheet, "Copy code").tap();
  const code = await page.evaluate(() => window.copied);
  assert.match(code, /^[A-Z2-9]{4}(-[A-Z2-9]{4}){2}$/);
  assert.equal(await page.evaluate(() => window.shared), undefined);
  await button(sheet, "Share invitation").tap();
  const shared = await page.evaluate(() => window.shared);
  assert.ok(
    shared.includes(code) &&
      shared.includes("Family Crew") &&
      !shared.includes("Personal name"),
  );
  await button(sheet, "Done").tap();
  return code.toLowerCase();
}
try {
  const red = await phone("google", 42, 35, 20);
  await capture(red.locator(".ledger"), "empty");
  await pirate(red, "Redbeard", "Redbeard");
  assert.equal(await red.locator(".crewRow").count(), 1);
  const dog = await phone("apple", 39, 35, 20);
  await pirate(dog, "Biscuit", "Biscuit", await invite(red));
  const skelly = await phone("google", 35, 28, 29);
  await pirate(skelly, "Skelly", "Skelly", await invite(dog));
  const ledger = skelly.locator(".ledger");
  assert.deepEqual(await ledger.locator(".crewPoints").allTextContents(), [
    "3,920",
    "3,740",
    "3,220",
  ]);
  assert.equal(
    await ledger.locator(".mine .crewWho").textContent(),
    "SkellyYou",
  );
  assert.doesNotMatch(await ledger.innerText(), /Personal name/);
  await skelly.evaluate(async () => {
    await document.fonts.ready;
    for (const src of ["/my-crew.webp", "/crew-badges.webp"]) {
      const image = new Image();
      image.src = src;
      await image.decode();
    }
  });
  for (const [width, height] of [
    [320, 480],
    [320, 568],
    [568, 320],
    [844, 390],
    [1280, 720],
    [390, 844],
  ]) {
    await skelly.setViewportSize({ width, height });
    await capture(ledger, width);
    const overflow = await ledger.evaluate((el) =>
      [
        el,
        ...el.querySelectorAll(
          "button,.crewRows,.crewWho,.crewPoints,.crewName,.crewPrivate,.recordFooter span",
        ),
      ]
        .filter(
          (e) =>
            e.scrollWidth > e.clientWidth + 1 ||
            e.scrollHeight > e.clientHeight + 1,
        )
        .map((e) => e.className),
    );
    assert.deepEqual(
      overflow,
      [],
      `Crew overflow at ${width}×${height}: ${overflow}`,
    );
  }
  for (const [metric, scores] of Object.entries({
    cleared: ["42", "39", "35"],
    stars: ["119", "113", "98"],
    perfect: ["35", "35", "28"],
    unassisted: ["29", "20", "20"],
  })) {
    await skelly.getByLabel("Rank crew by").selectOption(metric);
    assert.deepEqual(
      await ledger.locator(".crewPoints").allTextContents(),
      scores,
    );
  }
  assert.equal(await ledger.locator(".crewRow.mine:first-child").count(), 1);
  assert.deepEqual(
    await ledger
      .locator(".medal")
      .evaluateAll((els) =>
        els.map((e) => e.style.getPropertyValue("--sprite")),
      ),
    ["0", "1", "1"],
  );
  await capture(ledger, "solo");
  await button(red, "Crew settings").click();
  await button(red, "Refresh standings").click();
  await red.locator(".crewRow").nth(2).waitFor();
  const fourth = await phone("apple");
  await pirate(fourth, "Calico Emerald", "Clack", await invite(skelly));
  assert.equal(await fourth.locator(".mine .crewNumber").textContent(), "4");
  assert.equal(await fourth.locator(".mine .crewPoints").textContent(), "0");
  assert.match(
    await fourth.locator(".recordFooter").innerText(),
    /awaiting sync/,
  );
  assert.ok(await fourth.locator(".crewRows").evaluate((e) => e.scrollTop > 0));
  await capture(fourth.locator(".ledger"), "four");
  await button(fourth, "Crew settings").click();
  await capture(fourth.locator(".crewSheet"), "edit");
  await fourth.getByLabel("Pirate nickname").fill("Pearl");
  await button(fourth, "Save changes").click();
  await fourth.locator(".mine").getByText("Pearl").waitFor();
  await button(fourth, "Crew settings").click();
  await button(fourth, "Leave crew").click();
  await button(fourth.locator(".crewSheet[open]"), "Leave crew").click();
  await button(fourth, "Create a crew").waitFor();
  await button(fourth, "Create a crew").click();
  await fourth.getByLabel("Crew name").fill("WWWWWWWWWW");
  await fourth.getByLabel("Pirate nickname").fill("WWWWWWWWWWWWWW");
  await button(fourth.locator(".crewSheet"), "Create a crew").click();
  await fourth.locator(".crewRow.mine").waitFor();
  await capture(fourth.locator(".ledger"), "long");
  for (const selector of [".crewName", ".crewWho"]) {
    assert.ok(
      await fourth
        .locator(selector)
        .evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
      selector,
    );
  }
  await fourth.evaluate(() =>
    sessionStorage.setItem("skully-crew-return", "1"),
  );
  await fourth.goto(origin + "/?login=success");
  await fourth.locator(".crewRow.mine").waitFor();
  assert.equal(
    await fourth.evaluate(() => sessionStorage.getItem("skully-crew-return")),
    null,
  );
  await button(fourth.locator(".ledger"), "My Record").click();
  await fourth.route("**/api/v1/crew", (route) => route.abort(), { times: 1 });
  await button(fourth, "My Crew").click();
  await button(fourth, "Try again").waitFor();
  assert.equal(await fourth.locator(".crewRow").count(), 0);
  await fourth.evaluate(() => window.dispatchEvent(new Event("online")));
  await fourth.locator(".crewRow.mine").waitFor();
  const guest = await phone(null);
  await button(guest.locator(".ledger"), "Sign in").tap();
  await guest.locator("#signInOptions").waitFor();
  await button(guest, "Keep playing as a guest").tap();
  await button(guest.locator(".ledger"), "My Record").tap();
  await guest.locator(".recordRank").waitFor();
  assert.deepEqual(errors, []);
  console.log("Private crew browser checks passed");
} finally {
  await browser.close();
  await Promise.all(apps.map((app) => app.close()));
  await db.close();
}
