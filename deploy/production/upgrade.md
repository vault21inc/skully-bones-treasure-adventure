# Skully Bones app-008 · Crew shortcuts and reusable invitations

Replace only the web container. Keep migration 005, Auth, the database, worker and tunnel in place. The game now accepts multiple players through the same active invitation until its original seven-day expiry. Invitations consumed before the upgrade are gone. Ask players with an older tab to reload for the new controls.

Build and rehearse with `python3 -B deploy/production/package.py`. Verify the archive in `deploy/production/dist` with `shasum -a 256 -c skully-app-008.tar.gz.sha256`. Check the app-007 web image against its saved ID, record container IDs and restart counts, run `./ops status` from app-007 and verify both sites. Transfer the archive and checksum over verified SSH. Compare the digest with the Mac result and inspect the contents before extracting.

```sh
set -eu
cd "$HOME"
sha256sum -c skully-app-008.tar.gz.sha256
tar -tzf skully-app-008.tar.gz
umask 077
cd /srv/skully-bones/releases
test ! -e app-008
tar --no-same-owner -xzf "$HOME/skully-app-008.tar.gz"
cd app-008
./ops load
./ops apple-web
./ops status
```

Verify the web image ID, other service IDs and restart counts, game health, signed-out crew and admin denials, and Galaxy HTTPS. Check the public dock shortcut and test two recipients opening the same invitation with isolated accounts. For rollback run `./ops apple-web` and `./ops status` from `/srv/skully-bones/releases/app-007` and recheck both sites. Rollback restores single-use behavior for remaining links. Existing memberships stay intact.

## Previous release · app-007 · Browser icons and message previews

This web-only release adds the favicon, Apple touch icon and public link preview. It keeps the app-006 database schema and both sign-in providers. Leave the database, Auth, worker and tunnel running.

Build and rehearse with `python3 -B deploy/production/package.py` on the Mac. Verify the archive in `deploy/production/dist` with `shasum -a 256 -c skully-app-007.tar.gz.sha256`. Check the running app-006 web image against its saved ID, record container IDs and restart counts, run `./ops status` from app-006 and check both sites. Transfer the archive and checksum over verified SSH. Compare the digest against the Mac result and inspect the archive before extraction.

```sh
cd "$HOME"
sha256sum -c skully-app-007.tar.gz.sha256
tar -tzf skully-app-007.tar.gz
umask 077
cd /srv/skully-bones/releases
test ! -e app-007 && tar --no-same-owner -xzf "$HOME/skully-app-007.tar.gz"
cd app-007
./ops load
./ops apple-web
./ops status
```

Check the web image ID, unchanged services, health, signed-out access controls and Galaxy HTTPS. Verify the public HTML on `/` and `/?join` and compare the downloaded favicon files, touch icon and share JPEG with the packaged assets. For rollback run `./ops apple-web` and `./ops status` from `/srv/skully-bones/releases/app-006` and recheck both sites. Keep schema 005 and player data in place.

## Previous release · app-006 · Invitation links and multiple crews

This upgrade from app-005 requires migration 005 and a web replacement. Existing pirates and unused codes keep their original crew. Allow a short interruption to My Crew between migration and replacement. Keep Auth, the worker, database and tunnel running.

1. Run the game, API, guest, provider and crew tests. Build and rehearse locally with `python3 -B deploy/production/package.py`. From `deploy/production/dist`, run `shasum -a 256 -c skully-app-006.tar.gz.sha256`. Keep the digest independently.
2. Verify app-005 status, web image, other container IDs and both public sites. Before migrating, run `./ops backup` from **app-005** and use `deploy/supabase/fetch-backup` on the Mac with the timestamp and a new private backup directory. Verify the off-host checksum and confirm that the app-004 fallback is available.
3. Transfer the archive and checksum over verified SSH. On the host, compare the archive digest with the Mac digest and inspect its contents. Stop on a mismatch. Check each step before continuing.

```sh
cd "$HOME"
sha256sum -c skully-app-006.tar.gz.sha256
tar -tzf skully-app-006.tar.gz
umask 077
cd /srv/skully-bones/releases
test ! -e app-006 && tar --no-same-owner -xzf "$HOME/skully-app-006.tar.gz"
cd app-006
./ops load
./ops crew-migrate
./ops apple-web
./ops status
```

The migration command applies 004 only if no crew schema exists, then upgrades the original membership table with 005 in a transaction. It verifies permissions and the invitation foreign key on every run. Ask players with an old tab to reload. Verify the new image, unchanged services, both sites, guest and admin restrictions, sign-in chooser and an invitation round trip. For subsequent manual backups use **app-006** to check the renamed memberships table. Fetch and verify a fresh copy off-host.

If 005 rolls back, app-005 can continue serving its original schema. After 005 commits, **app-005 is incompatible**. For emergency web rollback use `./ops apple-web` and `./ops status` in `/srv/skully-bones/releases/app-004`, which predates the ledger. Keep memberships and invitations intact, verify the prior image and public endpoints, then correct the web release and roll forward. Do not undo 005 or restore an old database over player progress.

## Previous release · app-005 · Guild Ledger and map rewards

This release adds My Record, solve times, private crews and skippable rewards. The upgrade from app-004 adds the `game_crew` schema and replaces only the web container. Expect a brief web interruption. Retain both sign-in providers, the existing Auth and database containers, mail worker and tunnel.

1. Run the game, API, guest, provider and crew tests. Build and rehearse on the Mac using `python3 -B deploy/production/package.py`. From `deploy/production/dist` run `shasum -a 256 -c skully-app-005.tar.gz.sha256`. Keep the digest independently.
2. On the host, verify app-004 with `./ops status`, its running web image ID and the public game and Galaxy endpoints. Record the other container IDs. Run `./ops backup` in the private-001 release. Use `deploy/supabase/fetch-backup` on the Mac with the returned timestamp and a new private backup directory. Verify the off-host checksum before migrating.
3. Transfer just the archive and checksum over verified SSH. Run the following on the host, checking each step. Compare against the Mac digest and inspect the archive before extracting. Stop on a mismatch.

```sh
cd "$HOME"
sha256sum -c skully-app-005.tar.gz.sha256
tar -tzf skully-app-005.tar.gz
umask 077
cd /srv/skully-bones/releases
test ! -e app-005 && tar --no-same-owner -xzf "$HOME/skully-app-005.tar.gz"
cd app-005
./ops load
./ops crew-migrate
./ops apple-web
./ops status
```

The migration command applies `004_crews.sql` once as the migration owner and checks game permissions and role isolation. If the namespace exists, it only verifies the result. The web replacement checks the crew grants and the current Apple and Google configuration. Avoid the base `web` command because it disables the Apple option.

Verify the image ID, unchanged containers, both sites, game health, production assets, signed-out crew and admin denial, and guest sign-in chooser. Run `./ops backup` from **app-005** after rollout and for subsequent manual copies. It checks the dump for Auth, game progress, crews, members and invitations. Fetch and verify off-host as above. The earlier private-001 backup omits crews. Keep credentials and role provisioning separate. Login sessions are excluded.

For web rollback run `./ops apple-web` and `./ops status` in `/srv/skully-bones/releases/app-004`, verify the prior image and repeat the public checks. Preserve migration 004, existing sessions and crew data.

## Previous release · app-004 · Touch controls

This web release changes marking, dragging, digging and training. It uses the existing app-003 schema, Google and Apple configuration, and app-002 mail worker. Leave Auth, the database, worker and tunnel running. Use `./ops apple-web` for web replacements. The base `./ops web` command disables the Apple option.

Build and rehearse on the Mac with `python3 -B deploy/production/package.py`. In `deploy/production/dist`, run `shasum -a 256 -c skully-app-004.tar.gz.sha256`. Keep the digest separately and transfer only the archive and checksum over verified SSH. Check the running image, both sites, and `./ops status` in app-003. Expect a brief web interruption.

On the droplet, verify the digest against the Mac value, inspect the archive and stage in a new release directory. Stop on any discrepancy.

```sh
cd "$HOME"
sha256sum -c skully-app-004.tar.gz.sha256
tar -tzf skully-app-004.tar.gz
umask 077
cd /srv/skully-bones/releases
test ! -e app-004 && tar --no-same-owner -xzf "$HOME/skully-app-004.tar.gz"
cd app-004
./ops load
./ops apple-web
./ops status
```

Verify public HTTPS, health, the signed-out admin denial, both sign-in options, Bootcamp and the campaign controls. Confirm the other containers are unchanged. To roll back this release, run `./ops apple-web` from `/srv/skully-bones/releases/app-003` and repeat the health checks. Keep the existing sessions and schema.

## Previous release · app-003

**Live since December 23, 2026.** The owner activated Apple before iOS publication and accepted the remaining web eligibility risk. The app-003 web service uses migration 003 and both providers. The app-002 mail worker stayed in place. Hide My Email and repeat login passed with one player and one notification for the Apple account.

The initial sequence below is for the original upgrade only. Do not repeat it on the live installation.

## Initial upgrade from app-002

Build once on the Mac with `python3 -B deploy/production/package.py`. The rehearsal uses a disposable database and dummy provider credentials. From `deploy/production/dist` verify `shasum -a 256 -c skully-app-003.tar.gz.sha256`. Retain that digest independently and transfer the archive and checksum privately only once authorized.

On the droplet, check both sites and the current app-002 image and record running containers. Take and verify a fresh database backup off-host and confirm escrow of secrets. Allow for a short game interruption. Only proceed with a matching independently recorded digest. Run steps individually and stop on failure.

```sh
cd "$HOME"
sha256sum -c skully-app-003.tar.gz.sha256
umask 077
cd /srv/skully-bones/releases
test ! -e app-003 && tar --no-same-owner -xzf "$HOME/skully-app-003.tar.gz"
cd app-003
./ops load
./ops apple-migrate
./ops web
./ops status
```

Migration 003 labels existing sessions Google and grants the game read access to the first sign-in provider. It does not merge players. No reinitialization, 002 rerun, network change or worker restart is required. The default web command explicitly disables Apple. Verify guest saves, Google login, owner dashboard, worker, and Galaxy HTTPS. Check that Apple POST routes are absent.

## Initial activation after approval

1. Confirm the primary app, Services ID `com.skullybonesgame.web` and exact HTTPS return URL `https://skullybonesgame.com/auth/v1/callback` with Apple. The internal PKCE return stays `/api/v1/auth/callback`. Rehearse the real form POST on an approved staging site using Safari and Brave. Check cancellation and Hide My Email, both orders of linked identities, guest import consent, owner denial and a single first-visit alert. Stop on any Apple account lock. Do not automate live attempts.
2. Keep the signing key on the Mac. Transfer only the validated production `client.env` over verified SSH to a new private file. Install it as `/srv/skully-bones/app-secrets/apple.env` owned by deploy with mode 0600. It must contain only APPLE_SERVICES_ID, APPLE_GAME_ORIGIN (https://skullybonesgame.com) and APPLE_CLIENT_SECRET. Never put secrets in shell arguments, logs, support messages or the package. Never print Compose configuration. Keep test credentials separate.
3. Run `./ops status` for the expiry check, then `./ops apple-auth` to update only Skully Auth with Google and Apple. Google sign-in may pause while Auth restarts. Check Google before `./ops apple-web`, which validates the running Auth configuration before enabling the web button and callback. Neither command changes DNS, the tunnel, Galaxy services, the worker or the database container.
4. Verify the first authorized Apple sign-in and one normal return visit. Check a single player, correct provider and one notification for the UUID. Confirm both dashboard and reports deny Apple. Check the Google owner, guest continuity and both sites again. Keep the provider selected on the first successful game login even if Auth links another identity. Never infer ownership from email. A relay address may represent a separate player.

## Renewal and rollback

The owner renews on the Mac 30 days before expiry with a final check seven days before. The Auth secret lasts at most 180 days here. Validate the new signature locally, retain the previous still-valid client file privately, install the replacement atomically, rerun `./ops apple-auth` and verify both providers. Schedule new reminders for each expiry. Restore the previous file and rerun the same command if rotation fails while it is still valid.

For an Apple issue run `./ops apple-off` from the current web release. This replaces only web with the disabled configuration, clears Apple game sessions, verifies none remain and restores Google-only Auth. Check `./ops status` and both sites. Users may need to sign in again. Keep migration 003 and all player data. The normal `web` command alone does not remove existing sessions or change Auth. Keep the provider checks in place now that real Apple logins exist. Never run a stack-wide stop, down, database restore or volume cleanup for an Apple rollback.
