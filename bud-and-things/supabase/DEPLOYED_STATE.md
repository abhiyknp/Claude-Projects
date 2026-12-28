# What is deployed outside this repository

The site (GitHub Pages) is built from this repository automatically. The items below are **not**: someone has to
apply them by hand, so what is live can differ from the code here. Fill in the last two columns each time you change
one. "Not recorded" means nobody has written it down yet; it does not mean it is missing.

| Item | Where it lives | How to apply | Last applied | Checked by |
|---|---|---|---|---|
| Database tables, rules and functions | Supabase → SQL Editor | Paste all of `supabase/schema.sql` and Run (safe to repeat) | Not recorded | |
| `pay` function | Supabase Edge Functions | `supabase functions deploy pay --no-verify-jwt` | Not recorded | |
| `delivery` function | Supabase Edge Functions | `supabase functions deploy delivery --no-verify-jwt` | Not recorded | |
| `notify` function | Supabase Edge Functions | `supabase functions deploy notify --no-verify-jwt` | Not recorded | |
| Function secrets (names only) | Supabase → Edge Functions → Secrets | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_WEBHOOK_TOKEN`, `RESEND_API_KEY`, `NOTIFY_TOKEN`, `NOTIFY_FROM`, `SITE_URL`, `SITE_ORIGINS` | Not recorded | |
| Email schedule (`bt-notify`, `bt-notify-daily`) | Supabase → SQL Editor (`pg_cron`, `pg_net`) | See "Messages to customers" in `supabase/README.md` | Not recorded | |
| Owner two-step (`owner_two_step()` and `ownerTwoStep` in `prototype/config.js`) | Both | See `supabase/README.md` step 7 | On (2026-11-17, owner-reported) | |
| Cloudflare headers and SSL | Cloudflare dashboard | `audit/owner-pack/01_CLOUDFLARE_SECURITY_HEADERS.md` | 2026-12-28 (HSTS 6 months) | Verified on the live site, 2026-12-28 |
| Uptime monitors | UptimeRobot | `audit/owner-pack/06_UPTIME_MONITORING.md` | 2026-11-03 | Owner (test alerts received) |
| Weekly backup export | Owner's computer | `audit/owner-pack/05_WEEKLY_BACKUP_FREE_PLAN.md` | 2026-12-28 | Backup file read, all tables present |

Never write a secret's value in this file. Names only.

## Changes in the repository that need a manual step after merge

| Date | Change | Step needed |
|---|---|---|
| 2026-11-16 | `schema.sql`: index on the courier tracking number (`orders_awb`) | Run `schema.sql` again |
| 2026-11-16 | `_shared/util.ts`: requests with no visitor address now use their own, stricter limit bucket | Redeploy `pay` and `delivery` |
| 2026-11-22 | Live shipping rates and automatic courier booking: new `ship_quotes` table and `place_order` changes in `schema.sql`; new `_shared/shiprocket.ts`, `delivery` action `quote`, `pay` books after payment | Run `supabase/live-shipping.sql` (or `schema.sql` again), then redeploy `pay` and `delivery`. The switches (`shipAuto`, `autoBook`) stay off until tested. See `supabase/README.md`, "Live shipping rates" |
| 2026-11-17 | Owner two-step on: `ownerTwoStep: true` (site) and `owner_two_step()` returns `true` (`schema.sql`) | Done 2026-11-17 (owner-reported): code scanned, `owner_two_step()` returns `true`, sign-in tested |
| 2026-12-04 | Change sign-in email: `move_customer_email` trigger on `auth.users` (`schema.sql`, `change-email-2026-12-04.sql`) | Owner: run `change-email-2026-12-04.sql`; switch Secure email change OFF; edit the Change Email Address template to show `{{ .Token }}` (see `supabase/README.md`, "Changing the sign-in email") |
| 2026-12-04 | Reviews: `photo` and `consent` columns and a tighter visitor policy (`schema.sql`, `reviews-photo-2026-12-04.sql`) | Owner: run `reviews-photo-2026-12-04.sql` (reviews can be added without it, but not with a photo) |
| 2026-12-04 | Bulk enquiries: `enquiries` table, rate limit, queued emails (`schema.sql`, `bulk-enquiries-2026-12-04.sql`) and two new emails in `notify` | Owner: run `bulk-enquiries-2026-12-04.sql`; redeploy `notify` |
| 2026-12-04 | Luxury emails: `_shared/email.ts` used by `notify`; six Supabase sign-in templates in `supabase/email-templates/`; sign-in code length 6 | Owner: paste the six templates and subjects in Supabase; set Email OTP Length to 6 (and Settings → sign-in digits); redeploy `notify` |
| 2026-12-06 | Occasion pages saved as the `occList` setting; `scroll_jump` events saved to `events`; GitHub Actions moved to checkout 7.0.1, upload-pages-artifact 5.0.0, deploy-pages 5.0.1 (pinned) | None for the database. Check the next deploy on GitHub (Actions) went green. |

## Status of those two changes (2026-11-16)
- `orders_awb` index: **not yet run.** Optional; it only speeds up the courier tracking lookup once there are many orders. Safe to run any time: `create index if not exists orders_awb on orders ((data -> 'parcel' ->> 'awb'));`
- `pay` and `delivery` redeploy: **merged in the repository, not deployed.** The owner chose to skip it because the live payment test passed on the deployed version. The only difference is how a request with no visitor address is rate limited. If you deploy it later, do it before launch day and place one more test order afterwards.

| 2026-12-22 | Google sign-in code is in the shop (button hidden until Supabase's Google provider is on) | Owner: Google Cloud OAuth client + Supabase Google provider and redirect URLs; steps in `supabase/README.md` (Google sign-in) | Done 2026-12-22 (owner-reported): Google Cloud OAuth client and Supabase Google provider on; branding verified by Google (screen reads BUD & THINGS); owner signed in with Google on a phone: back on the site signed in, email shown, old orders and Bud Points showed, name filled at checkout |
| 2026-12-22 | Feedback form: `feedback` table + guard/email triggers (`schema.sql`, `feedback-2026-12-22.sql`); `notify` has a new `feedback` email | Owner: run `feedback-2026-12-22.sql` in the SQL Editor, then deploy `notify` again (Actions → Deploy shop functions → notify) | Done 2026-12-22 (owner-reported): SQL run, `notify` redeployed (run 8 green); test message sent |
