# Owner dashboard

Use [the dashboard](http://127.0.0.1:54324/admin) in the same browser profile as the [local game](http://127.0.0.1:54324/). Sign in to the game as the owner. Refresh an existing game tab to see the Dashboard link. The owner can inspect reports but cannot edit players from the dashboard.

## Local setup

The configured preview reuses its existing owner pin. For a fresh installation, start the Google preview, sign in once, then run `npm run mail:setup` and `npm run admin:setup -- <verified-owner-email>` with the placeholder replaced. Restart `npm run preview:google` to load the pin and dashboard assets. The setup resolves exactly one active, verified Google account, refuses to overwrite an existing pin and confines the reporting login to the local database. Credentials live outside Git in the local Google preview folder. Production will require independent setup and its own UUID.

## Interpreting results

- Overview, Maps and Engagement exclude the owner's account by default. Unlinked guest profiles remain independent. Directory, profiles, live presence and notifications include the owner.
- Periods follow the browser's timezone. Sessions and their active time count in their start period. Attempts count by last move, including resumed attempts. Original timing uses timestamps between moves. Active time caps each recorded interval at 30 seconds. Session details link to the full attempt across sessions.
- Presence uses heartbeats, independently of offline sync. Watch polls for the most recently played attempt every ten seconds. Other visible reports refresh every 30 seconds. The latest board can lag behind play. Replay never grants rewards.
- Wins in aggregate reports require confirmed stars. A recorded win can precede confirmation. Campaign reach counts unique profiles per map. No later map measures reach, not abandonment. Heatmaps count recorded actions on a single layout and mode. Hint context requires a cell on the immediately preceding move.
- Notifications show Resend acceptance, retries and manual review. No resend control or delivery webhook is enabled.
- The local snapshot reads all profile, session and attempt summaries for the small playtest. Replays fetch moves in pages of 500. Review pagination and query costs before scaling beyond that group.

Run `npm run test:admin` with Playwright Chromium available or CHROME_PATH set. The fixture uses a disposable database and simulated sessions. It never signs into Google or sends email.
