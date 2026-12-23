import { one, uuid, type Db } from "./core.ts";

/** Encode all player and provider text before it enters a dashboard cell. */
function escape(value: unknown) {
  return String(value ?? "—")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Server-render the protected dashboard without exposing credentials to browser scripts. */
export async function dashboard(db: Db, accountId?: string, playerId?: string) {
  const player = accountId
    ? await one(
        db,
        "SELECT id,display_name FROM private.players WHERE auth_user_id=$1",
        uuid(accountId),
      )
    : playerId
      ? await one(
          db,
          "SELECT id,display_name FROM private.players WHERE id=$1",
          uuid(playerId),
        )
      : null;
  const title = player ? escape(player.display_name) : "Player activity";
  const rows = player
    ? (
        await db.query(
          `SELECT map,mode,outcome,active_ms,hints,misses,received
 FROM private.attempt_summary s JOIN private.puzzle_attempts a ON s.attempt=a.id
 WHERE s.player_id=$1 ORDER BY received DESC LIMIT 100`,
          [player.id],
        )
      ).rows
    : (
        await db.query(`SELECT p.id,p.display_name,p.auth_user_id,s.presence,p.last_seen,v.verified_email
 FROM private.players p JOIN private.presence s ON s.player_id=p.id
 LEFT JOIN private.account_visits v ON v.account_id=p.auth_user_id
 ORDER BY p.last_seen DESC NULLS LAST,p.created_at DESC LIMIT 100`)
      ).rows;
  const headings = player
    ? ["Map", "Mode", "Outcome", "Seconds", "Hints", "Misses"]
    : ["Player", "Status", "Last active (UTC)", "Verified email"];
  const body = rows
    .map((row) => {
      const label = escape(row.display_name);
      const cells = player
        ? [
            row.map,
            row.mode,
            row.outcome,
            Math.round(Number(row.active_ms) / 1000),
            row.hints,
            row.misses,
          ].map(escape)
        : [
            '<a href="/admin/players/' + uuid(row.id) + '">' + label + "</a>",
            escape(row.presence),
            row.last_seen
              ? new Date(row.last_seen)
                  .toISOString()
                  .slice(0, 19)
                  .replace("T", " ")
              : "—",
            escape(row.verified_email),
          ];
      return "<tr>" + cells.map((c) => "<td>" + c + "</td>").join("") + "</tr>";
    })
    .join("");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <title>${title} · Skully Bones</title>
 <style>body{background:#faf5e6;color:#153842;font:1rem/1.5 system-ui;margin:5vw auto;padding:1rem;max-width:64rem}a{color:#056059}small{font-weight:750;letter-spacing:.12em}h1{margin:.3em 0}section{overflow:auto}table{border-collapse:collapse;background:white;width:100%}th,td{padding:.75rem;text-align:left;border-bottom:1px solid #ddd;white-space:nowrap}th{background:#153842;color:white}</style>
 <main><small>SKULLY BONES · ADMIN</small><h1>${title}</h1>
 ${player ? '<a href="/admin">All players</a>' : "<p>Up to 100 active profiles. Refresh to update presence.</p>"}
 <section><table><thead><tr>${headings.map((h) => "<th>" + h + "</th>").join("")}</tr></thead><tbody>${body}</tbody></table></section>
 ${rows.length ? "" : "<p>No records yet.</p>"}</main></html>`;
}
