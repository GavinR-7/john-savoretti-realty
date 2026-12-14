# T-3013: Savoretti preview lead form returns 503

Checked at PR #6 head `d30a012` (alias `john-savoretti-realty-git-builder-t-2351-turnstile-gavin-7.vercel.app`).

## Cause: environment, not code

`lib/formSpam.ts:50` returns 503 when either `TURNSTILE_SECRET_KEY` or `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is unset. Both are unset in the Vercel project `john-savoretti-realty`.

Vercel project env metadata (names and targets only, nothing decrypted) lists just these keys, so nothing Turnstile- or email-related exists in any target:

| Key | Targets |
|---|---|
| `DATABASE_URL`, `MLSGRID_API_URL`, `MLSGRID_TOKEN` | preview, production |
| `BLOB_READ_WRITE_TOKEN`, `BLOB_STORE_ID`, `BLOB_WEBHOOK_PUBLIC_KEY` | development, preview, production |

Missing everywhere: `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `LEAD_TO_EMAIL`, `LEAD_FROM_EMAIL`, `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`.

The other 503 in the same path, `lib/formSpam.ts:68` (siteverify fetch failed or timed out, message "Security verification is unavailable"), is not what a body saying "not configured" means.

## Reproduction (local, no network, nothing sent)

The code at `d30a012` ran under `next dev` with all four vars unset (the same state Preview is in). The request body was a dummy: example.invalid address, dummy token, `renderedAt` far in the past. The route stops at Turnstile, before any email code.

```
POST /api/lead   content-type: application/json
{"name":"Test Probe","email":"probe@example.invalid","message":"preflight probe, never delivered","renderedAt":"1","turnstileToken":"dummy"}

HTTP/1.1 503 Service Unavailable
{"ok":false,"message":"Form security is not configured. Please contact us directly.","error":"Form security is not configured. Please contact us directly."}
```

Server log line: `{"event":"contact_spam_rejected","reason":"turnstile","count":1}`.

Note: every field in the body must be a string (`isSaneShape`, `app/api/lead/route.ts:79`), otherwise the route returns 400 "Bad request" before Turnstile runs.

The deployed alias itself is behind Vercel SSO, and no probe was sent to it. Runtime logs were not read.

## What Gavin must set, and where

Vercel dashboard, project `john-savoretti-realty`, Settings, Environment Variables:

1. Preview target only: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`, set to Cloudflare's published Turnstile test keys (see `BUILD_NOTES.md` on PR #6). This takes the 503 away.
2. Preview target: `RESEND_API_KEY` and `LEAD_TO_EMAIL`. Without them the form's next failure is a 500 "We couldn't send that just now" (`app/api/lead/route.ts:150`). Point `LEAD_TO_EMAIL` at a test inbox, not John's, for Preview.
3. Production, for launch (values from the Cloudflare dashboard, widget type Invisible, hostnames for prod and preview): real `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`, plus `RESEND_API_KEY`, `LEAD_TO_EMAIL`, `NEXT_PUBLIC_SITE_URL`. A redeploy is needed after setting them, since `NEXT_PUBLIC_*` is baked in at build time.

## Risk to expect after step 1 (not verified)

The server requires siteverify to return `action === "contact"` and `hostname` equal to the request hostname (`lib/formSpam.ts:62-63`). Cloudflare's dummy test keys may return a fixed hostname or action, which would turn the 503 into a 400 verification error on Preview. PR #6's `BUILD_NOTES.md` also says this is unchecked. I did not call Cloudflare to test it. If it happens, the fix is code (relax the hostname/action check for Preview only, behind an explicit env flag) and belongs on a stacked PR. It should not go on the pinned PR #6 branch.

## Not done

No code change. No Production env change. No real lead submitted. No secret read or printed.
