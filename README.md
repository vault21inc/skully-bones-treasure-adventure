# Skully Bones Treasure Adventure

**[Play the live game](https://skullybonesgame.com/) · app-008** puts [crews](#my-crew) above **Continue** on the dock. One invitation link now works for a whole group for seven days. The [link preview](public/skully-bones-share.jpg), [My Record](#my-record), personal best solve times and [map rewards](#map-rewards) remain available. See [production checks](docs/implementation-plan.md#app-008-verification).

**[Native mobile app](apps/mobile/README.md) · [iOS first](docs/implementation-plan.md#mobile-checkpoints).** Maps 01, 15 and 25 are playable locally with touch controls, Clack’s hints, sound effects, haptics and per-map saves. All three maps were solved on the [iPhone 17 simulator](docs/mobile/m2-iphone-17-landscape.png) and [Pixel 9 emulator](docs/mobile/m2-pixel-9.png). The [iPhone Duo gameplay walkthrough](docs/implementation-plan.md#physical-phone-checks) passed. The first beta target is TestFlight. Android will follow on its own schedule. Mobile dependencies and progress stay separate from the browser game.

Play 50 verified maps across Biscuit Beach, Shipwreck Shore, Crooked Cove, Dead Man’s Lagoon and the Buccaneer Isles as a guest. On Node 24 or newer, use `npm ci` and `npm run dev`. Open the local URL printed by Vite. Use the same browser and URL to resume. The small save lives in localStorage. Clearing site data clears progress. The standalone development build uses no accounts, remote requests or payments.

**Voyage log** — Open `?activity=local` on the same browser and origin to review campaign and playtest attempts. Select a map, step through moves or play at 1×, 2× or 4×. The map breakdown covers the latest 1,000 events. Selecting an attempt loads all its stored positions. Active time counts up to 30 seconds between actions and skips hidden time. Anyone sharing this browser profile can see the same local log.

The browser stores moves in IndexedDB and briefly journals pending writes in sessionStorage. The previous tab-only rehearsal buffers are not imported. Clearing site data removes local saves and unsynced activity. The default local build keeps activity in the browser. [Production](deploy/production/upgrade.md) supports guest play, optional Google and Apple sign-in, server sync and a private owner dashboard. For an isolated end-to-end test, run `npm run preview:guest` and open the printed URL in a fresh private browser window. This [local API preview](server/API.md) uses a temporary database and a separate save. No production service, real sign-in or email delivery is involved. After building, run `node tests/activity-browser.mjs` for the local replay checks alongside the existing browser suite.

**Adventure and Focus** — Tap Focus below the map or choose Focus Mode in Settings for a flat grid, silent play and short results. Dots show automatic exclusions, X marks are your notes, checks are finds and red diamonds show misses. Tap Adventure to restore the scenery and your sound preferences. Both views share your attempt, tools and rewards. The choice is saved with the campaign or the current playtest map. See the [Phase 1K plan](docs/implementation-plan.md#phase-1k--validate-the-game) and [competitive research](docs/competitive-research.md).

**Playtest shortcuts** — Append `?playtest=09` through `?playtest=50` to jump directly to a challenge, even on a fresh device. Try `?playtest=26` for Hard, `?playtest=28` for 10×10 Master or `?playtest=50` for the evening Master finale. Tap the map number or Playtest badge to switch between them. Each attempt survives refreshes in that tab. Restart for a clean board. The main menu returns to the normal campaign. Test solves leave campaign progress, unlocks and rewards unchanged.

## Controls

- **Touch** · Tap once to add or erase a free shell X. Double-tap an empty square to dig. Drag from an empty square to mark several at once, or drag from an X to erase marks.
- **Mouse** · Left-click to dig. Right-click to add or erase an X. Hold the left button until the first square changes, then drag to mark or erase more.
- **Keyboard** · Move with the arrow keys. Press X to mark or erase, Enter to dig and Ctrl/⌘ Z to undo.

Erase your X before digging. Undo changes one removable mark at a time. A miss costs one heart and leaves a random piece of junk with a red badge. Each island, row and column needs one token. Tokens cannot touch, even diagonally. Skulls are automatic. The gear opens rules, accessibility and audio settings. Use the map menu for scores and replay. Switching maps clears the active attempt after confirmation.

Each new dig plays a sandy scoop. A miss adds a short fart and uncovers a boot, can, fish skeleton, sock, bottle or banana peel. The item stays put through reloads. Mute silences both sounds.

The [encore voyage](docs/phase-1k.md#encore-voyage) starts after the original ten maps. Maps 11–14 use 8×8 grids, 15–22 use 10×10 and 23–25 use 12×12. All Hard and Master boards now pass the [guess resistance checks](docs/phase-1k/resistance/README.md). Previous scores and in-progress campaign layouts carry over. Restart to try a replacement board.

After Map 25, continue to [The Misplaced Mail](docs/phase-2.md#the-misplaced-mail) in the Buccaneer Isles. Collect five mail finds to repair the mailbox on the Captain’s sloop and unlock the Express delivery pennant. Finish Homeward Bound on Maps 46–50 to install the compass and unlock the North Star decoration.

## Hearts and scoring

Start by looking for an island with just one square. Every island needs a coin, so that square is a sure find. Then look for a row, column or island with only one opening.

Maps 01–03 are Easy and refill all three hearts on a find. Medium maps 04–06, 29, 33, 38, 43 and 48 restore one heart per find. Hard maps 07–09, 11–18, 26–27, 31, 34, 36, 39, 41–42, 44, 46–47 and 49 start with three hearts. Master maps 10, 19–25, 28, 30, 32, 35, 37, 40, 45 and 50 start with two. Neither gives refills. A miss stays on your scorecard after a refill. Finish with zero mistakes for three stars and 100 coins, one or two mistakes for two stars and 60 coins, or three or more mistakes for one star and 30 coins. Improving a previous score pays the difference. Running out of hearts ends the attempt.

## Ask Clack

Tap Clack or **Ask Clack** for a hint. Practice is free. On campaign maps, confirming a new clue spends one heart. Clack never takes your last heart. Follow-ups are free until your next find. Investigate the options inside the blue dotted outlines. Place shell Xs on yellow outlines and ask again. A green ring means a dig is logically certain. Clack explains confinement, touch-all and blocking. Master leaves one advanced technique for you to discover. A hint leaves stars and coins intact. Complete a map without purchasing a hint to collect its gold **Unassisted** seal in the Guild book. You can earn it on a replay.

After 30 seconds of inactivity Clack may offer help. The reminder is free. Settings lets you turn off crew chatter or disable Island music. Music and surf are on by default and respect saved preferences. The title starts them automatically when permitted. If the browser waits for interaction, tap **Play sound** to listen on the title or **Play** to begin. The title mute control also updates Settings. Each map has its own tune, shown beside that switch, and distinct gameplay cues. Switch Beach sounds off separately in Settings. Mute silences the surf, music and effects. Reduce motion stops the water, palms and gulls. The puzzle updates ambient motion at 12 frames per second while taps, unlocks and reactions keep their normal timing. Ambient motion pauses behind dialogs, in hidden tabs and after 30 seconds without input. Tap or press a key to resume it.

## Bootcamp Beach and the Guild

Choose Play for a skippable tour, or open the Guild book to practice again. Basic training uses two separate 4×4 maps and unlimited attempts. Before Map 04, choose Start practice or Skip to Map 04. Advanced Bootcamp offers a third practice map. Use five shell marks to prove the first dig. Ask Clack for free demonstrations, skip the lesson or replay it anytime from Help or the Guild book. Tap a skull to see why a square is blocked. No campaign moves or rewards carry over from training.

Clear a new map to earn a Guild seal. The first seal unlocks the spyglass and the third unlocks chalk. Select Tools, choose a tool, then tap any square to inspect its row and column or island. Done returns to digging. Replays can improve scores without adding rank seals. Ten seals unlock First Mate and Clack’s ledger. The first 25 seals earn the Captain portrait.

## My Record

Open **My Record** from the dock or the Guild book during a campaign puzzle. Back returns to the same screen. Skelly wears the uniform you earned. Each map contributes its best stars and coin payout once. Three stars count as a perfect solve, even with a hint. An Unassisted seal can come from another attempt. Shopping leaves lifetime coins unchanged.

Choose [**Best times**](docs/concept-art/phase-3a-best-times-browser.webp) under **Maps cleared** to see your fastest win on each map, with or without hints. The clock counts all thinking time while the puzzle is playable. Menus, dialogs, Bootcamp and hidden tabs pause it. Returning to the same attempt resumes the clock. Restarting starts a fresh timer. Earlier clears show **No time yet** until you replay them.

**Share my record** previews a text summary. Choose Share on supported devices, copy the text or cancel. The summary omits player identity, puzzle answers and save information. See [My Record in the browser](docs/concept-art/phase-3a-my-record-browser.webp).

## Map rewards

After a win, [six screens](docs/concept-art/phase-3a-solve-result-browser.webp) show the find, ship repair, stars, solve time, Guild pay and rank. Completing a set adds a reveal for the new decoration. Tap the artwork or **Continue** to advance immediately. The dots and arrow keys move between rewards. **Next map** jumps ahead from any screen. The winning move saves every reward before the first animation.

Your first timed win on a map and every faster replay earn a gold **New personal best!** banner. Ties show **Matched your best**. Slower wins show your best time for comparison. Untimed wins skip the clock. Choose **View ship** on the repair screen or **Replay** and **Main menu** on the rank screen.

The [trial level calculation](docs/design-history.md#three-numbers-players-can-explain) uses difficulty, best stars and Unassisted seals. It starts at Level 1 and adds one level per 160 XP. Only Guild seals unlock ranks and tools.

## My Crew

In the connected game, tap **Create or join a crew** above **Continue** on the dock. Once you belong to a crew, the button reads **My Crews**. You can also open **My Crew** on the title screen before Bootcamp or from **My Record**. Sign in to create a private crew, enter a friend's code or accept an invitation link.

Tap the [wooden sign](docs/concept-art/phase-3a-crew-sign-browser.webp) to [switch, join or create crews](docs/concept-art/phase-3a-crew-switch-browser.webp). You can choose a different nickname and portrait for each one. The game remembers the last crew you viewed on this device. All your crews count the same verified results. Each crew sees only its own members.

1. Choose **Invite friends → Make invite link**. Send one link to the group or copy the code. Anyone with either can sign in, join and see the crew’s scores, so share only with people you trust.
2. Each friend opens the same link, signs in if needed, checks the crew name, chooses a nickname and portrait and taps [Join crew](docs/concept-art/phase-3a-crew-accept-browser.webp). Existing members can go straight to the standings.
3. The link and code expire together after seven days. To stop them sooner, open **Invite friends** and tap **Revoke my link** or **Replace my link**. Leaving the crew also cancels your link. Other members, their links and your other crews stay intact.

Tap **Lifetime coins** to compare clears, stars, perfect solves or Unassisted seals. Ties share a place. The teal row marks your pirate. Scroll for more than three players. Tap the gear on the wooden sign to edit your pirate, refresh scores or leave. Only confirmed wins count here. Spending coins never changes your place.

[See the browser capture](docs/concept-art/phase-3a-my-crew-browser.webp). The standalone build keeps My Record local. To exercise the connected flow without real accounts, run `npm run test:crew` with Playwright Chromium available or `npm run test:crew -- --webkit` for WebKit. The [test](tests/crew-browser.mjs) uses isolated players and a disposable database. See [crew API and setup](server/API.md#private-crews).

## Phase 1L playtest

Each of the 50 campaign maps has a fixed treasure. Clear it once, with or without hints, to earn the find and a Guild seal. Returning guests get credit for previous clears. Replays can improve scores. Focus Mode awards the same finds with a text summary. Bootcamp and direct playtest links leave the campaign collection alone.

In Adventure, try **View ship** after a chest. From the dock or Guild book, open **My Ship** to inspect repairs by tapping the ship or choosing an item from the scrolling row. The hull changes at 1, 3, 5, 10, 15, 20 and 25 seals. Look for the first sock in the Captain’s sloop, then choose **Name your ship**.

In **Treasure Museum**, browse the ten collections with the arrows. Select a find, choose **View on ship**, then go Back to the same page. Complete a set of five to equip its free decoration on that page. The dock remembers your ship name and decorations on reload.

Open the **Trading Post** from the dock or **My Ship**. Pick a flag (60 coins), hull finish (140), sail (250) or figurehead (350). **Preview on ship** is free. **Buy & equip** shows the price and remaining balance before you confirm. Each purchase is permanent in this browser’s campaign save. Switch among owned items or restore the original look for free. Sails bought early appear when you clear Map 06.

The dock shows coins available to spend. Your lifetime earnings in the Museum and on the map selection screen stay the same when you shop. The 12 [cosmetics](docs/concept-art/phase-1l-runtime.md#trading-post) cost 2,400 coins altogether. Perfect scores across 50 maps earn 5,000. All repairs, set rewards and ranks are free.

See the [playtest plan](docs/implementation-plan.md#phase-1l--treasure-and-progression), [official Skelly](docs/concept-art/phase-1l-skelly.md) and [browser captures](docs/concept-art/phase-1l-runtime.md).

## Checks

- Run `npm run generator -- verify` to rebuild Maps 01–25 from seeds and compare levels, proofs and grading reports. The [TypeScript generator guide](docs/phase-2.md) covers offline candidate scans and verified exports.
- [Offline puzzle tools](docs/phase-1k.md) live in this repo. Run `dart pub get --enforce-lockfile` once, then `dart test packages/puzzle_core tools/level_generator` and `(cd docs/phase-1h && dart check.dart --current --report)`. Dart is optional for browser development.
- `npm test` checks the [opening maps](docs/phase-0a/README.md), [Map 04](docs/phase-1f/README.md), [Maps 05–06](docs/phase-1h/README.md), [Maps 07–25 and their blind play odds](docs/phase-1k/resistance/README.md), [Maps 26–50 and their deduction proofs](docs/phase-2.md#the-misplaced-mail), Clack’s hints, scoring, undo, adjacency, collections, ship milestones and Trading Post purchases.
- `npm run build` type-checks and creates the static site in dist.
- `npm run test:browser` serves that build locally and tests all 50 maps with Playwright. It also checks the shop, including cancelling, reloading and failed saves. Install its browser with `npx playwright install chromium` or set CHROME_PATH to a Chrome executable. Set SHOTS to an existing folder to capture viewport screenshots.
- See the [official implementation plan](docs/implementation-plan.md) for production scope and pending playtests.
