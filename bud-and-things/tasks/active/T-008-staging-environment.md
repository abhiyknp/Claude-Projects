# T-008: Staging environment (test first, then live)

- **Status:** active (planned, not started). Owner asked for it on 2026-12-04; top priority after the launch week settles.
- **Opened:** 2026-12-04
- **Area:** shop | database | payments | delivery
- **Links:** `BACKLOG.md` T-008. Related: `WORKFLOW.md` (how to build, test, publish), `../supabase/README.md`

## Goal
Every code change is built, tested and looked at on a separate **staging** site first. The owner approves it there, and only then does it go to budandthings.com. Test orders and test payments never touch the live database or take real money.

## How it works today
Session branch → pull request → the "audit" check (automatic tests) → owner says "merge" → main → live. There is no place to look at a change before it is live.

## The plan
1. **Branches.** Work happens on the session branch. A pull request into **`staging`** deploys automatically to the staging site. When the owner approves it, `staging` is merged into **`main`**, which publishes to budandthings.com. Only the owner approves that last step (GitHub "production" environment with a required reviewer on the deploy job).
2. **Staging site address.** `staging.budandthings.com` (Cloudflare DNS, same as the live site). Hosting stays on GitHub Pages in a second repository `budandthings-staging`, deployed by a workflow from this repository, **or** moves to Cloudflare Pages, which gives a preview link per pull request. Decide at the start (see "Decisions" below).
3. **A separate database and payment setup for staging.** A second Supabase project (the free plan allows two) with `schema.sql` run on it, the Edge Functions deployed to it, Razorpay in **test mode**, Shiprocket in test or switched off, Resend with a test sender or switched off. `prototype/config.js` is chosen by address: staging address → staging Supabase and test Razorpay key; budandthings.com → live.
4. **Safety.** The staging page shows a visible "STAGING, test site" strip, has `noindex` and a `Disallow: /` robots file, and a reminder that nothing there is real. The Coming soon page stays off so the team can shop freely.
5. **Order of work for any database change.** The SQL file runs on the staging database first, is tested there, and is then run on the live database by the owner.
6. **What does not change.** Owner view edits (text, products, prices, photos) still go straight to the live database. Staging covers code and database structure only.
7. **Tests.** The existing CI audit runs on every pull request, plus a small "staging smoke test" after each deploy (home loads, a test order reaches Paid, an invoice is made).

## Owner steps (about 1 hour, once)
- [ ] Create a second Supabase project named `budandthings-staging`; give Claude its URL and public key (never the secret keys) and run `schema.sql` on it.
- [ ] Razorpay: switch to Test mode, create test API keys and a test webhook for the staging functions.
- [ ] Cloudflare: add a DNS record for `staging` (Claude gives the exact value).
- [ ] GitHub: add a `production` environment with yourself as the required reviewer (Claude gives the click-by-click).
- [ ] Add the staging keys as repository secrets (names only in the repo, values never).

## Claude steps
- [ ] Config switch by address in `prototype/config.js`, with a test that live never loads staging keys and the reverse.
- [ ] `staging` branch workflow, staging banner, `noindex`.
- [ ] Deploy the Edge Functions to the staging project (extend `deploy-functions.yml` with a target choice).
- [ ] Protect `main` so only a merge from `staging` after the owner's approval publishes.
- [ ] Write the short "how we release" page in `WORKFLOW.md` and update `supabase/DEPLOYED_STATE.md`.
- [ ] Rehearse once end to end with a harmless change and a test order.

## Decisions to make at the start
- Hosting for staging: second GitHub Pages repository (no change to the live setup) or Cloudflare Pages (simpler preview per pull request, but moves hosting).
- Whether the team may use staging at any time or only on request.

## Risks
- Forgetting to point staging at the staging database would put test orders in the live one. Mitigation: config chosen by address, a test for it, and the visible strip.
- Two Supabase projects mean two sets of settings to keep in step (templates, "Secure email change" off, the sign-in email template). Mitigation: a short checklist in `supabase/README.md`.

## Done when
- [ ] A change merged into `staging` appears at the staging address within minutes.
- [ ] A test order on staging reaches Paid with a Razorpay test card and is not visible in the live Owner view.
- [ ] A merge into `main` needs the owner's approval and publishes only then.
- [ ] Tests pass (CI audit, staging smoke test). Checked at 1280 px and 390 px.

## Result
(To fill in when done.)
