# Skully Bones Treasure Adventure

Browser, iOS and Android implementation plan · December 23, 2026

**[Live playtest](https://skullybonesgame.com/) · app-008 · December 23, 2026.** Open [crews](#guild-ledger) above **Continue** and share one invitation with a group. All 50 maps, My Record, personal best solve times and skippable rewards remain live. Physical phone checks and the rest of Phase 3A remain open. [Release verification](#app-008-verification) · [Before Map 51](#before-starting-map-51)

[Roadmap](#production-sequence) · [iOS and Android](#ios-and-android) · [Next checks](#next-checks) · [First ocean](#phase-3a--complete-the-first-ocean) · [Guild Ledger](#guild-ledger) · [Expansion](#phase-3b--decide-on-expansion) · [Launch](#phase-4--accounts-and-launch-dependencies) · [Design history](design-history.md)

## Project overview

Skelly hunts treasure to earn her captain’s hat. Clack, the Guild accountant, certifies each find. A ridiculous object can still repair a ship. Keep the puzzle readable, let players skip celebrations and give them a reason to open the next chest.

This plan tracks the browser game and the native apps. **Implemented** means available in the local build for the named platform. Deployment and physical-device acceptance are separate checks. The [design history](design-history.md) preserves the earlier plan, experiments, art and decisions. Update this roadmap when a milestone changes.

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
| M1–M6 | M1 complete · [M2 in progress](#m2-progress) alongside Phase 3A | [Prioritize native iOS](#mobile-checkpoints). Deliver the iPhone experience, run a TestFlight beta and prepare the App Store release. Schedule Android separately. |

## iOS and Android

Build one [React Native](https://reactnative.dev/docs/intro-react-native-components) app with [Expo](https://reactnative.dev/docs/environment-setup) for iOS and Android. Keep the browser game available throughout. The TypeScript engine already drives browser play and [server verification](../server/progress.ts). Share it with mobile so a move, hint or reward has the same result everywhere. Dart remains available for offline puzzle work. This replaces the early Flutter proposal.

Use the same verified maps, stable IDs, layout revisions and art sources. Share the rules, progression, score calculations and replay format. Each client owns its rendering, input, audio, storage and account session. Keep the existing backend and private web dashboard. Players can start as guests, play offline and choose to sign in for cross-device saves and crews.

| Milestone | Scope and acceptance | Estimated effort |
| --- | --- | --- |
| **M1 · Foundation** | [Complete](#m1-progress). Isolate the engine from browser APIs. Scaffold [the mobile app](../apps/mobile/README.md). Check the existing web game, legacy saves and server replay. Type-check mobile, bundle both targets and launch the same map preview on an iOS simulator and Android emulator. | 2–3 days |
| **M2 · Playable prototype** | [In progress](#m2-progress). Play Maps 01, 15 and 25 on a physical iPhone. Verify marks, drag, double-tap digs, undo, hearts, Clack, Skelly, sound, haptics and local resume. Compare final states and scores to the browser. Repeat on Android separately. | 4–6 days |
| **M3 · Full experience** | Bring over the full campaign, Bootcamp, Adventure and Focus, dock, rewards, ship, Museum, Trading Post and My Record. Add the browser’s per-map [background music](../src/scores.ts) with its own switch. Bundle the content for offline play. Test restart, interruptions, upgrades and purchases with earned coins. | 1–2 weeks |
| **M4 · Connected play** | Add Apple and Google sign-in, explicit guest linking, save recovery, queued replay uploads, private crews and invitation links. Test browser ↔ iPhone first, including conflicts, cancellation, logout and retry without duplicate rewards. Repeat with Android before its release. | 1 week |
| **M5 · Device polish** | Check small iPhones, supported iPads, safe areas, audio interruption, VoiceOver, reduced motion and haptic preferences. Revisit the [iPhone Duo layout](#physical-phone-checks). Measure mark sweeps against 60 fps in release builds. Repeat on a mid-range Android phone with TalkBack and Android Back. | 1 week |
| **M6 · Distribution** | Run TestFlight first. Resolve beta findings and complete the App Store listing, privacy and support pages, account deletion, pricing and restoration if paid. Run Google Play testing and submission separately. | 3–5 days |

Allow roughly **5–7 weeks of focused work**, excluding external testing and store review. Re-estimate after M2. The map counts are planning targets. Keep shipping and testing browser changes while mobile work proceeds.

### M1 progress

**Complete · December 23, 2026 · Local only.** The browser, server and [native preview](../apps/mobile/App.tsx) use the same [game entry point](../src/game.ts). The [core](../src/core/) handles current and legacy layouts, rules, scoring, miss selection and Clack’s deductions. The browser still draws its own SVGs. The M1 preview switched between real campaign maps without creating an attempt or writing a save.

- **Passed locally.** The core type-checks without browser or Node globals. All 86 Node tests, the browser build, the 50-map Chromium playthrough and the disposable database API checks passed. The [mobile regression tests](../tests/mobile.test.mjs) cover portrait and landscape sizing, preview layouts, saved miss IDs, server reconstruction and repeat rewards.
- **Bundled.** Mobile type-checking and both Expo exports passed. Each Hermes bundle contained all 50 map IDs. Each export included Skelly's original portrait. Mobile dependencies and their lockfile live under `apps/mobile`.

| Virtual device | Runtime | Map 25 evidence |
| --- | --- | --- |
| iPhone 17 simulator | iOS 26.3.1 · Expo Go 58.0.9 | [Portrait](mobile/m1-iphone-17.png) · [Landscape](mobile/m1-iphone-17-landscape.png) |
| Pixel 9 emulator · Skully_M1 | Android 16 · API 36 · ARM64 · Expo Go 58.0.7 | [Portrait](mobile/m1-pixel-9.png) · [Landscape](mobile/m1-pixel-9-landscape.png) |

**Observed on both platforms.** Skelly rendered and Maps 01, 15 and 25 matched the [map table](../apps/mobile/README.md#gameplay-checks). Buttons changed the selected map and displayed the correct size, chapter, difficulty and starting hearts. Board taps left the preview unchanged. The first iPhone landscape run showed only the top rows. Moving the controls beside the chart and sizing it inside the safe area kept the full square visible in both orientations. Map 25 stayed selected through rotation.

**Accessibility.** The iOS accessibility tree exposed the selected button and one labeled chart. Android exposed decorative letters, so the preview now hides those descendants. TalkBack 16 focused the selected button and [the entire chart](mobile/m1-talkback.png). A forward swipe moved from the chart to the chapter name. Focus was checked visually. Spoken output and VoiceOver remain untested. M2 replaces that single chart with individual square actions.

**Scope.** These were local Expo Go sessions. The M1 check covered the read-only preview. Offline Metro warned about manifest assets during development. Both exports included the portrait and both devices displayed it. Verify the standalone icon and fonts when building the app for distribution.

### M2 progress

**In progress · December 23, 2026 · Local only.** The [playable app](../apps/mobile/README.md) uses the browser engine for moves, undo, clues, hearts, stars and incremental rewards. Expo SQLite keeps one attempt per map, the selected map, best scores and settings on this device. The app uses the original chapter art, Skelly reactions, Clack and short sound effects. The prototype does not read or write browser profiles, campaign balances or server data.

| Test case | iPhone 17 simulator · iOS 26.3.1 | Pixel 9 emulator · Android 16 | Browser comparison |
| --- | --- | --- | --- |
| Map 01 · one miss, then full refill | [8/8 · 2 stars · 60 coins](mobile/m2-iphone-17.png) | 8/8 · 2 stars · 60 coins | Matched |
| Map 15 · Clack, no mistakes | 10/10 · 3 stars · 100 coins | 10/10 · 3 stars · 100 coins · [Free follow-up](mobile/m2-pixel-9.png) | Matched |
| Map 25 · clean solve | [12/12 · 3 stars · 100 coins](mobile/m2-iphone-17-landscape.png) | 12/12 · 3 stars · 100 coins · [Landscape replay](mobile/m2-pixel-9-landscape.png) | Matched |

- **Touch and results.** Tested tap, drag, erase, undo, double-tap, clues, map switches and rotation. A trace showed the first tap could expire during a timely second press. The [handler](../apps/mobile/touch.ts) now measures the gap to the second press and cancels the dig on a drag, interruption or long second hold. After reloading the final version, both devices registered 12 consecutive Map 25 digs and paid zero for a repeat perfect score. The Android loss and retry kept the prior best.
- **Resume.** The iPhone reopened the completed Map 01 after terminating Expo Go. Android restored Map 15 after a force-stop, including six marks, a paid hint, two hearts, both feedback switches off and a free follow-up. Both test clients were returned to fresh attempts with sound and haptics enabled. Test bests remain locally.
- **Checks.** All 94 Node tests, the browser build, shared-core and mobile type checks, and both mobile exports passed. [Gesture and save tests](../tests/mobile-play.test.mjs) include the iPhone timing trace. The [Chromium comparison](../tests/mobile-browser.mjs) matched the saved browser run, best stars and payout after every dig on all three maps. Random junk is compared by location. Each export contained 12 WAV files and nine WebP images. Offline Metro still warned about development manifest assets.
- **Feedback and accessibility.** The iPhone simulator reported completed sound playback and accepted haptic requests. Its accessibility Dig action found a coin. Android exposed 64 individually labeled, clickable cells on Map 01. These checks used the existing M1 Expo Go clients. The Android emulator ran without audio output.

#### Physical phone checks

**Layout priority.** Target conventional iPhone proportions for M2. The iPhone Duo is useful for gameplay checks. In the two player screenshots, the same board remained playable, but the bottom control row was partly cut off in one view and visible in the other. Revisit the Duo in M5 and check both layouts, safe areas, scrolling and usable board space. Keep the iPhone 17 simulator evidence separate from physical results.

| Device | Status | Observed results |
| --- | --- | --- |
| iPhone Duo · December 23, 2026 | Gameplay passed · VoiceOver skipped | Player tested via [Expo Go on Wi-Fi](../apps/mobile/README.md#run-on-a-physical-iphone). iOS and client versions were not recorded. |
| Android phone | Paused before testing | Resume with a physical phone on the same private network. Check whether Expo Go is already installed and ask before any installation or update. |

**iPhone results reported by the player**

- **Map 01.** Tap, drag, erase, undo, double-tap, missed dig, refill, sound effects and haptics worked. The exact payout and switch isolation were not confirmed. The player chose to add background music in M3.
- **Map 15.** Clack charged one heart and offered a free follow-up. The map selection, five marks, two hearts, latest clue and undo history survived a force-close and reopen. The player reported no trouble with the no-refill, last-heart and assisted-clear steps.
- **Map 25.** The player passed the gesture, rotation, loss, retry and clean solve test with the Duo layout caveat above. The repeat solve paid zero extra coins. Spoken navigation remains unverified.

**Open for M2.** Run the [gameplay checklist](../apps/mobile/README.md#gameplay-checks) on a conventional iPhone. Record the device, OS and client version. Confirm the Map 01 payout, independent sound and haptic switches, VoiceOver actions and access to the bottom controls in both orientations. Keep physical Android testing on its own schedule.

### Mobile checkpoints

**Launch native iOS first.** Keep the shared React Native project and the live browser game. Android testing and store readiness can proceed independently of the iOS release.

- **Now at 50 maps.** Finish the [physical iPhone checks](#physical-phone-checks). Keep dependencies separate from the web release. Ask the owner before installing software, dependencies or device tooling. Record source, bundle, simulator and physical-phone results separately.
- **Before Map 51.** Complete the [existing browser checks](#before-starting-map-51) and the M2 iPhone playtest. Compare the 8×8, 10×10 and 12×12 boards. Check accidental digs, edge accuracy, audio, haptics and resuming a force-closed game.
- **First standalone iOS build.** Confirm the bundle identifier and signing setup. Verify a cold launch without Expo Go or Metro, offline play, safe areas and save recovery after an update. Check the app icon and bundled fonts on device.
- **By Map 75.** Target a friends-and-family beta through [TestFlight](https://developer.apple.com/testflight/). Verify browser and iPhone account continuity, then test a group invitation shared through Messages. Revisit consent and retention before widening the audience.
- **At Map 100.** Target an App Store release with a complete first ocean once device checks, recovery, privacy disclosures and [Apple account deletion](https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage) are verified. Keep further oceans conditional on Phase 3B.
- **Android follow-up.** Resume the physical phone playtest, verify cross-device saves and complete [Google Play testing](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) and [deletion requests](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) before the Android release.

**Save and account continuity.** Keep native saves and queued moves in durable local storage. A browser guest's data stays in that browser until the player explicitly links it. The [web API](../server/API.md) uses same-origin cookies and checks the write origin. Keep those protections. Design a separate mobile sign-in and session flow in M4 using platform sign-in or a system browser. Confirm the Apple App ID association before signing builds. Test existing account identities, guest isolation, reusable crew invitations, confirmed scores and exactly one first-sign-in alert across clients.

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
6. Complete the [M2 iPhone playtest](#mobile-checkpoints) on the three representative maps.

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
