# Local Google sign-in

For the separate disabled-by-default Apple flow, see [Local Sign in with Apple](apple.md).

Run `npm run preview:google` from the browser game repository with Docker Desktop running. Use [the local game](http://127.0.0.1:54324/) and choose **Sign in with Google**. Use the exact IP address, in a normal Chrome window. Choose an authorized test account. Cancel to stay a guest. The game offers a permanent link only for a guest with a started campaign after syncing. Declining preserves the guest for sign-out. Signing out of the game leaves Google signed in.

The setup checks the development web credential at `~/.skully-bones/google-local/development.json` or copies a matching download from the project root on first use. Keep the JSON and generated keys private. The local project uses PostgreSQL on 54322 and [self-hosted Supabase Auth](https://supabase.com/docs/guides/self-hosting/self-hosted-oauth) on 54323. All three ports bind to loopback. The Google callback is `http://127.0.0.1:54324/auth/v1/callback`. Fastify forwards it to Auth and consumes the [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow) code for the fixed game return URL internally. Only the opaque game session and temporary verifier use HttpOnly cookies. Treat the local Docker volume as sensitive because it contains session tokens. Avoid sharing the browser profile with unrelated loopback services since cookies span ports.

Run `npm run test:google` for the isolated callback test. To verify a live login, check the account name, reload, sign out and sign back in. Confirm the same awards and account return. The preview merges awarded progress. Resuming another device's unfinished run and syncing shop changes are separate work. First visits queue locally without sending mail. Administrator access requires a separate local owner pin.

Stop the preview with Ctrl+C and run `python3 -B deploy/local/setup.py stop` to stop the local containers while keeping data. The default offline game and disposable guest preview do not enable Google. This setup does not provision production or DNS.

[Owner dashboard setup and report definitions](dashboard.md)
