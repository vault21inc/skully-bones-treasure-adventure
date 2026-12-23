import assert from "node:assert/strict";
import { signedIn } from "../server/identity.ts";
import { origin, productionApp } from "../server/production.mjs";
import { notifyOwner } from "../server/notifications.mjs";
import { resend } from "../server/resend.mjs";
import { localDatabase } from "./local-db.mjs";
import { appleAuth, apple, callback } from "./apple-auth.mjs";

const db = await localDatabase(true, true);
const { user, stats, send } = await appleAuth(db);
const config = { db, send, adminAccountId: user.id, reports: db.reports };
const disabled = productionApp(config);
const enabled = productionApp({ ...config, appleEnabled: true });
const start = "/api/v1/auth/apple";
const call = (app, url, method = "GET", cookie = "", headers = {}, payload) =>
  app.inject({
    url,
    method,
    headers: { host: new URL(origin).host, origin, cookie, ...headers },
    payload,
  });
const textCookie = (c) => c.name + "=" + c.value;
async function begin() {
  const r = await call(enabled, start, "POST");
  assert.equal(r.statusCode, 200);
  const flow = r.cookies.find((c) => c.name === "__Host-skully-apple-flow");
  assert.ok(
    flow.httpOnly &&
      flow.secure &&
      flow.sameSite === "None" &&
      flow.maxAge === 300,
  );
  const state = new URL(r.json().url).searchParams.get("state");
  return { cookie: textCookie(flow), state };
}
const form = (flow, extra = {}, source = apple, app = enabled) =>
  call(
    app,
    callback,
    "POST",
    flow.cookie,
    { "content-type": "application/x-www-form-urlencoded", origin: source },
    new URLSearchParams({
      state: flow.state,
      code: "accepted",
      ...extra,
    }).toString(),
  );
async function login() {
  const flow = await begin();
  const r = await form(flow, { user: '{"email":"forged@example.invalid"}' });
  assert.equal(r.statusCode, 303);
  assert.equal(r.headers.location, "/?login=success");
  assert.ok(!JSON.stringify(r.headers).includes("private-"));
  const session = r.cookies.find((c) => c.name === "__Host-skully-login");
  assert.ok(session.httpOnly && session.secure && session.sameSite === "Lax");
  assert.equal((await form(flow)).headers.location, "/?login=failed");
  return textCookie(session);
}
try {
  assert.equal((await call(disabled, start, "POST")).statusCode, 404);
  assert.equal(
    (await form({ cookie: "", state: "invalid" }, {}, apple, disabled))
      .statusCode,
    403,
  );
  const guest = await call(
    enabled,
    "/api/v1/guests",
    "POST",
    "",
    {},
    { guestId: crypto.randomUUID() },
  );
  assert.equal(guest.json().appleSignIn, true);
  const guestCookie = textCookie(guest.cookies[0]);
  assert.equal(
    (await call(disabled, "/api/v1/me", "GET", guestCookie)).json().appleSignIn,
    undefined,
  );
  assert.equal(
    (await call(enabled, start, "POST", "", { origin: apple })).statusCode,
    403,
  );
  assert.equal(
    (await call(enabled, "/api/v1/guests", "POST", "", { origin: apple }))
      .statusCode,
    403,
  );
  const flow = await begin();
  assert.equal((await form(flow, {}, "https://other.invalid")).statusCode, 403);
  assert.equal(
    (await form({ ...flow, cookie: "" })).headers.location,
    "/?login=failed",
  );
  assert.equal(
    (await form(flow, { state: "wrong" })).headers.location,
    "/?login=failed",
  );
  assert.equal(
    (await form(flow, { code: "", error: "user_cancelled_authorize" })).headers
      .location,
    "/?login=cancelled",
  );
  assert.equal(stats.callbacks, 0);
  user.identities[0].identity_data.email_verified = false;
  assert.equal((await form(await begin())).headers.location, "/?login=failed");
  user.identities[0].identity_data.email_verified = "true";
  user.identities.push({ provider: "google" });
  assert.equal((await form(await begin())).headers.location, "/?login=failed");
  user.identities.pop();
  assert.equal(
    (await db.mail.query("SELECT account_id FROM private.account_visits")).rows
      .length,
    0,
  );
  const first = await login();
  const me = async (cookie) => call(enabled, "/api/v1/me", "GET", cookie);
  const profile = (await me(first)).json();
  assert.equal(profile.id, user.id);
  assert.match(profile.displayName, /^Captain \d+$/);
  assert.ok(!profile.admin);
  assert.equal((await call(enabled, "/admin", "GET", first)).statusCode, 403);
  await db.query("UPDATE game_login.sessions SET expires_at=now()");
  assert.equal((await me(first)).json().playerId, profile.playerId);
  assert.equal(stats.refresh, 1);
  assert.equal(
    (await call(enabled, "/api/v1/admin/snapshot", "GET", first)).statusCode,
    403,
  );
  assert.equal(
    (await call(enabled, "/api/v1/auth/logout", "POST", first)).statusCode,
    200,
  );
  assert.equal(stats.logout, 1);
  assert.equal((await me(first)).statusCode, 401);
  assert.equal((await me(guestCookie)).json().id, guest.json().id);
  user.identities.push({
    provider: "google",
    identity_data: { email: user.email, email_verified: true },
  });
  user.app_metadata.provider = "google";
  const second = await login();
  assert.equal((await me(second)).json().playerId, profile.playerId);
  const visits = (await db.mail.query("SELECT * FROM private.account_visits"))
    .rows;
  assert.equal(visits.length, 1);
  assert.equal(visits[0].provider, "apple");
  assert.equal(visits[0].verified_email, user.email);
  assert.equal(visits[0].display_name, profile.displayName);
  const capture = resend("re_fake", true, async (_, options) => {
    const body = JSON.parse(options.body);
    assert.ok(body.text.includes(user.email) && body.text.includes("Apple"));
    return Response.json({ id: "simulated-receipt" });
  });
  assert.equal(await notifyOwner(db.mail, capture, origin), true);
  assert.equal(await notifyOwner(db.mail, capture, origin), false);
  const proof = { guestId: guest.json().id, confirm: true };
  const link = (confirm) =>
    call(
      enabled,
      "/api/v1/auth/link-guest",
      "POST",
      second + "; " + guestCookie,
      { "x-skully-player": profile.playerId },
      { ...proof, confirm },
    );
  assert.equal((await link(false)).statusCode, 400);
  assert.equal((await link(true)).statusCode, 200);
  assert.equal((await me(guestCookie)).statusCode, 401);
  assert.equal(
    (await call(disabled, "/api/v1/me", "GET", second)).statusCode,
    401,
  );
  assert.equal((await me(second)).statusCode, 401);
  const third = await login();
  user.app_metadata.provider = "google";
  user.identities.pop();
  user.identities[0].provider = "google";
  await db.query("UPDATE game_login.sessions SET expires_at=now()");
  assert.equal((await me(third)).statusCode, 401);
  assert.equal((await call(enabled, "/admin", "GET", third)).statusCode, 403);
  // A Google player with the same verified address and Auth UUID on both methods. Auth has linked both.
  user.identities[0].provider = "apple";
  user.id = crypto.randomUUID();
  user.email = "owner@example.invalid";
  user.identities[0].identity_data.email = user.email;
  user.identities.push({
    provider: "google",
    identity_data: { email: user.email, email_verified: true },
  });
  await db.addAccount(user.id);
  await db.transaction((tx) =>
    signedIn(
      tx,
      { accountId: user.id, provider: "google", verifiedEmail: user.email },
      true,
    ),
  );
  const snapshot = async () =>
    (
      await db.mail.query(
        "SELECT provider,last_seen,mail_attempts FROM private.account_visits WHERE account_id=$1",
        [user.id],
      )
    ).rows;
  const before = await snapshot();
  const denied = await form(await begin());
  assert.equal(denied.headers.location, "/?login=use-google");
  assert.ok(!denied.cookies.some((c) => c.name === "__Host-skully-login"));
  assert.deepEqual(await snapshot(), before);
  assert.equal(
    (
      await db.query(
        "SELECT count(*) FROM game_login.sessions WHERE account_id=$1",
        [user.id],
      )
    ).rows[0].count,
    "0",
  );
  console.log(
    "Apple flag, form state, PKCE, relay identity, guest consent, repeat login, refresh, Google-only admin and one mock alert passed",
  );
} finally {
  await enabled.close();
  await disabled.close();
  await db.close();
}
