import { randomBytes, randomInt, createHash } from "node:crypto";
import { Problem, one, uuid, type Db } from "./core.ts";
import { noteSignIn } from "./notifications.mjs";

const defaultName = "__Host-skully-guest";
const attributes = "; Path=/; Secure; HttpOnly; SameSite=Lax";
export const clearGuest = (name = defaultName) =>
  name + "=; Max-Age=0" + attributes;
export type Account = {
  accountId: string;
  provider: "google" | "apple";
  displayName?: string;
  verifiedEmail?: string;
  linkedIdentities?: boolean;
};
export type Owner = {
  kind: "guest" | "account";
  id: string;
  playerId: string;
  displayName: string;
};

/** Only a trusted session adapter can supply an account. Never read it from request JSON. */
export type Verify = (cookie: string) => Promise<Account | null>;

const digest = (secret: string) =>
  createHash("sha256").update(secret).digest("hex");

/** Preserve the offline UUID but require an independent server secret on every later visit. */
export async function register(db: Db, guest: string, name = defaultName) {
  const secret = randomBytes(32).toString("base64url");
  const displayName =
    "Captain " +
    ["Coral", "Compass", "Pearl", "Driftwood", "Lagoon", "Reef"][randomInt(6)] +
    " " +
    randomInt(100, 1000);
  const { id } = await one(
    db,
    "INSERT INTO private.players(display_name) VALUES ($1) RETURNING id",
    displayName,
  );
  await db.query(
    "INSERT INTO private.player_identities(guest_id,player_id,credential_digest) VALUES ($1,$2,decode($3,'hex'))",
    [guest, id, digest(secret)],
  );
  return {
    cookie:
      name + "=" + guest + "." + secret + "; Max-Age=31536000" + attributes,
    owner: { kind: "guest", id: guest, playerId: id, displayName } as Owner,
  };
}

/** Reject ambiguous or missing cookies. The digest stays inside server code. */
export function credential(cookie: string, name = defaultName) {
  const values = cookie
    .split(";")
    .map((v) => v.trim())
    .filter((v) => v.startsWith(name + "="));
  if (!values.length) return null;
  const match = values[0]
    .slice(name.length + 1)
    .match(/^([a-f0-9-]{36})\.([\w-]{43})$/);
  if (values.length !== 1 || !match)
    throw new Problem(401, "Invalid guest credential");
  return { guest: uuid(match[1]), digest: digest(match[2]) };
}

/** Lock the player for mutations to serialize with guest promotion and logout. */
export async function identify(
  db: Db,
  cookie: string,
  account: Account | null,
  write: boolean,
  name = defaultName,
): Promise<Owner> {
  const proof = account ? null : credential(cookie, name);
  const kind = account ? "account" : "guest",
    id = account?.accountId ?? proof?.guest;
  if (!id) throw new Problem(401, "Sign in or register a guest");
  const result = await db.query(
    `SELECT p.id,p.display_name FROM private.players p
 WHERE p.status='active' AND p.id=private.resolve_player($1,$2)
 AND ($1='account' OR EXISTS(SELECT FROM private.player_identities i WHERE i.player_id=p.id
 AND i.guest_id=$2 AND i.revoked_at IS NULL AND i.credential_digest=decode($3,'hex')))` +
      (write ? " FOR UPDATE OF p" : ""),
    [kind, id, proof?.digest ?? null],
  );
  const player = result.rows[0];
  if (!player) throw new Problem(401, "Session unavailable");
  return { kind, id, playerId: player.id, displayName: player.display_name };
}

/** Call from a successful OAuth callback only. Provision and queue the alert in one transaction.
 * Keep the guest separate until an explicit link action proves both credentials. */
export async function signedIn(db: Db, account: Account, appleEnabled = false) {
  const display =
    account.displayName?.trim().slice(0, 80) ||
    "Captain " + randomInt(1000, 10000);
  await db.query(
    "INSERT INTO private.players(auth_user_id,registered_at,display_name) VALUES($1,now(),$2) ON CONFLICT(auth_user_id) DO NOTHING",
    [uuid(account.accountId), display],
  );
  const player = await identify(db, "", account, true);
  // The player lock serializes first sign-ins. Auth can link matching emails
  // before the callback. Only the provider that established the player can return.
  if (
    appleEnabled ||
    account.linkedIdentities ||
    (
      await db.query(
        "SELECT has_column_privilege(current_user,'private.account_visits','provider','SELECT') AS granted",
      )
    ).rows[0]?.granted
  ) {
    const [first] = (
      await db.query(
        "SELECT provider FROM private.account_visits WHERE account_id=$1",
        [account.accountId],
      )
    ).rows;
    if (!first && account.linkedIdentities)
      throw new Problem(401, "No original provider");
    if (first && first.provider !== account.provider)
      throw new OriginalProviderRequired(first.provider);
  }
  await noteSignIn(db, {
    ...account,
    displayName: player.displayName,
    type: "signed-in",
    at: new Date().toISOString(),
  });
}

/** Only a verified callback for an existing UUID can suggest a different provider. */
export class OriginalProviderRequired extends Error {
  provider: Account["provider"];
  constructor(provider: Account["provider"]) {
    super("Use the original sign-in method");
    this.provider = provider;
  }
}
