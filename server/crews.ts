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

/** Start with the authenticated player's membership. No path accepts a
 * target player or crew ID. One progress row represents one confirmed map. */
export async function crewState(db: Db, owner: Owner) {
  if (owner.kind !== "account") throw new Problem(403, "Sign in to use crews");
  const { rows } = await db.query(
    `SELECT c.name, m.nickname, m.avatar, m.player_id=$1 AS you,
       coalesce(sum(($2::integer[])[p.best_stars]),0)::integer AS earned,
       count(p.map_id)::integer AS cleared,
       coalesce(sum(p.best_stars),0)::integer AS stars,
       count(*) FILTER (WHERE p.best_stars=3)::integer AS perfect,
       count(*) FILTER (WHERE p.unassisted)::integer AS unassisted
     FROM game_crew.members me
     JOIN game_crew.crews c ON c.id=me.crew_id
     JOIN game_crew.members m ON m.crew_id=c.id
     JOIN private.players a ON a.id=m.player_id AND a.status='active'
     LEFT JOIN private.player_progress p ON p.player_id=m.player_id
     WHERE me.player_id=$1
     GROUP BY c.id, m.player_id
     ORDER BY m.joined_at, m.nickname`,
    [owner.playerId, coins.slice(1)],
  );
  if (!rows.length) return { crew: null };
  return {
    crew: {
      name: rows[0].name,
      members: rows.map(({ name, ...member }) => member),
    },
  };
}

// The existing player transaction locks the caller. Consuming an invitation
// and adding a member commit together, including on nickname conflicts.
export async function changeCrew(
  db: Db,
  owner: Owner,
  action: "create" | "join" | "profile" | "invite" | "leave",
  body: Record<string, unknown>,
) {
  if (owner.kind !== "account") throw new Problem(403, "Sign in to use crews");
  const pid = owner.playerId;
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
            `DELETE FROM game_crew.invites i USING game_crew.members m
            WHERE i.issuer=m.player_id AND i.digest=$1 AND i.expires_at>now()
            RETURNING m.crew_id AS id`,
            digest(String(body.code)),
          );
    await db.query(
      "INSERT INTO game_crew.members(player_id,crew_id,nickname,avatar) VALUES ($1,$2,$3,$4)",
      [pid, crew.id, label(body.nickname), body.avatar],
    );
  } else if (action === "invite") {
    const code = Array.from(
      { length: 12 },
      () => alphabet[randomInt(alphabet.length)],
    ).join("");
    await one(
      db,
      `INSERT INTO game_crew.invites(issuer,digest,expires_at)
      SELECT player_id,$2,now()+interval '7 days' FROM game_crew.members WHERE player_id=$1
      ON CONFLICT (issuer) DO UPDATE SET digest=excluded.digest,expires_at=excluded.expires_at
      RETURNING issuer`,
      pid,
      digest(code),
    );
    return { code };
  } else if (action === "profile") {
    await one(
      db,
      "UPDATE game_crew.members SET nickname=$2, avatar=$3 WHERE player_id=$1 RETURNING crew_id",
      pid,
      label(body.nickname),
      body.avatar,
    );
  } else {
    const crew = await one(
      db,
      "DELETE FROM game_crew.members WHERE player_id=$1 RETURNING crew_id",
      pid,
    );
    await db.query(
      `DELETE FROM game_crew.crews c WHERE c.id=$1
      AND NOT EXISTS (SELECT FROM game_crew.members m WHERE m.crew_id=c.id)`,
      [crew.crew_id],
    );
  }
  return crewState(db, owner);
}
