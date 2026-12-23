# Skully Bones Treasure Adventure

Browser implementation plan · December 23, 2026

**[Live playtest](https://skullybonesgame.com/) · app-008 · December 23, 2026.** Open [crews](#guild-ledger) above **Continue** and share one invitation with a group. All 50 maps, My Record, personal best solve times and skippable rewards remain live. Physical phone checks and the rest of Phase 3A remain open. [Release verification](#app-008-verification) · [Before Map 51](#before-starting-map-51)

[Roadmap](#production-sequence) · [Next checks](#next-checks) · [First ocean](#phase-3a--complete-the-first-ocean) · [Guild Ledger](#guild-ledger) · [Expansion](#phase-3b--decide-on-expansion) · [Launch](#phase-4--accounts-and-launch-dependencies) · [Design history](design-history.md)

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
| 3A | Guild Ledger, invitation links, multiple crews and map rewards live | Verify invitations and sync on phones. Deliver the second ship and progression updates before Map 51, then complete Maps 51–100. |
| 3B | Conditional | Review player evidence before authorizing Maps 101–500 |
| 4 | Playtest accounts live | Apple and Google sign-in are live. Complete recovery, privacy, support and launch checks. |

## Puzzle contract

- Use 8×8, 10×10 or 12×12 boards. Place one token in each row, column and connected region. Tokens cannot touch, including at corners. Longer diagonals are legal.
- Require exactly one solution and a complete deduction proof without guessing. Keep search for uniqueness verification. Preserve the four player-facing deduction families and grader-only Higher-Order Confinement.
- Share the attempt, scores and rewards between Adventure and Focus. Keep guest play and personal records available without sign-in. Save locally first and sync when the service is enabled. Preserve keyboard, touch, screen reader, high contrast and reduced-motion support.
- Keep cosmetics optional. A purchase must never affect puzzle difficulty, tools, rank or access to the next map.

See [controls](../README.md#controls), [hearts and scoring](../README.md#hearts-and-scoring), the [full rules and fixtures](design-history.md#puzzle-contract) and [generator verification](phase-2.md).

## Completed work and design decisions

### Phases 0–1J • Playable foundation

The browser game supports local resume, interactive training, marks and drag gestures, digging, hints, hearts, tools, crew reactions and music. The first ten maps established the four original chapters. Difficulty experiments introduced larger grids while preserving native page zoom. See the [original chapter playtest](phase-1g-playtest.md).

### Phase 1K • Validate the game

Adventure and Focus share progress. Export verification, difficulty grading and blind-play simulation cover the original 25 maps. Compare predicted difficulty with first attempts, retries and actual stalls. The [external playtest protocol](design-history.md#phase-1k--validate-the-game) calls for 15–25 beginners and experienced solvers. Track voluntary returns and mode choices with consent.

### Phase 1L • Treasure and progression

The dock, eight ship stages, Treasure Museum, twelve Trading Post cosmetics and five ranks through Captain are implemented. The Guild pay screen shows the payout and spendable coins. Lifetime earnings remain on records. Confirm on phones that players understand replay payouts, purchases, set rewards and ship navigation. See [delivery and acceptance checks](design-history.md#phase-1l--treasure-and-progression).

#### The ship remembers each find

The current campaign includes 50 finds in ten sets. Each set of five unlocks a free decoration. The named Captain’s Sloop gains a mailbox, parcel crane, mail beacon, dusk bell and homeward compass through Map 50. See the [ship gallery and repair decisions](design-history.md#the-ship-remembers-each-find) and [live catalogue](../src/collection.ts).

### Phase 1M • The first 100 maps

The [fleet, island and Ledger concepts](concept-art/phase-1m.md) and [economy proposal](design-history.md#three-numbers-players-can-explain) informed the [Phase 3A Ledger](#guild-ledger). Extended ranks, multiple playable ships and Home Island remain planned. Review the screens at phone size, simulate the budget and test migration before enabling those features.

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
3. Review the [50-map audit](phase-2.md#the-misplaced-mail) before producing Map 51.

## Phase 3A • Complete the first ocean

**50 maps remain to reach 100.** The counts below are targets for each complete voyage.

| Maps | Voyage | Easy / Medium / Hard / Master | Milestone |
| --- | --- | --- | --- |
| 01–25 | Skelly earns her hat | 3 / 3 / 11 / 8 | Implemented · Captain and named Sloop |
| 26–50 | The Misplaced Mail | 0 / 5 / 12 / 8 | Maps playable. Planned · Senior Captain, Mail Schooner and captain’s quarters |
| 51–75 | The Great Biscuit Run | 0 / 2 / 11 / 12 | Planned · Commodore, Biscuit Clipper and My Fleet |
| 76–100 | The Last Coconut | 0 / 0 / 10 / 15 | Planned · Rear Admiral, Pirate Brigantine and Home Island |

### At Map 50, before producing Map 51

1. **Live since app-005.** Compare [My Record in the browser](concept-art/phase-3a-my-record-browser.webp) with the [approved concepts](concept-art/phase-3a-ledger.md). Check the dock, Guild book and share preview on phones.
2. **Updated in app-008.** Check the dock shortcut and have two players join from the same group message on phones. Verify score sync and account isolation across crews on the existing 50 maps.
3. Deliver the Senior Captain promotion, Mail Schooner and free ship switching from My Ship. Preserve the original sloop, its name, repairs and equipment. Migrate saves to stable map IDs and per-ship loadouts. Verify repeat migration, old attempts, earned seals, paid prices and storage failures.
4. Calibrate the [trial XP formula and budget](design-history.md#three-numbers-players-can-explain) against existing records before fixing thresholds. My Record derives the displayed level from campaign bests and seals. Keep ranks tied to distinct clears and coins tied to best scores.
5. Playtest the full 50-map experience. Watch for voluntary returns, record comparisons, replay improvements, savings goals and ship switching. Check whether players can explain rank, level, lifetime earnings and available coins.

### Guild Ledger

Apple and Google sign-in are live for the playtest. This brings the [original private crew proposal](design-history.md#guild-ledger-and-saves) forward from Phase 4. Open My Record from the dock or the Guild book. The My Crew tab uses [private membership and confirmed scores](../server/API.md#private-crews) in the connected game. Standalone play keeps the personal ledger available offline.

| [My Record](concept-art/phase-3a-my-record.webp) | [My Crew](concept-art/phase-3a-my-crew.webp) |
| --- | --- |
| ![Captain Skelly's personal record with 3,220 lifetime coins and 35 maps cleared](concept-art/phase-3a-my-record.webp) | ![Clack's private Family Crew standings with Skelly in third place on 3,220 coins](concept-art/phase-3a-my-crew.webp) |

**My Record · live since app-005.** The [personal record](../src/record.ts) reads the active guest or account save, including restored progress. It shows Guild rank, trial level, lifetime coins, distinct clears, total stars, perfect solves and Unassisted seals. A three-star best and an unassisted win can come from different attempts. The [share preview](../src/myRecord.ts) sends only the displayed text after a player chooses Share or Copy. Local records can include unsynced progress. Crew standings require confirmed scores.

**[Best times](concept-art/phase-3a-best-times-browser.webp) · live since app-005.** Open the Maps cleared row to see each map's fastest campaign win, including wins with hints. The [solve timer](../src/solveTime.ts) counts all thinking time while the puzzle is playable and pauses when the player leaves the board. A faster win replaces the personal best independently of stars and seals. Older clears need a timed replay. Analytics keep their existing 30-second cap per activity interval. The server checks the win and accepts the player's reported duration for personal records only.

**[Map rewards](concept-art/phase-3a-solve-result-browser.webp) · live since app-005.** The [reward sequence](../src/rewards.ts) gives the find, ship repair, stars, solve time, Guild pay and rank their own screens. A new set decoration appears after the repair. The first timed win on a map and any faster replay trigger a gold banner, even when the player earns no extra coins. Focus Mode gives short text results and reduced motion keeps the illustrations still.

The winning move saves progress before the rewards open. Players can tap through immediately, revisit individual rewards or jump straight to the next map. The last map returns to map selection. Check rapid taps on real phones, including a final dig under the reward controls. Returning from My Ship or reviewing the last chest must preserve the solve time and never repeat a payout.

**[My Crew](../src/myCrew.ts) · live in app-006.** Guests can sign in and return to the crew tab. A new crew starts with just its creator. The gear on the [wooden sign](concept-art/phase-3a-crew-sign-browser.webp) opens the pirate editor, refresh and leave controls for the selected crew. Only members see standings. Account details, other memberships, purchases, solve times and wallet balances stay private.

**[Multiple crews](concept-art/phase-3a-crew-switch-browser.webp).** Tap the wooden sign to switch crews, create another or join by code. Nicknames, portraits, invitations and membership are independent for each crew. The same confirmed map results count in all of them. Each device remembers the last crew viewed per account. Leaving one keeps the others intact.

**Crew shortcuts and [group invitations](concept-art/phase-3a-crew-accept-browser.webp) · live in app-008.** Tap **My Crew** before Bootcamp or **Create or join a crew** above **Continue** on the dock. The dock button changes to **My Crews** after joining or creating a crew. Choose **Invite friends → Make invite link** to send one link to a group. Each recipient signs in, sees the crew name, chooses a pirate and confirms before joining. Each member can have one reusable, seven-day invitation per crew. They can replace or revoke their own link without removing existing members.

The [browser playthrough](../tests/crew-browser.mjs) passed in Chromium and WebKit with simulated accounts and a disposable database. Coverage includes ties, long names, portrait and landscape layouts, pending progress, reconnecting, overlapping crews and a stale selection after leaving on another device. The [offline provider test](../tests/production-browser.mjs) returned to an invitation after cancelling and retrying Apple sign-in. The [API checks](../tests/api.mjs) also cover guest linking, a purchase, account isolation and expired, replaced and reused invitations. Real-device sign-in and sync checks remain open.

**Standings.** Default to lifetime coins. Let members switch to maps cleared, stars, perfect solves or Unassisted seals. Highlight the player's row with “You” and share places on ties. Use [server-verified campaign results](../server/progress.ts) keyed by player and stable map ID. Each map's best one-, two- or three-star result contributes 30, 60 or 100 coins. Improving two stars to three adds 40. Repeating the win or buying a sail leaves the score unchanged.

#### Before starting Map 51

- Check **My Record** offline and after reconnecting. Distinguish pending local progress from confirmed crew scores. Verify repeat uploads, guest linking and cross-device restore without double counting. Exclude Bootcamp, direct playtests and simulated test completions from standings.
- Send an invite through Messages between two phones. Check Apple and Google sign-in, cancellation and retry, then confirm the crew name and join. Check switching and leaving with overlapping groups. Verify that each player sees their own record, both see the same standings after sync, and an account outside the crew cannot read them.
- Check tied places, an improved replay, a cosmetic purchase and switching to Unassisted. Confirm the share preview is optional. Check both screens at 320 px with keyboard navigation, screen reader labels and reduced motion.

Keep weekly standings and a shared daily puzzle as later experiments. The family playtest has no public directory, chat or prizes.

### At Maps 75 and 100

Expand the ship picker into My Fleet at 75. At 100, award Home Island, display the fleet and let players name the island and place a free souvenir. Review each milestone over several weeks. Check whether players return, compare records and enjoy the rewards. Treat Map 100 as a complete ending.

## Phase 3B • Decide on expansion

Decide whether to stop at 100, refine the first ocean or commission more voyages. Use retention, difficulty, accessibility and production cost to decide. The [long-term concept](design-history.md#decision-points) includes four further oceans and up to 500 maps. Recalculate the difficulty mix before approval. The historical 500-map target allowed only 25 Master maps, while the first ocean alone plans 43. Launch can proceed without expansion.

## Phase 4 • Accounts and launch dependencies

### Approved production deployment

Production runs [app-008](../deploy/production/upgrade.md) with Apple and Google sign-in. For web rollback, use app-007 with the existing schema. Migration 005 makes app-005 incompatible with the crew tables. The [initial deployment notes](../deploy/production/README.md) describe earlier provisioning.

1. Reuse DigitalOcean’s `galaxy-explorer-prod` droplet (2 vCPUs, 4 GB RAM, 80 GB disk) subject to measured headroom during play and backups.
2. Route `skullybonesgame.com` through a dedicated Cloudflare Tunnel to `http://web:3100`. Redirect www to the apex. Keep Galaxy Explorer’s Caddy, ports, networks, releases and volumes unchanged. Preserve Resend DNS. Bypass caching for API, Auth and admin traffic.
3. Deploy web, worker and tunnel in `skully-bones-app`, separate from `galaxy-explorer-prod` and `skully-bones-prod`. Use scoped private networks, bounded CPU, memory and logs, with no new public host ports. Keep the probe gateway on loopback. Allow only required service egress.
4. Serve built game assets, dashboard and API through Fastify. Enable production Google sign-in with the exact callback `https://skullybonesgame.com/auth/v1/callback`. Keep database, Auth service and REST private. Add rate limits and redact secrets and callback codes.
5. Restrict access during validation. Open by URL only after acceptance. New account alerts do not identify guests. Revisit consent and retention on the first unfamiliar sign-in.
6. Restrict admin access to the independently verified Google owner UUID. Require separate least-privilege gameplay, reporting and mail logins.
7. **Scheduled backups deferred by the owner.** Continue manual off-host copies using `./ops backup` from app-006 to include the renamed memberships table. The proposed encrypted backup schedule is 04:30 UTC after confirming no overlap with Galaxy backups. Keep seven daily and four weekly copies. Test restores, role recreation and session invalidation.
8. Build pinned Linux AMD64 images off-host. Initially deploy manual, versioned releases with a prior release available for rollback.

#### Deployment sequence

- **0 — Read-only audit complete.** Healthy services, private probes, schema 001 and roughly 2.9 GiB available RAM. Both public Galaxy HTTPS checks returned 200. The owner confirmed seven nightly uploads, ten completed remote sets and a 03:30 UTC backup schedule with 30-day retention.
- **1 — Local release prepared.** `app-001` includes the AMD64 web and worker image, migration 002, private project definitions, Auth overlay, checks and rollback commands. The web server enables accounts only on the approved apex and the local Google preview. The worker, admin access and tunnel require separate operator steps. No production changes in this phase.
- **2 — Initial recovery checks complete.** The owner verified the off-host database copy, backed up credentials and confirmed the droplet snapshot.
- **3–6 — Application deployed.** The private database, Auth service, application, dedicated tunnel and mail worker are running. Keep the existing volumes and private network boundaries.
- **7–10 — Playtest live.** The owner removed the temporary Cloudflare Access gate and verified Google login, owner dashboard access and first-sign-in delivery on app-002. Apple verification followed on app-003. App-004 introduced tap to mark, drag to fill and double-tap to dig. App-005 added the Guild Ledger and map rewards. App-006 added invitation links and multiple private crews.
- **11–12 — Recovery follow-up.** Verify automated off-host recovery before expanding testing.

Recheck Galaxy HTTPS, API, database and resource use after infrastructure changes. Investigate sustained available memory below 1 GiB. Stop the new Skully application services for Galaxy degradation, sustained swapping, repeated restarts or available memory below 750 MiB. Roll back the affected Skully release independently. Whole-droplet restore would affect both applications.

#### App-008 verification

On December 23, 2026 at 22:43 UTC, app-008 replaced only the web container. The running image and crew API files matched the rehearsed build. The other 11 Skully and Galaxy containers kept their IDs and restart counts. Both sites passed health checks. Signed-out crew and admin requests returned 401 and 403 respectively. The app-007 rollback image remains available.

The release passed 82 unit tests, the API, guest and provider checks, the full browser playthrough and the Chrome and WebKit crew tests. Two simultaneous joins and subsequent revocation passed against a disposable PostgreSQL database using the packaged server. The public HTML, game bundles, icons and preview image matched the release. WebKit repeated the shared-link playthrough using production static files and a local API with simulated players. No live invitations or accounts were used.

#### App-007 verification

On December 23, 2026 at 21:58 UTC, app-007 replaced only the web container. The image matched the rehearsed build. The other 11 Skully and Galaxy containers retained their IDs and restart counts. Game health and Galaxy checks passed. Signed-out crew and admin requests returned 401 and 403 respectively.

The home page and `/?join` served the same public preview metadata. Chrome decoded both favicons, the touch icon and the [1200 × 630 preview](../public/skully-bones-share.jpg). All four downloads matched the build byte for byte. Apple’s Link Presentation framework retrieved the image and icon from the live URL and rendered the large preview. An Android messaging app check remains open.

#### App-006 verification

On December 23, 2026 at 20:17 UTC, app-006 passed production health checks after [migration 005](../server/migrations/005_multi_crew.sql). The loaded web image matched the rehearsed Linux AMD64 image. The other 11 Skully and Galaxy containers kept their IDs and restart counts. Galaxy HTTPS, API and database checks passed.

- **Before deployment** — 82 unit tests and the API, dashboard, mail, guest, provider, crew and full browser suites passed. The schema test preserved an existing pirate and invitation. The Docker rehearsal verified migrations 004 and 005, role permissions, provider redirects and Google-only rollback.
- **Production** — The home page, invitation entry point and health endpoint returned 200. Signed-out requests to both crew read routes returned 401 and the admin page returned 403. All four ledger images matched the repository. Aggregate crew, membership, invitation and session counts were unchanged across the upgrade.
- **Invitation flow** — The publicly served client passed the Chromium crew playthrough with isolated accounts and a disposable API database. It covered preview, cancellation, simulated sign-in, joining, switching, leaving and stale selections. No production invitation was redeemed. A real Apple-to-Google phone playtest remains open.
- **Recovery** — The 20:15:01 UTC pre-migration and 20:17:44 UTC post-migration backups passed archive checks and off-host checksum verification. Use the [app-006 guide](../deploy/production/upgrade.md) for future backups and emergency rollback. A full restore drill remains open.

#### App-005 verification

On December 23, 2026 at 19:50 UTC, the web container switched from app-004 to app-005 after [migration 004](../server/migrations/004_crews.sql). The deployed image ID matched the rehearsed AMD64 image. The app-002 worker, tunnel, database, Auth, REST and gateway kept their container IDs and restart counts. Galaxy HTTPS, API and database checks passed.

- **Before deployment** — 80 unit tests passed, along with the API, admin, mail, guest, provider, crew and full browser suites. The disposable PostgreSQL rehearsal verified the migration, grants and provider rollback. The transferred archive matched the Mac checksum.
- **Production** — The home page and health endpoint returned 200. Signed-out crew access returned 401 and admin access returned 403. All four Ledger artwork files matched the build. A read-only standings query ran with the deployed game role and a random nonmember ID.
- **Mobile interface** — The public client passed the training skip, board, dock, 50-map personal best list, My Crew tab and provider chooser checks in an isolated browser. A local guest fixture prevented production writes. Live Apple and Google account comparison on separate phones remains open.
- **Recovery** — Pre- and post-migration backups were verified off-host. The second included all three original crew tables. See [app-006 verification](#app-006-verification) for the current recovery procedure.

#### Account and activity design

**Activity and replay.** The local Voyage log at `?activity=local` shows campaign and playtest attempts, map outcomes and read-only playback. IndexedDB records ordered moves under a random browser ID and session ID. The pending queue retries stable event IDs and acknowledges only confirmed records. Use the isolated guest preview for sync tests without production traffic.

**Approved playtest design.** Use [game schema 001](../server/README.md) for local-first guest and account backup, ordered replay and private reports. Give guests generated nicknames and a separate proof of ownership. Offer editable Google or Apple names. Link only by explicit choice with both credentials verified. Merge best stars per stable map, retain unassisted wins and distinct saves, deduplicate purchases at actual prices and stop for review on overspending. Keep sound and accessibility settings local.

Save locally immediately, sync about every 10 seconds during play and flush on completion or purchase. Account purchases require a live server transaction. Guests can shop locally. Send a live heartbeat every minute while visible and active. Show playing through two minutes, recent through fifteen and offline thereafter. Never infer presence from delayed uploads.

**Production database.** The owner applied [migration 001](../server/tables.sql) on December 22, 2026. The supplied deployment output confirmed the commit, 12 tables, 3 views, 135 layout definitions, health checks and verified pre- and post-migration backups. The application deployment followed in steps 3–6 above.

**Approved backend architecture.** Build one Node.js LTS and TypeScript service with Fastify and direct PostgreSQL access through pg. Serve it on the game's origin under `/api/v1/` through the dedicated Cloudflare Tunnel. Keep Supabase Auth and the database private, with only reviewed provider callback routes. Keep the probe gateway private. Keep the application in its own Compose project and update the four-service checks for the reviewed Auth network changes. Restrict administrator access to the owner's verified Google session and stable Supabase Auth account UUID. Host the separate administrator interface at `/admin` in the same application.

**Local implementation.** The [API source and route guide](../server/API.md) cover guest credentials, session presence, event batches, replay-based saves and completion, account purchases, explicit linking, profile and preference updates, reporting and the first administrator pages. Fastify and pg are installed in the browser repository. The opt-in local preview runs the guest flow against a disposable database using pg over a private Unix socket. It tests profile isolation, presence, batched activity, revisioned saves, interrupted completion retries and verified rewards. The default local build stays offline. Account and administrator tests use an injected verifier. The [local Google preview](../deploy/local/README.md) uses Supabase Auth, server-side PKCE, 30-day idle sessions, logout and optional guest linking. The production domain skullybonesgame.com is registered through Cloudflare. A real local Google sign-in queued the first alert. The [local Resend worker](../deploy/local/mail.md) uses a separate database login, branded development messages, five-minute retries and manual review. Inbox delivery and repeat-login deduplication were verified locally. The owner verified production Google sign-in, dashboard access and one first-login email on app-002.

### Sign in with Apple

**Live on December 23, 2026.** [Apple sign-in](../deploy/local/apple.md) is disabled in the base configuration and enabled in production with the app-003 Auth configuration and the app-008 Apple-enabled web overlay. Migration 003 retained Google sessions. The owner approved activation before iOS publication, accepting the unresolved question of Apple web eligibility. The first successful provider stays fixed for each account even when Auth links identities. Only the pinned Google owner can access the dashboard.

The owner verified Hide My Email, sign-out and repeat sign-in. Production had one Apple account and one Google account, each with one identity, one player and one accepted alert on a single attempt. Both alerts arrived. The queue and review list were empty. The existing app-002 worker remained in place. Galaxy HTTPS checks passed.

**Temporary test site retired on December 23.** The Mac connector, preview, private Auth service and test database were stopped. Local data was retained. Cloudflare confirmed deletion of the test route, CNAME and tunnel. The production tunnel remained healthy with both apex and www routes. The saved Apple website list contained only `skullybonesgame.com` and `https://skullybonesgame.com/auth/v1/callback`.

Keep the .p8 on the Mac. Two one-time Codex reminders on the owner's Mac are scheduled for May 22 and June 14, 2027 at 11:58 a.m. Eastern. Renew before June 21, 2027 and schedule fresh reminders after rotation. Keep real-device Safari and Brave testing on the checklist.

**Remaining rollout**
1. Recheck the separate gameplay, reporting and mail permissions and traffic limits on upgrades. Verify competing transactions on independent PostgreSQL connections.
2. Check legacy saves, reconnect, shared-device isolation, long and partial histories, stale tabs, purchase reconciliation and restore.
3. Retain Google-only owner authorization and independent mail credentials. Revisit consent and retention on the first unfamiliar sign-in.
4. Verify dashboard authorization, cross-device recovery, cancelled login, deletion and operational readiness. Review the [account and launch design](design-history.md#phase-4--accounts-and-launch-dependencies) before wider release.
5. Confirm demo length, pricing, checkout and purchase restoration if paid. Preserve the ad-free intent.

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
