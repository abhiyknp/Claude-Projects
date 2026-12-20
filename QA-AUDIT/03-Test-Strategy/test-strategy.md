# Test strategy (plan). Nothing in this file is a test result unless marked "executed".
Date 2026-12-20 · Roles: Claude QA; Anuj technical; Abhishek business; Ashi product/brand/policy.

## 1. Production-safe boundary
Allowed on budandthings.com: loading public pages, reading rendered text and styles, screenshots, sitemap/robots/headers via GET/HEAD, one pass per page. Not allowed: payments, test orders, sign-in attempts that send email, form submits, load, security scans, anything that writes. All of that goes to local preview + `mock-supabase.js` now, and to staging later.

## 2. Environments
| Env | Status | Use |
|---|---|---|
| Local preview (`preview.sh`) + mock DB | exists | UI, flows, visual, accessibility, existing tests |
| Live (read-only) | exists | smoke, content, SEO, headers, responsive look |
| **Staging** (own site, own Supabase, Razorpay test mode, test Shiprocket/Resend) | **missing** (T-008) | payments, orders, API/DB write tests, auth, rate limits, security, load |
| Throwaway Supabase project | possible now (owner did one for the backup restore test) | schema/RLS/SQL tests |

## 3. Test categories and approach
| Area | What | Tools (existing first) | Phase 2 can do now? |
|---|---|---|---|
| Smoke / regression | home, shop, PDP, cart, checkout steps, account, Owner view | `test-flow.js`, 50+ `test-*.js` (all listed in audit.yml) | Yes, local |
| UI / responsive | 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920; no sideways scroll, overflow, tap size | Playwright, `audit.js`, `test-phone-sizes.js`, `test-touch-targets.js` | Yes, local + live read-only |
| Cross-browser | Chromium, Firefox, WebKit (Playwright engines; emulation, not real Safari/Edge) | `cross-browser.yml`, `test-browsers.js` | Partly (engines only) |
| Accessibility | WCAG 2.2: contrast, focus, labels, errors, keyboard, skip link | `audit.js`, add axe-core, manual keyboard pass | Yes |
| Content / brand | names, prices vs sheet, tagline, banned words ("family"), claims | `test-claims.js`, `catalogue-live.js`, manual checklist | Yes (prices need owner's approved record) |
| SEO | titles, descriptions, canonicals, sitemap, robots, redirects, JSON-LD | `test-real-links.js`, `test-seo-fields.js`, link crawler (read-only GET) | Yes |
| Performance | Lighthouse mobile/desktop, LCP/CLS/INP, image weights | Lighthouse in CI or owner's PageSpeed (sandbox cannot reach Cloudinary) | Partly; real numbers need unrestricted network |
| Functional – orders | cart, offers stacking, pair saving, shipping fee, place order, pay wait | `test-pair-saving.js`, `test-shipping.js`, `test-pay-wait.js`, `test-place-order.sql` | Local (mock) now; real path needs staging |
| API / Edge Functions | `pay`, `delivery`, `notify`, `rebuild`: methods, validation, auth, errors, signature checks | `test-functions.js/.mjs`, Newman against staging | Static/unit now; live calls need staging |
| Database | schema, constraints, RLS read AND write, rate-limit functions | `test-sql.sh`, `rls-probe.js`, throwaway project | Yes, throwaway project |
| Security | secrets scan, CSP, headers, XSS/inputs, auth, session, rate limit, npm/vendor advisories | `scan-secrets.js`, `test-csp.js`, `vendor-advisories.yml`, ZAP baseline on staging only | Code review + scans now; active scans staging only |
| Load | cart/checkout/PDP under load | k6 on staging only, owner authorisation | No (no staging) |
| Business journeys | Home→Category→PDP→Cart→Checkout; Gifting→PDP; Social→PDP; Contact; delivered order→review | Playwright specs in `QA-AUDIT/04-Test-Cases` | Local; live read-only up to cart |

## 4. Test case inventory (existing automation, mapped)
57 files in `bud-and-things/tools/test-*`. Passed locally on 2026-12-20: 24 of the ~60 run in CI (list in `01-Baseline-Audit/local-test-results-2026-12-20.txt`). Not yet run in Phase 1: remaining `test-*` UI files, cross-browser, `lint.js`, SQL tests (need Postgres), `test-backup*`. Gaps (no automated test found): founder/story content, journal, 404 page, delivery estimate vs policy wording, mobile header brand, checkout error messages on the live build, keyboard-only checkout, Owner view roles, image dimensions, Lighthouse budgets. Phase 2 will add specs in `QA-AUDIT/04-Test-Cases` rather than duplicating existing ones.

## 5. Acceptance criteria (proposed, for owner approval)
No console error on any page at 360 and 1280 px except the known Cloudflare analytics CSP line; no sideways scroll; contrast ≥ 4.5:1 for text; tap targets ≥ 44 px; one H1; all links 200 (or intended redirect); every delivery statement equals the owner-approved rule; no placeholder text; payment confirmed only server-side (proved in staging by tampering test); RLS: anonymous read and write blocked on private tables; Lighthouse mobile performance target agreed with owner (baseline first).

## 6. Dependencies and access needed
Staging site + Supabase + Razorpay test keys (owner/Anuj); Cloudinary host allowed in my sandbox (or owner's PageSpeed/Lighthouse report); `api.postalpincode.in` allowed (PIN lookup was blocked in local tests); owner decisions listed in the baseline report; read-only Supabase dashboard check of deployed functions and cron (Anuj).
