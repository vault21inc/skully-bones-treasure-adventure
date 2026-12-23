import assert from "node:assert/strict";
import { chromium, devices, webkit } from "playwright";
import { appleAuth, apple, callback } from "./apple-auth.mjs";
import { localDatabase } from "./local-db.mjs";
import { origin, productionApp } from "../server/production.mjs";
import { identify, signedIn } from "../server/identity.ts";
import { changeCrew } from "../server/crews.ts";
import { inviteLink } from "../src/invitation.ts";

async function makeInvitation(db) {
  const issuer = { accountId: crypto.randomUUID(), provider: "google" };
  await db.addAccount(issuer.accountId);
  return db.transaction(async (tx) => {
    await signedIn(tx, issuer, true);
    const player = await identify(tx, "", issuer, true);
    const { crew } = await changeCrew(tx, player, "create", {
      name: "Coral Bay",
      nickname: "Skipper",
      avatar: 0,
    });
    const { code } = await changeCrew(tx, player, "invite", {
      crewId: crew.id,
    });
    return inviteLink(origin, code);
  });
}

// Intercept every request. Never use the live site, DNS, Google login or an existing browser profile.
const preview = process.argv.includes("--preview-apple");
const appleEnabled = preview || process.argv.includes("--apple");
const db = await localDatabase(true, appleEnabled);
const auth = appleEnabled ? await appleAuth(db) : undefined;
const app = productionApp({
  db,
  appleEnabled,
  send:
    auth?.send ??
    (async () => {
      throw Error("Unexpected Auth request");
    }),
});
let browser;
try {
  const tablet = process.argv.includes("--webkit");
  browser = tablet
    ? await webkit.launch()
    : await chromium.launch({
        headless: !preview,
        executablePath: process.env.CHROME_PATH,
      });
  const context = await browser.newContext({
    ...(tablet ? devices["iPad Pro 11"] : {}),
    serviceWorkers: "block",
    ...(appleEnabled
      ? {
          viewport: process.argv.includes("--desktop")
            ? { width: 1440, height: 900 }
            : { width: 375, height: 740 },
          proxy: { server: "http://127.0.0.1:1" },
        }
      : {}),
  });
  const registrations = [];
  const errors = [];
  await context.route("**/*", async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    if (
      appleEnabled &&
      url.origin === apple &&
      url.pathname === "/auth/authorize"
    ) {
      const state = url.searchParams.get("state");
      assert.match(state, /^[a-f0-9-]{36}$/);
      return route.fulfill({
        contentType: "text/html",
        body: `
        <h1>Offline test provider</h1>
        <form method="post" action="${origin}${callback}">
          <input type="hidden" name="state" value="${state}">
          <button name="code" value="accepted">Approve test</button>
          <button name="error" value="user_cancelled_authorize">Cancel test</button>
        </form>`,
      });
    }
    if (url.origin !== origin) return route.abort();
    if (preview && url.pathname === "/api/v1/auth/google")
      return route.fulfill({
        status: 503,
        json: { error: "Google unavailable in Apple simulation" },
      });
    const requestHeaders = await request.allHeaders();
    // WebKit intercepts before network cookies are attached. Use only cookies
    // WebKit actually stored and only the cross-site flow cookie on Apple POST.
    // This simulation cannot establish real-device cookie delivery.
    if (tablet && !requestHeaders.cookie) {
      const crossSite =
        url.pathname === callback && request.method() === "POST";
      requestHeaders.cookie = (await context.cookies(url.href))
        .filter(
          (c) =>
            !crossSite ||
            (c.name === "__Host-skully-apple-flow" &&
              c.sameSite === "None" &&
              c.secure &&
              c.httpOnly),
        )
        .map((c) => c.name + "=" + c.value)
        .join("; ");
    }
    if (url.pathname === "/api/v1/guests")
      registrations.push(requestHeaders.origin);
    const response = await app.inject({
      url: url.pathname + url.search,
      method: request.method(),
      headers: { ...requestHeaders, host: url.host },
      payload: request.postDataBuffer() ?? undefined,
    });
    const headers = {};
    for (const [name, value] of Object.entries(response.headers))
      if (!["content-length", "transfer-encoding", "connection"].includes(name))
        headers[name] = Array.isArray(value) ? value.join("\n") : String(value);
    // Playwright skips routing subsequent hops of HTTP redirects. Follow
    // the exact 303 location as a fresh GET so the test stays offline.
    if (appleEnabled && url.pathname === callback) {
      assert.equal(response.statusCode, 303);
      assert.match(headers.location, /^\/\?login=(cancelled|success|failed)$/);
      headers.refresh = "0;url=" + headers.location;
      delete headers.location;
      return route.fulfill({
        status: 200,
        headers,
        contentType: "text/html",
        body: "<p>Returning to the local game</p>",
      });
    }
    await route.fulfill({
      status: response.statusCode,
      headers,
      body: response.rawPayload,
    });
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Content Security Policy")) errors.push(m.text());
  });
  if (preview) {
    // Explicit test-only window. Keep a visible reminder on every navigation.
    await page.addInitScript(() => {
      addEventListener("DOMContentLoaded", () => {
        const badge = document.createElement("div");
        badge.textContent = "Offline Apple simulation · No real accounts";
        badge.style.cssText =
          "position:fixed;z-index:9999;bottom:0;left:0;right:0;text-align:center;background:#04354b;color:white;font:12px/20px system-ui;pointer-events:none";
        document.body.append(badge);
        document.title = "Local simulation • " + document.title;
        new MutationObserver(() => {
          const google = document.querySelector(
            '#signInOptions [value="google"]',
          );
          if (google) google.disabled = true;
        }).observe(document.body, { childList: true, subtree: true });
      });
    });
  }
  await page.goto(origin);
  page.setDefaultTimeout(8000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  if (preview) {
    await button("Sign in").click();
    console.log(
      "Apple simulation ready. Close the preview tab to discard the test data.",
    );
    await page.waitForEvent("close", { timeout: 0 });
  } else {
    if (appleEnabled) {
      await button("Sign in").click();
      assert.ok(await button("Sign in with Google").isVisible());
      const appleButton = button("Sign in with Apple");
      assert.ok(await appleButton.isVisible());
      await page
        .locator("#signInOptions")
        .evaluate((dialog) =>
          Promise.all(
            dialog.getAnimations().map((animation) => animation.finished),
          ),
        );
      assert.ok((await appleButton.boundingBox()).height >= 44);
      await appleButton.locator("img").evaluate((img) => img.decode());
      assert.ok(
        await page
          .locator("#signInOptions")
          .evaluate((d) => d.scrollWidth <= d.clientWidth),
      );
      await button("Keep playing as a guest").click();
      for (const provider of ["Google", "Apple"]) {
        await page.goto(origin + "/?login=use-" + provider.toLowerCase());
        await page
          .getByText(
            "Use " + provider + " to return to your existing voyage.",
            { exact: true },
          )
          .waitFor();
        assert.equal(new URL(page.url()).search, "");
      }
      // On the phone, return from the simulated provider to a real invitation.
      const joining = !process.argv.includes("--desktop");
      if (joining) await page.goto(await makeInvitation(db));
      const signIn = joining
        ? page
            .locator(".ledger")
            .getByRole("button", { name: "Sign in", exact: true })
        : button("Sign in");
      await signIn.click();
      await button("Sign in with Apple").click();
      await button("Cancel test").click();
      if (joining)
        await page
          .locator(".crewNotice")
          .getByText(/Sign-in cancelled/)
          .waitFor();
      else
        await page.getByText("Sign-in cancelled.", { exact: true }).waitFor();
      await signIn.click();
      await button("Sign in with Apple").click();
      await button("Approve test").click();
      if (joining) {
        await page.locator(".crewTarget", { hasText: "Coral Bay" }).waitFor();
        assert.equal(page.url(), origin + "/");
        await page.getByLabel("Pirate nickname").fill("Pearl");
        await button("Join crew").click();
        await page.locator(".crewRows").getByText("Skipper").waitFor();
        await page.locator(".ledger .crewPage .recordBack").click();
      }
      await page.getByText(/Captain [0-9]+ · Sign out/).click();
      await button("Sign in").waitFor();
      assert.equal(auth.stats.logout, 1);
      console.log(
        "Provider chooser, Apple cross-site form, cancellation, login and guest return passed",
      );
    } else {
      await button("Sign in with Google").waitFor();
      assert.equal(await button("Sign in with Apple").count(), 0);
    }
    const guest = async () =>
      (await context.cookies()).find((c) => c.name === "__Host-skully-guest");
    const cookie = await guest();
    assert.ok(cookie?.httpOnly && cookie.secure);
    await page.reload();
    await page.locator("#googleAccount").waitFor({ timeout: 7000 });
    assert.ok((await guest()).value === cookie.value);
    assert.deepEqual(registrations, [origin]);
    assert.equal((await page.goto(origin + "/admin")).status(), 403);
    assert.deepEqual(errors, []);
    console.log(
      tablet
        ? "WebKit guest registration, stored cookie simulation and owner denial passed"
        : "Chromium guest registration, secure guest continuity and owner denial passed",
    );
  }
} finally {
  await browser?.close();
  await app.close();
  await db.close();
}
