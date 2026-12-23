# Browser game API

The project includes Fastify 5.12.8 and pg 8.23.1. The API runs on Node.js with native TypeScript support. The separate local preview uses the same Fastify routes and pg transaction adapter against a disposable PostgreSQL database. The local tests use disposable data even when exercising the production routing rules.

## Local Google authentication

[Start the dedicated Google preview](../deploy/local/README.md). POST `/api/v1/auth/google` with an empty JSON object to begin. Navigate to the Google URL in the response. GET `/auth/v1/callback` is the only public provider callback in this preview. The game exchanges the code privately and returns to the menu. GET `/api/v1/me` resolves the current profile. POST `/api/v1/auth/logout` removes the current session and requests local revocation from Auth. An unlinked guest remains on this browser.

## Optional Apple authentication

See the [local simulation and rollout checks](../deploy/local/apple.md). When enabled, GET `/api/v1/me` and POST `/api/v1/guests` include `appleSignIn: true` for guests. POST `/api/v1/auth/apple` starts PKCE. Only the exact Apple-origin POST to `/auth/v1/callback` accepts a form, limited to 16 KiB. The state must match the initiating browser's five-minute Secure HttpOnly cookie. The server forwards only the state and code to private Auth, validates the provider identity, provisions the player and one notification atomically and returns 303 to the menu. The ordinary game session stays SameSite=Lax. Refresh verifies the original provider and UUID. Apple sessions cannot authorize reports.

On a verified linked account, `/?login=use-google` or `/?login=use-apple` directs the player to the method recorded at the first visit. The failed callback creates no session and leaves the player and notification unchanged. A linked identity without a first visit fails closed. Migration 003 adds the session provider and grants the game role read access to the provider column on visits. The default Google-only configuration also works on 002.

## Try guest synchronization locally

Run `npm run preview:guest` from the project root. Open [the local preview](http://127.0.0.1:4179/?sync=guest) in a **fresh private browser window**. Play a map, try switching offline in browser developer tools, then reconnect. Use the browser's network panel to inspect requests to `/api/v1/`. Opening [game state](http://127.0.0.1:4179/api/v1/game/state) in the same browser shows the confirmed balance and saves. Close the private window and stop the preview with Control-C. Server data disappears on shutdown. A new server has no record of an old cookie.

The preview binds only to 127.0.0.1 and accepts that exact local origin. Use a Chromium browser supporting secure cookies on loopback. Normal play without the query parameter stays offline and preserves the existing guest profile. Keep the preview URL and game in the same browser window group. Do not use real account data in this test.

## Boundaries

- [app.mjs](app.mjs) creates an unbound Fastify application and a transaction adapter. [main.mjs](main.mjs) is a future guest-only loopback entry point. It expects SKULLY_ORIGIN and SKULLY_DATABASE_URL from the operator. Do not use an owner credential. Before container deployment, review listener binding, proxy isolation, runtime roles, rate limits and secrets.
- [api.ts](api.ts) mounts same-origin routes at /api/v1. Outside the explicit loopback preview, game API writes require the exact HTTPS Origin and application/json. Send X-Skully-Player with the playerId from the profile for authenticated writes and state retrieval. Guest creation and login/logout omit it. This guards against stale tabs. The server independently verifies identity. Bodies are limited to 512 KiB. Treat 401 as an unavailable session, 403 as denied, 409 as a conflict requiring reconciliation, and 503 as temporary failure. Keep retries bounded.
- Guest registration issues an HttpOnly, Secure, SameSite=Lax host cookie with a one-year browser lifetime. Only its digest is stored alongside the guest UUID. A lost cookie cannot be recovered using the UUID alone. Keep the original local progress and offer a new identity if proof is lost. Recovery UI and rotation are pending.
- [identity.ts](identity.ts) accepts a trusted session verifier. It must validate the current Supabase session, account ID and actual login provider. No browser header or body supplies these. OAuth callback code must call signedIn only after successful Google or Apple sign-in inside a transaction. It provisions a separate account and records one pending notification. Link only after explicit confirmation, guest uploads and receipt reconciliation. With this flow the existing account wins cosmetic conflicts. Unavailable verifier means guest-only operation.
- Admin pages and JSON routes require a verified Google session matching the single configured Supabase Auth user UUID, an active player and a separate reporting connection. The entry point supplies none of these. The notification worker needs its own connection and mail provider. No email is sent during tests.

## Request sequence

| Operation | Request | Notes |
| --- | --- | --- |
| Check database | GET /health | Verifies presence of the heartbeat routine |
| Register or resume | POST /guests | guestId from the local UUID, same cookie required for repeats |
| Current profile | GET /me | Returns kind, id, playerId and displayName, plus hasCrew for signed-in accounts |
| Edit profile | PATCH /me or /me/preferences | displayName or chatter |
| Track live play | POST /sessions/heartbeat | sessionId, optional coarse device, browser, os, version. The preview sends broad device, OS and browser family labels only |
| End session | POST /sessions/end | sessionId, independent of authentication logout |
| Record | POST /activity/batch | events array containing 1–50 frames, returns accepted event IDs |
| Save | PUT /game/saves/:attemptId | lastEventId and revision, zero creates a branch |
| Close abandoned save | POST /game/saves/:attemptId/close | lastEventId and revision after restart, loss or leave |
| Confirm win | POST /game/attempts/:attemptId/complete | lastEventId, same attempt retries return the original award |
| Restore | GET /game/state | Balance, progress, saves, receipts, ships and preferences |
| Buy online | POST /shop/purchases | Account only, itemId and stable operationId. Server looks up price |
| Merge | POST /auth/link-guest | guestId and confirm set to true, both credentials required |

The browser [transport](../src/api.ts) is opt-in. Capture queueKey once per profile and pass it to load, save, recorder and openActivity. Keep the existing unscoped guest data intact until a verified migration is available. For an account, the historical frame field guest carries the local queue key, never proof of authorization. Stop delivery on identity changes. Do not acknowledge events from an old profile on a new one.

Upload all frames through lastEventId before requesting a save or win. The guest preview drains up to ten batches of 50 per pass. It stores pending save commands in IndexedDB alongside event acknowledgements, retries them after reload, and serializes tabs using Web Locks. A retry for the same final event and previous revision returns the accepted revision. A stale save stays local for review. Never add a retried reward twice. [progress.ts](progress.ts) derives the save and score from the ordered campaign actions, including undo, hints and miss artwork. Partial histories, playtests, inconsistent frames and attempts over 2,000 events are ineligible for this first synchronization path. They remain available for analytics. Preserve those local saves. Existing saves without a matching history need a separate import flow before enabling cloud sync.

### Private crews

The connected build requires [004_crews.sql](migrations/004_crews.sql) followed by [005_multi_crew.sql](migrations/005_multi_crew.sql) once as the migration owner after the runtime roles exist. The local Google preview applies them during setup. Production applied 004 with app-005. [The app-006 upgrade](../deploy/production/upgrade.md) uses 005, which preserves each membership and assigns each invitation to its issuer's original crew without changing the digest or expiry. Campaign saves and sign-in sessions are unchanged.

All routes below are relative to `/api/v1` and require a verified account. The browser sends the expected player ID on reads and writes. The server checks membership on every crew selection or change. A crew ID alone grants no access. There is no directory or lookup by name. An account can have one membership per crew.

| Request | Body | Result |
| --- | --- | --- |
| GET /crew | — | The caller's memberships and the oldest crew's standings, or `{crew: null, crews: []}` |
| GET /crew/:crewId | — | The caller's memberships and the selected crew's standings, or 404 for nonmembers |
| POST /crew/create | name, nickname, avatar | Create a private crew with the caller as its first member |
| POST /crew/preview | code | Check the invitation and return the crew name and `joinedId` (null unless already a member) |
| POST /crew/join | code, nickname, avatar | Add the caller to the crew and return the standings. The invitation remains valid for others |
| POST /crew/profile | crewId, nickname, avatar | Update the caller's pirate for this crew and return standings |
| POST /crew/invite | crewId | Issue a reusable code valid for seven days, replacing the caller's previous code in this crew |
| POST /crew/revoke | crewId | Cancel the caller's current code for this crew and return the unchanged standings |
| POST /crew/leave | crewId | Revoke the caller's code for this crew, remove this membership, delete an empty crew and return the oldest remaining crew |

The response to reads, creation, joining, profile changes, revocation and leaving contains `crews: [{id, name, nickname, avatar, inviteActive}]` for the caller and `crew: {id, name, members}` for the selected crew, or null. The flag indicates whether the caller has an unexpired link for that crew. Each device remembers the selected ID per account. A stale selection falls back to the oldest remaining membership.

The shared URL has the form `/?join#XXXX-XXXX-XXXX`. The browser removes it from the address bar and holds the code in tab storage only across a sign-in redirect. The initial HTTP request and the provider receive no code. Each person must sign in and confirm before joining. Manual entry and the link use the same invitation. Joining never extends the expiry. Replacing or revoking the link leaves existing memberships and other members' invitations intact.

Crew names allow 20 characters. Pirate nicknames allow 14 and must be unique within the crew ignoring case. Portraits use indices 0–3. The client removes spaces and hyphens and uppercases the 12-character code. The server stores only its digest. A join takes a shared row lock on the active invitation so concurrent joins can proceed while replacement and revocation wait.

[Standings](crews.ts) include the crew name, each nickname and portrait, a self marker and five totals derived from confirmed campaign wins. The ledger never accepts client totals. Lifetime coins sum the payout for each map's best stars. Tied scores share a place in join order. Account names, player IDs, other members' affiliations, purchases, available balances and individual solve times stay out of the response. Run `npm run test:api` and `npm run test:crew` for isolated integration checks.

### Personal solve times

A timed campaign win includes `solveMs` on its final `found` event. This optional positive integer measures milliseconds while the board was playable, including long thinking intervals. Older clients and attempts that began without a timer can omit it. The browser saves elapsed time locally across pauses and reloads.

`GET /game/state` returns `progress[].best_solve_ms` as the lowest reported duration among confirmed campaign wins on that map, or `null` without a timed win. The browser keeps the faster of its local and restored records. Replay validation confirms the win. The elapsed time is client-reported and intended for personal records. The existing `activeMs` intervals and `best_ms` analytics retain their 30-second cap per interval. They cannot reconstruct historical solve times.

## Administration

- /admin lists up to 100 profiles. /admin/players/:playerId and /admin/accounts/:accountId show attempt history. The latter accepts the stable Auth ID used in notification links.
- Under /api/v1/admin, GET overview, players, players/:id, players/:id/sessions, players/:id/attempts, sign-ins, maps and attempts/:id/replay provide reporting data. Replay pages contain up to 500 frames. Pass the returned next sequence as the after query parameter until next is null. Map results separate campaign from playtest and each layout version. Confirmed wins count validated completions only.

## Test coverage and next steps

From the repository root run the following with Node 24 or newer.

```sh
npm test
npm run test:api
npm run test:guest
```

The browser checks use an existing Playwright Chromium installation or CHROME_PATH. The API tests and preview use PGlite with stub Auth tables, a private Unix socket, a single pg pool connection and [disposable role grants](../tests/runtime-roles.sql). They use no production credentials. The grants are a test fixture for game, read-only reporting and mail access. The mail test records messages in memory.

Still pending are native multi-connection concurrency, actual Supabase role provisioning, OAuth, email delivery, local shop receipt reconciliation, cross-device restoration and conflict UI. Keep production delivery off until those paths are reviewed.

## Interactive local dashboard

When the owner pin and reporting login are configured, the Google preview serves the protected Vite dashboard at /admin, /admin/players/:playerId and /admin/accounts/:accountId. The existing server-rendered tables remain available to hosts without the dashboard entry. GET /api/v1/admin/snapshot returns owner-only playtest summaries and notification states. GET /api/v1/admin/heat/:attemptId selects the same map, mode and layout as the sample attempt. The client filters these counts to the selected population. GET /api/v1/me includes admin=true only for the authorized account. See the [local guide](../deploy/local/dashboard.md).
