/** Accept only a trusted successful authentication result from the server.
 * Never call with browser-supplied identity fields. The database keeps a
 * single row per stable account, even after notification delivery. */
export async function noteSignIn(db, event) {
  if (event?.type !== "signed-in" || !event.accountId) return false;
  const { accountId, provider, at, displayName, verifiedEmail } = event;
  if (
    !["apple", "google"].includes(provider) ||
    !Number.isFinite(Date.parse(at))
  )
    throw new Error("Expected a verified provider and sign-in timestamp");
  const result = await db.query(
    `INSERT INTO private.account_visits
      (account_id, first_seen, last_seen, provider, display_name, verified_email)
      VALUES ($1,$2,$2,$3,$4,$5)
      ON CONFLICT (account_id) DO UPDATE SET
        last_seen=greatest(private.account_visits.last_seen,EXCLUDED.last_seen)
      RETURNING account_id`,
    [
      accountId,
      new Date(at).toISOString(),
      provider,
      displayName ?? null,
      verifiedEmail ?? null,
    ],
  );
  return result.rowCount === 1;
}

/** Claim one pending notification without holding a transaction over delivery.
 * An expired lease can be retried by another worker. The sender must honor
 * the account idempotency key if delivery succeeds but its reply is lost. */
export async function notifyOwner(db, send, adminOrigin) {
  const url = new URL(adminOrigin);
  if (url.protocol !== "https:" || url.username || url.password)
    throw Error("Expected HTTPS admin origin");
  const lease = crypto.randomUUID();
  const { rows } = await db.query(
    `UPDATE private.account_visits SET lease=$1, retry_at=now()+interval '5 minutes'
       WHERE account_id=(
         SELECT account_id FROM private.account_visits
         WHERE sent_at IS NULL AND retry_at<=now()
         ORDER BY retry_at, account_id LIMIT 1 FOR UPDATE SKIP LOCKED
       )
       RETURNING account_id,first_seen,provider,display_name,verified_email`,
    [lease],
  );
  const row = rows[0];
  if (!row) return false;
  const link = new URL(
    "/admin/accounts/" + encodeURIComponent(row.account_id),
    url,
  );
  const text = [
    "New Skully Bones player",
    new Date(row.first_seen).toISOString(),
    row.provider,
    row.display_name && clean(row.display_name),
    row.verified_email && clean(row.verified_email),
    link.href,
  ]
    .filter(Boolean)
    .join("\n");
  await send({
    key: "first-sign-in/" + row.account_id,
    subject: "Skully Bones · First sign-in",
    text,
  });
  const receipt = await db.query(
    `UPDATE private.account_visits SET sent_at=now(),lease=NULL
      WHERE account_id=$1 AND lease=$2 AND sent_at IS NULL`,
    [row.account_id, lease],
  );
  return receipt.rowCount === 1;
}

/** Keep provider text on its own line in a plain-text notification. */
function clean(value) {
  return String(value)
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, 254);
}
