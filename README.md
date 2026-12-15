# Skully Bones Treasure Adventure

Play the three verified Biscuit Beach maps as a guest. On Node 24 or newer, use `npm ci` and `npm run dev`. Open the local URL printed by Vite. Use the same browser and URL to resume. The small save lives in localStorage. Clearing site data clears progress. No accounts, remote requests or payment flow.

**Tap or left-click** an empty square to dig. A miss costs one heart and leaves a locked red circled X. **Hold or right-click** to toggle a charcoal pencil X for free. Erase your note before digging. Undo only affects pencil notes. Each island, row and column needs one token. Tokens cannot touch, even diagonally. Skulls are automatic. The gear opens rules, accessibility and audio settings. Use the map menu for scores and replay. Switching maps clears the active attempt after confirmation.

## Hearts and scoring

Start by looking for an island with just one square. Every island needs a coin, so that square is a sure find. Then look for a row, column or island with only one opening.

All three current maps are Easy. A find refills all three hearts. A miss stays on your scorecard after a refill. Finish with zero mistakes for three stars and 100 coins, one or two mistakes for two stars and 60 coins, or three or more mistakes for one star and 30 coins. Improving a previous score pays the difference. Running out of hearts ends the attempt.

## Bootcamp Beach and the Guild

Choose Play for a skippable tour, or open the Guild book to practice again. Training uses two separate 4×4 maps and unlimited attempts. Tap a skull to see why a square is blocked. No campaign moves or rewards carry over from training.

Clear a new map to earn a Guild seal. The first seal unlocks the spyglass and the third unlocks chalk. Select Tools, choose a tool, then tap any square to inspect its row and column or island. Done returns to digging. Replays can improve scores without adding seals. First Mate and Captain are previews for longer voyages.

## Checks

- `npm test` checks the three [verified traces](docs/phase-0a/README.md), scoring, undo and adjacency.
- `npm run build` type-checks and creates the static site in dist.
- `npm run test:browser` serves that build locally and tests all three maps with Playwright. Install its browser with `npx playwright install chromium` or set CHROME_PATH to a Chrome executable. Set SHOTS to an existing folder to capture viewport screenshots.
- See the [official implementation plan](docs/implementation-plan.md) for production scope and pending playtests.
