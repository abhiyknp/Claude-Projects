# Architecture review (read from the repo; live behaviour checked read-only)
Date 2026-12-20 · Scope: repo `main` · Executed: file reading, `curl` of public pages, local tests (see baseline report). Not executed: anything against Supabase, Razorpay, Shiprocket, Resend (no access, and not allowed on production).

## Stack
- **Front end:** one file `bud-and-things/prototype/index.html` (6,752 lines, plain JS, no framework, no build step) plus `db.js`, `import.js`, `invoice.js`, `festive.js/.css`, `room3d.js`, `products3d.js`, `config.js` (public values). three.js r160 and qrcode are vendored in `prototype/vendor/` (versions in `VERSIONS.md`, checked by `check-syntax.js`). No `package.json`; no npm dependencies in the app.
- **Shop and Owner view** share the file: Owner view is at `#admin`; day-to-day content is edited there.
- **Build:** `.github/workflows/pages.yml` runs `tools/build-*.js/py` (shop data, catalogue, real links + sitemap, share pages, prerender of the Coming-soon screen), then deploys to GitHub Pages. Live HTML is a ~178 KB single shell for every page; real paths are served by pages written per product, category and page. Daily rebuild; the build now fails rather than deploy a degraded site (audit F-22).
- **Hosting:** GitHub Pages behind Cloudflare (Free): DNS, SSL Full (strict), response-header rule (nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy), HSTS 1 day. CSP is a meta tag, not a header. Live headers seen today: cloudflare, HSTS max-age=86400, X-Frame-Options DENY, nosniff, cache-control max-age=600.
- **Backend:** Supabase: Postgres (28 `create table`, RLS on 28 statements in `schema.sql`), email-code sign-in (6 digits), 5 Edge Functions: `pay` (Razorpay, server-side payment confirmation), `delivery` (Shiprocket), `notify` (Resend email, scheduled by pg_cron/pg_net), `rebuild` (triggers site rebuild after saves, needs a GitHub token secret), `_shared`.
- **Third parties:** Razorpay, Shiprocket, Resend, Cloudinary (photos), UptimeRobot (email alerts), optional Meta Pixel / GA (empty), Cloudflare Web Analytics (blocked by CSP, console error only, owner accepted).
- **Auth:** customers by emailed code; Owner view behind sign-in + two-step (owner-reported on since 2026-11-17).
- **Tests and CI:** 57 `tools/test-*.js/.sh/.sql` files, `audit.js` (13 pages × 2 widths), `scan-secrets.js`, `check-syntax.js`, `lint.js` (ESLint), `rls-probe.js`; workflows: audit, cross-browser, deploy-functions, pages, uptime, vendor-advisories; Dependabot configured.

## Observations
1. **Single 6.7k-line file** carries shop + Owner view; high change risk, but the existing tests are broad. Good as is for now.
2. **Live state outside the repo** (tables, functions, secrets, cron) is "Not recorded" for most rows in `supabase/DEPLOYED_STATE.md`: what is live can differ from the code. Needs a read-only check by Anuj/owner.
3. **No staging.** Test orders and Razorpay tests share production (backlog T-008). This blocks safe payment, order and security testing.
4. Delivery estimate is computed in the browser from one text setting (`deliveryDays`) and ignores packing time (BT-001).
5. Content gaps depend on the owner, not code: legal note, founder photo, journal photos, packaging photos.
6. Security headers are partial (no CSP header; HSTS short). Owner-reported RLS probe passed on 2026-11-03; writes not tested.
7. Doc drift: CLAUDE.md line count (BT-013).
