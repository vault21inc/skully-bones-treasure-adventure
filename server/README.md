# Game database • migration 001

Local review only. This migration belongs to the browser game. It is outside the private-001 infrastructure bundle. Keep uploads, sign-in, email delivery and public routes disabled during rehearsal.

## Data and service boundaries

- The trusted backend creates a player with a generated guest nickname, random browser UUID and a separate server-issued random credential. Persist only its 32-byte digest. Verify the credential before resolving each guest request. A UUID alone is insufficient. A registered player references the [Supabase Auth primary key](https://supabase.com/docs/guides/auth/managing-user-data). A new account can use its Google or Apple name or a generated fallback. Preserve edits.
- On a successful verified provider callback, enqueue the existing account visit even if the player declines import. Never use email to link. Flush the original guest queue under its own credential before revocation. With explicit approval and both proofs, call link_guest in a transaction. Otherwise keep the histories separate. Rotate guest identity on logout and isolate pending queues. A merge keeps both attempts and the account's conflicting ship and preference choices. The archived guest keeps its original cosmetic settings. A receipt for an already owned item keeps the account price. A negative merged balance aborts the entire transaction for manual review.
- Keep local saves immediate. Sync guest and registered saves and events about every 10 seconds while active and immediately at completion or purchase. Resolve the owner on every request. Register the attempt before saving. Validate the full run including undo, clue, layout and player against the game. Pass expected revision zero for a new save. A null result means a conflict or closed attempt. Preserve divergent runs under separate attempt IDs and let the player choose. Keep audio, contrast and focus settings local.
- Trust only server-validated campaign results for finish_run. Supply active duration in milliseconds. Repeated completion returns the original award. Never increment a cached balance from the response. The balance derives from the best rating per stable map minus actual receipts. For online account purchases, validate item and price against the server catalogue, then call buy with a stable operation UUID. Offline guests may buy locally. Reconcile validated guest receipts and progress under a player row lock before linking. Reject invalid equipment and spending. Use read committed transactions and acquire player locks before changing progress or receipts.
- The browser sends a fresh heartbeat every 60 seconds during visible active play. Never queue a heartbeat. Close sessions on logout. Playing covers the last two minutes and recent covers the next 13. Session start is the earliest observed timestamp. Attempt summaries use sequence order, even across sessions. A paid hint requires an observed heart drop between adjacent frames. Treat partial replays as incomplete.
- All database routines run with caller privileges. Keep private outside the API schemas. Migration 001 revokes schema, object and [function access](https://www.postgresql.org/docs/17/sql-createfunction.html) for public and API roles. No runtime login or grants are provisioned. Review separate minimal permissions for backend, admin reports and mail worker before integration. Never run the app as database owner. The SQL helpers assume a trusted caller and do not authenticate HTTP requests.

## Rehearsal

1. Run the default Node tests from the repository root. With an already available PGlite 0.4.1 runtime, run the separate integration test below. The optional argument is an absolute module entry path when the module is outside this repository. It creates an in-memory PostgreSQL instance with stub Auth and API roles. No server connection or mail is used.

   ```sh
   node --test tests/*.test.mjs
   node tests/schema.mjs /absolute/path/to/pglite/dist/index.js
   ```

2. After separate approval, use a fresh isolated copy of the pinned Skully Supabase database with Auth initialized. Verify the target and owner independently. Stop if private exists, if auth.users is missing or if the target is shared with Galaxy Explorer. Use a local psql client with the full server directory available. The entry point uses relative includes and one transaction. Never pipe just tables.sql to a remote client.

   ```sh
   psql -X -d "${SKULLY_DRILL_DSN:?isolated drill required}" -c "SELECT current_database(), current_user, to_regclass('auth.users'), to_regnamespace('private')"
   psql -X -d "$SKULLY_DRILL_DSN" -f server/tables.sql
   psql -X -d "$SKULLY_DRILL_DSN" -f server/check.sql
   ```

3. Expect 12 tables, 3 views and 135 definitions across six layout versions. Legacy coverage assumes 10, 10, 10, 25 and 30 maps before the current 50. Check historical pack coverage before importing real data. Preserve old rows when adding a layout. Rehearse empty rollback and reapply. Use synthetic data to verify callback retries, guest ownership, save conflicts and replay. With two independent connections, hold the first purchase transaction open and issue a competing purchase against the same 100 coins for a different 60-coin item. After the first commits, the second must fail. Repeat with the same operation and item to confirm a single charge. Also race sign-ins and guest merges.

## Recovery and release gates

- Failed installation rolls back on psql disconnect. Check the namespace before retrying. For a verified empty 001 installation only, use the following on the isolated target. It refuses player or visit data and drops only named objects without cascade. Check the seed is unchanged first.

  ```sh
  psql -X -d "${SKULLY_DRILL_DSN:?isolated drill required}" -f server/migrations/001_down.sql
  ```

- For any populated deployment, pause game writes and mail delivery. Preserve a fresh backup and prefer a forward correction. Never run the empty rollback. Restore the last verified dump with matching secrets into a fresh isolated project. Compare Auth users, players, definitions, saves, replays, balances, pending and sent alerts, permissions and schema checks before a separately reviewed cutover. Reconcile writes since the dump and suppress already delivered alerts.
- Before a production change, separately approve the release, verify Galaxy health and capacity, run the existing Skully backup and verify its off-host copy. Repeat after migration. The [infrastructure drill](../deploy/supabase/README.md) requires stopping Skully and refuses retained drill resources. Review the old drill separately. Do not delete it automatically. The initial zero-table drill does not verify game recovery. Demonstrate a populated dump and restore first. Roles, secrets and host configuration are separate from the auth and private dump. Recheck Galaxy and Skully health after each phase.
