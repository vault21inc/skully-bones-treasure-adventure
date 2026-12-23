import test from "node:test";
import assert from "node:assert/strict";
import { noteSignIn, notifyOwner } from "../server/notifications.mjs";
import { receiveActivity } from "../server/activity.mjs";
import { fresh } from "../src/game.ts";
import { nextFrame } from "../src/replay.ts";

/** Produce a post-action frame with the actual browser contract. */
function sample() {
  return nextFrame(crypto.randomUUID(), undefined, {
    id: crypto.randomUUID(),
    session: crypto.randomUUID(),
    scope: "campaign",
    action: "start",
    at: new Date().toISOString(),
    activeMs: 0,
    board: fresh(),
  });
}

test("activity uses a verified owner and strips extra data before storage", async () => {
  const event = sample();
  event.email = "test@example.invalid";
  event.board.name = "private";
  const owner = { kind: "guest", id: event.guest };
  const db = {
    async query(sql, [kind, id, batch]) {
      assert.equal(id, owner.id);
      assert.equal(kind, "guest");
      assert.doesNotMatch(batch, /private|email|example.invalid/);
      const [saved] = JSON.parse(batch);
      assert.equal(saved.id, event.id);
      return { rows: [{ id: saved.id }] };
    },
  };
  assert.deepEqual(await receiveActivity(db, owner, [event]), [event.id]);
});
test("malformed and cross-guest batches fail before any write", async () => {
  const event = sample();
  const owner = { kind: "guest", id: event.guest };
  const db = { query: () => assert.fail("Unexpected write") };
  await assert.rejects(receiveActivity(db, owner, [event, event]), /Duplicate/);
  await assert.rejects(receiveActivity(db, null, [event]), /verified owner/);
  await assert.rejects(
    receiveActivity(db, owner, [event, sample()]),
    /identity/,
  );
  await assert.rejects(
    receiveActivity(db, owner, Array(51).fill(event)),
    /1–50/,
  );
  for (const patch of [
    { activeMs: 40000 },
    { sequence: -1 },
    { cell: 144 },
    { action: "purchase" },
    { board: { ...event.board, marks: [-1] } },
  ])
    await assert.rejects(
      receiveActivity(db, owner, [{ ...event, ...patch }]),
      /Invalid/,
    );
});

test("guests, failed sign-ins and token refreshes do not enqueue mail", async () => {
  for (const type of ["guest", "failed", "cancelled", "refresh"])
    assert.equal(
      await noteSignIn(null, { type, accountId: crypto.randomUUID() }),
      false,
    );
});
test("successful sign-ins write by stable ID without sending on the request path", async () => {
  const accountId = crypto.randomUUID();
  const values = [];
  const db = {
    async query(sql, args) {
      values.push(args);
      return { rowCount: 1 };
    },
  };
  for (const provider of ["google", "apple"])
    await noteSignIn(db, {
      type: "signed-in",
      accountId,
      provider,
      at: new Date().toISOString(),
      email: "unverified",
    });
  assert.deepEqual(
    values.map((args) => args[0]),
    [accountId, accountId],
  );
  assert.equal(values[0][4], null);
});
test("owner alerts retry with a stable key after a lost reply and acknowledge the lease", async () => {
  const row = {
    account_id: crypto.randomUUID(),
    first_seen: new Date(),
    display_name: "Player\nName",
    provider: "apple",
    verified_email: "relay@example.invalid",
  };
  let sent = false,
    lease;
  const db = {
    async query(sql, args) {
      if (args.length === 1) {
        lease = args[0];
        return { rows: sent ? [] : [row] };
      }
      assert.deepEqual(args.slice(0, 2), [row.account_id, lease]);
      if (sql.includes("mail_error=$3")) {
        assert.equal(args[2], "Delivery unconfirmed");
        return { rowCount: 1 };
      }
      sent = true;
      return { rowCount: 1 };
    },
  };
  const delivery = new Map();
  const send = async (message) => {
    const first = !delivery.size;
    delivery.set(message.key, message);
    if (first) throw Error("lost reply");
  };
  const notify = () => notifyOwner(db, send, "https://admin.example.invalid");
  await assert.rejects(notify(), /lost reply/);
  assert.equal(sent, false);
  assert.equal(await notify(), true);
  assert.equal(await notify(), false);
  assert.equal(delivery.size, 1);
  const mail = delivery.get("first-sign-in/" + row.account_id);
  assert.equal(mail.name, "Player Name");
  assert.equal(mail.email, "relay@example.invalid");
  assert.ok(mail.link.endsWith("/admin/accounts/" + row.account_id));
  assert.equal(mail.to, undefined);
});

import {
  recentSignIns,
  playerAttempts,
  attemptFrames,
} from "../server/reports.mjs";

test("report reads reject guests and ordinary accounts before any query", async () => {
  const db = { query: () => assert.fail("Unexpected report query") };
  for (const principal of [
    undefined,
    { role: "guest" },
    { role: "player", accountId: crypto.randomUUID() },
    { role: "admin" },
  ]) {
    for (const query of [recentSignIns, playerAttempts, attemptFrames])
      await assert.rejects(
        query(db, principal, "guest", "abc", "123"),
        /Administrator required/,
      );
  }
});
test("a replay lookup is scoped to both the player and attempt", async () => {
  const event = sample();
  const db = {
    async query(sql, args) {
      assert.deepEqual(args, ["guest", event.guest, event.attempt]);
      return { rows: [{ payload: event }] };
    },
  };
  const frames = await attemptFrames(
    db,
    { role: "admin", accountId: crypto.randomUUID() },
    "guest",
    event.guest,
    event.attempt,
  );
  assert.deepEqual(frames, [event]);
});
