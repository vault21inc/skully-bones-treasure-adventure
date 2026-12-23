# Local first-sign-in alerts

Start the [Google preview](README.md) first. Run `npm run mail:setup` once per local database. This provisions a local mail login and retry fields. The worker connects only to loopback on port 54322. No production migration is included.

- `npm run mail:local` reads queue counts without sending. Pending includes items awaiting review.
- `npm run test:mail` uses a disposable database and mock HTTP transport.
- `npm run mail:local -- --once` attempts one real pending notification.
- `npm run mail:local -- --watch` checks every 30 seconds until stopped with Ctrl+C.

Resend verified notify.skullybonesgame.com using the Cloudflare records below. Leave inbound mail disabled. Store a domain-restricted sending key in `~/.skully-bones/google-local/resend-development.key` with owner-only access. Keep any production key separate. The local worker sends only to vincent@vault21inc.com from Skully Bones <alerts@notify.skullybonesgame.com>. Messages have a [DEV] prefix and omit the inactive administrator link.

An accepted API response with an ID sets sent_at. Inbox delivery must be confirmed separately. Review private.account_visits and local_mail.mail_review after repeated failures. Claims expire after five minutes. Automatic attempts stop after five claims or 23 hours from the first attempt, inside [Resend's 24-hour deduplication window](https://resend.com/docs/dashboard/emails/idempotency-keys). Check the provider history for prior acceptance before any manual retry.

## DNS for the sending domain

Cloudflare hosts three DNS-only records for this Resend configuration in North Virginia. Use the current provider dashboard for the public key if it rotates.

| Type | Host relative to skullybonesgame.com | Content |
| --- | --- | --- |
| TXT | resend._domainkey.notify | DKIM public key from Resend |
| CNAME | rsend.notify | rsend.forge.rmta.net |
| CNAME | send.notify | send.forge.rmta.net |
