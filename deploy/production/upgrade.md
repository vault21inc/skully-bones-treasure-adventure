# Skully Bones app-004 · Touch controls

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
