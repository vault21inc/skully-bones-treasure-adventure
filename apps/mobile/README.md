# Skully Bones for iOS and Android

**[Launch priority](../../docs/implementation-plan.md#mobile-checkpoints) · iOS first.** The current prototype runs in Expo Go. The next iPhone checks cover layout, VoiceOver and save recovery, followed by a standalone iOS build and a TestFlight beta. Android shares the same game code and has a separate release schedule.

[M2 is in progress](../../docs/implementation-plan.md#m2-progress). Play Maps 01, 15 and 25 in the local React Native app. Tap an empty square to mark it and an X to erase it. Drag to extend either operation. Double-tap an empty square to dig. The **?** button opens the rules, sound effects and haptics settings.

Switch maps at any time. Each map keeps its own attempt and best score on this device. Restart replaces only the selected attempt. The first clear pays 30, 60 or 100 prototype coins for one, two or three stars. Replays earn only the difference for a better score. There is no account, purchase or transfer to the browser.

## Shared code and content

- [The game entry point](../../src/game.ts) exposes the rules, hints, scoring and versioned campaign layouts used by the browser and the server. Keep platform APIs in each client.
- [Map metadata](preview.ts) selects stable map IDs. [The board](Chart.tsx) passes coordinates to the [touch handler](touch.ts). The [mobile game](voyage.ts) applies those moves through the shared rules.
- [Local storage](useVoyage.ts) uses Expo SQLite under `skully.mobile.prototype.v1`. The snapshot includes the selected map, runs, undo stacks, clues, results and settings. If it cannot be read, the app displays a warning and protects the original from overwrite. Play during that session is temporary.
- [Feedback](feedback.ts) uses Expo Audio and Haptics. The 12 bundled WAV files come from the browser’s own [music and dig sounds](../../src/music.ts). To refresh them after a score change, run `node tools/mobile-cues.mjs` from the repository root with an existing Playwright Chromium or `CHROME_PATH`. Normal builds use the checked-in samples.
- [Metro](metro.config.js) reads the shared source, artwork and published level folders in place. Include any new level folder when extending the campaign. Keep the repo root, credentials, server and admin dashboard out of the app.
- The mobile project has its own [npm manifest](package.json) and lockfile. The browser and production container remain independent of Expo.

## Local checks

Ask the owner before any installation, including missing SDKs, simulator clients or additional packages. The initial mobile dependencies and the M2 additions of Expo Audio, Haptics and SQLite were approved for this folder. On a fresh checkout, the mobile dependency restore command after approval is `npm ci --ignore-scripts --no-fund --no-audit` from this directory.

From the repository root, use the existing dependencies for the shared and browser checks.

```sh
npm test
npm run build
node tests/mobile-browser.mjs
npm run test:browser
npm run test:api
```

`npm test` includes `npm run check:core`, which uses only ECMAScript library types. The [three-map comparison](../../tests/mobile-browser.mjs) reads the local browser build and checks the board, stars and payout after each dig against serialized mobile attempts. The browser checks accept `CHROME_PATH` for an existing Chromium binary. The API check uses a disposable database.

From `apps/mobile`, check the native source and export local bundles.

```sh
npm run typecheck
EXPO_OFFLINE=1 npm run bundle
```

The ignored `dist/metadata.json` lists the iOS and Android bundles and assets. This step creates no IPA or APK and performs no signing or upload.

## Run the existing virtual devices

From `apps/mobile`, start the project-local server and keep the terminal open.

```sh
EXPO_OFFLINE=1 EXPO_NO_DEPENDENCY_VALIDATION=1 npm start -- --go --port 8093
```

**iOS.** Use the iPhone 17 in Device Hub. The iPhone 17 Pro has an older Expo Go client. Check for pending Xcode setup before using simulator commands. Even listing devices through `xcrun simctl` can run Xcode's first-launch installer after an upgrade. With the simulator already booted, the tested CoreSimulator utility can open the project directly.

```sh
SIMCTL=/Library/Developer/PrivateFrameworks/CoreSimulator.framework/Versions/A/Resources/bin/simctl
"$SIMCTL" openurl "iPhone 17" exp://127.0.0.1:8093
```

**Android.** Start the existing virtual phone in a second terminal. This uses the SDK under the home directory and leaves shell startup files unchanged.

```sh
export ANDROID_HOME="$HOME/Library/Android/sdk"
"$ANDROID_HOME/emulator/emulator" -avd Skully_M1 -port 5582 -no-metrics -no-snapshot -camera-front none -camera-back none
```

After Android finishes booting, use another terminal. Check that the first command after the assignment reports `Skully_M1`.

```sh
ADB="$HOME/Library/Android/sdk/platform-tools/adb"
"$ADB" -s emulator-5582 emu avd name
"$ADB" -s emulator-5582 reverse tcp:8093 tcp:8093
"$ADB" -s emulator-5582 shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:8093 -p host.exp.exponent
```

After testing, remove the mapping with `"$ADB" -s emulator-5582 reverse --remove tcp:8093`, shut down the test devices and stop Metro with Control-C.

## Run on a physical iPhone

Use a trusted private network shared by the Mac and iPhone. Check for a compatible Expo Go client on the phone first. Ask the owner before installing or updating anything.

1. In Expo Go, tap the account icon and sign in. [Expo requires the same account in Expo Go and the CLI on a physical iPhone](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/). This is separate from a Skully Bones player account.
2. In `apps/mobile`, run `./node_modules/.bin/expo whoami`. If needed, use `./node_modules/.bin/expo login --browser` and complete sign-in privately. These commands use the existing project CLI.
3. Start Metro with `EXPO_NO_DEPENDENCY_VALIDATION=1 ./node_modules/.bin/expo start --go --lan --port 8093`. Leave `EXPO_OFFLINE` unset so the CLI can verify the account. Keep the terminal open for the playtest.
4. Scan the QR code using the iPhone Camera. Open in Expo Go and allow local network access if prompted. If the phone shows an account mismatch, check both sign-ins before retrying. If the phone times out, open `http://<Mac Wi-Fi address>:8093/status` in Safari. A reachable server returns `packager-status:running`.
5. Look for Biscuit Beach, three hearts and zero of eight coins on a fresh launch. Use the checklist below. When testing is complete, stop Metro with Control-C.

## Gameplay checks

Check iOS and Android separately. Stop at any prompt to install a client or tooling and get approval first.

| Map | Chapter | Size | Difficulty | Hearts |
| --- | --- | --- | --- | --- |
| 01 | Biscuit Beach | 8×8 | Easy | 3 |
| 15 | Crooked Cove | 10×10 | Hard | 3 |
| 25 | Dead Man’s Lagoon | 12×12 | Master | 2 |

1. On Map 01, tap, erase, drag across an existing mark and undo one cell. Double-tap an empty square. Check that the dig leaves no temporary mark in undo history. Miss once and find a coin to verify the full heart refill. Finish with two stars.
2. On Map 15, cancel Clack once, then confirm the one-heart fee. Mark the yellow targets and ask again for free. Blue dots show the alternatives. Find a coin and verify there is no refill. Check the next hint costs a heart and Clack refuses the last one.
3. On Map 25, test edge squares, fast diagonal strokes and a second finger. Rotate both ways. Lose both hearts, retry, then solve without a miss. Replay a perfect clear to check that it pays zero extra coins.
4. Across all three, check Skelly’s reactions, sound cues, haptics and both switches. Background the app during a pending tap. Force-close and reopen after a saved hint or miss. Check the board, hearts, undo, selected map, result and preferences. Repeat after switching maps.
5. Check VoiceOver and TalkBack navigation. Each square should announce its row, column, island, state and any clue. Activation marks or erases. The custom **Dig** action is available on empty squares.
6. Record device, OS, client version, missed or accidental digs and feedback quality in the [implementation plan](../../docs/implementation-plan.md#m2-progress). Prioritize the iPhone checks. Track physical Android testing and the browser playtest separately.
