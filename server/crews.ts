import { createHash, randomInt } from "node:crypto";
import { coins } from "../src/game.ts";
import { Problem, one, type Db } from "./core.ts";
import type { Owner } from "./identity.ts";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const digest = (code: string) => createHash("sha256").update(code).digest();

function label(raw: unknown) {
  const value = String(raw).normalize("NFC").trim().replace(/ +/g, " ");
  if (!/^[\p{L}\p{N}][\p{L}\p{N}\p{M} ’'.-]*$/u.test(value))
    throw new Problem(400, "Invalid name");
  return value;
}

// Only the caller sees their list of memberships. Load the other pirates
// and their confirmed scores for one crew at a time.
export async function crewState(db: Db, owner: Owner, crewId?: string) {
  if (owner.kind !== "account") throw new Problem(403, "Sign in to use crews");
  const { rows: crews } = await db.query(
    `SELECT c.id, c.name, m.nickname, m.avatar,
            EXISTS (SELECT FROM game_crew.invites i
                     WHERE i.issuer=m.player_id AND i.crew_id=m.crew_id AND i.expires_at>now()) AS "inviteActive"
       FROM game_crew.memberships m JOIN game_crew.crews c ON c.id=m.crew_id
      WHERE m.player_id=$1 ORDER BY m.joined_at,c.id`,
    [owner.playerId],
  );
  const selected = crewId ? crews.find((c) => c.id === crewId) : crews[0];
  if (!selected) {
    if (crewId) throw new Problem(404, "Crew not found");
    return { crew: null, crews };
  }
  const { rows: members } = await db.query(
    `SELECT m.nickname, m.avatar, m.player_id=$1 AS you,
       coalesce(sum(($2::integer[])[p.best_stars]),0)::integer AS earned,
       count(p.map_id)::integer AS cleared,
       coalesce(sum(p.best_stars),0)::integer AS stars,
       count(*) FILTER (WHERE p.best_stars=3)::integer AS perfect,
       count(*) FILTER (WHERE p.unassisted)::integer AS unassisted
     FROM game_crew.memberships me
     JOIN game_crew.memberships m ON m.crew_id=me.crew_id
     JOIN private.players a ON a.id=m.player_id AND a.status='active'
     LEFT JOIN private.player_progress p ON p.player_id=m.player_id
     WHERE me.player_id=$1 AND me.crew_id=$3
     GROUP BY m.crew_id,m.player_id
     ORDER BY m.joined_at, m.nickname`,
    [owner.playerId, coins.slice(1), selected.id],
  );
  if (!members.length) throw new Problem(404, "Crew not found");
  return { crew: { id: selected.id, name: selected.name, members }, crews };
}

// The player transaction locks the caller. Joins can share a link, but its
// replacement or revocation must wait for in-flight joins to finish.
export async function changeCrew(
  db: Db,
  owner: Owner,
  action:
    | "create"
    | "preview"
    | "join"
    | "profile"
    | "invite"
    | "revoke"
    | "leave",
  body: Record<string, unknown>,
) {
  if (owner.kind !== "account") throw new Problem(403, "Sign in to use crews");
  const pid = owner.playerId;
  if (action === "preview") {
    return one(
      db,
      `SELECT c.name, me.crew_id AS "joinedId"
       FROM game_crew.invites i
       JOIN game_crew.crews c ON c.id=i.crew_id
       LEFT JOIN game_crew.memberships me ON me.crew_id=c.id AND me.player_id=$2
       WHERE i.digest=$1 AND i.expires_at>now()`,
      digest(String(body.code)),
      pid,
    );
  }
  if (action === "create" || action === "join") {
    const crew =
      action === "create"
        ? await one(
            db,
            "INSERT INTO game_crew.crews(name) VALUES ($1) RETURNING id",
            label(body.name),
          )
        : await one(
            db,
            `SELECT crew_id AS id FROM game_crew.invites
             WHERE digest=$1 AND expires_at>now() FOR SHARE`,
            digest(String(body.code)),
          );
    await db.query(
      "INSERT INTO game_crew.memberships(player_id,crew_id,nickname,avatar) VALUES ($1,$2,$3,$4)",
      [pid, crew.id, label(body.nickname), body.avatar],
    );
    return crewState(db, owner, crew.id);
  }
  const crewId = String(body.crewId);
  if (action === "invite") {
    const code = Array.from(
      { length: 12 },
      () => alphabet[randomInt(alphabet.length)],
    ).join("");
    await one(
      db,
      `INSERT INTO game_crew.invites(issuer,crew_id,digest,expires_at)
       SELECT player_id,crew_id,$3,now()+interval '7 days'
       FROM game_crew.memberships WHERE player_id=$1 AND crew_id=$2
       ON CONFLICT (issuer,crew_id) DO UPDATE SET digest=excluded.digest,expires_at=excluded.expires_at
       RETURNING issuer`,
      pid,
      crewId,
      digest(code),
    );
    return { code };
  }
  if (action === "revoke") {
    await db.query(
      "DELETE FROM game_crew.invites WHERE issuer=$1 AND crew_id=$2",
      [pid, crewId],
    );
    return crewState(db, owner, crewId);
  }
  if (action === "profile") {
    await one(
      db,
      "UPDATE game_crew.memberships SET nickname=$3,avatar=$4 WHERE player_id=$1 AND crew_id=$2 RETURNING crew_id",
      pid,
      crewId,
      label(body.nickname),
      body.avatar,
    );
    return crewState(db, owner, crewId);
  }
  await one(
    db,
    "DELETE FROM game_crew.memberships WHERE player_id=$1 AND crew_id=$2 RETURNING crew_id",
    pid,
    crewId,
  );
  await db.query(
    `DELETE FROM game_crew.crews c WHERE c.id=$1
      AND NOT EXISTS (SELECT FROM game_crew.memberships m WHERE m.crew_id=c.id)`,
    [crewId],
  );
  return crewState(db, owner);
}
