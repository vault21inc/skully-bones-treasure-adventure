import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { receiveActivity } from "../server/activity.mjs";
import { noteSignIn } from "../server/notifications.mjs";
import { playerAttempts, attemptFrames } from "../server/reports.mjs";
import { mapIds, puzzleFor, fresh } from "../src/game.ts";
import { nextFrame } from "../src/replay.ts";

// Always use a disposable database. There is no network or DATABASE_URL path.
const { PGlite } = await import(process.argv[2] || "@electric-sql/pglite");
const db = new PGlite();
const sql = (name) =>
  readFileSync(new URL("../server/" + name, import.meta.url), "utf8");
const migration = sql("tables.sql")
  .replace(/^\\set .*$/gm, "")
  .replace(/^\\ir (.*)$/gm, (_, file) => sql(file));
const query = async (statement, ...params) =>
  (await db.query(statement, params)).rows;
const scalar = async (...args) => Object.values((await query(...args))[0])[0];
try {
  await db.exec(
    "CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY); CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;",
  );
  await db.exec(migration);
  const check = sql("check.sql").replace(/^\\set .*$/gm, "");
  await db.exec(check);
  console.log("migration passed");
  const down = sql("migrations/001_down.sql").replace(/^\\set .*$/gm, "");
  await db.exec(down);
  await db.exec(migration);
  const maps = await query("select * from private.puzzle_versions");
  assert.equal(maps.length, 135);
  for (const row of maps) {
    const level = row.map_number - 1;
    const { regions, solution, band } = puzzleFor({
      level,
      layoutVersion: row.layout_version,
    });
    assert.equal(mapIds[level], row.map_id);
    assert.deepEqual(row.definition, { regions, solution });
    assert.equal(row.difficulty, band);
  }
  for (const role of ["anon", "authenticated", "service_role"]) {
    await db.exec("SET ROLE " + role);
    await assert.rejects(
      query("select * from private.players"),
      /permission denied/,
    );
    await assert.rejects(
      query("select private.resolve_player(null,null)"),
      /permission denied/,
    );
    await db.exec("RESET ROLE");
  }
  const uuid = () => crypto.randomUUID();
  const [account, guest, pid, sid, operation] = Array.from({ length: 5 }, uuid);
  const digest = "a".repeat(64);
  const admin = { role: "admin", accountId: account };
  const owner = { kind: "guest", id: guest };
  await query("insert into auth.users values ($1)", account);
  await query(
    "insert into private.players(id,display_name) values ($1,'Captain')",
    pid,
  );
  await query(
    "insert into private.player_identities(guest_id,player_id,credential_digest) values ($1,$2,decode($3,'hex'))",
    guest,
    pid,
    digest,
  );
  const frame = nextFrame(guest, undefined, {
    id: uuid(),
    session: sid,
    scope: "campaign",
    action: "start",
    at: new Date(0).toISOString(),
    activeMs: 0,
    board: fresh(),
  });
  const hint = {
    ...frame,
    sequence: 1,
    id: uuid(),
    session: uuid(),
    action: "hint",
    activeMs: 100,
    board: { ...frame.board, lives: frame.board.lives - 1 },
  };
  const ingest = (...events) => receiveActivity(db, owner, events);
  await ingest(hint, frame);
  assert.deepEqual(await ingest(frame), [frame.id]);
  await assert.rejects(ingest({ ...frame, action: "pause" }), /Event conflict/);
  await assert.rejects(
    ingest({ ...frame, id: uuid(), sequence: 2 }, { ...frame, id: uuid() }),
    /unique/,
  );
  const [summary] = await playerAttempts(db, admin, "guest", guest);
  assert.equal(Number(summary.positions), 2);
  assert.equal(Number(summary.paid_hints), 1);
  assert.equal(Number(summary.active_ms), 100);
  assert.equal(
    await scalar("select presence from private.presence"),
    "offline",
  );
  await query("select private.heartbeat($1,$2)", pid, sid);
  assert.equal(
    await scalar("select presence from private.presence"),
    "playing",
  );
  const save = (n) =>
    scalar(
      "select private.save_run($1,$2,$3,$4)",
      pid,
      frame.attempt,
      n,
      JSON.stringify(frame.board),
    );
  assert.equal(Number(await save(0)), 1);
  assert.equal(Number(await save(1)), 2);
  assert.equal(await save(1), null);
  const link = (proof) =>
    scalar(
      "select private.link_guest($1,decode($2,'hex'),$3,'Morgan')",
      guest,
      proof,
      account,
    );
  await assert.rejects(link("b".repeat(64)), /Invalid link/);
  const progress = (player, stars, solo) =>
    query(
      "insert into private.player_progress values ($1,'level_0001',6,$2,$3,now(),now(),1000)",
      player,
      stars,
      solo,
    );
  await progress(pid, 2, true);
  await db.exec("BEGIN");
  assert.equal(await link(digest), pid);
  assert.equal(
    await scalar("select display_name from private.players"),
    "Morgan",
  );
  await db.exec("ROLLBACK");
  const target = await scalar(
    "insert into private.players(auth_user_id,display_name,registered_at) values ($1,'Custom',now()) returning id",
    account,
  );
  await progress(target, 3, false);
  const buy = (item, price, op = operation) =>
    scalar("select private.buy($1,$2,$3,$4)", target, op, item, price);
  assert.equal(await buy("anchor", 60), operation);
  assert.equal(await buy("anchor", 70), operation);
  await assert.rejects(buy("skull", 60, uuid()), /insufficient/);
  await assert.rejects(buy("skull", 60), /Operation conflict/);
  await query(
    "insert into private.player_purchases values ($1,$2,'skull',60,now())",
    uuid(),
    pid,
  );
  await assert.rejects(link(digest), /Purchase conflict/);
  await query(
    "update private.player_purchases set item_id='anchor', price_paid=50 where player_id=$1",
    pid,
  );
  const other = { ...frame, id: uuid(), attempt: uuid(), session: uuid() };
  await receiveActivity(db, { kind: "account", id: account }, [other]);
  await query(
    "select private.save_run($1,$2,0,$3)",
    target,
    other.attempt,
    JSON.stringify(other.board),
  );
  assert.equal(await link(digest), target);
  assert.equal(
    Number(
      await scalar(
        "select count(*) from private.active_saves where player_id=$1",
        target,
      ),
    ),
    2,
  );
  assert.equal(
    await scalar(
      "select unassisted from private.player_progress where player_id=$1",
      target,
    ),
    true,
  );
  assert.equal(
    Number(
      await scalar(
        "select coins from private.balances where player_id=$1",
        target,
      ),
    ),
    40,
  );
  await assert.rejects(ingest(frame), /Unknown player/);
  const finish = (stars) =>
    scalar(
      "select private.finish_run($1,$2,$3,false,1100,now())",
      target,
      other.attempt,
      stars,
    );
  assert.equal(await finish(2), 0);
  assert.equal(await finish(2), 0);
  await assert.rejects(finish(3), /Completion conflict/);
  assert.equal(
    await scalar(
      "select private.save_run($1,$2,0,$3)",
      target,
      other.attempt,
      JSON.stringify(other.board),
    ),
    null,
  );
  const extra = { ...other, id: uuid(), attempt: uuid(), board: fresh(1) };
  await receiveActivity(db, { kind: "account", id: account }, [extra]);
  assert.equal(
    await scalar(
      "select private.finish_run($1,$2,2,false,2000,now())",
      target,
      extra.attempt,
    ),
    60,
  );
  assert.equal(
    Number(
      await scalar(
        "select coins from private.balances where player_id=$1",
        target,
      ),
    ),
    100,
  );
  await assert.rejects(ingest({ ...frame, cell: 64 }), /Invalid/);
  assert.equal(
    (await attemptFrames(db, admin, "account", account, frame.attempt)).length,
    2,
  );
  for (const provider of ["google", "apple"])
    await noteSignIn(db, {
      type: "signed-in",
      provider,
      accountId: account,
      at: new Date().toISOString(),
    });
  assert.equal(
    Number(await scalar("select count(*) from private.account_visits")),
    1,
  );
  await assert.rejects(db.exec(down), /Refusing/);
  await db.exec("ROLLBACK");
  assert.equal(
    Number(await scalar("select count(*) from private.activity")),
    4,
  );
  await db.exec(check);
  // A link made from an old manual code must still work after the upgrade.
  await db.exec("CREATE ROLE skully_game NOLOGIN");
  await db.exec(sql("migrations/004_crews.sql"));
  const crew = await scalar(
    "INSERT INTO game_crew.crews(name) VALUES ('Original') RETURNING id",
  );
  await query(
    "INSERT INTO game_crew.members(player_id,crew_id,nickname,avatar) VALUES ($1,$2,'First',2)",
    target,
    crew,
  );
  await query(
    "INSERT INTO game_crew.invites(issuer,digest,expires_at) VALUES ($1,decode('aa','hex'),now()+interval '1 day')",
    target,
  );
  await db.exec(sql("migrations/005_multi_crew.sql"));
  assert.deepEqual(
    await query(
      `SELECT m.crew_id,m.nickname,m.avatar FROM game_crew.memberships m
       JOIN game_crew.invites i ON i.issuer=m.player_id AND i.crew_id=m.crew_id
       WHERE m.player_id=$1 AND i.digest=decode('aa','hex') AND i.expires_at>now()`,
      target,
    ),
    [{ crew_id: crew, nickname: "First", avatar: 2 }],
  );
  console.log("schema checks passed");
} finally {
  await db.close();
}
