# Local Sign in with Apple

Apple is off by default. The game reads the server setting `SKULLY_APPLE_SIGN_IN` at startup. Only the exact value `enabled` offers Apple to guests and registers the two Apple routes. The app-003 base Compose file sets it to disabled. Activation needs separate Auth and web overlays. The ordinary Google preview stays Google-only. Production uses both overlays.

## Try it without credentials

From the browser repo on the Mac, use a disposable Brave window.

```sh
CHROME_PATH="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" npm run preview:apple
```

Choose **Sign in with Apple**, then **Cancel test** or **Approve test**. On approval you should see a Captain nickname. Sign out to return to the guest. The preview disables Google and intercepts all page requests. The hostnames in the address bar match the real flow, but pages come from the test process. Never enter credentials. Close the preview tab to discard its database. No email is sent.

## Checks

- `npm run test:apple` builds the game, exercises the API against a disposable database, verifies Google with the flag enabled and runs phone-size and desktop Chromium simulations. Set CHROME_PATH as above if the bundled Chromium is unavailable. The browser test checks the 303 response and uses the same return URL for a fresh intercepted GET. This keeps redirected requests in the simulator.
- `npm run test:production` covers default-off compatibility with the original Google-only schema.
- `python3 -B deploy/local/check-apple.py` requires local Docker Desktop and the already cached PostgreSQL and Auth images. It uses a separate temporary project, synthetic values and public provider discovery. It checks the pinned Auth image's authorization URL and stops before following it. It cannot verify a Services ID with Apple or test a real code exchange.

## Test evidence and limits

The 23 December 2026 private test on `apple-test.skullybonesgame.com` used the separate Mac Auth database and a minimal test page. Hide My Email and a repeat visit succeeded. The owner reported unlocking their Apple account between attempts. No cause was established. Avoid automated real sign-ins. The temporary Mac test services have been stopped.

The game uses [Apple’s generated button](https://developer.apple.com/documentation/signinwithapple/incorporating-sign-in-with-apple-into-other-platforms) served locally as `public/apple-sign-in.png`. The black button uses sign-in text, en_US, 230 × 46 points at 3× scale, no border and a zero-radius image inside the rounded control. It loads no third-party script.

For WebKit with a matching installed Playwright driver, run `node tests/production-browser.mjs --webkit` and `node tests/production-browser.mjs --webkit --apple` after building. The route interceptor sees requests before WebKit attaches network cookies, so the simulator reads its stored cookies and limits the Apple POST to the secure cross-site flow cookie. Confirm actual cross-site cookie delivery on Safari and Brave on real devices.

[Supabase can link identities by email](https://supabase.com/docs/guides/auth/auth-identity-linking). The application checks the verified identity for this login and locks the player before reading the provider recorded for the UUID. A mismatch rolls back the transaction with guidance to use the original method. A linked account without a first visit fails closed. This does not unlink Auth identities, combine accounts, copy progress or grant Apple administrator access.

## Mac credential maintenance

The owner keeps the signing key and production client file under `~/.skully-bones/apple` with file mode 0600. No secret belongs in the repo, package, web container, or chat. [Renew the client secret](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple) before its expiry. Run commands from the browser repository.

- `node deploy/local/apple-client.mjs check` verifies the current signature, identifier, audience, origin and validity offline. It does not contact Apple.
- `node deploy/local/apple-client.mjs calendar` creates a private calendar file with 30-day and seven-day alerts. Import it only if you want separate calendar alerts. The initial file is `apple-renewal-2027-06-21.ics`. Codex reminders are already scheduled on the owner's Mac for May 22 and June 14, 2027. Reschedule after renewal.
- At renewal only, `node deploy/local/apple-client.mjs renew` writes a separate verified candidate named `client-YYYY-MM-DD.env` by expiry date. It never replaces client.env. Use `check` or `calendar` with that filename as a second argument. Retain the old file privately until the candidate has been installed and verified. If the signing key itself changes, update its identifier before generation.

## Production gate

See the [app-003 runbook](../production/upgrade.md). The owner enabled Apple on December 23, 2026 while [web eligibility](https://developer.apple.com/documentation/signinwithapple/configuring-your-environment-for-sign-in-with-apple) remains unresolved. Use only the production return URL `https://skullybonesgame.com/auth/v1/callback`. Keep the temporary local test overlay and its credentials separate.
