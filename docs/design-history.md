# Browser design history

**Archived December 17, 2026.** See the [active implementation plan](implementation-plan.md) for current scope, progress and next steps. The original plan follows in full, including the uncommitted Maps 41–45 updates. Dates, status labels, older map counts and proposed difficulty targets describe their original context.

**Reading guide**

- [Initial art and device requirements](#phase-0--concept-art-and-viewport-requirements) · [Gameplay rules](#puzzle-contract) · [Bootcamp and Guild](#phase-1d--bootcamp-beach-and-the-guild)
- [Difficulty experiments](#phase-1h--sustained-difficulty) · [Focus Mode and validation](#phase-1k--validate-the-game) · [Treasure and ship design](#phase-1l--treasure-and-progression)
- [First ocean proposals](#phase-1m--the-first-100-maps) · [Generator and lighting](#phase-2--prove-the-content) · [Account design](#phase-4--accounts-and-launch-dependencies) · [Original production sequence](#production-sequence)

---

# Skully Bones Treasure Adventure

Browser edition • Official implementation plan • December 17, 2026

**Skelly is an apprentice undead pirate. She wants to earn her captain’s hat. Clack wants his desk job back.**

Skully Bones is one of several guilds of undead pirates hunting buried treasure. Skelly belongs to Skully Bones. It assigns Clack, a Certified Pirate Accountant, to supervise her and certify every find. The Guild counts recovered chests. Clack calculates their value. They can both be right about a damp sock.

## Phase 2 • Prove the content

**In progress · December 17, 2026.** [Reference replay](phase-2.md) passed for the current 25 maps. The Python and C++ searches and Dart exporters reproduced every level, proof and selection report. Browser checks independently verified uniqueness and matched the imported campaign to the fixtures.

**TypeScript replay passed.** All 25 levels, published traces and grading reports match the reference. All 200 orientations solve with stable bands. The [generator guide](phase-2.md#typescript-generator) records rejection counts and the repeatable checks. [Maps 26–45](phase-2.md#the-misplaced-mail) are playable. The first mail set repairs the sloop’s mailbox. Parcel Patrol adds a parcel crane and a Winged seal. The Night Shift adds a mail beacon and a Sunburst badge. Last Call adds the dusk bell and Twilight pennant. Review where players pause in the final five placements on Maps 41–45. Physical playtest calibration remains open. The [first-ocean design](#phase-1m--the-first-100-maps) sets the target for the next 75 maps.

### Buccaneer Isles lighting • The Misplaced Mail

Maps 26–30 use a dedicated afternoon postal harbor. Maps 31–35 blend in the late-afternoon skyline and pier in steps of 20% per map. Maps 36–40 blend from late afternoon to golden hour in five equal steps. The schooner’s sails take on an amber tint as gold reflections spread across the water. Maps 41–45 blend from gold to coral reflections, violet clouds and glowing windows in five steps. The lighthouse post office, winged-envelope sails and dock mailbox anchor the scene. Portrait screens frame the board with a separate pier below and a compact skyline above. The schooner rocks, mail swings on a line, lights flicker and a gull occasionally carries off a letter. These effects share the 12 fps scenery clock, pause with dialogs and inactivity, and stop for reduced motion. Focus Mode hides the scene.

Keep the same harbor throughout the voyage. Change the light gradually by map number so replays return to the same time of day. Use these five-map groups as visual targets and blend the lighting in small steps between them.

| Maps | Light | Harbor changes | Status |
| --- | --- | --- | --- |
| 26–30 | Afternoon | Blue sky, peach clouds, sunlit timber and turquoise water | Playable |
| 31–35 | Late afternoon | Warmer highlights and longer shadows across the pier | Playable |
| 36–40 | Golden hour | Amber sails and gold reflections around the schooner | Playable |
| 41–45 | Sunset | Coral horizon, violet clouds and lit post office windows | Playable |
| 46–50 | Evening | Deep blue water, warm lantern reflections and a bright lighthouse guiding the Mail Schooner home | Planned |

Keep color changes behind the characters, puzzle and controls. Check both orientations, reduced motion and board contrast at each milestone. Keep ambient movement subtle through the finale.

## Phase 1M • The first 100 maps

**Design review before Phase 2.** The playable build now ends at 45. Map 25 retains its ending, ship name, receipts and scores. The next production target is **75 additional maps** in the Buccaneer Isles. Use these four voyages to decide whether players enjoy coming back, saving for a favorite fitting and comparing records. All new names, prices and XP values below are playtest proposals.

| [My Fleet](concept-art/phase-1m-fleet.webp) | [Home Island](concept-art/phase-1m-island.webp) | [Guild Ledger](concept-art/phase-1m-ledger.webp) |
| --- | --- | --- |
| ![Select the original sloop in the harbor](concept-art/phase-1m-fleet.webp) | ![Clack presents the island tax bill](concept-art/phase-1m-island.webp) | ![Private crew standings by lifetime coins](concept-art/phase-1m-ledger.webp) |

[Screen flows, artwork references and production prompts](concept-art/phase-1m.md). These are concept screens. The Ledger shows a future connected family example.

### Four voyages, one growing fleet

| Campaign maps | Voyage | Easy / Medium / Hard / Master | Final promotion and permanent reward |
| --- | --- | --- | --- |
| 01–25 | Skelly earns her hat | 3 / 3 / 11 / 8 existing | Captain · Name the Captain’s Sloop. Clack stays. |
| 26–50 | The Misplaced Mail | 0 / 5 / 12 / 8 | Senior Captain · Recover the Mail Schooner and open the captain’s quarters. |
| 51–75 | The Great Biscuit Run | 0 / 2 / 11 / 12 | Commodore · Rescue the Biscuit Clipper and open My Fleet. |
| 76–100 | The Last Coconut | 0 / 0 / 10 / 15 | Rear Admiral · Launch the Pirate Brigantine and claim Home Island. |

Treat 100 as a complete adventure. At 26, Clack opens a sack of mail addressed to captains. Every envelope contains a bill. Carry mastery across voyage boundaries. Reserve Easy for the opening three maps. Map 26 opens at Hard. Alternate demanding stretches with deliberate recovery maps, using lower-intensity Hard boards for recovery after Map 75. Within each band, raise the challenge through more sustained chains and late decisions. Check actual stalls on phones before increasing grid size or considering new mechanics. Give each voyage a distinctive final deduction. Test whether players can reach Map 26 through the existing Master stretch. If they stall, review ordering before generating the rest. Keep saved map identities intact.

- **Each clear** reveals a fixed find and its use. Every fifth clear pays off a running joke with a visible repair, room detail or completed set. Reserve full scenes for milestones. Budget 15 more sets of five with a free reward per set. Reuse artwork across related finds where it reads clearly.
- **Every 25 clears** ends a story and grants a ship. At 50, switch between the two ships from My Ship. At 75, expand that picker into My Fleet. Select any owned flagship, rename it and remember its loadout. Keep the original sock in the sloop’s porthole and Clack’s paper boat over his desk. Later finds improve the voyage’s vessel even when another flagship is displayed.
- **At 100**, award a sandbar, a palm, a broken chair and a bill for one coconut. The final collectible settles the bill automatically. Naming the island is optional. Show the fleet at anchor and let players place a free souvenir. Reserve construction, pets and visits for later review. No waiting or upkeep.
- **During play**, keep all of this off the board. Adventure and Focus award identical progress. Show one upcoming milestone on results, keep Next map primary and allow every ceremony to be skipped or revisited.

### Difficulty after Captain

Maps 26–30 run Hard, Hard, Master, Medium, Master. Use 10×10 boards through 29 and a 12×12 finale. The Medium recovery still calls for eliminations beyond the opening. All five version 6 boards require eliminations with five, four and three tokens remaining in every orientation of the reference solve. Keep this finish as the selection target for future Hard and Master maps. Favor sustained reasoning over a difficult opening followed by a long automatic finish. Keep the existing five deduction families, unique solution, no-guess proof and blind-play limits.

Maps 31–35 run Hard, Master, Medium, Hard, Master on 10×10 boards. Map 33 restores one heart per find. Map 34 requires two eliminations before placement eight. All five meet the same finish standard across all eight orientations. Compare the long opening on Map 32 with the more varied pacing on Map 35.

Maps 36–40 run Hard, Master, Medium, Hard, Master on 10×10 boards. Check the recovery on Map 38 and compare how long players spend on the last five tokens of Maps 37 and 40. In all eight orientations, Map 40 requires three eliminations with five tokens left and at least one each with four and three left.

Maps 41–45 run Hard, Hard, Medium, Hard, Master on 10×10 boards. Compare Map 41’s long opening with Map 42’s sustained middle. Map 43 restores a heart per find. Maps 44 and 45 each require two eliminations with five tokens remaining in their published proofs. Map 45 keeps that requirement in every orientation.

That leaves one Medium, three Hard and one Master board for Maps 46–50. Track the last deduction, hints, mistakes and stalls during playtests alongside the pacing score.

### Three numbers players can explain

1. **Guild rank** follows distinct clears. Keep the five ranks through Captain and add the three promotions above. Ship access, tools and ranks never cost coins.
2. **Player level** rewards skill between promotions. Trial XP per map equals 10 / 15 / 20 / 25 by difficulty, plus 0 / 5 / 10 for one / two / three stars, plus 5 for an Unassisted seal. Use the best stars and the permanent seal independently, even across different attempts. Failed attempts and practice earn zero. Start at Level 1 and advance every 160 XP. Recompute from records, crediting previous saves. The proposed mix yields at most 3,635 XP, or Level 23. Compare level pacing at 25, 50, 75 and 100 before fixing thresholds.
3. **Coins** retain the 30 / 60 / 100 best-score payouts. Display lifetime earnings on records and spendable coins at the dock. A two-star Hard clear earns 60 coins and 25 XP with help. A perfect solo replay adds 40 coins and 10 XP. Repeating that result adds nothing.

### First-ocean budget

The proposed 3 Easy, 10 Medium, 44 Hard and 43 Master maps yield 5,610 coins at minimum successful scores under current heart rules, 6,000 at two stars throughout and 10,000 at perfect scores. Recheck these figures when the pack is selected.

Keep the original twelve cosmetics at 2,400 total. Trial three more collections of 2,200 each, released as voyages begin. Each could offer a 100-coin flag, 300-coin finish, 400-coin sail, 500-coin figurehead and 900-coin signature item. Try a postal pelican, a biscuit wheel and a gilded duck. This gives a 9,000-coin catalogue, leaving 1,000 at perfect scores. Players can afford all three signature items even on minimum clears if they save for them.

One receipt unlocks an item across compatible ships. Show incompatible previews on a labeled sample. Keep defaults, switching and Museum rewards free. Never sell advantages or require a purchase to continue. Test whether two-star players can buy something early and still enjoy saving up. Watch for long stretches with nothing desirable to buy.

### Guild Ledger and saves

- **First 100, local** — Show the player’s rank, level, distinct clears, stars, Unassisted seals, perfect solves and lifetime coins. Award permanent badges for a first perfect voyage, ten solo Hard or Master solves and collecting all four ships. Offer a spoiler-free record card for voluntary sharing. A shared daily challenge is a later experiment.
- **Connected option, Phase 4** — Private invite-only crews, chosen nicknames and sortable standings. Default to lifetime coins, share places on ties and keep spending private. Consider weekly comparisons and island visits after testing interest. No public directory or chat. Revisit verification before offering prizes.
- **Storage** — Static puzzle packs and a versioned local guest save suffice for the first ocean. Migrate existing score and solo arrays using the original 25-map order to stable IDs. Preserve active attempts and layout versions, preferences, receipts at prices paid, free decorations and the original named sloop. Track selected ship, per-ship names and equipment, island name and placed souvenir. Derive all earned totals and unlocks. Test migration twice, storage failures, reloads, offline use and isolation of practice and playtest links. Never manufacture family scores. Live comparisons and cross-device recovery need the Phase 4 service.

### Decision points

- **1M design review** — Review the three screens at phone size, simulate the budget and agree on the first voyage after Captain. Keep the Phase 1L physical playtest and Phase 1K difficulty calibration open.
- **Phase 2** — Prove generator parity against the existing 25. Validate 26–30 first, including one visible repair. Require exactly one solution and a complete deduction trace without guessing. Check symmetry, opening variety, late deductions and observed stalls before scaling.
- **Phase 3A** — Playtest at 50, 75 and 100. Observe voluntary returns over several weeks, replay improvements, first savings goal, free ship switching, unprompted record comparisons and whether players can distinguish wallet, earnings, rank and level. Compare both modes on real phones. Record where people quit and why. Decide whether to adjust rewards, ordering or scope before commissioning Map 101.
- **Deferred horizon** — If supported by playtests, extend to 20 voyages across five oceans. After the Buccaneer Isles, explore the Frozen Frontier, Haunted Caribbean, Volcanic Passage and Lost Ocean. Reserve ranks beyond Rear Admiral, elaborate island buildings and a possible Pirate Queen finale for that decision.

## Phase 1L • Treasure and progression

**Campaign playtest build.** Does a find feel more valuable when players can see how the crew uses it? Follow the sock from Map 01 to its private porthole on Map 25. See [browser captures, illustration files and prompts](concept-art/phase-1l-runtime.md).

- **Dock and ship** — Both views share the [ship renderer](../src/ship.ts). All eight stages are playable. The selected finale is [Captain and Accountant](concept-art/ship-progression/sock-repair/25.webp), with a tricorn roof, Clack’s ledger office and a sock watching the waves beside Bert. The sail, painted skull and barrel lookout also change the drawing at 6, 11 and 21 clears. Guild ranks retain their own thresholds.
- **Collection** — [The catalogue](../src/collection.ts) assigns a fixed illustrated find to each campaign map. The Museum keeps the original discoveries. My Ship lets players select each of the 25 finds, including objects inside the cabin, and see where it belongs. Inspecting the sock magnifies the current repair. Completed sets unlock [five free decorations](concept-art/ship-progression/README.md#set-rewards) that players can equip or remove on the corresponding Museum page.
- **Results and saves** — Adventure shows illustrated scenes for Maps 01–03 and 25 and individual treasure drawings for 04–24. Focus Mode gives the same rewards in text. Older campaign scores restore ownership automatically. The guest save keeps the optional Captain’s ship name and equipped decorations. Continue and Last chest still let players carry on or revisit a result.
- **Trading Post** — [Clack’s counter](concept-art/phase-1l-runtime.md#trading-post) is open from the dock and My Ship. The dock shows available coins. Lifetime earnings stay visible in the Museum and on the map selection screen. Purchases are permanent in the local campaign save.
- **Next playtest** — Check the opening, first set reward and finale on physical phones. Verify that players notice upgrades, find the inspection controls, understand Clack’s choice and keep playing. Check whether they can explain their balance after shopping. Measure frame times and idle work on the dock, in the shop and back on the board.

**Unconfirmed playtest report (December 16, 2026).** Two players using playtest links on separate mobile devices reported that they seemed to see each other’s progress. Which progress appeared shared and whether the links played a role are unknown. A local check with separate browser profiles did not reproduce the behavior. Revisit if it recurs.

### Target story beat

Clack stamps the dripping sock **WORTHLESS**. Skelly packs it tightly between the split planks, leaving just a few wrinkled stripes visible. The dripping stops over Clack’s paperwork. He checks the dry page and stamps **REPAIRS COMPLETED · 0 COINS**. Ten maps later, the sock is still there.

### Four screen concepts

**Official Skelly.** The [character guide](concept-art/phase-1l-skelly.md) supersedes all earlier depictions of her face and proportions. Keep her exposed upper teeth, one gold incisor and small movable lower jaw visible across all ranks and expressions.

These concepts follow a First Mate with ten verified chests and 840 coins. Six perfect clears and four two-star clears fund that balance. Each image opens at full resolution. [Art direction and prompts](concept-art/phase-1l-prompts.md)

| [Dockside menu](concept-art/phase-1l-main-menu-jaw.png) | [My Ship](concept-art/phase-1l-my-ship-jaw.png) | [Treasure Museum](concept-art/phase-1l-treasure-museum.png) | [Trading Post](concept-art/phase-1l-trading-post.png) |
| --- | --- | --- | --- |
| ![Skelly and Clack on the dock, ready for Map 11](concept-art/phase-1l-main-menu-jaw.png) | ![The fishing boat with the original sock plugging its hull](concept-art/phase-1l-my-ship-jaw.png) | ![Clack’s appraisal and Skelly’s note beside the sock](concept-art/phase-1l-treasure-museum.png) | ![Clack offers a golden rubber duck figurehead for 350 coins](concept-art/phase-1l-trading-post.png) |

- **Dockside menu.** Continue goes straight to Map 11 in Crooked Cove. Keep Choose Map, Help and Settings easy to reach. Show the equipped ship behind the crew. Use the same hull, repairs and decorations here and in My Ship. Keep the shared daily puzzle out of this test.
- **My Ship.** Select a repair to see the find behind it. Show the next hull and seal requirement. The Museum handles free set decorations. Opening the shop keeps the selected repair. Back returns to it with the equipped look.
- **Treasure Museum.** The menu shortcut opens the collection in the Guild book. The example shows two of five finds in Questionable Hygiene. Each entry records its source map, rarity in words, appraisal, use and a note from Skelly. Unfound items have silhouettes. **View on ship** highlights the repair and Back returns to the same page.
- **Trading Post.** Preview the Golden Rubber Duck on the bow. Clack’s purchase order shows 840 coins available, a 350 coin price and 490 remaining. Cancel discards the preview. Confirm saves and equips the duck. A border marks the selection and only the equipped item gets a checkmark. The shop shows ownership and any shortfall in words.

### Delivery order

| Step | Work | Ready when |
| --- | --- | --- |
| 1L.1 | Use the approved Captain and Accountant silhouette and revised porthole. | Compare the Map 20 and 25 silhouettes at phone size. |
| 1L.2 | All 25 illustrated finds and five set rewards are in the build. | Each first clear grants the intended item. Replays never duplicate it. |
| 1L.3 | The Museum restores past clears and offers free set decorations. | View on ship returns to the same find. Equipped items survive a reload. |
| 1L.4 | The dock and My Ship show eight stages, repair locations and Captain naming. | Players can point out what changed and how to reach the next stage. |
| 1L.5 | Implemented the optional Trading Post with 12 cosmetics, free previews and confirmed purchases. | Spending survives reloads, double taps cannot double-charge and every item is attainable. |
| 1L.6 | Test the four story scenes, illustrated item reveals and optional naming ceremony. | The opening and finale make sense with sound off. Continuing never requires a port visit. |
| 1L.7 | Compare motivation, economy, readability and performance on real phones. | Review evidence against the Phase 1K experience before expanding content. |

**Playtest.** Start with Maps 01–03. Watch for voluntary next starts, unprompted ship visits and next-day returns. Ask what the sock did, who paid the coins and how the spyglass unlocked. After the first affordable flag, see if a player can preview it, cancel, buy and switch back without losing coins. At 17 clears, see whether players can equip the pennant without help. At 25, ask what happened to the sock and the transfer form. Check naming, reloads and a return to an earlier map. Record first attempts separately from retries, with consent. Use a campaign save for progression checks. Direct playtest links isolate puzzle attempts.

### The ship remembers each find

| Distinct clears | Ship and visible change | Guild reward |
| ---: | --- | --- |
| [0](concept-art/ship-progression/00.webp) | Shipwreck leaking through a jagged hole. | Apprentice field book |
| [1](concept-art/ship-progression/sock-repair/01.webp) | Patched wreck. Skelly wedges the sock into the split planks to keep the ledger dry. | Beachcomber and Brass spyglass |
| [3](concept-art/ship-progression/sock-repair/03.webp) | Makeshift raft with plunger rudder and Skelly’s portrait above the crate desk. | Treasure Scout and Surveyor’s chalk |
| [5](concept-art/ship-progression/sock-repair/05.webp) | Sailing raft rigged with a ruler mast and spoon oar. The polka-dot sail arrives at six. | Hull only |
| [10](concept-art/ship-progression/sock-repair/10.webp) | Fishing boat with a stitched sail, saucepan bell and firefly lantern. | First Mate and Clack’s ledger |
| [15](concept-art/ship-progression/sock-repair/15.webp) | Coastal cutter with a longer bow, twin jibs, inked skull, pink windsock and Bert. | Hull only |
| [20](concept-art/ship-progression/sock-repair/20.webp) | Small pirate ship with raised deck, dark sail, paperweight anchor and paperclip hook. | Hull only |
| [25](concept-art/ship-progression/sock-repair/25.webp) | Captain’s sloop with a biscuit wheel, Clack’s office and a private porthole for the sock. | Captain’s portrait and ship naming |

[Review all eight concepts and the 25 finds](concept-art/ship-progression/README.md). The four screen sketches above still guide navigation. Use this sequence for hulls and repairs.

**Progression.** Derive the stage from distinct campaign clears independently of the five Guild ranks. Show the next ship and remaining clears on the dock and in My Ship. The first repair changes the wreck in place. Keep the strip scrollable on phones. Check each threshold, the clear before it, reloads, returning saves, replays and both modes. No extra pay, seals, tools or promotions at 5, 15 or 20. Direct playtests and Bootcamp remain separate.

**[The sock repair](concept-art/ship-progression/sock-repair/README.md).** Keep all fabric inside the hull silhouette. Secure the plug with twine at three clears, wooden strips at five, an iron frame at ten and a round bronze collar at fifteen. At twenty, the shipwright seals the hull and fits glass over the striped knit. At twenty-five, reveal two eyes and a stitched smile behind the glass. The sock has its own view of the waves beside Bert. Keep the original chest reveal and Museum item. Show the evolving repair on the dock and in My Ship.

**Continuity.** Keep earlier finds visible or inspectable via the Museum. Show the sail as a patch on later canvas. Let Bert stay by the sock and acquire little hats. At 21, move the pickle barrel up the mast and connect both Museum entries to the lookout. At 23, link the biscuit wheel to the plunger rudder. Keep the sock and plunger readable through cosmetic changes.

**Finale.** At 24, Clack begins folding his transfer form. At 25, he finishes the paper ship, chooses to stay and puts it above his new desk. Keep the two Museum entries as snapshots of the same object. Offer ship naming and a skippable Captain ceremony. Explore a brigantine at 50 clears, galleon at 100, legendary vessel at 250 and flagship at 500 in Phase 3.

### Rewards and the first shop

- **Collectibles** come from the first clear of each campaign map, even after hints or mistakes. Rarity describes the story significance of a fixed find. No random draws, duplicates or time limits. Junk from a failed dig stays on the board and earns nothing.
- **Guild seals** count distinct clears. Ranks, tools, ship repairs and story progress cost nothing. Preserve the separate Unassisted seal and the existing heart and hint rules.
- **Stars and coins** follow the [existing rewards](../README.md#hearts-and-scoring). One, two and three stars pay 30, 60 and 100 coins. Replays pay only improvements. A better score cannot grant another collectible or seal.
- **Spending** buys permanent cosmetic choices only. Each slot starts with a free default. The [catalogue](../src/trade.ts) offers three flags at 60 each, three hull finishes at 140 each, three sails at 250 each and three figureheads at 350 each. The full catalog costs 2,400 coins. Set rewards are separate and free. No coin sales, paid advantages, upkeep or required purchases.

The 25 maps yield 1,320 to 2,500 coins across a completed campaign. Six maps allow one-star clears. The 19 remaining maps have no heart recovery and require at least two stars to finish. A player can afford a first flag by Map 02 and the full catalog with 100 coins to spare at perfect scores. Test the prices before extending the catalog. Players may preview or buy a sail before Map 06. The preview uses a labeled sample raft until the ship has its own sail.

### Safeguards and release checks

- Derive earned coins and finds from stable map IDs and best scores. Store each purchased item and its paid price once. Available coins equal lifetime earnings less purchases. Keep lifetime earnings visible separately. Preserve existing scores, seals, active boards and tools on upgrade. Bootcamp and direct playtest sessions never modify campaign ownership or funds.
- [Unit tests](../tests/trade.test.mjs) check affordability, equipment, score improvements and historical prices. [Browser tests](../tests/trading-post.mjs) cover cancel, insufficient and exact balances, double taps, reload, returning guests and failed saves. Cover Back navigation, keyboard, screen reader labels, high contrast, reduced motion and small touch targets on physical phones. Use live controls and text over separate artwork layers.
- Keep the puzzle surface unchanged. Focus Mode earns the same rewards with a short text summary. Adventure can offer **View ship** beside **Next map**. Never force a visit. Load port art on demand and stop offscreen effects. Compare idle work and frame times against the current build in both modes.

## Phase 1K • Validate the game

[Competitive research and playtest lessons](competitive-research.md) inform this phase. Keep the puzzle calm and make the voyage rewarding. Test whether people choose another map and return on their own before investing in production services.

1. **Implemented for playtesting • Focus Mode.** Offer a persistent, reversible switch during play and in Settings. Use a muted background, flat regions, clear boundaries, simple marks, quiet controls and short results. Pause crew, ambient motion and sound during focused play. Preserve personal settings for Adventure.
2. **Implemented for playtesting • Simpler Adventure.** Keep chapter art, crew and chest rewards. Quiet the toolbar, progress display and board marks. Preserve native page zoom. Both modes share the same attempt, tools, hint costs, accessibility options, scores and Guild progress.
3. **Implemented • Export checks and difficulty grading.** The [local tools](phase-1k.md) verify complete answers before writing and on replay. Maps 01–25 pass uniqueness and proof checks. The new selection score compares opening effort, sustained deductions, variety and endgame pressure across eight orientations. The weights remain provisional until playtesting.
4. **Implemented • 25-map sample.** [Maps 11–25](phase-1k.md#encore-voyage) add eight Hard and seven Master boards after the original voyage. The solver needs another deduction with three tokens left on every new map. Keep the complete campaign audit, symmetry check and independent enumeration in the release checks. Next, compare the predicted pacing with actual play and check small-screen mis-taps.
5. **Implemented • Guess resistance.** Replaced all 11 Hard and eight Master layouts. The [selection limits and results](phase-1k/resistance/README.md) cover island size, repeated small islands, reaching five finds and clearing a map by guessing. Average blind clear rates fell from 45.28% to 12.10% on Hard and 9.61% to 1.20% on Master. Keep current digging, hearts and automatic exclusions. Compare first attempts and retries separately and ask testers which finds they guessed.
6. **Explore motivation.** Test useful treasure in Phase 1L. Run the shared daily puzzle experiment separately so we can tell which experience brings players back.
7. **Evaluate difficulty.** Assess two-token play on paper before any rules or solver change. Require separate approval and a verification plan. Keep the current one-token campaign intact.
8. **External playtest.** Recruit 15–25 beginners and experienced solvers. Alternate starting mode and puzzle order across testers on comparable boards. Allow switching, then observe which mode they choose on the next map. Ask what they learned, what felt unfair, whether the reward mattered and what they would pay. Track voluntary next starts, next-day returns, hints, errors and device size with consent. No login required.

Before Phase 2, compare [observed performance](phase-1k.md#playtest-calibration) with the predicted pacing by experience level, decide which changes to keep and document remaining usability issues. Treat stated price interest as preliminary. Keep guest play and local saves through Phase 3.

### First browser checks

The mode switch preserves moves, a paid hint and the selected spyglass line. The browser playthrough checks mode persistence, silent play and a Focus solve. Chrome layout checks covered one map per chapter at eight viewport sizes from 320×568 to 1440×900, including short landscape phones. Verify tap accuracy and legibility on physical phones before drawing conclusions.

On a single headless Chrome run at 390×844, the first map used 2 ms of main-thread task time in Focus and 58 ms in Adventure over successive 4.5-second idle samples. Both reported zero layouts. This short check includes different sound and scenery settings and does not predict device battery use.

## First chest and Brass spyglass

Clack appraises the object inside each chest. The Guild pays for solving the map and awards the Brass spyglass with the first promotion, regardless of the object’s value. On first entry to Map 02, show a sample row with seven skulls and one possible coin spot. Offer free inspection or immediate digging. Keep the explanation in Tools. Inspection outlines a row and column without spending a heart, changing the board or consulting the solution. Done returns to digging.

## Phase 1J • Compare larger boards

[Map 09 and Map 10](phase-1j/README.md) now use 10×10 Hard and 12×12 Master boards. Maps 01–08 remain 8×8. Compare the two through the direct playtest links, recording tap accuracy and deduction difficulty separately.

## Phase 1I • Larger Master playtest (superseded)

[Map 10](phase-1i/README.md) expands to 10×10 with ten islands and ten tokens. Keep Maps 01–09 at 8×8 for comparison. Existing attempts finish on their original layouts. Restart, replay or open `?playtest=10` for the larger board. Test difficulty and tap accuracy separately before expanding other chapters.

## Phase 1H • Sustained difficulty

Playtest feedback identified an easy finale. Keep Maps 01–04 and use the [verified replacement pack](phase-1h/README.md) for 05–10. Compare reasoning after each find as well as the opening. Preserve all 8×8 rules, unique solutions, full logic proofs and Clack’s four-family hint limit. Resume original layouts for existing attempts until restart or replay.

Before expanding the pack, have experienced players try Maps 07–10 and report where the puzzle becomes automatic. The solver verifies a logical path. Players determine whether the challenge feels right.

## Phase 1G • Four chapters

The [approved concept sheet](concept-art/phase-1g-chapters.png) is the official visual reference for this voyage. Keep Skelly’s rank outfit, Clack’s proportions and the board consistent across destinations. Use the existing clear beach at the start and standalone paintings without title ribbons for the next three chapters.

| Chapter | Maps | Difficulty | Ambient details | Music |
| --- | --- | --- | --- | --- |
| Biscuit Beach | 01–03 | Easy | Daylight surf, swaying palms and occasional gulls | Sand Dollar Strut, Coconut Skip, Glass Float Waltz |
| Shipwreck Shore | 04–06 | Medium | Sunset reflections around the wreck | Timbers at Dusk, The Spar and the Starfish, Sunken Brass |
| Crooked Cove | 07–09 | Hard | Warm lanterns in the cove | Ledger by Lantern, Smuggler’s Shuffle, Past Due |
| Dead Man’s Lagoon | 10 | Master | Moonlight on water and a faint glow in the skull cliff | The Moon Keeps Watch |

Use the verified map difficulty to select the scene. Select the score by map number, including replays and saved attempts. The title and Bootcamp use the first score. Settings shows the track name beside Island music. Music defaults on after player interaction and respects saved preferences. Each eight-bar tune adds an offbeat bass response on alternate passes.

Keep one music timer active at most. Reuse the two surf buffers at map-specific speeds. A mark slides in pitch, a find plays the map’s short coin phrase and a clear resolves in its key. Keep the shovel and comic miss recognizable by varying playback speed. Music and beach sounds have independent switches. Mute covers all three sound categories.
Preserve saved map numbers and unlocks. Group the map picker by chapter. Clack welcomes the player on Map 01 and introduces the new heart rules at 04, 07 and 10. Advanced Bootcamp comes before the Map 04 arrival. Leave restarts free of repeated introductions.

Keep ambient motion outside the puzzle. Sample small glints and light fades on the shared 12 fps clock. Stop the clock during dialogs, rest, quiet mode and reduced motion. Reuse the surf and audio engine across chapters.

A 1440 × 900 headless Brave check with audio muted measured 110, 102, 90 and 112 ms of main-thread work respectively over 4.5 seconds of foreground idle time. The same maps previously measured 117, 117, 113 and 115 ms. All samples had zero layouts. Use these short runs as a regression check only. Complete the [five-player phone playtest](phase-1g-playtest.md) before Phase 2.

## Phase 1F • Difficulty progression

- [Maps 04–10](phase-1f/README.md) add three Medium, three Hard and one Master challenge with verified deduction traces. Existing guests keep their scores and unlock the next map in order. Phase 1L gives each campaign map a fixed find.
- Clack uses confirmed tokens and misses. He explains one deduction at a time. Dotted squares show candidates and yellow outlines identify safe pencil marks for eliminations. Only independently proven marks advance the explanation. One heart covers follow-ups until the next find. No charge if Clack runs out of player-facing deductions.
- Offer Advanced Bootcamp before Map 04. Use a separate, unscored 4×4 board. Practice confinement, touch-all and blocking with five marks before the first dig. Early digs receive coaching without a penalty. Players can skip the course and replay it from Help or the Guild book.
- Use blue dotted outlines for options to investigate, yellow boxes for eliminations and a green ring only for a proven dig. A purchased clue can progress through all three cues before another heart is needed.
- Playtest the shift from Easy to Medium and the Master stopping point. Check whether players recognize the difference between a group with one opening and a square to eliminate.

## Phase 1E • Crew dialogue and rewards

- Clack offers help after 30 seconds without input, once per pause between digs. A reminder never purchases a hint. He suggests counting openings at one heart and offers free rereading when a clue is active. Skelly replies if play stays idle. Crew chatter is optional.
- Keep the grid clear on phones and desktops. Fade board marks and coins into place. Keep the chest still until the reveal. Show the benefits stamp only when hearts actually refill during a solve. Pause chatter during tools, dialogs and hidden tabs. Respect reduced motion.
- Reveal the appraisal after the chest opens. Show the old and new portraits at promotion. The field book lists a separate gold Unassisted seal for each map finished without buying a hint. Misses still cost hearts and affect stars. Rereading never charges twice. Keep rank seals and coins independent. Start a fresh attempt for eligibility when older saves lack hint history.
- Keep slow surf, shimmer, palm movement and occasional distant gulls behind the board. Disable scenery motion with either reduced-motion setting. Start quiet stereo surf on interaction, save the Beach sounds preference and stop ambient loops in hidden tabs.
- Play an original optional island tune with separate dig and promotion sounds. Mute covers all audio.
- Keep the preview local until the owner is ready. Pending checks include physical phones, audio balance and the five-player test below. Record whether each solve used Clack.

## Phase 1D • Bootcamp Beach and the Guild

### Browser implementation

Play opens Bootcamp Beach for new guests. The Guild book and How to Play let returning players revisit it without clearing a saved attempt. Practice uses disposable 4×4 boards. Training starts over on reload. Completing the tour records graduation locally when the player leaves the certificate. A sweep advances every 3.2 seconds or on demand. Reduced motion makes it entirely player-paced. Tap an automatic skull for the source coin and reason. The optional single-tap or right-click exercise shows a removable X becoming a locked skull.

The field book and promotions show all five new uniforms. The dock uses the Apprentice or Captain portrait at those ranks and the spyglass pose in between. The opening map and coin activities have a separate early jacket sheet. Later activities and special reactions share the blue coat. Fully rank-specific animations and chest costumes remain future artwork.

### Ask Clack

1. Offer free coaching on both practice boards. Teach the campaign price before graduation. Keep practice separate from campaign hearts.
2. Use Giveaway Cell on visible islands, rows and columns. Count pencil Xs as possible openings. Outline the group and explain the rule. Leave the dig to the player.
3. Show the campaign fee of one heart and the resulting balance before confirmation. Protect the last heart. Save the clue with the attempt until the next find. Rereading, canceling and unavailable clues cost nothing. Keep mistakes, rewards and heart recovery unchanged.
4. Verify all five boards, pencil notes, confirmation, reload, recovery and last-heart protection before outside playtesting.

### Delivery and checks

1. Isolate training from campaign saves and awards. Share the placement rules. Verify both practice layouts for uniqueness and a solve using only single remaining squares.
2. Build the welcome, illustrated rules, replayable sweep, independent exam and graduation. Remove campaign spoilers.
3. Derive uniforms and tools from the best results. Test onboarding, skip, resume, promotions, replay, keyboard and reduced motion at phone and desktop sizes.

### The first minute

1. **Report for training.** First-time guests choose **Start training** or **Skip tour** on the [welcome screen](../public/welcome.webp). Clack unfolds his assignment. Under “Field duty” someone has checked “Volunteered.” He furiously crosses it out. Returning guests can continue their saved map or replay training from How to Play.
2. **Make one deduction.** Show [Clack’s rule cards](concept-art/bootcamp-rules.png), then the [practice map](concept-art/bootcamp-practice.png). Every island must contain one coin. Ask players to find a one-square island and explain why it guarantees a coin. After the first sweep, teach them to look for one remaining opening in any row, column or island. Never point to a campaign square. Let the player double-tap or left-click the square to dig. Replay the [skull sweep](concept-art/bootcamp-elimination.png) on demand. Explain each automatic mark from the visible board.
3. **Make one decision alone.** Ask which island now has only one spot left. Leave the choice to the player. Teach removable X marks and give unlimited retries. Finish with an independent practice solve and the [graduation stamp](concept-art/bootcamp-graduation.png). Skipping and graduating both lead to Biscuit Beach as an apprentice. Training never reveals a campaign move or awards campaign credit.
4. **Set up the payoff.** Eight successful digs release eight latches. Skelly braces for a mountain of gold. The chest contains a single damp sock. Clack pinches his nose and presents the receipt stamped **WORTHLESS**.
5. **Make returning easy.** Show score, coins, the Guild verdict and **Next map**. Add **Save across devices** with Phase 4. Never interrupt a solve with an account prompt.

The first minute should get players through their first independent deduction. The chest can wait until they finish. Teach removable ink marks and Confinement when the player encounters a board that needs them.

## Make the game funny even with the sound off

Borrow the broad appeal of early hand-painted cartoon games like *Plants vs. Zombies* through exaggerated silhouettes, warm textures, absurd expressions and precise comic timing. Give this game its own cast, shapes, lettering, music and jokes.

| Character | Silhouette and behavior | Running joke |
|---|---|---|
| Skelly, apprentice | Enormous red kerchief, tiny hinged jaw, mismatched eyes and raised brows | Claims every mistake was a survey. Her hinged jaw drops when she’s surprised. |
| Clack, Certified Pirate Accountant (CPA) | Square crab, oversized green visor, rubber stamp bigger than his body | Worries about taxes, missing receipts and Skelly’s spending. Never speaks. |
| The chest | Barrel belly, brass underbite, eight visible latches | Sneezes out loot, then tries to swallow the receipt. |

### Clack’s job

Clack works for the Guild. His assignment lasts until Skelly earns her captain’s hat. He never speaks. Use expressions, stamps and paperwork for his side of the story. His frustration is with the paperwork, never the player.

On the first beach, Clack stamps the sock **WORTHLESS**, then reluctantly stamps the recovery **VERIFIED**. By the third chest, he straightens Skelly’s framed portrait before stamping it **PERSONAL EXPENSE**. At her final promotion, the Guild offers him a transfer back to his desk. He quietly folds the form into a little ship and climbs aboard hers.

### Official Guild uniforms and progression

![Skelly in the five official uniforms from Apprentice through Captain](../public/ranks.webp)

The approved lineup governs every rank, including the Captain’s red plume and embroidered coat. Keep all five visible in the field book. Ten verified chests earn First Mate. The 25th earns Captain.

Give each distinct campaign map one space in Clack’s ledger. Its first successful clear earns one seal, regardless of lives left or appraisal. Derive rank from completed map IDs so replays and merged saves cannot duplicate seals. Keep existing star and coin scoring separate. Show the next milestone beside Next map without delaying play.

Skelly starts Bootcamp Beach and her first campaign map in the [ragged apprentice outfit](../public/welcome.webp), including the corrected gold tooth. Completing or skipping training leaves her outfit unchanged. Each promotion adds to the previous look. Keep her dotted kerchief, gold tooth and mismatched eyes recognizable at every rank.

| Verified chests | Rank | Outfit upgrade | Prize or tool |
|---|---|---|---|
| 0 | Apprentice | Ragged short blue coat, frayed sash and worn boots. No cape or raised collar. | Guild field book and a blank collection page |
| 1 | Beachcomber | Pin a brass guild badge to the torn lapel. | Brass spyglass outlines the selected square’s row and column |
| 3 | Treasure Scout | Add stitched gold cuffs and a short teal shoulder cape fastened with the badge. | Surveyor’s chalk traces the selected island’s boundary |
| 10 | First Mate | Extend the cape to her boots and add the [high flared collar, teal lining and gold trim](concept-art/skelly-first-mate-cape.png). | Clack’s ledger tallies unmarked squares per island, including any mistakes in the player’s notes |
| 25 | Captain | Crown the full outfit with a gold-trimmed tricorn over the kerchief and matching epaulettes. | Captain’s portrait, plus ship naming planned for Phase 1L |

Show the new outfit when Clack certifies the promotion. Use the highest earned rank on return and replay. Keep the First Mate illustration as a costume reference only. The welcome screen introduces the apprentice.

Use all four promotions with the 25 playable maps. Playtest later ship milestones as the campaign grows. Tools only reorganize visible information. They never consult the solution, flag a correct move or spend coins. Keep basic rules, accessible board cues and explanations of automatic marks available from the start.

### Phase 1C • Official Skelly animations

The Phase 1C storyboards below document the original artwork. Phase 1E supersedes their timing and pose changes. Keep a single illustration per reaction, including on results screens.

Use the [official expressions](concept-art/phase-1l-expressions-jaw.png). Start curious, with both pupils following the object of interest. Keep the tooth row and jaw clear even in a frown. Let her eyes and eyebrows tell the story.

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

**Art direction.** Use the [approved character sheet](concept-art/skully-and-clack-googly-eyes.png) for all illustrations and animation. Use the [chapter designs](concept-art/phase-1g-chapters.png) for day and night scenery. Move dense foliage, waves and ruins to the margins. Trace one continuous sandy shoreline around each colored island, with turquoise water separating neighboring islands. Put small palms and rocks along the shore. Keep the grid lines crisp and the center of every square clear for coins and marks. Base scenery only on the island layout, never on the solution. High contrast keeps flat fills, heavy boundaries and region letters. Redraw production layers with real transparency and confirm rights before shipping any reference art.

**Stage the comedy around the board.** On phones, put Skelly, the chest and three life icons in a narrow strip above the square map. Keep Undo, Tools and Restart below it. On desktop, move the performers to the sides and cap the board size. Nothing wanders over an unsolved cell. At 360 CSS pixels wide, aim for a 336-pixel board with 42-pixel cells. Keep browser zoom available.

| Moment | Sight and sound | Pacing |
|---|---|---|
| Mark | Shells and pebbles form an X | Immediate. Vary the pencil sound slightly. |
| Correct dig | A shovel scoops sand, the token appears and a latch pings | Unlock input immediately. Let eight pings form a shanty. |
| Wrong dig | A scoop and a short fart reveal a random piece of junk. Store the item with the miss and deduct one heart | Keep the board legible. Never ridicule the player. |
| Last life lost | Clack hands Skelly a tiny shovel and a very large invoice | One tap to retry. No waiting. |
| Perfect clear | Skelly celebrates. Clack delivers the map’s verdict. | Skippable. Next map is already active. |

Start with three reward jokes and a rare alternate ending. Save the last few joke IDs to avoid immediate repeats. Replays can skip directly to results. For the full campaign, build recurring jokes in short sequences across linear scenery changes such as Biscuit Beach, the Mangrove of Misplaced Things and the Office of Sunken Affairs. Reserve new illustrated finds for milestones. Ordinary clears use quick variations of the latch and loot routine. No need for 500 cutscenes.

## Puzzle contract

Use the [browser controls](../README.md#controls), [scoring rules](../README.md#hearts-and-scoring) and the constraints below.

- Each campaign map has eight, ten or twelve connected regions, matching its side length. Place one token per row, column and region. Touching, including corner contact, is forbidden. Long diagonals are legal. Preserve the valid placement fixture `[0, 2, 4, 6, 1, 3, 5, 7]` with compatible regions.
- Double-tap or left-click an empty square to dig. Tap once or right-click to toggle a free X made of pebbles and shells. Drag from an empty square to mark several or from an X to erase. With a mouse, hold the left button for 480 ms before dragging. Clear this note before digging. A missed dig leaves a random piece of junk with a red X badge until the attempt ends. Ignore repeated digs on it, including after reload. Automatic skulls remain distinct. Tool inspection never spends hearts. Done resumes digging.
- Arrow keys move focus, X marks, Enter digs and Ctrl/Cmd+Z undoes. Announce coordinates, region, mark state and results to screen readers. Offer reduced motion, mute, high contrast and visible focus. Give every sound a visual counterpart.
- Check digs against the unique solution immediately, including visually plausible wrong guesses. Each new miss costs one heart and counts as one mistake. At zero hearts the attempt ends. Locked squares, inspection and pencil marks cost nothing. Undo affects only player marks and cannot overwrite later automatic marks. Restart clears the board and restores all lives.
- Advance linearly. Score completed maps by total mistakes in this attempt, including mistakes before a refill. Zero earns three stars and 100 coins. One or two earn two stars and 60 coins. Three or more earn one star and 30 coins. Failed runs earn nothing. The replay rule awards only improvements to each level’s best result, so a replay from one to three stars adds two stars and 70 coins. Players can spend their available coins on ship cosmetics in the optional Trading Post.
- Require exactly one solution and a complete deduction trace without guessing. Search is permitted only to verify uniqueness. Use Giveaway Cell, Confinement, Touch-All Elimination and Contradiction / Blocking for player explanations. Higher-Order Confinement stays internal to Master grading. No additional families.

### Hearts and Clack’s health benefits

| Difficulty | Starting and maximum hearts | Recovery on each successful dig |
|---|---|---|
| Easy | 3 | Restore all missing hearts |
| Medium | 3 | Restore one heart up to the maximum |
| Hard | 3 | None |
| Master | 2 | None |

Apply recovery immediately, including the final coin. Keep all mistakes and junk until restart. Save each move before playing effects. The first three Biscuit Beach maps are Easy. Bootcamp Beach has unlimited attempts and no score.

When a find restores hearts, update the meter and fade in **HEALTH BENEFITS APPROVED**. A find at full health leaves the meter alone. Show the stamp in the results on the final dig. Reduced motion shows the stamp immediately. Resuming a save never repeats a payout or stamp.

Preserve prior best scores. For older attempts without a mistake count, use the larger of the saved miss count and the number of hearts lost under the original three-heart rules.

## A fresh web project

The browser game and its offline Dart tooling share this repository. Players need only a browser. The original TheGame checkout remains untouched and can be archived separately.

| Area | Proposed choice | Reason |
|---|---|---|
| Browser | TypeScript, Vite, semantic HTML, CSS Grid, SVG art and Web Audio | Campaign boards contain up to 144 cells. Native controls simplify touch, keyboard navigation and accessibility. Load audio after interaction and defer later scenery. |
| Game rules | Pure TypeScript functions shared by browser and Node tooling | One set of rules for moves, housekeeping and tests. Keep rendering, storage and login out of the engine. |
| Content | Node CLI producing versioned static JSON packs | Generate before release. Ship the first map immediately and fetch later packs in small batches. Keep full solve traces in QA artifacts. |
| Saves | Versioned localStorage for the small guest save, Supabase Auth and Postgres for signed-in players | Play through a connection drop. Sync only when signed in. Use per-user database access policies and test cross-account isolation. |
| Delivery | Static HTTPS hosting with a CDN, separate staging and production domains | A URL is sufficient. Cache the shell and current pack after first load. Pin active attempts to a content version. |

**Current tools.** The [Dart core](../packages/puzzle_core/lib/puzzle_core.dart), [candidate builder](../tools/level_generator/lib/src/candidate_generator.dart), tests and lockfile live here. Use the [Phase 1K workflow](phase-1k.md) for campaign verification, ranking and calibration. Python and C++ remain available for reference replay. The generic [Dart pipeline](../tools/level_generator/lib/src/level_generation_pipeline.dart) stops at an empty pack. The phase scripts handle selected exports.

**Phase 0A complete.** The [three opening puzzles and verification report](phase-0a/README.md) are ready for playtesting. The default three-cell minimum prevents a first Giveaway. Lowering the minimum alone yielded no unique boards in 5,000 attempts. An experimental growth method yielded 317 distinct verified Easy boards with one single-cell region each. Adopt this growth method for Easy. Require exactly one single-cell region and seven connected regions of 3–15 cells. Keep other bands unchanged and verify each generated puzzle with the solver and grader.

**Phase 2.** The [offline TypeScript generator](../tools/generator/cli.mjs) reproduces the campaign searches and passes the 25-map comparison. Keep the reference fixtures frozen and rerun parity on every change. Use ordered recipe manifests for curated packs. The [original pipeline design](level-generation.md) describes longer-term quota goals.

**Trust boundary.** A local solution can be inspected by a determined player. Accept this for private solo scores. Keep payment entitlements server-side if selling access. Revisit score verification before offering competitive rewards.

## Phase 4 • Accounts and launch dependencies

**At the start of the final phase, check Apple eligibility.** [Apple’s web authentication requirements](https://developer.apple.com/documentation/signinwithapple/configuring-your-environment-for-sign-in-with-apple?changes=_5) specify an existing App Store app using Sign in with Apple. Verify the developer account has an eligible related app. [Apple’s setup guide](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web/) covers linking a Services ID to a primary App ID, domains and return URLs. If eligibility is unclear, confirm it with Apple before promising a release date. Keep guest play available. Both providers remain release requirements unless the owner changes scope. Players should never have to install an app.

1. Prove [Google OAuth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) and [Apple OAuth](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple) on the staging domain. Register callbacks, restrict redirects and keep signing credentials off the client. Assign an owner for Apple client-secret renewal before the six-month expiry.
2. Save each move locally before any redirect. On first login show what guest progress will be imported. Use a stable account ID. Never infer account ownership from matching emails. Test Apple’s Hide My Email and canceled login.
3. Merge completed levels by best score per stable level ID. Recompute lifetime earnings from those results. Reconcile purchases by item ID before enabling cross-device spending. Test duplicate purchases and conflicting offline spends against the same balance. Retry sync safely without double credit. If two active attempts differ, offer both with level and last-played time. Never combine their moves or lives.
4. Show **Saved on this device**, **Sync pending** or **Synced** honestly. Keep signed-in saves isolated on logout, support account deletion and explain that clearing browser data can erase unsynced guest progress.
5. Keep the original pay-once, ad-free intent. Proposed model is a free opening voyage and a single full-game unlock tied to the account. Decide demo length, price, checkout and purchase restoration before building billing. No paid hints or coin sales.

## Phase 1 guest build

Run the [browser project](../README.md) to play all 25 maps. The prototype draws the board over responsive beach illustrations. Phase 1A separates the cast into two transparent six-pose sprite sheets. Each map uses a distinct pair of resting drawings from the existing reaction sheets. Map 01 keeps the original reading poses and matching independent eyelid animations. On Maps 02–25, omit the reading eyelids, which would land off the faces. Keep both characters still between short actions. After roughly four seconds, one character acts for two to three seconds. Allow four to eight seconds of quiet before the other acts. Skelly checks a chart, examines treasure or reads a bill. Clack turns a page, works the adding machine or stamps paperwork. Crossfade fixed drawings from the existing sheets on the shared beach clock. Interrupt for misses, results, dialogs and inactivity. Resume from the map’s resting poses. A miss triggers a single reaction for 2.4 seconds. Skelly drops her jaw or, when one heart remains, Clack checks the expense. Neither loops. The crew presents an invoice on defeat. Reduced motion keeps static reactions and disables idle animation. The game records each guest action synchronously so an immediate reload retains the latest move. No login or server is required for saving.

## Production sequence

| Phase | Deliverable | Exit test |
|---|---|---|
| 0 • Remove launch risks | Three verified tutorial candidates and a phone-size art study | Document provider blockers. Verify each board’s solution, trace and first teaching move. |
| 1 • Make ten maps delightful | Guest play from link to chest, four chapters, Skelly and Clack, sound, local resume, accessible controls and three payoffs | Five new players try it on phones. Aim for four to solve the first board unaided and three to start the next voluntarily. Ask what made them laugh and what felt unfair. |
| 1K • Validate the game | Focus and Adventure, export verification, difficulty grading, guess resistance, 25-map sample, reward and return experiments | Review external playtests and decide which features merit further production. |
| 1L • Treasure and progression | Dockside menu, eight ship stages, Treasure Museum and cosmetic Trading Post | Test the opening, shopping, set reward and finale on phones. Verify balance clarity, ownership, guest upgrades and uninterrupted play in both modes. |
| 1M • Design the first ocean | Four voyages, rank and XP proposals, fleet, island and Ledger concepts | Review the three screens, economy and guest save migration before Phase 2. |
| 2 • Prove the content | Generator parity complete for Maps 01–25 and mail sets playable through 45 | Playtest sunset and the Map 45 finish before selecting 46–50 for evening. |
| 3A • First ocean | 100 verified maps including the original 25, fleet, island and local records | Review at 50, 75 and 100. Check pacing, accessibility and performance in both modes on iPhone Safari, Android Chrome and desktop Safari, Chrome, Firefox and Edge. |
| 3B • Conditional expansion | Decide on Maps 101–500 after the first ocean playtest | If approved, target 200 Easy, 175 Medium, 100 Hard and 25 Master across the complete campaign. |
| 4 • Save the voyage and ship | Provider eligibility and staging, Google and Apple sign-in, guest import, cloud saves, offline retry, conflict handling, production auth, purchase restoration if paid, privacy and support | Start on a phone, sign in, continue on desktop, disconnect, reconnect and replay. Test both providers, cancellation, stale tabs and account isolation. Verify no lost progress, duplicated coins or leaked saves. |

Automate rule and save tests alongside each behavior change. Use browser tests for gestures, keyboard, refresh, login cancellation, stale tabs and network loss. Check real devices for 60 fps during mark sweeps, legibility in both themes and responsive input on slow connections. Playtest the first three boards before commissioning the full art set.

**First milestone worth showing someone:** send a friend a link. Watch them discover the rules, find the sock and tap Next without being asked.

## Phase 0 • Concept art and viewport requirements

The Biscuit Beach layouts show the approved characters on phone and desktop. Use sky blue, turquoise water, leafy greens and natural golden sand. Keep whites crisp and purple limited to small accents. Use smooth rounded controls and a thin teal frame without driftwood textures. The concepts and verification tools live in this repository.

### Official logo and title screens

Use the [official logo](concept-art/official-logo.png) at its original proportions. Stack chunky ivory bone letters with fine gold edging and navy outlines above a teal ribbon. The two-toothed skull replaces the O in BONES. Its uneven sockets stay empty at rest. The [approved desktop title](concept-art/title-bones-skull.png) is the design reference.

| Screen | Phone | Desktop |
|---|---|---|
| Title | [Play](concept-art/title-phone-bones.png) | [Play](concept-art/title-bones-skull.png) |
| Main menu | [Portrait](concept-art/menu-phone-bones.png) | [Landscape](concept-art/menu-desktop-bones.png) |

Earlier gold lettering and jointed-bone studies are archived alternatives. The browser title and menu use the official logo with separate layers for the crew, chest and lagoon. Reduced motion shows the assembled title immediately.


### Phase 1B • Official treasure chest

The [approved chest](concept-art/phase-1b-chest.png) has a cobalt dome, brass bands and four locks on either side of Clack’s seal. Follow the [unlock sequence](concept-art/phase-1b-unlock.png). Each find flips one keyhole to a teal check from left to right. Light escapes after four finds. At seven the chest rattles. At eight the lid springs open. Skelly reacts to each find, from disgust to delight. Clack records his assessment on a receipt.

| Map | Official reveal | Clack’s reaction | Stamp |
|---|---|---|---|
| 01 | [Dripping sock](../public/find1.webp) | Pinches his nose, eyes squeezed shut | **WORTHLESS** |
| 02 | [Golden toilet plunger](../public/find2.webp) | Gives Skelly a long sideways look | **NOT DEDUCTIBLE** |
| 03 | [Framed portrait of Skelly](../public/find3.webp) | Covers his eyes with one claw | **PERSONAL EXPENSE** |

Keep both characters in full view, including Skelly’s boots. Repeat the verdict in readable text. Clack’s assessments never reduce earned coins or stars.

Use the current attempt’s token count for progress. Keep the chest clear of the board and make results available immediately. Skip the opening on resume and with reduced motion.

### Official character design for Skelly and Clack

![Skelly inspects the sock as Clack pinches his nose](../public/find1.webp)

Skelly’s rounded sockets frame mismatched white eyes. In the front view, the eye on the viewer’s left is larger. Soft arched brows give her a curious, friendly expression that plays against Clack’s deadpan stare. Fit one gold tooth flush between her ivory teeth, entirely inside the smile. Keep the loose jaw, dotted bandanna, translucent visor and oversized stamp readable even when the characters shrink. Save the sock reveal and open chest for the reward moment. During play, use quieter poses and a closed chest with a latch for each token.

### Phone browser

[View the portrait concept at full size](concept-art/phone-googly-eyes.png)

<img src="concept-art/phone-googly-eyes.png" width="360" alt="Portrait Biscuit Beach gameplay with characters above the grid and thumb controls below">

### Desktop browser

![Wide Biscuit Beach gameplay with the cast on either side](concept-art/desktop-googly-eyes.png)

### Acceptance checks for the playable build

- Support ordinary resizable PC browser windows without requiring full screen. Test at 1280×720, 1366×768 and 1920×1080 CSS pixels, plus a half-width window. Test portrait phones at 360×640 and 390×844 with browser controls visible.
- Fit the board to available width and height. Shrink scenery and collapse character staging before sacrificing controls. Keep all 64, 100 or 144 cells and four actions visible at default zoom. At enlarged zoom allow scrolling to preserve accessibility.
- Keep pointer, touch and keyboard controls available across layouts. Show focus and active mode without relying on color. Never hide actions behind hover.
- These are separate illustrations of the same setting. Their region shapes differ and neither is a verified puzzle. Render the live grid from verified data. Resizing, rotating or resuming a synced game must preserve the level, regions, marks, tokens, mistakes and remaining lives.
- Phase 0B and all authentication work are deferred. Phase 1 supports guest play on ten verified boards across four chapters. A five-player phone playtest is still pending.
