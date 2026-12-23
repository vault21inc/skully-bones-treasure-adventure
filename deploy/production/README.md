See the [app-006 upgrade and recovery guide](upgrade.md). After migration 005, use app-006 for backups and app-004 for emergency web rollback. The [app-005 notes](upgrade.md#previous-release--app-005--guild-ledger-and-map-rewards) describe the previous schema. The app-001 notes below are historical. Do not repeat initial provisioning.

# Skully Bones production • app-001

Phase 1 is local. The later commands below are for the owner after approval, one step at a time. Never paste credentials, environment files, full Compose output, raw Auth logs or callback URLs.

## Local release

Run from the browser repository with installed project dependencies, Python 3.11+, Docker Desktop on the local Mac socket and Chromium available to Playwright. Set CHROME_PATH if needed. The rehearsal expects the existing postgres:17-alpine and pinned private-001 GoTrue images in Docker Desktop.

```sh
npm test
npm run test:api
npm run test:google
npm run test:mail
npm run test:admin
npm run test:production
python3 -B deploy/production/package.py
(cd deploy/production/dist && shasum -a 256 -c skully-app-001.tar.gz.sha256)
```

The build uses an allowlisted Docker context, pinned Node base and locked npm packages. The rehearsal composes the Auth overlay with synthetic credentials, checks that DB, REST and gateway definitions stay identical and starts an isolated disposable PostgreSQL 17, GoTrue and the non-root AMD64 web image. Only Auth has outbound connectivity for Google discovery. It stops at the redirect. The browser test intercepts requests locally. Mail delivery uses test doubles. The archive contains an image tar, image ID, two Compose files, operator script, SQL and this guide. Keep the checksum separately. Increment the release name and image tag throughout for future versions.

## Phase 2 • Protection before rollout

1. On the droplet, run `cd /srv/skully-bones/releases/private-001 && ./ops check && ./ops backup`. Verify the newest Galaxy completed remote set and healthy public site and API again. Check available RAM, swap, disk and restarts.
2. On the Mac, use the returned timestamp in `deploy/supabase/fetch-backup TIMESTAMP "$HOME/.skully-bones/backups/TIMESTAMP"`. Verify the private environment backup. Take a fresh DigitalOcean snapshot and wait for completion. Review results before uploading.
3. After approval, transfer the archive and checksum from the Mac using `scp -o StrictHostKeyChecking=yes deploy/production/dist/skully-app-001.tar.gz{,.sha256} deploy@159.203.101.110:~/`. Compare the checksum against the Mac value and inspect the member list before extracting.

```sh
cd "$HOME"
sha256sum -c skully-app-001.tar.gz.sha256
tar -tzf skully-app-001.tar.gz
```

Expect only app-001/ and the eight files described above. Stop on discrepancies. On the droplet, after review, run the following in a subshell.

```sh
(
 set -eu
 test ! -e /srv/skully-bones/releases/app-001
 tar --no-same-owner -xpf "$HOME/skully-app-001.tar.gz" -C /srv/skully-bones/releases
 cd /srv/skully-bones/releases/app-001
 ./ops init
)
```

Escrow the three mode-600 files under /srv/skully-bones/app-secrets privately off-host. Keep them separate from the original /srv/skully-bones/.env. Never rerun init to rotate credentials.

## Phases 3–6 • Private rollout

Use `cd /srv/skully-bones/releases/app-001` before each session. Review each result before continuing. Each infrastructure step checks Galaxy and private Skully health. Also inspect `free -h`, `docker stats --no-stream` and container status after each step. Check public HTTPS from outside the droplet.

1. Run `./ops status` and expect f|0 before migration. Run `./ops migrate` once. This validates 001, applies 002 and provisions role passwords in a single transaction. Expect t|3 from status. If interrupted, check status before retrying. Take another private backup and fetch it off-host.
2. Run `./ops google` and supply the production Google web client ID and secret privately. Confirm the registered redirect is https://skullybonesgame.com/auth/v1/callback. Run `./ops auth` to recreate only Skully Auth. Keep the private gateway on 127.0.0.1:18080. Never run plain Compose up on private-001 after this step.
3. Run `./ops load` to import and verify the local image, then `./ops web`. Run `./ops status`. Only web should run in skully-bones-app. Its health check exercises the database. No app ports are published. The web service has no internet route. The internal backend is shared only with Skully. Auth, mail and connector each use a separate outbound bridge. Bridges do not restrict destinations by hostname.
4. Run the following private probe and expect 200, 200 and 403. Stop for any unexpected result.

```sh
docker exec skully-bones-app-web-1 node -e '
for (const path of ["/","/api/v1/health","/admin"])
 require("node:http").get({host:"127.0.0.1",port:3100,path,headers:{host:"skullybonesgame.com"}},r=>{console.log(path,r.statusCode);r.resume()})'
```

## Phases 7–10 • Restricted validation

Before publishing DNS, protect both apex and www with a Cloudflare Access allowlist. Verify denial from an unapproved browser. Configure a dedicated remotely managed tunnel with both hosts targeting http://web:3100, preserving the incoming Host. Use HTTPS at the edge and bypass caching for /api/*, /auth/*, /admin* and HTML. Keep Resend DNS unchanged. No Galaxy Caddy, firewall, host networking or certificate changes. Review the tunnel and policies before running `./ops connector` and `./ops tunnel`. The latter pulls the pinned connector image. Verify denial again before signing in.

Test guest continuity, Google cancellation and success. Use the owner's signed-in /api/v1/me response id, independently compare the UUID and verified Google email in the production database, then run `./ops owner` and `./ops web`. Never select an account by signup order. Verify another player gets 403 on dashboard pages and APIs. Confirm gameplay, purchases, activity sync, mobile layout and replay.

Check pending and accepted counts privately before enabling delivery. Run `./ops delivery` with a production sending-only Resend key, then `./ops worker` only when sending pending alerts is approved. Check one owner email and dashboard link, then verify repeated login creates no second alert. Inspect game_mail.mail_review for exhausted or stale retries. Escrow new secret files privately.

## Stop and rollback

Investigate sustained available RAM below 1 GiB. Stop for Galaxy degradation, repeated restarts, sustained swapping or available memory below 750 MiB. Run `./ops stop` from app-001 to stop only tunnel, worker and web. Disable Skully public routes if needed. If Auth was changed, run `./ops auth-rollback` to restore the original private Auth configuration. Both commands permit emergency action before baseline checks. Recheck Galaxy, private probes and memory. If operator files are damaged, stop only the named Skully app containers with docker stop.

The initial fallback is private-001 with no public game. Leave additive 002 data and volumes intact. Never use global prune, remove-orphans, down -v or a shared host restore as routine rollback. For later upgrades retain the previous archive, image ID and compatible configuration. A stopped prior container is not a backup.

## Phases 11–12 • Recovery and launch gates

The private backup captures auth and private only. It omits login sessions, role definitions and game_mail. Before inviting players, implement encrypted nightly off-host backups at 04:30 UTC with seven daily and four weekly copies. Rehearse recovery in a fresh isolated project with role grants, empty game_login.sessions, rebuilt mail review view and invalidated Auth sessions. Restore a post-002 dump using a matching schema and data-only procedure. Never reapply the 002 column additions to a restored full schema. Verify real mail receipts before enabling retries after recovery. Keep access restricted until restore, owner and non-owner tests, capacity and rollback pass.
