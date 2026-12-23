# Skully Bones Treasure Adventure

Browser implementation plan · December 17, 2026

**Maps 01–50 are playable locally.** Phase 2 content is complete. Playtest the sunset and evening maps on phones before Phase 3A introduces a second ship.

[Roadmap](#production-sequence) · [Next checks](#next-checks) · [First ocean](#phase-3a--complete-the-first-ocean) · [Expansion](#phase-3b--decide-on-expansion) · [Launch](#phase-4--accounts-and-launch-dependencies) · [Design history](design-history.md)

## Project overview

Skelly hunts treasure to earn her captain’s hat. Clack, the Guild accountant, certifies each find. A ridiculous object can still repair a ship. Keep the puzzle readable, let players skip celebrations and give them a reason to open the next chest.

This plan tracks the browser project. **Implemented** means available in the local build. Deployment and physical-device acceptance are separate checks. The [design history](design-history.md) preserves the earlier plan, experiments, art and decisions. Update this roadmap when a milestone changes.

## Production sequence

| Phase | Status | Deliverable or remaining decision |
| --- | --- | --- |
| 0 | Complete | Concept art, viewport studies and verified teaching boards |
| 1A–1J | Implemented | Guest game, Bootcamp, four original chapters and larger boards |
| 1K | Implemented, calibration open | Two play modes, graded puzzles and 25-map sample |
| 1L | Implemented, phone review open | Ship repairs, Museum, Trading Post and coin economy |
| 1M | Design documented | First-ocean progression, XP, fleet, island and Ledger proposals |
| **2** | **In progress** | **50 maps implemented. Phone playtests remain.** |
| 3A | Planned | Deliver the second ship, progression systems and Maps 51–100 |
| 3B | Conditional | Review player evidence before authorizing Maps 101–500 |
| 4 | Deferred to launch | Accounts, cloud saves, privacy, support and release readiness |

## Puzzle contract

- Use 8×8, 10×10 or 12×12 boards. Place one token in each row, column and connected region. Tokens cannot touch, including at corners. Longer diagonals are legal.
- Require exactly one solution and a complete deduction proof without guessing. Keep search for uniqueness verification. Preserve the four player-facing deduction families and grader-only Higher-Order Confinement.
- Share the attempt, scores and rewards between Adventure and Focus. Keep guest saves local through Phase 3. Preserve keyboard, touch, screen reader, high contrast and reduced-motion support.
- Keep cosmetics optional. A purchase must never affect puzzle difficulty, tools, rank or access to the next map.

See [controls](../README.md#controls), [hearts and scoring](../README.md#hearts-and-scoring), the [full rules and fixtures](design-history.md#puzzle-contract) and [generator verification](phase-2.md).

## Completed work and design decisions

### Phases 0–1J • Playable foundation

The browser game supports local resume, interactive training, marks and drag gestures, digging, hints, hearts, tools, crew reactions and music. The first ten maps established the four original chapters. Difficulty experiments introduced larger grids while preserving native page zoom. See the [original chapter playtest](phase-1g-playtest.md).

### Phase 1K • Validate the game

Adventure and Focus share progress. Export verification, difficulty grading and blind-play simulation cover the original 25 maps. Compare predicted difficulty with first attempts, retries and actual stalls. The [external playtest protocol](design-history.md#phase-1k--validate-the-game) calls for 15–25 beginners and experienced solvers. Track voluntary returns and mode choices with consent.

### Phase 1L • Treasure and progression

The dock, eight ship stages, Treasure Museum, twelve Trading Post cosmetics and five ranks through Captain are implemented. The chest screen shows Guild pay and spendable coins. Lifetime earnings remain on records. Confirm on phones that players understand replay payouts, purchases, set rewards and ship navigation. See [delivery and acceptance checks](design-history.md#phase-1l--treasure-and-progression).

#### The ship remembers each find

The current campaign includes 50 finds in ten sets. Each set of five unlocks a free decoration. The named Captain’s Sloop gains a mailbox, parcel crane, mail beacon, dusk bell and homeward compass through Map 50. See the [ship gallery and repair decisions](design-history.md#the-ship-remembers-each-find) and [live catalogue](../src/collection.ts).

### Phase 1M • The first 100 maps

The [fleet, island and Ledger concepts](concept-art/phase-1m.md) and [economy proposal](design-history.md#three-numbers-players-can-explain) are ready for review. Player levels, extended ranks, multiple playable ships, Home Island and the Guild Ledger remain planned. Review the screens at phone size, simulate the budget and test migration before enabling those features.

## Phase 2 • Prove the content

The TypeScript generator reproduced the original 25 levels, proofs and grading reports across 200 orientations. Maps 26–50 extend the playable campaign into the Buccaneer Isles. See the [published proofs and pacing results](phase-2.md#the-misplaced-mail).

### Buccaneer Isles lighting • The Misplaced Mail

| Maps | Light | Status |
| --- | --- | --- |
| 26–30 | Afternoon | Playable |
| 31–35 | Late afternoon | Playable |
| 36–40 | Golden hour | Playable |
| 41–45 | Sunset | Playable |
| 46–50 | Evening | Playable · Deep blue harbor, moonlight and warm lanterns |

### Next checks

1. Playtest Maps 41–50 on phones. Record guesses, hints, mistakes, mis-taps and stalls. Compare the five-step opening on 46 with the three-step chain with five placements left on 50. Check whether the last five placements stay engaging with automatic marks.
2. Check evening contrast, sound and performance in both orientations, reduced motion and Focus Mode. Resume a prior save and confirm the Homeward Bound reward on the sloop.
3. Review the [50-map audit](phase-2.md#the-misplaced-mail) before starting Phase 3A.

## Phase 3A • Complete the first ocean

**50 maps remain to reach 100.** The counts below are targets for each complete voyage.

| Maps | Voyage | Easy / Medium / Hard / Master | Milestone |
| --- | --- | --- | --- |
| 01–25 | Skelly earns her hat | 3 / 3 / 11 / 8 | Implemented · Captain and named Sloop |
| 26–50 | The Misplaced Mail | 0 / 5 / 12 / 8 | Maps playable. Planned · Senior Captain, Mail Schooner and captain’s quarters |
| 51–75 | The Great Biscuit Run | 0 / 2 / 11 / 12 | Planned · Commodore, Biscuit Clipper and My Fleet |
| 76–100 | The Last Coconut | 0 / 0 / 10 / 15 | Planned · Rear Admiral, Pirate Brigantine and Home Island |

### At Map 50, before producing Map 51

1. Deliver the Mail Schooner and free ship switching from My Ship. Preserve the original sloop, its name, repairs and equipment.
2. Introduce XP and player levels between promotions. Keep ranks tied to distinct clears and coins tied to best scores. Trial the [proposed XP formula and budget](design-history.md#three-numbers-players-can-explain) against existing records before fixing thresholds.
3. Build the local Guild Ledger for personal records. Migrate saves to stable map IDs and per-ship loadouts. Verify repeat migration, old attempts, earned seals, paid prices and storage failures.
4. Playtest the full 50-map experience. Watch for voluntary returns, replay improvements, savings goals, ship switching and whether players can explain rank, level, lifetime earnings and available coins.

### At Maps 75 and 100

Expand the ship picker into My Fleet at 75. At 100, award Home Island, display the fleet and let players name the island and place a free souvenir. Review each milestone over several weeks. Check whether players return, compare records and enjoy the rewards. Treat Map 100 as a complete ending.

## Phase 3B • Decide on expansion

Decide whether to stop at 100, refine the first ocean or commission more voyages. Use retention, difficulty, accessibility and production cost to decide. The [long-term concept](design-history.md#decision-points) includes four further oceans and up to 500 maps. Recalculate the difficulty mix before approval. The historical 500-map target allowed only 25 Master maps, while the first ocean alone plans 43. Launch can proceed without expansion.

## Phase 4 • Accounts and launch dependencies

### Approved production deployment

The owner runs the droplet commands and shares results between phases. Production runs [app-003](../deploy/production/upgrade.md) with Apple and Google sign-in as of December 23, 2026. The [initial deployment notes](../deploy/production/README.md) describe earlier provisioning.

1. Reuse DigitalOcean’s `galaxy-explorer-prod` droplet (2 vCPUs, 4 GB RAM, 80 GB disk) subject to measured headroom during play and backups.
2. Route `skullybonesgame.com` through a dedicated Cloudflare Tunnel to `http://web:3100`. Redirect www to the apex. Keep Galaxy Explorer’s Caddy, ports, networks, releases and volumes unchanged. Preserve Resend DNS. Bypass caching for API, Auth and admin traffic.
3. Deploy web, worker and tunnel in `skully-bones-app`, separate from `galaxy-explorer-prod` and `skully-bones-prod`. Use scoped private networks, bounded CPU, memory and logs, with no new public host ports. Keep the probe gateway on loopback. Allow only required service egress.
4. Serve built game assets, dashboard and API through Fastify. Enable production Google sign-in with the exact callback `https://skullybonesgame.com/auth/v1/callback`. Keep database, Auth service and REST private. Add rate limits and redact secrets and callback codes.
5. Restrict access during validation. Open by URL only after acceptance. New account alerts do not identify guests. Revisit consent and retention on the first unfamiliar sign-in.
6. Leave admin disabled until the owner signs in with Google and the verified production UUID is pinned independently. Require separate least-privilege gameplay, reporting and mail logins.
7. **Deferred by the owner.** Continue manual off-host copies. The proposed encrypted backup schedule is 04:30 UTC after confirming no overlap with Galaxy backups. Keep seven daily and four weekly copies. Test restores, role recreation and session invalidation.
8. Build pinned Linux AMD64 images off-host. Initially deploy manual, versioned releases with a prior release available for rollback.

#### Deployment sequence

- **0 — Read-only audit complete.** Healthy services, private probes, schema 001 and roughly 2.9 GiB available RAM. Both public Galaxy HTTPS checks returned 200. The owner confirmed seven nightly uploads, ten completed remote sets and a 03:30 UTC backup schedule with 30-day retention.
- **1 — Local release prepared.** `app-001` includes the AMD64 web and worker image, migration 002, private project definitions, Auth overlay, checks and rollback commands. The web server enables accounts only on the approved apex and the local Google preview. The worker, admin access and tunnel require separate operator steps. No production changes in this phase.
- **2 — Initial recovery checks complete.** The owner verified the off-host database copy, backed up credentials and confirmed the droplet snapshot.
- **3–6 — Application deployed.** The private database, Auth service, application, dedicated tunnel and mail worker are running. Keep the existing volumes and private network boundaries.
- **7–10 — Playtest live.** The owner removed the temporary Cloudflare Access gate and verified Google login, owner dashboard access and first-sign-in delivery on app-002. Apple verification followed on app-003.
- **11–12 — Recovery follow-up.** Verify automated off-host recovery before expanding testing.

Recheck Galaxy HTTPS, API, database and resource use after infrastructure changes. Investigate sustained available memory below 1 GiB. Stop the new Skully application services for Galaxy degradation, sustained swapping, repeated restarts or available memory below 750 MiB. Roll back the affected Skully release independently. Whole-droplet restore would affect both applications.

**Activity and replay.** The local Voyage log at `?activity=local` shows campaign and playtest attempts, map outcomes and read-only playback. IndexedDB records ordered moves under a random browser ID and session ID. The pending queue retries stable event IDs and acknowledges only confirmed records. Use the isolated guest preview for sync tests without production traffic.

**Approved playtest design.** Use [game schema 001](../server/README.md) for local-first guest and account backup, ordered replay and private reports. Give guests generated nicknames and a separate proof of ownership. Offer editable Google or Apple names. Link only by explicit choice with both credentials verified. Merge best stars per stable map, retain unassisted wins and distinct saves, deduplicate purchases at actual prices and stop for review on overspending. Keep sound and accessibility settings local.

Save locally immediately, sync about every 10 seconds during play and flush on completion or purchase. Account purchases require a live server transaction. Guests can shop locally. Send a live heartbeat every minute while visible and active. Show playing through two minutes, recent through fifteen and offline thereafter. Never infer presence from delayed uploads.

**Production database.** The owner applied [migration 001](../server/tables.sql) on December 22, 2026. The supplied deployment output confirmed the commit, 12 tables, 3 views, 135 layout definitions, health checks and verified pre- and post-migration backups. The API has not been deployed.

**Approved backend architecture.** Build one Node.js LTS and TypeScript service with Fastify and direct PostgreSQL access through pg. Serve it on the game's origin under `/api/v1/` through the dedicated Cloudflare Tunnel. Keep Supabase Auth and the database private, with only reviewed provider callback routes. Keep the probe gateway private. Keep the application in its own Compose project and update the four-service checks for the reviewed Auth network changes. Restrict administrator access to the owner's verified Google session and stable Supabase Auth account UUID. Host the separate administrator interface at `/admin` in the same application.

**Local implementation.** The [API source and route guide](../server/API.md) cover guest credentials, session presence, event batches, replay-based saves and completion, account purchases, explicit linking, profile and preference updates, reporting and the first administrator pages. Fastify and pg are installed in the browser repository. The opt-in local preview runs the guest flow against a disposable database using pg over a private Unix socket. It tests profile isolation, presence, batched activity, revisioned saves, interrupted completion retries and verified rewards. The default local build stays offline. Account and administrator tests use an injected verifier. The [local Google preview](../deploy/local/README.md) uses Supabase Auth, server-side PKCE, 30-day idle sessions, logout and optional guest linking. The production domain skullybonesgame.com is registered through Cloudflare. A real local Google sign-in queued the first alert. The [local Resend worker](../deploy/local/mail.md) uses a separate database login, branded development messages, five-minute retries and manual review. Inbox delivery and repeat-login deduplication were verified locally. The owner verified production Google sign-in, dashboard access and one first-login email on app-002.

### Sign in with Apple

**Live on December 23, 2026.** [Apple sign-in](../deploy/local/apple.md) is disabled in the base configuration and enabled in production with the app-003 Auth and web overlays. Migration 003 retained Google sessions. The owner approved activation before iOS publication, accepting the unresolved question of Apple web eligibility. The first successful provider stays fixed for each account even when Auth links identities. Only the pinned Google owner can access the dashboard.

The owner verified Hide My Email, sign-out and repeat sign-in. Production had one Apple account and one Google account, each with one identity, one player and one accepted alert on a single attempt. Both alerts arrived. The queue and review list were empty. The existing app-002 worker remained in place. Galaxy HTTPS checks passed.

**Temporary test site retired on December 23.** The Mac connector, preview, private Auth service and test database were stopped. Local data was retained. Cloudflare confirmed deletion of the test route, CNAME and tunnel. The production tunnel remained healthy with both apex and www routes. The saved Apple website list contained only `skullybonesgame.com` and `https://skullybonesgame.com/auth/v1/callback`.

Keep the .p8 on the Mac. Two one-time Codex reminders on the owner's Mac are scheduled for May 22 and June 14, 2027 at 11:58 a.m. Eastern. Renew before June 21, 2027 and schedule fresh reminders after rotation. Keep real-device Safari and Brave testing on the checklist.

**Remaining rollout**
1. Recheck the separate gameplay, reporting and mail permissions and traffic limits on upgrades. Verify competing transactions on independent PostgreSQL connections.
2. Check legacy saves, reconnect, shared-device isolation, long and partial histories, stale tabs, purchase reconciliation and restore.
3. Retain Google-only owner authorization and independent mail credentials. Revisit consent and retention on the first unfamiliar sign-in.
4. Verify dashboard authorization, cross-device recovery, cancelled login, deletion and operational readiness. Review the [account and launch design](design-history.md#phase-4--accounts-and-launch-dependencies) before wider release.
5. Consider private invite-only crew standings after reliable sync. Keep spending private. Confirm demo length, pricing, checkout and purchase restoration if paid. Preserve the ad-free intent.

## Open issues and release checks

- **Unconfirmed shared progress report.** Two players on separate phones reported apparent overlap. Separate browser profiles did not reproduce it. Revisit if it recurs. [Original report](design-history.md#phase-1l--treasure-and-progression)
- **Onboarding.** The original five-player phone check targets four unaided first solves and three voluntary next starts. Record observed results separately from automated passes.
- **Devices.** Check both modes on iPhone Safari, Android Chrome and desktop Safari, Chrome, Firefox and Edge. Measure idle work and frame times during mark sweeps against the 60 fps target. Test page zoom, touch accuracy, keyboard access, screen reader labels and reduced motion.
- **Save integrity.** Verify reloads, purchases, replay improvements and guest upgrades. Bootcamp and direct playtest links must leave campaign ownership and balances unchanged.

## Administrator dashboard

The owner verified the [read-only dashboard](../deploy/local/dashboard.md) at `/admin` in production. It uses the same Fastify application as the game. Keep the following checks for future releases.

1. Restrict every page and report to the active owner’s verified Google session and Supabase UUID pinned for that environment. Use a separate read-only reporting login. Configure production ownership independently.
2. Show overview totals, daily trends, recent actions, local date ranges and freshness. Exclude owner activity from aggregate metrics by default with an opt-in toggle.
3. Keep guests and accounts distinguishable. Search profiles, inspect campaign progress and drill from sessions into attempts.
4. Replay ordered snapshots with move stepping, seeking, playback speeds, recorded timing and gap warnings. Never write game state.
5. Poll visible reports every 30 seconds and follow the latest active board every 10 seconds. Presence comes from heartbeats, never a delayed upload.
6. Compare map difficulty, confirmed wins, first attempts, completion times, hints, misses, stars and restarts. Separate layouts and game modes. Show denominators.
7. Report engagement, return visits, campaign reach and device mix. Distinguish Resend acceptance from delivery and surface pending, retry and review states.
8. Inspect misses, marks, first finds and hint context on board heatmaps. Validate empty states, mobile layouts, authorization, privacy and stale data with disposable test fixtures.
