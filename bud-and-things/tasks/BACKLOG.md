# BUD & THINGS backlog

Taken from `../../audit/legal/TODO.md`, `../../audit/26_MASTER_FINDINGS_REGISTER.md` and
`../../audit/28_CLOSEOUT_STATUS.md` (state as of 2026-11-05). Add new requests at the top of "Claude can do".

## Claude can do (code or docs)
| ID | Task | Source | Notes |
|---|---|---|---|
| T-001 | Mobile load time fix for the live home page. 2026-11-18: measured on an emulated slow phone, first screen was about 3.7 s because the Coming soon screen was drawn by the 510 KB app script. Fix 1 done in `tools/prerender-soon.js` (draws that screen into the built page: about 1.5 s, same look); fix 2 (load Owner-view code only on `#admin`) not done | F-19 | Needs the owner's phone Lighthouse result to confirm on a real phone |
| T-002 | Update policies and Pack details after the CA answers | F-14, legal TODO | Waiting on the CA |
| T-003 | ~~Review marketing text for risky claims~~ | legal TODO | Done 2026-11-16. Changed: the "less soot" line and "free replacement" now says "if something arrives damaged". Kept: the 48-hour / 30-day complaint promise (it matches the grievance rules for online sellers; confirm with the CA) and the "Ships within 24 hours" setting (already "only while it is true"). Saved site text in the database can still hold the old wording: check Owner view → Site text |
| T-004 | ~~Phone-number check on the payment verify step~~ | F-04 | Decided not to change (see register F-04): the return-from-bank page may not know the phone, so a strict check could stop real payments being confirmed. Reopen only with a live test |
| T-005 | Add lint and a vendor CVE check to CI | F-10, F-17 | |
| T-006 | Sitemap lists products after launch | F-20 | When Coming soon is turned off |
| T-007 | Re-run the independent audit after the CA replies and the owner steps are done | audit | |
| T-009 | Later: sell on Amazon Handmade, Etsy India or a quick-delivery app. Start only once real photos, labels and stock are steady. Keep budandthings.com as the main home for loyal buyers (Bud Points) | owner 2026-12-04 | Not before launch |

## Merged since (2026-11-16)
- PR #117 (docs, rate-limit fallback, AWB index, CI, function tests), #118 (false site-check failures), #119 (empty details hidden from customers, zero Bud Points line hidden).
- Owner view Launch checklist now also tracks online payment, UPI ID and the shop contact email.
- Drafted: CA questions (PDF v2), four licence enquiry letters with a tracker, data breach plan.

## Needs the owner
| ID | Task | Source |
|---|---|---|
| O-001 | Send the CA email with the review pack | legal TODO |
| O-002 | Send the licence enquiries (labour, Greater Noida Authority, fire, RWA) | legal TODO |
| O-003 | Live shop test rows 13 (Shiprocket label), 16 (policy details filled) and 17 (turn off Coming soon) | F-21, owner-pack/03 |
| O-004 | Turn on owner two-step and set a new preview code | F-07, F-08 |
| O-005 | Weekly backup export until Supabase Pro (at about 50 orders or launch day) | F-12 |
| O-006 | Burn tests per product, plus the safety, cost and batch records | owner-pack/templates |
| O-007 | Raise HSTS to 6 months after a week with no problems | F-06/F-18 |
| O-008 | Fragrance SDS and IFRA certificate, product liability insurance quote, trademark | legal TODO |
| O-009 | Final product photos to replace the temporary sheet images; original logo files | README |
| O-010 | **After the video work.** Personalisation: (1) name/initial on the gift card first; (2) then Jesmonite trays: initial pressed or painted, or custom colour; make 3-4 samples, photograph, time them; (3) price from real time and material cost (e.g. +₹49-99); (4) rules: up to 10 letters, no returns on personalised items (CA to confirm wording), 2-3 extra days. Then Claude adds a "Personalise" box, extra charge, order note and per-product switch in Owner view | owner 2026-12-04 |
| O-011 | **After the video work.** "Made by Ashi": (1) 15-30 s vertical daylight phone video of Ashi pouring or unmoulding (hands, wax, finished piece; also a Reel); (2) one real photo of Ashi at work + 3-4 honest lines (who she is, why she started, what small batch means). Then Claude adds a "Made by Ashi" strip near the top of the home page (silent looping video, lines, link to Our Story) | owner 2026-12-04 |
