# Skully Bones · Private Supabase deployment

Release `private-001` targets the existing Ubuntu 24.04 x86-64 host `galaxy-explorer-prod`. The owner runs each phase. Stop at the first failure. Review the output between phases. No command here installs a host package or changes Galaxy Explorer, DNS, firewall rules, Caddy, OAuth, mail or the game schema.

## Scope and limits

This is a private infrastructure test. There is no public site, supported client sign-in, game account, upload endpoint, Studio or player-facing change. The database initializes the Supabase roles and Auth migrations. The game's `server/tables.sql` is deliberately outside this release. No game data should be accepted until authentication, authorization, backups and recovery have been tested separately.

The [official Docker instructions](https://supabase.com/docs/guides/self-hosting/docker) and [release Compose file](https://github.com/supabase/supabase/blob/self-hosted/v0.8.7/docker/docker-compose.yml) informed this reduced stack. Verify compatibility in isolation before accepting traffic. The full stack's minimum is 4 GB RAM. These smaller limits are trial budgets.

| Container | Version | RAM limit | CPU limit |
|---|---|---:|---:|
| Supabase Postgres | 17.6.1.136 | 768 MiB | 0.65 |
| Supabase Auth | v2.200.0 | 192 MiB | 0.20 |
| PostgREST | v14.18 | 192 MiB | 0.20 |
| Envoy | v1.39.6 | 256 MiB | 0.20 |
| Total | | 1,408 MiB | 1.25 |

Image manifest digests are pinned in `compose.yaml`. The service limits exclude Docker overhead, image storage and any future game backend. Logs rotate at 5 MiB with three files per service. Each container is limited to 128 processes. A shared machine still carries risk, including disk I/O contention during pulls and backups.

The project is fixed to `skully-bones-prod`. Only its two named volumes hold database state. All four services share a dedicated internal network. Only Envoy joins a second dedicated bridge and publishes a single host loopback socket on 127.0.0.1 port 18080. The only allowed requests are GET probes for Auth health and PostgREST readiness. PostgREST uses its [admin readiness endpoint](https://docs.postgrest.org/en/stable/references/admin_server.html). All other gateway routes return 404. No direct database, administrator or REST data ports are published. Do not forward this probe gateway to Caddy.

## 0 · Read-only checkpoint

On your Mac, use your usual verified SSH host and key for this droplet. The examples use the audited IPv4 address and require a known SSH host key. If the host key is unknown or has changed, verify it independently before proceeding. If your connection requires a host alias, substitute it consistently.

```bash
cd /Users/thedaego/development/skully-bones-treasure-adventure/deploy/supabase
ssh -o StrictHostKeyChecking=yes deploy@159.203.101.110 'python3 -B - preflight' < ops
```

Alternatively, if you use an SSH client without file redirection, transfer the archive in phase 1, extract it in a new private staging folder under your home directory, then run `./private-001/ops preflight` there.

This checks hostname, Docker, current Galaxy Explorer containers, its internal health endpoint and database, memory, disk, and a temporary loopback port bind. It creates no release files, containers or persistent settings. It expects at least 2,400 MiB available memory and 10 GiB free on the audited filesystems. Verify the public Galaxy Explorer site separately, confirm a recent remote backup and keep console access available. Avoid the 03:30 UTC Galaxy backup and concurrent Galaxy releases.

**Stop here for review.** Paste the preflight output only. Never paste .env, credentials, database dumps, raw container inspection, expanded Compose configuration or unredacted logs.

## 1 · Transfer after approval

On your Mac, from the same directory, verify the supplied bundle and send just the archive and checksum. The source tree, test scripts, local backup helper and real secrets stay off the wire.

```bash
(cd dist && shasum -a 256 -c skully-private-001.tar.gz.sha256) &&
scp -o StrictHostKeyChecking=yes dist/skully-private-001.tar.gz dist/skully-private-001.tar.gz.sha256 deploy@159.203.101.110:~/
```

On the droplet as `deploy`, compare the printed hash with the local release digest. These commands expect a new installation. Stop if any directory exists or the hashes differ. Do not change the permissions of an existing installation.

```bash
cd "$HOME"
sha256sum skully-private-001.tar.gz
sha256sum -c skully-private-001.tar.gz.sha256
tar -tzf skully-private-001.tar.gz
```

Expect exactly seven entries inside `private-001/`. The only environment file is the blank `.env.example`. When verified, run the following on the droplet. The sudo commands create and assign ownership of only the new root. The restricted parent protects the release while individual read-only Docker bind files remain readable by the container users.

```bash
(
  set -eu
  cd "$HOME"
  test ! -e /srv/skully-bones
  sudo mkdir -m 700 /srv/skully-bones
  sudo chown deploy:deploy /srv/skully-bones
  mkdir -m 700 /srv/skully-bones/releases
  tar --no-same-owner -xpf skully-private-001.tar.gz -C /srv/skully-bones/releases
  cd /srv/skully-bones/releases/private-001
  ./ops preflight
)
```

## 2 · Generate secrets and validate

On the droplet, use the following working directory for every remaining command. Do not run ops with sudo. The directory persists across restarts and is independent of Galaxy Explorer's release lifecycle.

```bash
cd /srv/skully-bones/releases/private-001
./ops init
```

This creates `/srv/skully-bones/.env` with mode 600 using two independent 32-byte random values. Existing credentials, project containers or data volumes block initialization. No service keys are minted or sent to browsers. Preserve an encrypted copy of the file separately before starting. Never regenerate secrets against existing volumes. Restore the original .env if lost. Run `./ops validate` to repeat validation without regenerating secrets.

## 3 · Pull, then start

The next command downloads the four pinned images. It does not start services. Review errors before continuing.

```bash
./ops pull
```

Only after the pull succeeds and you are ready to create and run the private stack, execute:

```bash
./ops start
```

The start command checks preconditions again and waits up to 240 seconds for Compose health. It checks Galaxy Explorer, the two probes, three denied paths, the Auth users table, container health and memory. Failure during startup or acceptance triggers an attempt to stop only the Skully project, preserving its data. Check the result before retrying. A lost SSH session is not evidence of rollback.

Run the following after five minutes and after a normal backup interval. The standalone check reports failures without changing running services.

```bash
./ops check
free -h
vmstat 1 5
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
```

Confirm four healthy Skully services, the existing five Galaxy services, working public Galaxy HTTPS, 200 on both probes and 404 on the other routes. Expect exactly one new published port on 127.0.0.1. No game service should join a Galaxy network. Treat sustained swap traffic, a Galaxy slowdown, repeated restarts or less than 750 MiB available memory as a reason to stop Skully and investigate.

## 4 · Stop or roll back

```bash
cd /srv/skully-bones/releases/private-001
./ops stop
docker ps --format 'table {{.Names}}\t{{.Status}}'
```

For this first release the prior state is no running Skully services. Stop preserves volumes, network definitions, images, release files and secrets. It does not revert SQL migrations. Verify Galaxy Explorer again. Reuse `./ops start` only after resolving the failure. If initialization was interrupted, inspect the state before restarting because first-boot SQL may not repeat on a nonempty volume.

For emergency use if the wrapper is unavailable, first confirm the following listing contains only the intended Skully containers. Then stop only that exact project.

```bash
docker --host unix:///var/run/docker.sock ps --filter label=com.docker.compose.project=skully-bones-prod
```

```bash
docker --host unix:///var/run/docker.sock ps -q --filter label=com.docker.compose.project=skully-bones-prod | xargs -r docker --host unix:///var/run/docker.sock stop -t 45
```

Never use host-wide prune, volume removal, Docker restarts, Galaxy's deployment script or a droplet snapshot restore to undo a Skully-only issue. The old snapshot also predates Galaxy data changes and OS maintenance.

## 5 · Backup and recovery drill

While the private stack is healthy, run on the droplet:

```bash
./ops backup
```

The backup is an online custom-format PostgreSQL dump of `auth` and, when present, `private`. The script checks for the auth.users table of contents and writes a checksum. It does not include credentials, host configuration, other schemas, roles or off-host replication. Keep the pinned bundle and encrypted credentials separately. Treat dumps as sensitive. No scheduling, pruning or external destination is configured. The proposed future schedule is 04:30 UTC after verifying host load.

On your Mac, substitute the actual UTC timestamp without the .dump suffix and use a new directory on encrypted storage. The helper uses the audited droplet IP, verified SSH host key and mode 700. No remote files are deleted.

```bash
./fetch-backup YYYYMMDDTHHMMSSZ /absolute/path/to/new-encrypted-backup-directory
```

On the droplet, stop Skully first to free memory. Replace the example with the actual dump basename, keeping the .dump suffix.

```bash
./ops stop
./ops drill YYYYMMDDTHHMMSSZ.dump
```

The drill checks the SHA-256 checksum and refuses existing drill containers or volumes. It uses the pinned DB image and a fresh `skully-bones-drill` project, starts only its isolated database, restores the selected schemas in a single transaction, reports row and table counts, and stops the drill DB even on failure. The initial expected counts are zero users and zero game tables. Check counts against the source before relying on later backups. A successful listing alone does not demonstrate recoverability.

The drill retains its isolated data for inspection. A second drill requires separate review of the old drill resources. No promotion or destructive cleanup is automated. For disaster recovery, use this same drill on the intended recovered host with the original secrets, verified archive pair and matching image digests. Review the restored data, grants and Auth behavior before separately authorizing any cutover. Resume the original private stack with `./ops start` only after the drill DB is stopped.

## Local verification and packaging

From this source folder on the Mac use `python3 -B test_ops.py -v` and `python3 -B package.py`. The tests render Compose locally and mock all daemon actions. The packager includes only the listed release files and never reads a generated .env. Assign a new release identifier before shipping changes to an already extracted release. A real startup, resource measurements and restore drill are outstanding until run by the operator.
