# BUD & THINGS — Baseline audit (Phase 1)

> **Update 2026-12-22.** This is the 20 Dec baseline. Most findings are now fixed; current status is in `13-Bug-Register/bug-register.md`.
Date 2026-12-20 · Branch `qa-audit-phase1` · Auditor: Claude (QA) · No fixes, no merges, no deploys.
Environments: local preview + mock database; live site read-only (GET only). Limits: no real phone, no Safari; Cloudinary, Razorpay, Supabase dashboard not reachable from my sandbox; product photos do not load in my browser (sandbox limit, not a bug).

## 1. Executive summary
The shop is a working, well-tested one-file web app with a real backend. All 24 automated checks I ran locally passed, and read-only checks of the live site found **no critical defect**. What is wrong is mostly **information and content**, not broken code: delivery promises disagree (BT-001), policy pages still carry a "template, get it checked" notice (BT-002), several placeholder tiles remain, and the 404 page is GitHub's. Of the outside audit's 14 points: 4 confirmed (delivery, template notice, checkout facts, no reviews), 7 partly or mixed, 3 not reproducible (button contrast, decorations covering text, basic accessibility) (details: `13-Bug-Register/outside-audit-verification.md`). The biggest missing piece for safe testing is **a staging site**.

## 2. What I executed vs only read
| Executed | Result |
|---|---|
| Local: secret scan (830 files), syntax check (89 scripts), 7 unit/logic tests, page audit (13 pages × 2 widths), 15 browser tests (flow, photo fallback, consent, shipping, address, phone sizes, claims, touch targets, search, real links, countdown, festive deco, pair saving, product page, SEO fields) | **All 24 passed** (`local-test-results-2026-12-20.txt`). Note: PIN-lookup host was blocked in my sandbox. |
| Live, read-only: status codes of 15 URLs, response headers, sitemap (79 URLs), rendered text of 12 pages, H1/overflow/console on 10 pages × 2 widths, contrast scan of buttons/links/inputs, 6 screenshots | Findings in the bug register |
| Only read in code | checkout steps, offer rules, cart fee, Edge Functions, schema, CSP |
| Not tested | payments, orders, sign-in, Owner view, emails, Shiprocket, DB writes, load, security scans, real devices, Safari, Lighthouse on live |

## 3. Page inventory (live sitemap, 79 URLs)
Home · /shop/ · /handcast-trays/ · /gifting/ · /gifts-under-999/ · /feeling/ · /ritual/ · /story/ · /why/ · /journal/ · /faq/ · /help/ · /bulk/ · /share/ · /giftcard/ · policies: /privacy/ /terms/ /shipping/ /refunds/ · 52 candle pages `/candles/<name>/` · 9 handcast pages `/handcast-trays/<name>/` (the 55 pieces; a few sit in more than one list count, sitemap total 79). Not in sitemap: occasion pages (`/#occ-…`), cart, checkout, account, Owner view (`#admin`). `/returns/`, `/favicon.ico`, `/collections/all` are 404. Console on live: only blocked-image errors from my sandbox.

## 4. Module inventory
Home (hero carousel, offers strap, categories, new arrivals, festive layer) · Shop + filters + creative search · Product page (photos, price, offers, pair card, PIN check, accordions, reviews, JSON-LD) · Cart / checkout (sign-in, contact, delivery, payment: UPI QR / Razorpay, gift options, codes, Bud Points) · Account (orders, reviews, gift reminders) · Gifting + occasions + gift cards + bulk enquiries · Policies and help · Festive layer (lights, countdown, characters) · Owner view (products, photos, text, SEO, orders, shipping, settings, import, backup) · Build/rebuild pipeline · Edge Functions (pay, delivery, notify, rebuild) · Email templates (18 tested).

## 5. Findings and risks (ranked)
1. **Delivery promise inconsistent (P1, BT-001)** — owner decision needed before Christmas cutoffs matter (5 days left).
2. **Policy pages show the draft notice (P1, BT-002)** — owner/CA decision.
3. **No staging (risk)** — payment/order/auth/API/security tests cannot be done safely.
4. **Live deploy state not recorded (risk)** — DEPLOYED_STATE.md rows say "Not recorded"; code and live may differ.
5. **Security headers partial; backups manual (risk, from earlier audit, not re-verified)**; CSP only as meta tag.
6. Medium/low: default 404, no image dimensions, 13 hero slides, duplicate PDP size line, duplicate filter chips, placeholder tiles, missing founder block, SEO titles generic, occasion URLs are hash links.
Working well (evidence): single H1 everywhere; no sideways scroll at 360/1280; skip link; no low-contrast buttons found; all 12 policy/content pages load; sitemap and robots live; product pages have canonical and JSON-LD; images have alt text and 76% are lazy-loaded.

## 6. Missing information
Approved dispatch/transit/cutoffs; real burn tests; Ashi's photo/bio; WhatsApp decision; which Supabase functions/cron are really deployed; Razorpay/Shiprocket mode; approved price/MRP record for price checks.

## 7. Phase 2 plan (needs your approval)
1. Owner decisions (delivery rule, policy note, WhatsApp, tagline). 
2. Staging: build per T-008 (separate Supabase, Razorpay test mode); then run payment, order, auth, RLS write, rate-limit and function tests there.
3. Local/live-read-only: responsive matrix (9 widths), axe accessibility, keyboard-only checkout, Lighthouse (owner's report or allowed host), link crawl, SEO audit, content/brand audit, full CI test list.
4. Write missing specs in `QA-AUDIT/04-Test-Cases`; add to a QA workflow without changing the existing audit.
5. Bug register review with Anuj/Abhishek/Ashi; fixes in separate branches only after approval (Phase 3), then regression (Phase 4) and sign-off (Phase 5).
Pointers: architecture `02-Architecture-Review/architecture.md`; strategy `03-Test-Strategy/test-strategy.md`; bugs `13-Bug-Register/`.
