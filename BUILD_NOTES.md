# Build notes

## T-354: accepted contact submission counts (2026-10-24)

After Resend accepts an email, the endpoint emits exactly one JSON line through
the same console.info sink as rejection events:

`{"event":"contact_submitted","timestamp":"<ISO-8601 UTC>","site":"john-savoretti-realty","outcome":"accepted"}`

The site ID is a fixed code constant, never an incoming host or form value.
No name, email, phone, message, token or request data is included. Count these
events to measure accepted submissions alongside rejection counts. Provider
acceptance does not prove inbox delivery, a unique person or a confirmed sale.
Missing configuration, spam/validation rejection and failed email delivery
produce no contact_submitted event. Tests check one exact event on success,
its timestamp/site/outcome, and no success event for configuration/provider/
transport failures. The focused security/route suite now has 23 cases.

## T-320: contact form spam protection (2026-10-23)

`FormProtection` supplies a hidden honeypot, mount timestamp and invisible
Turnstile token. The server requires a timestamp at least three seconds old,
validates the token with Cloudflare Siteverify, and checks hostname and the
`contact` action. The timestamp is a heuristic a script can forge; it is not an
authentication claim. Business fields are independently validated with server
Zod. Zod is the only added runtime dependency in the client repos and is not
imported into the browser bundle. The shared implementation is copied into
each repo to keep deployments independent.

Missing either Turnstile key fails with a clear 503; there is no development
or production bypass. Verification failure, expiry and network errors reject
the submission before email. After every API attempt the widget resets for a
fresh one-use token. Script failure and missing tokens preserve typed values
and allow retry or direct contact. Widget IDs are scoped to the form, so two
forms on one page do not share a token. A privacy notice references Cloudflare's
Turnstile Privacy Addendum, required for Invisible mode.

Read spam counts: in retained server logs, filter `contact_spam_rejected` and
sum `count` grouped by `reason` (`honeypot`, `too_fast`, `turnstile`, `zod`) for
the same date range before/after. Every log is one increment, not an in-memory
total that resets at cold starts. Logs omit form data, IPs and tokens. Counts
include invalid user input and security misconfiguration; they are rejection
counts, not proof that every rejected visitor was a bot. Before deployment no
baseline rejection counts exist. Retention depends on the hosting plan; export
logs for comparisons longer than its retention window.

Run `npm test` with Node 24+ (native TypeScript stripping and module hooks).
Tests fake Siteverify and email delivery and cover all four rejection reasons,
missing keys, missing/expired tokens, hostname/action mismatch, outage, invalid
JSON and the verified email path. They never contact external providers.

Cloudflare setup: https://developers.cloudflare.com/turnstile/get-started/ .
Gavin creates the widget and sets `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (public) and
`TURNSTILE_SECRET_KEY` (secret) separately for Preview and Production. Public
keys are compiled into the bundle, so a key change requires a new build. Add
the exact preview hostname to the widget before testing that preview; do not
disable hostname checks. No account changes, real sends, merges or production
deployments were performed for this task.

## T-2365 review fixes (from the T-2363 review of #6)

- Turnstile stays fail-closed: with the keys unset, `/api/lead` returns 503 by design. This is deliberate and has no preview bypass.
- For Preview, set Cloudflare's published Turnstile test keys in the Preview environment only (`NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`), so the form can be exercised in a preview. Whether the test keys satisfy the server's hostname and action check is not verified here; check it on the first preview. Real keys go in Production only.
- The real widget must be the Invisible type, with the production and preview hostnames on its allowlist.
- `package-lock.json`: trimmed the six `@tailwindcss/oxide-wasm32-wasi` nested optional entries (regeneration noise). The diff against `launch-prep` is now only the zod direct dependency, the zod 4.6.7 bump and the nested zod 4.1.11 for `@vercel/cli-config`.
- `.env.example`: `LEADS_TO_EMAIL` corrected to `LEAD_TO_EMAIL`, the name the route reads.
- No env changes were made and nothing was merged.

## Error page for a failed route (app/error.tsx), 2026-12-18

Found by building the launch branch with the database unreachable: the home page, /buy, /rentals, /commercial and every area page read listings while rendering and had nothing to catch a failure, so a database outage (or a wrong `DATABASE_URL`) showed Next's bare "Application error" page with no phone number. `app/error.tsx` now shows both office numbers and a "Try again" button inside the normal header and footer.

- It makes no promise about when listings return and no claim about office hours.
- It only logs the error digest, which matches the server log. No error text reaches the page.
- The response status is still 500, which is correct: search engines should not index the fallback.
- Not done here: letting the home page render its other sections when only listings fail. That needs a decision on what the hero shows with no listings.
- Checked with a production build and a placeholder database address at 360, 390, 430 and 1280 px: fallback renders with header, footer, two phone links and the retry button, no sideways overflow; /agents, an agent page and /privacy still return 200. Fonts were mocked for the local build (the same faces from npm), so no Lighthouse numbers are quoted from it.
