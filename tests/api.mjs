import assert from "node:assert/strict";
import { notifyOwner } from "../server/notifications.mjs";
import fastify from "fastify";
import { localDatabase } from "./local-db.mjs";
import { createApp, store } from "../server/app.mjs";
import { signedIn } from "../server/identity.ts";
import { fresh, play, maps } from "../src/game.ts";
import { nextFrame } from "../src/replay.ts";

const db = await localDatabase();
const origin = "https://game.example.invalid";
const uid = () => crypto.randomUUID();
const account = { provider: "google", accountId: uid(), displayName: "Ada" };
let verified = null;
const app = createApp(fastify, {
  origin,
  db,
  reports: db.reports,
  adminAccountId: account.accountId,
  verify: async () => verified,
});
let cookie = "",
  player = "";
async function request(method, path, payload, expected = 200, headers = {}) {
  const res = await app.inject({
    method,
    url:
      (path === "/admin" || path.startsWith("/admin/accounts/")
        ? ""
        : "/api/v1") + path,
    payload,
    headers: {
      origin,
      cookie,
      ...(path === "/me" && method === "GET"
        ? {}
        : { "x-skully-player": player }),
      ...headers,
    },
  });
  assert.equal(
    res.statusCode,
    expected,
    method + " " + path + " " + res.statusCode + " " + res.body.slice(0, 180),
  );
  return res;
}
try {
  await assert.rejects(
    db.query("select * from auth.users"),
    /permission denied/,
  );
  await assert.rejects(
    db.query("select verified_email from private.account_visits"),
    /permission denied/,
  );
  await assert.rejects(
    db.reports.query("update private.players set display_name='changed'"),
    /permission denied/,
  );
  await assert.rejects(
    db.reports.query("select credential_digest from private.player_identities"),
    /permission denied/,
  );
  await assert.rejects(
    db.mail.query("select * from private.activity"),
    /permission denied/,
  );
  await request("GET", "/health");
  await request("GET", "/me", undefined, 401);
  await request("GET", "/admin", undefined, 403);
  await request("GET", "/admin/overview", undefined, 403, {
    "x-admin": "true",
  });
  await request("GET", "/admin/snapshot", undefined, 403);
  await request("GET", "/admin/heat/" + uid(), undefined, 403);
  const guest = uid(),
    session = uid();
  await request("POST", "/guests", { guestId: guest }, 403, {
    origin: "https://other.invalid",
  });
  await request("POST", "/guests", { guestId: guest }, 403, { origin: "null" });
  const created = await request("POST", "/guests", { guestId: guest }, 201);
  cookie = created.headers["set-cookie"].split(";")[0];
  assert.match(created.headers["set-cookie"], /Secure; HttpOnly; SameSite=Lax/);
  player = created.json().playerId;
  assert.equal((await request("GET", "/me")).json().id, guest);
  await request("GET", "/crew", undefined, 403);
  await request("POST", "/crew/invite", { crewId: uid() }, 403);
  await request("POST", "/crew/revoke", { crewId: uid() }, 403);
  await request("POST", "/crew/preview", { code: "ABCDEFGHJKLM" }, 403);
  await request("POST", "/guests", { guestId: guest });
  await request("POST", "/guests", { guestId: guest }, 409, { cookie: "" });
  assert.equal(
    (await db.query("select * from private.players")).rows.length,
    1,
  );
  await request("GET", "/me", undefined, 401, {
    cookie: cookie.slice(0, -4) + "!!!!",
  });
  await request("GET", "/me", undefined, 401, {
    cookie: cookie.slice(0, -4) + (cookie.endsWith("aaaa") ? "bbbb" : "aaaa"),
  });
  await request("POST", "/sessions/heartbeat", { sessionId: session }, 409, {
    "x-skully-player": uid(),
  });
  await request("POST", "/sessions/heartbeat", { sessionId: session });
  await request("PATCH", "/me", { displayName: "Captain Ada" });
  await request("PATCH", "/me/preferences", { chatter: false });
  await request(
    "POST",
    "/shop/purchases",
    { operationId: uid(), itemId: "anchor" },
    403,
  );
  const board = fresh();
  let previous;
  function frame(action, cell) {
    const f = nextFrame(
      guest,
      previous,
      {
        id: uid(),
        session,
        scope: "campaign",
        action,
        cell,
        at: new Date().toISOString(),
        activeMs: 100,
        board: structuredClone(board),
      },
      previous?.id,
    );
    previous = f;
    return f;
  }
  const start = frame("start");
  const send = (events, status) =>
    request("POST", "/activity/batch", { events }, status);
  await send([{ ...start, guest: uid() }], 400);
  await send([{ ...start, at: "garbage" }], 400);
  await send(Array(51).fill(start), 400);
  await send([start]);
  assert.deepEqual((await send([start])).json().accepted, [start.id]);
  const save = "/game/saves/" + start.attempt,
    complete = "/game/attempts/" + start.attempt + "/complete";
  const initial = { revision: 0, lastEventId: start.id };
  await request("PUT", save, initial);
  assert.equal((await request("PUT", save, initial)).json().revision, 1);
  await request("PUT", save, { ...initial, revision: 4 }, 409);
  await request("POST", save + "/close", { ...initial, revision: 1 }, 409);
  await request("POST", complete, { lastEventId: start.id }, 409);
  const events = maps[0].solution.map((cell) => {
    play(board, cell, true);
    return frame("found", cell);
  });
  await send([{ ...events.at(-1), solveMs: -1 }], 400);
  await send([{ ...events[0], solveMs: 1 }], 400);
  events.at(-1).solveMs = 94250;
  await send(events);
  assert.equal((await request("GET", "/game/state")).json().progress.length, 0);
  const last = { lastEventId: previous.id };
  await request("POST", complete, { ...last, stars: 3 }, 400);
  for (let i = 0; i < 2; i++)
    assert.deepEqual((await request("POST", complete, last)).json(), {
      stars: 3,
      awarded: 100,
      coins: 100,
    });
  const reset = { ...start, attempt: uid(), id: uid() };
  await send([reset]);
  const resetUrl = "/game/saves/" + reset.attempt;
  await request("PUT", resetUrl, { lastEventId: reset.id, revision: 0 });
  const abandoned = {
    ...reset,
    sequence: 1,
    id: uid(),
    action: "restart",
    outcome: "restart",
  };
  await send([abandoned]);
  await request(
    "POST",
    resetUrl + "/close",
    { lastEventId: abandoned.id, revision: 0 },
    409,
  );
  for (let n = 0; n < 2; n++)
    await request("POST", resetUrl + "/close", {
      lastEventId: abandoned.id,
      revision: 1,
    });
  assert.equal((await request("GET", "/game/state")).json().saves.length, 0);
  await request("POST", "/sessions/end", { sessionId: session });
  await request("POST", "/sessions/heartbeat", { sessionId: session }, 409);
  const other = await request("POST", "/guests", { guestId: uid() }, 201, {
    cookie: "",
  });
  const otherCookie = other.headers["set-cookie"].split(";")[0];
  await request("GET", "/game/state", undefined, 409, { cookie: otherCookie });
  assert.equal(
    (
      await request("GET", "/game/state", undefined, 200, {
        cookie: otherCookie,
        "x-skully-player": other.json().playerId,
      })
    ).json().coins,
    0,
  );
  await request("POST", "/sessions/heartbeat", { sessionId: session }, 409, {
    cookie: otherCookie,
    "x-skully-player": other.json().playerId,
  });
  await db.addAccount(account.accountId);
  for (let i = 0; i < 2; i++)
    await db.transaction((tx) => signedIn(tx, account));
  const sent = [];
  const fakeMail = async (message) => {
    sent.push(message);
  };
  assert.equal(await notifyOwner(db.mail, fakeMail, origin), true);
  assert.equal(await notifyOwner(db.mail, fakeMail, origin), false);
  assert.deepEqual(
    sent.map((m) => m.key),
    ["first-sign-in/" + account.accountId],
  );
  verified = { ...account, provider: "apple" };
  await request("GET", "/admin/players", undefined, 403);
  verified = account;
  player = (await request("GET", "/me")).json().playerId;
  const link = { guestId: guest, confirm: true };
  await request("POST", "/auth/link-guest", { ...link, confirm: false }, 400);
  await request("POST", "/auth/link-guest", link, 403, { cookie: otherCookie });
  await request("POST", "/auth/link-guest", link);
  const [linkedProgress] = (await request("GET", "/game/state")).json()
    .progress;
  assert.equal(Number(linkedProgress.best_ms), 900);
  assert.equal(linkedProgress.best_solve_ms, 94250);
  const purchase = { operationId: uid(), itemId: "anchor" };
  await request("POST", "/shop/purchases", { ...purchase, price: 0 }, 400);
  for (let i = 0; i < 2; i++)
    assert.equal(
      (await request("POST", "/shop/purchases", purchase)).json().coins,
      40,
    );
  await request(
    "POST",
    "/shop/purchases",
    { operationId: uid(), itemId: "skull" },
    409,
  );
  assert.equal((await request("GET", "/admin/sign-ins")).json().length, 1);
  assert.equal(
    (await request("GET", "/admin/maps")).json()[0].confirmed_wins,
    1,
  );
  await request("GET", "/admin/overview");
  await request("GET", "/admin/players");
  await request("GET", "/admin/players/" + player);
  await request("PATCH", "/me", { displayName: "<script>example</script>" });
  assert.match((await request("GET", "/admin")).body, /&lt;script&gt;/);
  assert.match(
    (await request("GET", "/admin/accounts/" + account.accountId)).body,
    /campaign/,
  );
  await request("GET", "/admin/players/" + player + "/attempts");
  const sessions = (
    await request("GET", "/admin/players/" + player + "/sessions")
  ).json();
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].attempts, 2);
  assert.equal(sessions[0].events, 11);
  assert.equal(Number(sessions[0].active_ms), 1100);
  assert.ok(sessions[0].ended_at);
  assert.equal(
    (
      await request("GET", "/admin/attempts/" + start.attempt + "/replay")
    ).json().frames.length,
    9,
  );
  const overview = (await request("GET", "/admin/snapshot")).json();
  assert.ok(overview.players.some((p) => p.owner));
  assert.equal(overview.notifications[0].status, "Accepted");
  assert.equal(overview.attempts.length, 2);
  assert.equal(
    (await request("GET", "/admin/heat/" + start.attempt))
      .json()
      .filter((r) => r.action === "found").length,
    1,
  );
  if (process.env.SKULLY_BROWSER_ADMIN === "yes") {
    const { checkDashboard } = await import("./admin-browser.mjs");
    await checkDashboard(db, account, player, start.attempt);
  }
  // Neither a slower replay nor an older client can erase a faster win.
  const accountSession = uid();
  for (const solveMs of [58321, 74000, undefined]) {
    const attempt = uid();
    const replay = [start, ...events].map((event) => ({
      ...event,
      guest: player,
      session: accountSession,
      id: uid(),
      attempt,
    }));
    replay.at(-1).solveMs = solveMs;
    await send(replay);
    await request("POST", "/game/attempts/" + attempt + "/complete", {
      lastEventId: replay.at(-1).id,
    });
    const state = (await request("GET", "/game/state")).json();
    assert.equal(state.progress[0].best_solve_ms, 58321);
  }
  // Only the verified members see each other. Account names, IDs, receipts
  // and personal times never appear in the private standings.
  const originalPlayer = player;
  const readCrew = async () => (await request("GET", "/crew")).json().crew;
  const invite = async (crewId) =>
    (await request("POST", "/crew/invite", { crewId })).json().code;
  const pirate = { nickname: "Skelly", avatar: 2 };
  assert.equal(await readCrew(), null);
  assert.equal((await request("GET", "/me")).json().hasCrew, false);
  await assert.rejects(
    db.reports.query("SELECT * FROM game_crew.memberships"),
    /permission denied/,
  );
  await assert.rejects(
    db.mail.query("SELECT * FROM game_crew.invites"),
    /permission denied/,
  );
  await request(
    "POST",
    "/crew/create",
    { name: "Family Crew", ...pirate, earned: 9000 },
    400,
  );
  await request(
    "POST",
    "/crew/create",
    { name: "Family Crew", ...pirate, nickname: "<Skelly>" },
    400,
  );
  const family = (
    await request("POST", "/crew/create", { name: "Family Crew", ...pirate })
  ).json().crew.id;
  const fleet = (
    await request("POST", "/crew/create", { name: "Work Fleet", ...pirate })
  ).json();
  const work = fleet.crew.id;
  assert.equal((await request("GET", "/me")).json().hasCrew, true);
  assert.deepEqual(fleet.crews, [
    { id: family, name: "Family Crew", ...pirate, inviteActive: false },
    { id: work, name: "Work Fleet", ...pirate, inviteActive: false },
  ]);
  await request("POST", "/crew/leave", {}, 400);
  await request("POST", "/crew/profile", {
    crewId: work,
    nickname: "Captain",
    avatar: 3,
  });
  const captain = {
    ...pirate,
    you: true,
    earned: 100,
    cleared: 1,
    stars: 3,
    perfect: 1,
    unassisted: 1,
  };
  assert.deepEqual(await readCrew(), {
    id: family,
    name: "Family Crew",
    members: [captain],
  });
  assert.deepEqual(
    (await request("GET", "/crew/" + work)).json().crew.members,
    [{ ...captain, nickname: "Captain", avatar: 3 }],
  );
  const old = await invite(family),
    expired = await invite(family);
  await db.query(
    "UPDATE game_crew.invites SET expires_at=now()-interval '1 minute' WHERE issuer=$1",
    [player],
  );
  const apple = {
    provider: "apple",
    accountId: uid(),
    displayName: "Private name",
  };
  await db.addAccount(apple.accountId);
  await db.transaction((tx) => signedIn(tx, apple));
  verified = apple;
  player = (await request("GET", "/me")).json().playerId;
  assert.equal(await readCrew(), null);
  await request("GET", "/crew", undefined, 409, {
    "x-skully-player": originalPlayer,
  });
  await request("GET", "/crew/" + family, undefined, 404);
  await request("POST", "/crew/invite", { crewId: family }, 404);
  await request("POST", "/crew/revoke", { crewId: family }, 404);
  await request("POST", "/crew/profile", { crewId: work, ...pirate }, 404);
  await request("POST", "/crew/leave", { crewId: family }, 404);
  const biscuit = { nickname: "Biscuit", avatar: 1 };
  await request("POST", "/crew/join", { ...biscuit, code: old }, 404);
  await request("POST", "/crew/join", { ...biscuit, code: expired }, 404);
  const applePlayer = player;
  verified = account;
  player = originalPlayer;
  const code = await invite(family);
  const workCode = await invite(work);
  assert.deepEqual((await request("POST", "/crew/preview", { code })).json(), {
    name: "Family Crew",
    joinedId: family,
  });
  await request(
    "POST",
    "/crew/join",
    { code, nickname: "Other", avatar: 2 },
    409,
  );
  verified = apple;
  player = applePlayer;
  assert.deepEqual((await request("POST", "/crew/preview", { code })).json(), {
    name: "Family Crew",
    joinedId: null,
  });
  assert.equal(await readCrew(), null);
  await request(
    "POST",
    "/crew/join",
    { ...biscuit, code, nickname: "skelly" },
    409,
  );
  await request("POST", "/crew/join", { ...biscuit, code });
  assert.deepEqual((await readCrew()).members, [
    { ...captain, you: false },
    {
      ...biscuit,
      you: true,
      earned: 0,
      stars: 0,
      cleared: 0,
      perfect: 0,
      unassisted: 0,
    },
  ]);
  assert.deepEqual((await request("POST", "/crew/preview", { code })).json(), {
    name: "Family Crew",
    joinedId: family,
  });
  assert.deepEqual((await request("GET", "/crew")).json().crews, [
    { id: family, name: "Family Crew", ...biscuit, inviteActive: false },
  ]);
  // A different member cannot revoke the original sender's group link.
  await request("POST", "/crew/revoke", { crewId: family });
  const clack = { provider: "google", accountId: uid() };
  await db.addAccount(clack.accountId);
  await db.transaction((tx) => signedIn(tx, clack));
  verified = clack;
  player = (await request("GET", "/me")).json().playerId;
  const third = { nickname: "Clack", avatar: 3, code };
  await request("POST", "/crew/join", third);
  assert.deepEqual(
    (await readCrew()).members.map((m) => m.nickname),
    ["Skelly", "Biscuit", "Clack"],
  );
  await request("POST", "/crew/join", { ...third, nickname: "Crab" }, 409);
  await request("POST", "/crew/leave", { crewId: family });
  verified = apple;
  player = applePlayer;
  await request("GET", "/crew/" + work, undefined, 404);
  await request("POST", "/crew/profile", {
    crewId: family,
    nickname: "Redbeard",
    avatar: 0,
  });
  const withdrawn = await invite(family);
  assert.equal(
    (await request("GET", "/crew")).json().crews[0].inviteActive,
    true,
  );
  const afterRevoke = (
    await request("POST", "/crew/revoke", { crewId: family })
  ).json();
  assert.equal(afterRevoke.crews[0].inviteActive, false);
  assert.equal(afterRevoke.crew.members.length, 2);
  await request("POST", "/crew/preview", { code: withdrawn }, 404);
  await request("POST", "/crew/preview", { code });
  const revoked = await invite(family);
  const second = (
    await request("POST", "/crew/join", { code: workCode, ...biscuit })
  ).json();
  assert.equal(second.crew.id, work);
  assert.equal(second.crews.length, 2);
  assert.deepEqual(
    second.crew.members.map((m) => m.nickname),
    ["Captain", "Biscuit"],
  );
  const keep = await invite(work);
  await request("POST", "/crew/leave", { crewId: family });
  assert.equal((await readCrew()).id, work);
  await request("POST", "/crew/preview", { code: revoked }, 404);
  await request("POST", "/crew/preview", { code: keep });
  await request("POST", "/crew/leave", { crewId: work });
  assert.equal(await readCrew(), null);
  assert.equal((await request("GET", "/me")).json().hasCrew, false);
  await request("POST", "/crew/join", { ...biscuit, code: withdrawn }, 404);
  await request("POST", "/crew/join", { ...biscuit, code: revoked }, 404);
  await request("POST", "/crew/join", { ...biscuit, code });
  await request("POST", "/crew/leave", { crewId: family });
  verified = account;
  player = originalPlayer;
  assert.deepEqual((await readCrew()).members, [captain]);
  await request("POST", "/crew/leave", { crewId: work });
  await request("POST", "/crew/leave", { crewId: family });
  assert.equal(await readCrew(), null);
  verified = null;
  await request("GET", "/me", undefined, 401);
  const calls = [];
  const adapter = store({
    connect: async () => ({
      query: async (s) => calls.push(s),
      release: (discard) => calls.push(discard),
    }),
  });
  await assert.rejects(
    adapter.transaction(async () => {
      throw Error("interrupted");
    }),
  );
  assert.deepEqual(calls, ["BEGIN", "ROLLBACK", false]);
  console.log("Fastify and PostgreSQL API checks passed");
} finally {
  await app.close();
  await db.close();
}
