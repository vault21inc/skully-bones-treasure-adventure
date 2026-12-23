import assert from "node:assert/strict";
import fastify from "fastify";
import { chromium, webkit } from "playwright";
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
const browser = process.argv.includes("--webkit")
  ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
  : await chromium.launch({ executablePath: process.env.CHROME_PATH });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const capture = async (locator, name) => {
  if (process.env.CREW_SHOTS)
    await locator.screenshot({
      path: `${process.env.CREW_SHOTS}/crew-${name}.png`,
    });
};
async function phone(provider, cleared = 0, perfect = 0, solo = 0) {
  let account = provider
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
        configurable: true,
        value: async (data) => (window.shared = data),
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
      if (
        !provider &&
        ["/api/v1/auth/apple", "/api/v1/auth/google"].includes(url.pathname)
      ) {
        assert.deepEqual(request.postDataJSON(), {});
        account = {
          provider: url.pathname.split("/").pop(),
          accountId: crypto.randomUUID(),
          displayName: "Phone account",
        };
        await db.addAccount(account.accountId);
        await db.transaction((tx) => signedIn(tx, account, true));
        return route.fulfill({ json: { url: origin + "/?login=success" } });
      }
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
async function invite(page, crewName = "Family Crew") {
  await page.evaluate(() => {
    window.shared = window.copied = undefined;
  });
  await button(page, "Invite a pirate").tap();
  const sheet = page.locator(".crewSheet");
  await button(sheet, "Make invite link").tap();
  await button(sheet, "Copy link").tap();
  const link = await page.evaluate(() => window.copied);
  assert.equal(await sheet.locator(".crewLink").isVisible(), false);
  await button(sheet, "Copy code").tap();
  const code = await page.evaluate(() => window.copied);
  assert.match(code, /^[A-Z2-9]{4}(-[A-Z2-9]{4}){2}$/);
  assert.equal(await page.evaluate(() => window.shared), undefined);
  await button(sheet, "Share invitation").tap();
  const shared = await page.evaluate(() => window.shared);
  assert.equal(link, origin + "/?join#" + code);
  assert.equal(shared.url, link);
  assert.ok(
    shared.text.includes(code) &&
      shared.text.includes(crewName) &&
      !shared.text.includes("Personal name"),
  );
  await button(sheet, "Done").tap();
  return { code: code.toLowerCase(), link };
}
try {
  const red = await phone("google", 42, 35, 20);
  await capture(red.locator(".ledger"), "empty");
  await pirate(red, "Redbeard", "Redbeard");
  assert.equal(await red.locator(".crewRow").count(), 1);
  const dog = await phone("apple", 39, 35, 20);
  await pirate(dog, "Biscuit", "Biscuit", (await invite(red)).code);
  const skelly = await phone("google", 35, 28, 29);
  await pirate(skelly, "Skelly", "Skelly", (await invite(dog)).code);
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
  await pirate(fourth, "Calico Emerald", "Clack", (await invite(skelly)).code);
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
  await fourth.route("**/api/v1/crew/*", (route) => route.abort(), {
    times: 1,
  });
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
  // A member can open a second crew without changing the first pirate.
  await button(red, "Switch crews").tap();
  await button(red, "Create a crew").tap();
  await red.getByLabel("Crew name").fill("Work Fleet");
  await red.getByLabel("Pirate nickname").fill("Captain");
  await button(red, "Create a crew").tap();
  await red.locator(".crewName", { hasText: "Work Fleet" }).waitFor();
  assert.equal(await red.locator(".crewRow").count(), 1);
  assert.equal(await red.locator(".crewPoints").textContent(), "3,920");
  const work = await invite(red, "Work Fleet");
  await button(red, "Switch crews").tap();
  await capture(red.locator(".crewSheet"), "switch");
  await red.locator(".crewItem", { hasText: "Family Crew" }).tap();
  await red.locator(".mine").getByText("Redbeard").waitFor();
  await invite(red); // Must not invalidate the Work invitation.
  // Already in Family, open the new link, decline and reopen before joining.
  await dog.goto(work.link);
  await button(dog, "Join crew").waitFor();
  assert.equal(dog.url(), origin + "/");
  assert.equal(await dog.locator(".crewTarget").textContent(), "Work Fleet");
  await capture(dog.locator(".crewSheet"), "accept");
  await button(dog, "Cancel").tap();
  assert.equal(await dog.locator(".crewName").textContent(), "Family Crew");
  await dog.goto(work.link);
  await dog.getByLabel("Pirate nickname").fill("First Mate");
  await button(dog, "Join crew").tap();
  await dog.locator(".mine").getByText("First Mate").waitFor();
  assert.deepEqual(await dog.locator(".crewPoints").allTextContents(), [
    "3,920",
    "3,740",
  ]);
  await dog.reload();
  await dog.locator("#myRecord").tap();
  await button(dog, "My Crew").tap();
  await dog.locator(".mine").getByText("First Mate").waitFor();
  const savedCrew = await dog.evaluate(() =>
    Object.entries(localStorage).find(([key]) =>
      key.startsWith("skully-selected-crew-"),
    ),
  );
  await button(dog, "Crew settings").tap();
  await button(dog, "Leave crew").tap();
  await button(dog.locator(".crewSheet[open]"), "Leave crew").tap();
  await dog.locator(".mine").getByText("Biscuit").waitFor();
  // Simulate opening the game on a device that still remembers Work Fleet.
  await dog.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    savedCrew,
  );
  await dog.reload();
  await dog.locator("#myRecord").tap();
  await button(dog, "My Crew").tap();
  await dog.locator(".mine").getByText("Biscuit").waitFor();
  await dog.goto(work.link);
  await dog.getByText(/expired or already used/).waitFor();

  // Sign-in can round-trip without exposing the invite to the provider.
  const freshInvite = await invite(red);
  await red.goto(freshInvite.link);
  await button(red, "View crew").tap();
  await guest.goto(freshInvite.link);
  await guest.getByText(/You’re invited/).waitFor();
  assert.equal(guest.url(), origin + "/");
  await button(guest.locator(".ledger"), "Sign in").tap();
  await button(guest, "Sign in with Apple").tap();
  await button(guest, "Join crew").waitFor();
  assert.equal(
    await guest.evaluate(() => sessionStorage.getItem("skully-crew-return")),
    null,
  );
  assert.equal(await guest.locator(".crewTarget").textContent(), "Family Crew");
  assert.equal(await guest.locator(".crewRow").count(), 0);
  await guest.getByLabel("Pirate nickname").fill("Pearl");
  await button(guest, "Join crew").tap();
  await guest.locator(".mine").getByText("Pearl").waitFor();
  await guest.goto(origin + "/?join#broken");
  await guest.getByText(/incomplete, expired/).waitFor();
  await button(guest, "Enter a code").tap();
  await guest.getByLabel("Invitation code").waitFor();
  await button(guest, "Cancel").tap();
  // A browser without native sharing or clipboard access still offers a link.
  await guest.evaluate(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    navigator.clipboard.writeText = async () => {
      throw new Error("Denied");
    };
  });
  await button(guest, "Invite a pirate").tap();
  await button(guest, "Make invite link").tap();
  await button(guest, "Copy link").tap();
  assert.equal(await button(guest, "Share invitation").isVisible(), false);
  const fallback = guest.getByLabel("Invitation link");
  await fallback.waitFor();
  assert.equal(
    await fallback.inputValue(),
    origin +
      "/?join#" +
      (await guest.getByLabel("Invitation code").inputValue()),
  );
  await button(guest, "Done").tap();
  assert.deepEqual(errors, []);
  console.log("Private crew browser checks passed");
} finally {
  await browser.close();
  await Promise.all(apps.map((app) => app.close()));
  await db.close();
}
