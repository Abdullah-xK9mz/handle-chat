# Security pass, December 2026

What the review flagged, what changed in the app, and what still needs a decision.

## 1. Session tokens live in localStorage
Supabase keeps the session in the browser. The site is static on GitHub Pages, so an
HttpOnly cookie would need a server that sets it; there is none.

What changed:
- The only `dangerouslySetInnerHTML` in the app is gone (the inline tools config is now
  `public/mx-config.js`).
- Message text is rendered as text everywhere (React escapes it); the bold renderer builds
  React nodes, not HTML.
- Link previews only accept `http:` and `https:` URLs, and every outbound link carries
  `rel="noopener noreferrer"`.

Still open: a strict Content-Security-Policy. It has to be tested against the fonts, the
Supabase endpoints and the storage bucket before it ships, and it cannot be fully enforced
from a `<meta>` tag.

## 2. Sign-out did not always reach the server
Sign-out now calls `/auth/v1/logout?scope=global`, retries once, and if both attempts fail it
remembers the access token and retries on the next page load while the token is still valid.
The local session is still cleared either way, so the person is signed out of the device
immediately.

What that does and does not do: global scope revokes the refresh tokens for every session on
the account, so a copied refresh token cannot mint a new access token. An access token that
was already issued is a signed JWT and stays usable until it expires, an hour by default;
this call does not revoke it. The edge function asks `/auth/v1/user` on every request and
current Supabase versions refuse a token whose session was revoked, so the window is usually
shorter than an hour in this app, but the guarantee to rely on is the refresh-token
revocation, not the access token dying at once.

## 3. Device bans could be skipped by sending a new device id
`supabase/migrations/20261205000001_security_events.sql` adds (does not change anything
existing) a `security_events` table plus two functions: one to log an event with account,
device id and IP, and one to check whether any of the three is under an active ban.
The edge function should log every sign-in and check the restriction on account and IP as
well as the device id, treating the device id as one signal among three.
The migration is not applied.

## 4. Password recovery over WhatsApp
No code change. Support should ask a question only the owner can answer, log every recovery
request with who handled it and when, and never change a password on the strength of a chat
message alone.

## 5. Two tabs refreshing the session at once
Refreshing now takes a cross-tab lock (`navigator.locks` when available, a storage mutex
otherwise). The tab that wins refreshes; the others wait, then reuse the stored session
instead of rotating the refresh token a second time and signing the person out.
