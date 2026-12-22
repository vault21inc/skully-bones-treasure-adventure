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

See [controls and scoring](../README.md#hearts-and-scoring), the [full rules and fixtures](design-history.md#puzzle-contract) and [generator verification](phase-2.md).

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

**Friends-and-family hosting.** Reuse the existing DigitalOcean `galaxy-explorer-prod` droplet (2 vCPUs, 4 GB RAM, 80 GB disk). Keep the game and reduced self-hosted Supabase stack in a separate Compose project with its own database, backups and secrets behind the existing Caddy proxy. Verify capacity under load and during backups. Ask the owner before installing or configuring software locally or on the server.

**Activity and replay.** The local Voyage log at `?activity=local` shows campaign and playtest attempts, map outcomes and read-only playback. IndexedDB records ordered moves under a random browser ID and session ID. The pending queue retries stable event IDs and acknowledges only confirmed records. Network delivery is disabled. The earlier tab-only replay buffer is superseded.

**Server integration still pending.** The [database source](../server/tables.sql) has not been applied. The [batch receiver](../server/activity.mjs), [administrator queries](../server/reports.mjs) and [first sign-in notifications](../server/notifications.mjs) use injected database and mail interfaces. Before enabling uploads, verify trusted sessions and guest ownership on the server, separate queues across sign-in and logout, enforce request limits and test against isolated Postgres. Wire the private account view and configured owner mailbox. Use a mail transport supporting idempotency keys to prevent duplicate delivery after a lost reply. Test concurrent callbacks, lease expiry and replay isolation on staging. Revisit consent and retention when the owner sees an unfamiliar sign-in.

1. Verify Apple eligibility and both Google and Apple sign-in on staging. Keep guest play available. Review the [account and launch design](design-history.md#phase-4--accounts-and-launch-dependencies) against current provider requirements.
2. Implement the backend, explicit guest import, account isolation, cloud saves, offline retry and conflict resolution. Reconcile receipts and best scores without double credit. Keep conflicting live attempts separate.
3. Consider private invite-only crew standings after reliable sync. Keep spending private. Confirm demo length, pricing, checkout and purchase restoration if paid. Preserve the ad-free intent.
4. Verify phone-to-desktop recovery, offline reconnect, canceled login, logout, deletion, stale tabs and competing purchases. Complete privacy, support and production readiness checks before release.

## Open issues and release checks

- **Unconfirmed shared progress report.** Two players on separate phones reported apparent overlap. Separate browser profiles did not reproduce it. Revisit if it recurs. [Original report](design-history.md#phase-1l--treasure-and-progression)
- **Onboarding.** The original five-player phone check targets four unaided first solves and three voluntary next starts. Record observed results separately from automated passes.
- **Devices.** Check both modes on iPhone Safari, Android Chrome and desktop Safari, Chrome, Firefox and Edge. Measure idle work and frame times during mark sweeps against the 60 fps target. Test page zoom, touch accuracy, keyboard access, screen reader labels and reduced motion.
- **Save integrity.** Verify reloads, purchases, replay improvements and guest upgrades. Bootcamp and direct playtest links must leave campaign ownership and balances unchanged.
