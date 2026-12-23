import assert from "node:assert/strict";
import { localDatabase } from "./local-db.mjs";
import { noteSignIn, notifyOwner } from "../server/notifications.mjs";
import { resend } from "../server/resend.mjs";

const db = await localDatabase();
try {
  const id = crypto.randomUUID();
  await db.addAccount(id);
  const event = {
    type: "signed-in",
    accountId: id,
    provider: "google",
    displayName: "<img>\nTest",
    verifiedEmail: "guest@example.invalid",
    at: new Date().toISOString(),
  };
  await noteSignIn(db, event);
  await noteSignIn(db, event);
  const requests = [];
  const send = resend("re_fake", true, async (url, options) => {
    assert.equal(url, "https://api.resend.com/emails");
    requests.push(options);
    return requests.length === 1
      ? new Response("error", { status: 429 })
      : Response.json({ id: "accepted" });
  });
  const run = () => notifyOwner(db.mail, send, null);
  await assert.rejects(run(), { status: 429 });
  assert.equal(await run(), false);
  const row = async () =>
    (
      await db.mail.query(
        "SELECT * FROM private.account_visits WHERE account_id=$1",
        [id],
      )
    ).rows[0];
  const retry = () =>
    db.mail.query(
      "UPDATE private.account_visits SET retry_at=now() WHERE sent_at IS NULL",
    );
  assert.equal((await row()).mail_error, "HTTP 429");
  await retry();
  assert.equal(await run(), true);
  assert.equal(await run(), false);
  assert.equal((await row()).provider_id, "accepted");
  assert.equal(requests.length, 2);
  assert.equal(requests[0].body, requests[1].body);
  for (const r of requests)
    assert.equal(r.headers["Idempotency-Key"], "dev/first-sign-in/" + id);
  const body = JSON.parse(requests[0].body);
  assert.match(body.subject, /^\[DEV\]/);
  assert.ok(!body.subject.includes("\n"));
  assert.match(body.html, /&lt;img&gt;/);
  assert.ok(!body.html.includes("<img>") && !body.html.includes("/admin/"));
  assert.deepEqual(body.to, ["vincent@vault21inc.com"]);
  const other = crypto.randomUUID();
  await db.addAccount(other);
  await noteSignIn(db, { ...event, accountId: other });
  for (let i = 0; i < 5; i++) {
    await assert.rejects(
      notifyOwner(
        db.mail,
        async () => {
          throw Error("timeout");
        },
        null,
      ),
      /timeout/,
    );
    await retry();
  }
  assert.equal(await run(), false);
  assert.equal(
    (await db.mail.query("SELECT * FROM local_mail.mail_review")).rows.length,
    1,
  );
  // A worker can disappear between sending and acknowledging. Never reclaim
  // a lease too early, and stop automatic retries before the provider forgets it.
  const interrupted = crypto.randomUUID();
  await db.addAccount(interrupted);
  await noteSignIn(db, { ...event, accountId: interrupted });
  await db.mail.query(
    "UPDATE private.account_visits SET lease=$2,mail_attempts=1,retry_at=now()+interval '1 minute',mail_started_at=now() WHERE account_id=$1",
    [interrupted, crypto.randomUUID()],
  );
  assert.equal(await run(), false);
  await retry();
  assert.equal(await run(), true);
  const lost = crypto.randomUUID();
  await db.addAccount(lost);
  await noteSignIn(db, { ...event, accountId: lost });
  const accepted = new Map();
  const transport = resend("re_fake", true, async (_, options) => {
    const key = options.headers["Idempotency-Key"];
    if (!accepted.has(key)) {
      accepted.set(key, options.body);
      throw Error("Connection lost after acceptance");
    }
    assert.equal(accepted.get(key), options.body);
    return Response.json({ id: "original-receipt" });
  });
  await assert.rejects(
    notifyOwner(db.mail, transport, null),
    /Connection lost/,
  );
  await noteSignIn(db, {
    ...event,
    accountId: lost,
    displayName: "Changed after first visit",
  });
  await retry();
  assert.equal(await notifyOwner(db.mail, transport, null), true);
  assert.equal(accepted.size, 1);
  assert.equal(
    (
      await db.mail.query(
        "SELECT provider_id FROM private.account_visits WHERE account_id=$1",
        [lost],
      )
    ).rows[0].provider_id,
    "original-receipt",
  );
  const stale = crypto.randomUUID();
  await db.addAccount(stale);
  await noteSignIn(db, { ...event, accountId: stale });
  await db.mail.query(
    "UPDATE private.account_visits SET mail_attempts=1,mail_started_at=now()-interval '24 hours' WHERE account_id=$1",
    [stale],
  );
  assert.equal(await run(), false);
  assert.equal(
    (await db.mail.query("SELECT * FROM local_mail.mail_review")).rows.length,
    2,
  );
  await assert.rejects(db.mail.query("SELECT * FROM private.players"));
  console.log(
    "Mail queue, retry, safe template, stable key, receipt, review and permissions passed",
  );
} finally {
  await db.close();
}
