# Skully Bones Treasure Adventure

Browser edition • Official implementation plan • December 15, 2026

**Captain Skully Bones buried his treasure in eight places. Then he buried the instructions.** Fortunately, his first mate kept meticulous records. Unfortunately, his first mate is a crab.

Open a link, solve a little treasure map, and find out what Skully thought was worth burying. The puzzle is played straight. The pirate is a disaster.

## The first minute

1. **Open the link.** The Phase 1 prototype opens directly on the current board. Planned title sequence follows. Skully holds a map upside down. A crab silently rotates it. Skully rotates his head to match. A big **Play** button works immediately. Returning players see **Continue** with their level number. Sign-in is available from the start and optional for the proposed guest experience.
2. **Make one deduction.** On Map 01, Clack circles the one-cell island in row 7, column 6. Skully whispers, “I’ve narrowed it down to the entire island.” Select Dig and tap it. Show the automatic marks spreading across the row, column and neighboring cells. Let the player skip the animation.
3. **Make one decision alone.** Highlight the L-shaped island at the bottom left if needed. Two cells are already ruled out. Let the player discover the remaining dig in row 8, column 1. Accept any correct move. Keep a foldout rules card available. No countdown.
4. **Set up the payoff.** Eight successful digs release eight latches. Skully braces for a mountain of gold. The chest contains a single damp sock. The crab stamps the receipt **LEFT**. On a later map the player finds the other sock. It's also left.
5. **Make returning easy.** Show score, coins, **Next map** and a quieter **Save across devices** action. Never interrupt a solve with an account prompt.

The first minute should get players through their first independent deduction. The chest can wait until they finish. Teach removable ink marks and Confinement when the player encounters a board that needs them.

## Make the game funny even with the sound off

Borrow the broad appeal of early hand-painted cartoon games like *Plants vs. Zombies* through exaggerated silhouettes, warm textures, absurd expressions and precise comic timing. Give this game its own cast, shapes, lettering, music and jokes.

| Character | Silhouette and behavior | Running joke |
|---|---|---|
| Captain Skully Bones | Enormous red kerchief, tiny hinged jaw, mismatched eyes and raised brows | Claims every mistake was a survey. His jaw occasionally misses the rest of his face. |
| Clack, ship’s accountant | Square crab, oversized green visor, rubber stamp bigger than his body | Treats impossible finds as mundane expenses. Never speaks. |
| The chest | Barrel belly, brass underbite, eight visible latches | Sneezes out loot, then tries to swallow the receipt. |

**Art direction.** Use the [approved character sheet](concept-art/skully-and-clack-googly-eyes.png) for all illustrations and animation. The [day](../../TheGame/assets/example%20board1.jpg) and [night](../../TheGame/assets/example%20board2.jpg) boards suggest a lovely change of scenery. Move dense foliage, waves and ruins to the margins. Inside each region use a flat wash, a faint repeated pattern and a heavy ink edge. Keep grid lines crisp. Redraw production layers with real transparency and confirm rights before shipping any reference art.

**Stage the comedy around the board.** On phones, put Skully, the chest and three life icons in a narrow strip above the square map. Keep Mark, Dig, Undo and Restart below it. On desktop, move the performers to the sides and cap the board size. Nothing wanders over an unsolved cell. At 360 CSS pixels wide, aim for a 336-pixel board with 42-pixel cells. Keep browser zoom available.

| Moment | Sight and sound | Pacing |
|---|---|---|
| Mark | Ink scratches into a crooked X | Immediate. Vary the pencil sound slightly. |
| Correct dig | Token springs up, seals stamp down, a latch pings | Unlock input immediately. Let eight pings form a shanty. |
| Wrong dig | A boot sprouts, Skully salutes it, one life cracks | Keep the board legible. Never ridicule the player. |
| Last life lost | Clack hands Skully a tiny shovel and a very large invoice | One tap to retry. No waiting. |
| Perfect clear | Skully tosses his hat. A beat later a different hat falls back. | Skippable. Next map is already active. |

Start with three reward jokes and a rare alternate ending. Save the last few joke IDs to avoid immediate repeats. Replays can skip directly to results. For the full campaign, build recurring jokes in short sequences across linear scenery changes such as Biscuit Beach, the Mangrove of Misplaced Things and the Office of Sunken Affairs. Reserve new illustrated finds for milestones. Ordinary clears use quick variations of the latch and loot routine. No need for 500 cutscenes.

## Puzzle contract

Keep the [original rules and scoring](../../TheGame/README.md) except for the proposed browser controls and account changes below.

- Each 8×8 map has eight connected regions. Place eight tokens, one per row, column and region. Touching, including corner contact, is forbidden. Long diagonals are legal. Preserve the valid placement fixture `[0, 2, 4, 6, 1, 3, 5, 7]` with compatible regions.
- Default to **Mark**. Tap or click to toggle a removable charcoal X. **Dig** arms a single placement and then returns to Mark. Label the active mode with text and shape. Ignore taps on locked tokens and automatic skull-and-crossbones seals. Require clearing a player X before digging there. Test for accidental life loss on touchscreens.
- Arrow keys move focus, X marks, Enter digs and Ctrl/Cmd+Z undoes. Announce coordinates, region, mark state and results to screen readers. Offer reduced motion, mute, high contrast and visible focus. Give every sound a visual counterpart.
- Check digs against the unique solution immediately, including visually plausible wrong guesses. Start with three lives. Lose one per wrong dig. At zero, restart. Undo affects only player marks and cannot overwrite later automatic marks. Restart clears the board and restores all lives.
- Advance linearly. A successful run ending with 3/2/1 lives earns 3/2/1 stars and 100/60/30 coins respectively. Failed runs earn nothing. The replay rule awards only improvements to each level’s best result, so a replay from one to three stars adds two stars and 70 coins. Defer spending.
- Require exactly one solution and a complete deduction trace without guessing. Search is permitted only to verify uniqueness. Use Giveaway Cell, Confinement, Touch-All Elimination and Contradiction / Blocking for player explanations. Higher-Order Confinement stays internal to Master grading. No additional families.

## A fresh web project

Create a clean web codebase alongside the original during implementation. Preserve the original TheGame checkout as a reference and test oracle. The proposed production stack needs no Flutter runtime or native installation.

| Area | Proposed choice | Reason |
|---|---|---|
| Browser | TypeScript, Vite, semantic HTML, CSS Grid, SVG art and Web Audio | A 64-cell board is small. Native controls simplify touch, keyboard navigation and accessibility. Load audio after interaction and defer later scenery. |
| Game rules | Pure TypeScript functions shared by browser and Node tooling | One set of rules for moves, housekeeping and tests. Keep rendering, storage and login out of the engine. |
| Content | Node CLI producing versioned static JSON packs | Generate before release. Ship the first map immediately and fetch later packs in small batches. Keep full solve traces in QA artifacts. |
| Saves | Versioned localStorage for the small guest save, Supabase Auth and Postgres for signed-in players | Play through a connection drop. Sync only when signed in. Use per-user database access policies and test cross-account isolation. |
| Delivery | Static HTTPS hosting with a CDN, separate staging and production domains | A URL is sufficient. Cache the shell and current pack after first load. Pin active attempts to a content version. |

**What the review found.** The [status notes](../../TheGame/docs/status.md), [Dart core](../../TheGame/packages/puzzle_core/lib/puzzle_core.dart) and [candidate builder](../../TheGame/tools/level_generator/lib/src/candidate_generator.dart) show real progress beyond the initial design. The core includes validation, deductions, uniqueness checking and grading. Placement, region growth and uniqueness filtering exist separately. The [export pipeline](../../TheGame/tools/level_generator/lib/src/level_generation_pipeline.dart) still explicitly rejects nonzero counts. There is no playable app or verified launch pack. Use the existing tests and 17 deduction scenarios as specifications. Do not assume difficulty thresholds are calibrated.

**Phase 0A complete.** The [three opening puzzles and verification report](phase-0a/README.md) are ready for playtesting. The default three-cell minimum prevents a first Giveaway. Lowering the minimum alone yielded no unique boards in 5,000 attempts. An experimental growth method yielded 317 distinct verified Easy boards with one single-cell region each. Adopt this growth method for Easy. Require exactly one single-cell region and seven connected regions of 3–15 cells. Keep other bands unchanged and verify each generated puzzle with the solver and grader.

**Keep the first build small.** Build only the browser move rules for the first playtest. After the playtest, port the full [eight-stage pipeline](../../TheGame/docs/level-generation.md) to TypeScript and compare outcomes with Dart on identical inputs before retiring the reference. If the temporary harness yields too few boards, measure rejection rates by stage before changing any constraints.

**Trust boundary.** A local solution can be inspected by a determined player. Accept this for private solo scores. Keep payment entitlements server-side if selling access. Revisit score verification before offering competitive rewards.

## Accounts and launch dependencies

**Check Apple eligibility first.** [Apple’s web authentication requirements](https://developer.apple.com/documentation/signinwithapple/configuring-your-environment-for-sign-in-with-apple?changes=_5) specify an existing App Store app using Sign in with Apple. Verify the developer account has an eligible related app. [Apple’s setup guide](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web/) covers linking a Services ID to a primary App ID, domains and return URLs. If eligibility is unclear, confirm it with Apple before promising a release date. Keep guest and Google development moving. Both providers remain release requirements unless the owner changes scope. Players should never have to install an app.

1. Prove [Google OAuth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) and [Apple OAuth](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple) on the staging domain. Register callbacks, restrict redirects and keep signing credentials off the client. Assign an owner for Apple client-secret renewal before the six-month expiry.
2. Save each move locally before any redirect. On first login show what guest progress will be imported. Use a stable account ID. Never infer account ownership from matching emails. Test Apple’s Hide My Email and canceled login.
3. Merge completed levels by best score per stable level ID. Compute totals from those results while coins remain unspent. Retry sync safely without double credit. If two active attempts differ, offer both with level and last-played time. Never combine their moves or lives.
4. Show **Saved on this device**, **Sync pending** or **Synced** honestly. Keep signed-in saves isolated on logout, support account deletion and explain that clearing browser data can erase unsynced guest progress.
5. Keep the original pay-once, ad-free intent. Proposed model is a free opening voyage and a single full-game unlock tied to the account. Decide demo length, price, checkout and purchase restoration before building billing. No paid hints or coin sales.

## Phase 1 guest build

Run the [browser project](../README.md) to play the three maps. The prototype draws the board over responsive beach illustrations. Character animation and the title sequence remain future polish. The game records each guest action synchronously so an immediate reload retains the latest move. No login or server is required for saving.

## Production sequence

| Phase | Deliverable | Exit test |
|---|---|---|
| 0 • Remove launch risks | Apple eligibility result, staging login experiments, three verified tutorial candidates and a phone-size art study | Document provider blockers. Verify each board’s solution, trace and first teaching move. |
| 1 • Make three maps delightful | Guest play from link to chest, one beach scene, Skully and Clack, sound, local resume, accessible controls and three payoffs | Five new players try it on phones. Aim for four to solve the first board unaided and three to start the next voluntarily. Ask what made them laugh and what felt unfair. |
| 2 • Save the voyage | Google and Apple sign-in, cloud saves, offline retry and conflict handling | Start on a phone, sign in, continue on desktop, disconnect, reconnect and replay. Verify no lost progress, duplicated coins or leaked saves. |
| 3 • Prove the content | Full generator, Easy/Medium/Hard trace fixtures, Master checks and a 25-board playtest | Compare against Dart, reject duplicates under symmetry, reproduce packs by seed, measure difficulty and tune ordering from observed stalls. |
| 4 • Ship | 500 verified levels, polished scenery and joke rotations, production auth, purchase restoration if paid, privacy and support pages | Verify 200 Easy, 175 Medium, 100 Hard and 25 Master. Test iPhone Safari, Android Chrome and desktop Safari, Chrome, Firefox and Edge. Both sign-ins must work in production. |

Automate rule and save tests alongside each behavior change. Use browser tests for gestures, keyboard, refresh, login cancellation, stale tabs and network loss. Check real devices for 60 fps during mark sweeps, legibility in both themes and responsive input on slow connections. Playtest the first three boards before commissioning the full art set.

**First milestone worth showing someone:** send a friend a link. Watch them discover the rules, find the sock and tap Next without being asked.

## Phase 0 • Concept art and viewport requirements

The Biscuit Beach layouts show the approved characters on phone and desktop. Use sky blue, turquoise water, leafy greens and natural golden sand. Keep whites crisp and purple limited to small accents. Use smooth rounded controls and a thin teal frame without driftwood textures. The original project references above point to the sibling TheGame directory. The concepts below live in this project.

### Official character design for Skully and Clack

![Skully proudly holds up a sock while Clack prepares his stamp](concept-art/skully-and-clack-googly-eyes.png)

Skully’s rounded sockets frame mismatched white eyes. In the front view, the eye on the viewer’s left is larger. Soft arched brows give him a curious, friendly expression that plays against Clack’s deadpan stare. Keep the gold tooth, loose jaw, dotted bandanna, translucent visor and oversized stamp readable even when the characters shrink. Save the sock reveal and open chest for the reward moment. During play, use quieter poses and a closed chest with a latch for each token.

### Phone browser

[View the portrait concept at full size](concept-art/phone-googly-eyes.png)

<img src="concept-art/phone-googly-eyes.png" width="360" alt="Portrait Biscuit Beach gameplay with characters above the grid and thumb controls below">

### Desktop browser

![Wide Biscuit Beach gameplay with the cast on either side](concept-art/desktop-googly-eyes.png)

### Acceptance checks for the playable build

- Support ordinary resizable PC browser windows without requiring full screen. Test at 1280×720, 1366×768 and 1920×1080 CSS pixels, plus a half-width window. Test portrait phones at 360×640 and 390×844 with browser controls visible.
- Fit the board to available width and height. Shrink scenery and collapse character staging before sacrificing controls. Keep all 64 cells and four actions visible at default zoom. At enlarged zoom allow scrolling to preserve accessibility.
- Keep pointer, touch and keyboard controls available across layouts. Show focus and active mode without relying on color. Never hide actions behind hover.
- These are separate illustrations of the same setting. Their region shapes differ and neither is a verified puzzle. Render the live grid from verified data. Resizing, rotating or resuming a synced game must preserve the level, regions, marks, tokens and remaining lives.
- Phase 0B and all authentication work are deferred. Phase 1 supports guest play on the three verified boards. A five-player phone playtest is still pending.
