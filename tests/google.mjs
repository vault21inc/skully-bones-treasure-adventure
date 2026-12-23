import assert from "node:assert/strict";
import { signedIn } from "../server/identity.ts";
import { createHash } from "node:crypto";
import fastify from "fastify";
import { localDatabase } from "./local-db.mjs";
import { createApp } from "../server/app.mjs";
import { socialAuth } from "../server/oauth.ts";

import { productionApp, origin as apex } from "../server/production.mjs";
import { notifyOwner } from "../server/notifications.mjs";
import { resend } from "../server/resend.mjs";
const production = process.argv.includes("--production");
const appleEnabled = process.argv.includes("--with-apple");
const db = await localDatabase(production, appleEnabled);
const sessions = production ? "game_login.sessions" : "local_login.sessions";
let id = crypto.randomUUID();
let linked = false;
const origin = production ? apex : "https://game.example.invalid";
const email = "player@example.invalid";
let verified = false,
  challenge,
  refresh = 0,
  revoked = false;
/** Only replace the Auth transport. Exercise real cookies, routes and database privileges. */
async function auth(url, options) {
  const { pathname, searchParams } = new URL(url);
  switch (pathname) {
    case "/authorize":
      assert.equal(
        searchParams.get("redirect_to"),
        origin + "/api/v1/auth/callback",
      );
      assert.equal(searchParams.get("code_challenge_method"), "s256");
      assert.equal(searchParams.get("provider"), "google");
      challenge = searchParams.get("code_challenge");
      return Response.redirect("https://accounts.google.com/o/oauth2/v2/auth");
    case "/callback":
      return Response.redirect(origin + "/api/v1/auth/callback?code=once");
    case "/token": {
      const data = JSON.parse(options.body);
      if (searchParams.get("grant_type") === "pkce") {
        assert.equal(data.auth_code, "once");
        assert.equal(
          createHash("sha256").update(data.code_verifier).digest("base64url"),
          challenge,
        );
      } else {
        assert.equal(data.refresh_token, "private-refresh");
        refresh++;
      }
      return Response.json({
        access_token: "private-access",
        refresh_token: "private-refresh",
        expires_in: 3600,
      });
    }
    case "/user":
      assert.equal(options.headers.authorization, "Bearer private-access");
      return Response.json({
        id,
        email,
        email_confirmed_at: new Date().toISOString(),
        app_metadata: { provider: linked ? "apple" : "google" },
        identities: [
          ...(linked
            ? [
                {
                  provider: "apple",
                  identity_data: { email, email_verified: true },
                },
              ]
            : []),
          {
            provider: "google",
            identity_data: {
              email,
              email_verified: verified,
              full_name: "Skully",
            },
          },
        ],
      });
    case "/logout":
      revoked = true;
      return new Response();
    default:
      throw Error("Unexpected Auth route");
  }
}
const google = socialAuth(db, origin, "https://auth.invalid", { send: auth });
const app = production
  ? productionApp({
      db,
      appleEnabled,
      send: auth,
      reports: db.reports,
      adminAccountId: id,
    })
  : createApp(fastify, { origin, db, verify: google.verify });
if (!production) google.mount(app);
const call = (url, cookie = "", method = "GET") =>
  app.inject({
    url,
    method,
    headers: { origin, cookie, host: new URL(origin).host },
  });
const start = async () => {
  const response = await call("/api/v1/auth/google", "", "POST");
  assert.equal(response.statusCode, 200);
  const flow = response.cookies.find((c) => c.name === "__Host-skully-flow");
  assert.ok(flow.secure && flow.httpOnly && flow.sameSite === "Lax");
  return flow.name + "=" + flow.value;
};
const callback = "/auth/v1/callback?code=google&state=state";
try {
  await db.addAccount(id);
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url: "/api/v1/auth/google",
        headers: { host: new URL(origin).host },
      })
    ).statusCode,
    403,
  );
  assert.equal((await call(callback)).headers.location, "/?login=failed");
  assert.equal(
    (await call("/auth/v1/callback?error=access_denied", await start())).headers
      .location,
    "/?login=cancelled",
  );
  assert.equal(
    (await call(callback, await start())).headers.location,
    "/?login=failed",
  );
  verified = true;
  async function login() {
    const response = await call(callback, await start());
    assert.equal(response.headers.location, "/?login=success");
    assert.ok(!JSON.stringify(response.headers).includes("private-"));
    const session = response.cookies.find(
      (c) => c.name === "__Host-skully-login",
    );
    assert.ok(session.httpOnly && session.secure && session.maxAge === 2592000);
    return session.name + "=" + session.value;
  }
  if (production) {
    const page = await call("/");
    assert.equal(page.statusCode, 200);
    assert.equal(page.headers["cache-control"], "no-store");
    const script = page.body.match(/src="(\/assets\/[^"]+\.js)"/)[1];
    const bundle = await call(script);
    assert.match(bundle.body, /skullybonesgame.com/);
    assert.match(bundle.headers["cache-control"], /immutable/);
    assert.equal((await call("/skully.webp")).statusCode, 200);
    // Link previews read the public HTML without running the game or signing in.
    assert.equal((await call("/?join")).body, page.body);
    assert.match(
      page.body,
      /property="og:title"\s+content="Skully Bones Treasure Adventure"/,
    );
    const image = page.body.match(
      /property="og:image"\s+content="([^"]+)"/,
    )?.[1];
    assert.equal(image, origin + "/skully-bones-share.jpg");
    for (const [url, type] of [
      ["/favicon.svg", "image/svg+xml"],
      ["/favicon.ico", "image/vnd.microsoft.icon"],
      ["/apple-touch-icon.png", "image/png"],
      [image, "image/jpeg"],
    ]) {
      assert.ok(page.body.includes(`"${url}"`));
      const path = new URL(url, origin).pathname;
      for (const method of ["GET", "HEAD"]) {
        const asset = await call(path, "", method);
        assert.equal(asset.statusCode, 200);
        assert.equal(asset.headers["content-type"].split(";")[0], type);
      }
    }
    assert.equal((await call("/api/v1/health")).statusCode, 200);
    assert.equal((await call("/admin")).statusCode, 403);
    assert.equal((await call("/admin.html")).headers.location, "/admin");
    for (const file of [
      "/.env",
      "/server/web.mjs",
      "/auth/v1/signup",
      "/rest/v1/",
      "/missing?code=secret",
    ]) {
      const response = await call(file);
      assert.equal(response.statusCode, 404);
      assert.ok(!response.body.includes("secret"));
    }
    assert.equal(
      (await app.inject({ url: "/", headers: { host: "other.invalid" } }))
        .statusCode,
      421,
    );
    assert.equal(
      (
        await app.inject({
          url: "//evil.invalid",
          headers: { host: "www.skullybonesgame.com" },
        })
      ).headers.location,
      origin + "/",
    );
    await assert.rejects(db.mail.query("SELECT * FROM game_login.sessions"));
    await assert.rejects(db.reports.query("SELECT * FROM game_login.sessions"));
    await assert.rejects(
      db.query("UPDATE private.account_visits SET sent_at=now()"),
    );
  }
  const first = await login();
  if (appleEnabled) {
    linked = true;
    const ownerId = id;
    id = crypto.randomUUID();
    await db.addAccount(id);
    await db.transaction((tx) =>
      signedIn(
        tx,
        { accountId: id, provider: "apple", verifiedEmail: email },
        true,
      ),
    );
    const denied = await call(callback, await start());
    assert.equal(denied.headers.location, "/?login=use-apple");
    assert.ok(!denied.cookies.some((c) => c.name === "__Host-skully-login"));
    assert.equal(
      (
        await db.query(
          "SELECT count(*) FROM game_login.sessions WHERE account_id=$1",
          [id],
        )
      ).rows[0].count,
      "0",
    );
    // This second, independent UUID already received its Apple alert.
    await db.mail.query(
      "UPDATE private.account_visits SET sent_at=now() WHERE account_id=$1",
      [id],
    );
    id = ownerId;
  }
  assert.equal((await call("/api/v1/me", first)).json().id, id);
  await db.query(`UPDATE ${sessions} SET expires_at=now()`);
  assert.equal((await call("/api/v1/me", first)).json().displayName, "Skully");
  assert.equal(refresh, 1);
  assert.equal(
    (await call("/api/v1/auth/logout", first, "POST")).statusCode,
    200,
  );
  assert.ok(revoked);
  assert.equal((await call("/api/v1/me", first)).statusCode, 401);
  const second = await login();
  if (production) {
    const disabled = productionApp({ db, send: auth });
    try {
      assert.equal(
        (
          await disabled.inject({
            url: "/admin",
            headers: { host: new URL(origin).host, cookie: second },
          })
        ).statusCode,
        403,
      );
    } finally {
      await disabled.close();
    }
    const dashboard = await call("/admin", second);
    assert.equal(dashboard.statusCode, 200);
    assert.equal(dashboard.headers["cache-control"], "no-store");
    const send = resend("re_test", false, async (_, options) => {
      assert.equal(
        options.headers["Idempotency-Key"],
        "prod/first-sign-in/" + id,
      );
      assert.ok(
        JSON.parse(options.body).text.includes(
          origin + "/admin/accounts/" + id,
        ),
      );
      return Response.json({ id: "test-only" });
    });
    assert.equal(await notifyOwner(db.mail, send, origin), true);
    assert.equal(await notifyOwner(db.mail, send, origin), false);
    for (let i = 0; i < 31; i++) await call(callback);
    assert.equal((await call(callback)).statusCode, 429);
    console.log(
      "Production host, static files, owner gate, notification, grants and rate limits passed",
    );
  }
  assert.equal(
    (await db.mail.query("SELECT verified_email FROM private.account_visits"))
      .rows.length,
    appleEnabled ? 2 : 1,
  );
  await db.query(`UPDATE ${sessions} SET last_seen=now()-interval '31 days'`);
  assert.equal((await call("/api/v1/me", second)).statusCode, 401);
  console.log(
    "Google callback, verification, session rotation, logout, idle expiry and first visit passed",
  );
} finally {
  await app.close();
  await db.close();
}
