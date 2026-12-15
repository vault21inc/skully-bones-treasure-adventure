# Skully Bones Treasure Adventure

Play the three verified Biscuit Beach maps as a guest. On Node 24 or newer, use `npm ci` and `npm run dev`. Open the local URL printed by Vite. Use the same browser and URL to resume. The small save lives in localStorage. Clearing site data clears progress. No accounts, remote requests or payment flow.

**Mark** toggles an X. **Dig** arms one attempt. Each island, row and column needs one token. Tokens cannot touch, even diagonally. Skulls are automatic. The gear opens rules, accessibility and audio settings. Use the map menu for scores and replay. Switching maps clears the active attempt after confirmation.

## Checks

- `npm test` checks the three [verified traces](docs/phase-0a/README.md), scoring, undo and adjacency.
- `npm run build` type-checks and creates the static site in dist.
- `npm run test:browser` serves that build locally and tests all three maps with Playwright. Install its browser with `npx playwright install chromium` or set CHROME_PATH to a Chrome executable. Set SHOTS to an existing folder to capture viewport screenshots.
- See the [official implementation plan](docs/implementation-plan.md) for production scope and pending playtests.
