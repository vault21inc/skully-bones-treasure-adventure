# Skully Bones Treasure Adventure

Browser edition • Official implementation plan • December 15, 2026

**Skelly is an apprentice undead pirate. She wants to earn her captain’s hat. Clack wants his desk job back.**

Skully Bones is one of several guilds of undead pirates hunting buried treasure. Skelly belongs to Skully Bones. It assigns Clack, a Certified Pirate Accountant, to supervise her and certify every find. The Guild counts recovered chests. Clack calculates their value. They can both be right about a damp sock.

## Phase 1D • Bootcamp Beach and the Guild

### Browser implementation

Play opens Bootcamp Beach for new guests. The Guild book and How to Play let returning players revisit it without clearing a saved attempt. The disposable 4×4 practice boards are the only exceptions to the 8×8 campaign format. Training starts over on reload. Completing the tour records graduation locally when the player leaves the certificate. A sweep advances every 3.2 seconds or on demand. Reduced motion makes it entirely player-paced. Tap an automatic skull for the source coin and reason. The optional long-press or right-click exercise shows a removable X becoming a locked skull.

The field book and promotion panel use portraits from the official rank sheet. The current menu and reaction sprites add a brass pin and a short cape as separate layers. Chest illustrations remain fixed. The two higher uniforms appear in the book until enough maps exist to earn them. Future art work includes full costume-specific reaction sheets and rank-specific reveals.

### Delivery and checks

1. Isolate training from campaign saves and awards. Share the placement rules. Verify both practice layouts for uniqueness and a solve using only single remaining squares.
2. Build the welcome, illustrated rules, replayable sweep, independent exam and graduation. Remove campaign spoilers.
3. Derive uniforms and tools from the best results. Test onboarding, skip, resume, promotions, replay, keyboard and reduced motion at phone and desktop sizes.

### The first minute

1. **Report for training.** First-time guests choose **Start training** or **Skip tour** on the [welcome screen](concept-art/bootcamp-welcome-v2.png). Clack unfolds his assignment. Under “Field duty” someone has checked “Volunteered.” He furiously crosses it out. Returning guests can continue their saved map or replay training from How to Play.
2. **Make one deduction.** Show [Clack’s rule cards](concept-art/bootcamp-rules.png), then the [practice map](concept-art/bootcamp-practice.png). Every island must contain one coin. Ask players to find a one-square island and explain why it guarantees a coin. After the first sweep, teach them to look for one remaining opening in any row, column or island. Never point to a campaign square. Let the player tap or click the square to dig. Replay the [skull sweep](concept-art/bootcamp-elimination.png) on demand. Explain each automatic mark from the visible board.
3. **Make one decision alone.** Ask which island now has only one spot left. Leave the choice to the player. Teach removable X marks and give unlimited retries. Finish with an independent practice solve and the [graduation stamp](concept-art/bootcamp-graduation.png). Skipping and graduating both lead to Biscuit Beach as an apprentice. Training never reveals a campaign move or awards campaign credit.
4. **Set up the payoff.** Eight successful digs release eight latches. Skelly braces for a mountain of gold. The chest contains a single damp sock. Clack pinches his nose and presents the receipt stamped **WORTHLESS**.
5. **Make returning easy.** Show score, coins, the Guild verdict and **Next map**. Add **Save across devices** with Phase 2. Never interrupt a solve with an account prompt.

The first minute should get players through their first independent deduction. The chest can wait until they finish. Teach removable ink marks and Confinement when the player encounters a board that needs them.

## Make the game funny even with the sound off

Borrow the broad appeal of early hand-painted cartoon games like *Plants vs. Zombies* through exaggerated silhouettes, warm textures, absurd expressions and precise comic timing. Give this game its own cast, shapes, lettering, music and jokes.

| Character | Silhouette and behavior | Running joke |
|---|---|---|
| Skelly, apprentice | Enormous red kerchief, tiny hinged jaw, mismatched eyes and raised brows | Claims every mistake was a survey. Her jaw occasionally misses the rest of her face. |
| Clack, Certified Pirate Accountant (CPA) | Square crab, oversized green visor, rubber stamp bigger than his body | Worries about taxes, missing receipts and Skelly’s spending. Never speaks. |
| The chest | Barrel belly, brass underbite, eight visible latches | Sneezes out loot, then tries to swallow the receipt. |

### Clack’s job

Clack works for the Guild. His assignment lasts until Skelly earns her captain’s hat. He never speaks. Use expressions, stamps and paperwork for his side of the story. His frustration is with the paperwork, never the player.

On the first beach, Clack stamps the sock **WORTHLESS**, then reluctantly stamps the recovery **VERIFIED**. By the third chest, he straightens Skelly’s framed portrait before stamping it **PERSONAL EXPENSE**. At her final promotion, the Guild offers him a transfer back to his desk. He quietly folds the form into a little ship and climbs aboard hers.

### Official Guild uniforms and progression

![Skelly in the five official uniforms from Apprentice through Captain](concept-art/skelly-guild-ranks.png)

The approved lineup governs every rank, including the Captain’s red plume and embroidered coat. Keep all five visible in the field book. The three-map prototype can award Beachcomber and Treasure Scout. First Mate and Captain require future maps.

Give each distinct campaign map one space in Clack’s ledger. Its first successful clear earns one seal, regardless of lives left or appraisal. Derive rank from completed map IDs so replays and merged saves cannot duplicate seals. Keep existing star and coin scoring separate. Show the next milestone beside Next map without delaying play.

Skelly starts Bootcamp Beach and her first campaign map in the [ragged apprentice outfit](concept-art/bootcamp-welcome-v2.png), including the corrected gold tooth. Completing or skipping training leaves her outfit unchanged. Each promotion adds to the previous look. Keep her dotted kerchief, gold tooth and mismatched eyes recognizable at every rank.

| Verified chests | Rank | Outfit upgrade | Prize or tool |
|---|---|---|---|
| 0 | Apprentice | Ragged short blue coat, frayed sash and worn boots. No cape or raised collar. | Guild field book and a blank collection page |
| 1 | Beachcomber | Pin a brass guild badge to the torn lapel. | Brass spyglass outlines the selected square’s row and column |
| 3 | Treasure Scout | Add stitched gold cuffs and a short teal shoulder cape fastened with the badge. | Surveyor’s chalk traces the selected island’s boundary |
| 10 | First Mate | Extend the cape to her boots and add the [high flared collar, teal lining and gold trim](concept-art/skelly-first-mate-cape.png). | Clack’s ledger tallies unmarked squares per island, including any mistakes in the player’s notes |
| 25 | Captain | Crown the full outfit with a gold-trimmed tricorn over the kerchief and matching epaulettes. | The right to name her ship |

Show the new outfit when Clack certifies the promotion. Use the highest earned rank on return and replay. Keep the First Mate illustration as a costume reference only. The welcome screen introduces the apprentice.

Use the first two promotions with the three playable maps. Playtest the later thresholds as the campaign grows. Tools only reorganize visible information. They never consult the solution, flag a correct move or spend coins. Keep basic rules, accessible board cues and explanations of automatic marks available from the start.

### Phase 1C • Official Skelly animations

Use the [expression sheet](concept-art/phase-1c-skully-faces.png) for Skelly’s face. Her resting expression is a kind, closed grin. Let his eyes and eyebrows tell the story. Save the wide jaw drop for surprise.

Each row has five poses. Skelly and Clack use independent loops and holds. Skelly reacts immediately to a dig. Clack follows 0.55–0.85 seconds later. A new dig replaces any pending reaction. On defeat, Skelly starts reading 0.35 seconds after Clack presents the invoice. The results panel shows both characters side by side so their jokes stay visible without delaying Retry or Next map.

| Event | Official storyboard | Action | Duration |
|---|---|---|---|
| Idle | [Map](concept-art/phase-1c-skully-map.png) | Study the map, turn it upside down and nod confidently. | 10.7 s loop |
| Correct dig | [Coin](concept-art/phase-1c-skully-map.png) | Toss the coin, bite it and wink. | 3.5 s |
| Incorrect dig | [Boot](concept-art/phase-1c-skully-boot.png) | Spot the hermit crab, drop her jaw, push it back up and hide the boot. | 3.5 s |
| One heart left | [Heart](concept-art/phase-1c-skully-boot.png) | Tiptoe after the last heart, hug it and peek. | 8.6 s loop |
| Game over | [Invoice](concept-art/phase-1c-skully-gold.png) | Unfold the bill, slump and rally with a tiny shovel. | 3.9 s |
| Perfect clear | [Gold tooth](concept-art/phase-1c-skully-gold.png) | Straighten the bandanna, polish the gold tooth and bow. | 3.8 s |

### Phase 1C • Official accountant animations

Read each storyboard row from left to right. Each sequence now has five illustrated poses, including two intermediate drawings between the three storyboard beats. Dig reactions last 3.2 seconds and hold the final receipt or ledger for at least 1.2 seconds. A new dig interrupts immediately. The ledger and adding machine loop every nine and seven seconds respectively. The invoice unfolds over 3.6 seconds and the tax gag plays for 4.2 seconds, including its fade. Clack stays silent. Paperwork escalates with the stakes.

| Event | Storyboard | Action |
|---|---|---|
| Idle | [Ledger](concept-art/phase-1c-clack-ledger.png) | A page hits Clack in the face. He peers over the book suspiciously. |
| Correct dig | [Approval](concept-art/phase-1c-clack-ledger.png) | Wind up, slam the stamp and present **APPROVED**. |
| Incorrect dig | [Expenses](concept-art/phase-1c-clack-expenses.png) | A boot lands. Clack pencils it into the ledger and shows the expense. |
| One heart left | [Adding machine](concept-art/phase-1c-clack-expenses.png) | He hammers the keys until the receipt wraps around him. |
| Game over | [Invoice](concept-art/phase-1c-clack-audit.png) | Unroll an enormous bill stamped **DUE** and offer a tiny shovel. |
| Perfect clear | [Tax bill](concept-art/phase-1c-clack-audit.png) | He hugs the gold until a tax bill breaks his heart. |

The final dig goes directly to results. Show the tax gag only for a fresh zero-mistake clear, before the map’s treasure reveal. Taxes are a visual joke and never affect rewards. Keep navigation available immediately. Reduced motion and returning to completed maps skip the animated introduction.

**Art direction.** Use the [approved character sheet](concept-art/skully-and-clack-googly-eyes.png) for all illustrations and animation. The [day](../../TheGame/assets/example%20board1.jpg) and [night](../../TheGame/assets/example%20board2.jpg) boards suggest a lovely change of scenery. Move dense foliage, waves and ruins to the margins. Inside each region use a flat wash, a faint repeated pattern and a heavy ink edge. Keep grid lines crisp. Redraw production layers with real transparency and confirm rights before shipping any reference art.

**Stage the comedy around the board.** On phones, put Skelly, the chest and three life icons in a narrow strip above the square map. Keep Undo, Tools and Restart below it. On desktop, move the performers to the sides and cap the board size. Nothing wanders over an unsolved cell. At 360 CSS pixels wide, aim for a 336-pixel board with 42-pixel cells. Keep browser zoom available.

| Moment | Sight and sound | Pacing |
|---|---|---|
| Mark | Ink scratches into a crooked X | Immediate. Vary the pencil sound slightly. |
| Correct dig | Token springs up, seals stamp down, a latch pings | Unlock input immediately. Let eight pings form a shanty. |
| Wrong dig | A boot sprouts, Skelly drops her jaw, one life cracks | Keep the board legible. Never ridicule the player. |
| Last life lost | Clack hands Skelly a tiny shovel and a very large invoice | One tap to retry. No waiting. |
| Perfect clear | Skelly celebrates. Clack delivers the map’s verdict. | Skippable. Next map is already active. |

Start with three reward jokes and a rare alternate ending. Save the last few joke IDs to avoid immediate repeats. Replays can skip directly to results. For the full campaign, build recurring jokes in short sequences across linear scenery changes such as Biscuit Beach, the Mangrove of Misplaced Things and the Office of Sunken Affairs. Reserve new illustrated finds for milestones. Ordinary clears use quick variations of the latch and loot routine. No need for 500 cutscenes.

## Puzzle contract

Keep the [original rules and scoring](../../TheGame/README.md) except for the proposed browser controls and account changes below.

- Each 8×8 map has eight connected regions. Place eight tokens, one per row, column and region. Touching, including corner contact, is forbidden. Long diagonals are legal. Preserve the valid placement fixture `[0, 2, 4, 6, 1, 3, 5, 7]` with compatible regions.
- Tap or left-click an empty square to dig. Hold for 480 ms or right-click to toggle a removable charcoal X for free. Clear this note before digging. A missed dig leaves a red circled X until the attempt ends. Ignore repeated digs on it, including after reload. Automatic skulls remain distinct. Tool inspection never spends hearts. Done resumes digging.
- Arrow keys move focus, X marks, Enter digs and Ctrl/Cmd+Z undoes. Announce coordinates, region, mark state and results to screen readers. Offer reduced motion, mute, high contrast and visible focus. Give every sound a visual counterpart.
- Check digs against the unique solution immediately, including visually plausible wrong guesses. Each new miss costs one heart and counts as one mistake. At zero hearts the attempt ends. Locked squares, inspection and pencil marks cost nothing. Undo affects only player marks and cannot overwrite later automatic marks. Restart clears the board and restores all lives.
- Advance linearly. Score completed maps by total mistakes in this attempt, including mistakes before a refill. Zero earns three stars and 100 coins. One or two earn two stars and 60 coins. Three or more earn one star and 30 coins. Failed runs earn nothing. The replay rule awards only improvements to each level’s best result, so a replay from one to three stars adds two stars and 70 coins. Defer spending.
- Require exactly one solution and a complete deduction trace without guessing. Search is permitted only to verify uniqueness. Use Giveaway Cell, Confinement, Touch-All Elimination and Contradiction / Blocking for player explanations. Higher-Order Confinement stays internal to Master grading. No additional families.

### Hearts and Clack’s health benefits

| Difficulty | Starting and maximum hearts | Recovery on each successful dig |
|---|---|---|
| Easy | 3 | Restore all missing hearts |
| Medium | 3 | Restore one heart up to the maximum |
| Hard | 3 | None |
| Master | 2 | None |

Apply recovery immediately, including the final coin. Keep all mistakes and red marks until restart. Save each move before playing effects. The three Biscuit Beach maps are Easy. Bootcamp Beach has unlimited attempts and no score.

On Easy and Medium maps, little hearts fly toward the meter and Clack stamps **HEALTH BENEFITS APPROVED** with his existing approval gesture. A find at full health sends a celebratory heart without adding lives. Show the stamp in the results on the final dig. Reduced motion skips the flight and shows the stamp immediately. Resuming a save never repeats a payout or stamp.

Preserve prior best scores. For older attempts without a mistake count, use the larger of the saved miss count and the number of hearts lost under the original three-heart rules.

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

Run the [browser project](../README.md) to play the three maps. The prototype draws the board over responsive beach illustrations. Phase 1A separates the cast into two transparent six-pose sprite sheets. In Phase 1C, Skelly studies her map while Clack checks the ledger. A find triggers a jump and a stamp. A miss gets a dropped jaw and a new ledger entry. The crew stays worried at one life, celebrates with the map’s treasure on victory and presents an invoice on defeat. Reduced motion keeps static reactions and disables idle animation. The game records each guest action synchronously so an immediate reload retains the latest move. No login or server is required for saving.

## Production sequence

| Phase | Deliverable | Exit test |
|---|---|---|
| 0 • Remove launch risks | Apple eligibility result, staging login experiments, three verified tutorial candidates and a phone-size art study | Document provider blockers. Verify each board’s solution, trace and first teaching move. |
| 1 • Make three maps delightful | Guest play from link to chest, one beach scene, Skelly and Clack, sound, local resume, accessible controls and three payoffs | Five new players try it on phones. Aim for four to solve the first board unaided and three to start the next voluntarily. Ask what made them laugh and what felt unfair. |
| 2 • Save the voyage | Google and Apple sign-in, cloud saves, offline retry and conflict handling | Start on a phone, sign in, continue on desktop, disconnect, reconnect and replay. Verify no lost progress, duplicated coins or leaked saves. |
| 3 • Prove the content | Full generator, Easy/Medium/Hard trace fixtures, Master checks and a 25-board playtest | Compare against Dart, reject duplicates under symmetry, reproduce packs by seed, measure difficulty and tune ordering from observed stalls. |
| 4 • Ship | 500 verified levels, polished scenery and joke rotations, production auth, purchase restoration if paid, privacy and support pages | Verify 200 Easy, 175 Medium, 100 Hard and 25 Master. Test iPhone Safari, Android Chrome and desktop Safari, Chrome, Firefox and Edge. Both sign-ins must work in production. |

Automate rule and save tests alongside each behavior change. Use browser tests for gestures, keyboard, refresh, login cancellation, stale tabs and network loss. Check real devices for 60 fps during mark sweeps, legibility in both themes and responsive input on slow connections. Playtest the first three boards before commissioning the full art set.

**First milestone worth showing someone:** send a friend a link. Watch them discover the rules, find the sock and tap Next without being asked.

## Phase 0 • Concept art and viewport requirements

The Biscuit Beach layouts show the approved characters on phone and desktop. Use sky blue, turquoise water, leafy greens and natural golden sand. Keep whites crisp and purple limited to small accents. Use smooth rounded controls and a thin teal frame without driftwood textures. The original project references above point to the sibling TheGame directory. The concepts below live in this project.

### Official logo and title screens

Use the [official logo](concept-art/official-logo.png) at its original proportions. Stack chunky ivory bone letters with fine gold edging and navy outlines above a teal ribbon. The two-toothed skull replaces the O in BONES. Its uneven sockets stay empty at rest. The [approved desktop title](concept-art/title-bones-skull.png) is the design reference.

| Screen | Phone | Desktop |
|---|---|---|
| Title | [Play](concept-art/title-phone-bones.png) | [Play](concept-art/title-bones-skull.png) |
| Main menu | [Portrait](concept-art/menu-phone-bones.png) | [Landscape](concept-art/menu-desktop-bones.png) |

Earlier gold lettering and jointed-bone studies are archived alternatives. The browser title and menu use the official logo with separate layers for the crew, chest and lagoon. Reduced motion shows the assembled title immediately.


### Phase 1B • Official treasure chest

The [approved chest](concept-art/phase-1b-chest.png) has a cobalt dome, brass bands and four locks on either side of Clack’s seal. Follow the [unlock sequence](concept-art/phase-1b-unlock.png). Each find flips one keyhole to a teal check from left to right. Light escapes after four finds. At seven the chest rattles. At eight the lid springs open. Skelly loves every find. Clack records his assessment on a receipt.

| Map | Official reveal | Clack’s reaction | Stamp |
|---|---|---|---|
| 01 | [Dripping sock](concept-art/accountant-sock.png) | Pinches his nose, eyes squeezed shut | **WORTHLESS** |
| 02 | [Golden toilet plunger](concept-art/accountant-plunger.png) | Gives Skelly a long sideways look | **NOT DEDUCTIBLE** |
| 03 | [Framed portrait of Skelly](concept-art/accountant-portrait.png) | Covers his eyes with one claw | **PERSONAL EXPENSE** |

Keep both characters in full view, including Skelly’s boots. Repeat the verdict in readable text. Clack’s assessments never reduce earned coins or stars.

Use the current attempt’s token count for progress. Keep the chest clear of the board and make results available immediately. Skip the opening on resume and with reduced motion.

### Official character design for Skelly and Clack

![Skelly proudly holds up a sock while Clack prepares his stamp](concept-art/skully-and-clack-googly-eyes.png)

Skelly’s rounded sockets frame mismatched white eyes. In the front view, the eye on the viewer’s left is larger. Soft arched brows give her a curious, friendly expression that plays against Clack’s deadpan stare. Fit one gold tooth flush between her ivory teeth, entirely inside the smile. Keep the loose jaw, dotted bandanna, translucent visor and oversized stamp readable even when the characters shrink. Save the sock reveal and open chest for the reward moment. During play, use quieter poses and a closed chest with a latch for each token.

### Phone browser

[View the portrait concept at full size](concept-art/phone-googly-eyes.png)

<img src="concept-art/phone-googly-eyes.png" width="360" alt="Portrait Biscuit Beach gameplay with characters above the grid and thumb controls below">

### Desktop browser

![Wide Biscuit Beach gameplay with the cast on either side](concept-art/desktop-googly-eyes.png)

### Acceptance checks for the playable build

- Support ordinary resizable PC browser windows without requiring full screen. Test at 1280×720, 1366×768 and 1920×1080 CSS pixels, plus a half-width window. Test portrait phones at 360×640 and 390×844 with browser controls visible.
- Fit the board to available width and height. Shrink scenery and collapse character staging before sacrificing controls. Keep all 64 cells and four actions visible at default zoom. At enlarged zoom allow scrolling to preserve accessibility.
- Keep pointer, touch and keyboard controls available across layouts. Show focus and active mode without relying on color. Never hide actions behind hover.
- These are separate illustrations of the same setting. Their region shapes differ and neither is a verified puzzle. Render the live grid from verified data. Resizing, rotating or resuming a synced game must preserve the level, regions, marks, tokens, mistakes and remaining lives.
- Phase 0B and all authentication work are deferred. Phase 1 supports guest play on the three verified boards. A five-player phone playtest is still pending.
