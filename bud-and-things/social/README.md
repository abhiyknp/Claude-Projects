# BUD & THINGS by Ashi: social media kit

Everything for Instagram (`@budandthings_official`) from the 1 Dec 2026 launch onward. Only the latest version of each thing is kept here. Nothing in this folder touches the website.

| File | What it is |
|---|---|
| [PLAN.md](PLAN.md) | **Start here.** The facts, what capacity means, the strategy, how to get the first 10 orders, the weekly review, and what I still need from you |
| [CALENDAR.md](CALENDAR.md) | The only calendar: Fri 4 Dec to Sun 3 Jan, plus a bench of ready captions |
| [STRATEGY.md](STRATEGY.md) | Voice, the honest-marketing rules, platforms |
| [ACCOUNT_SETUP.md](ACCOUNT_SETUP.md) | Profile checklist: name, bio, link, settings, Highlights, pinned posts |
| [OUTREACH.md](OUTREACH.md) | Ready-to-send messages (friends, creators, local brands) and saved replies |
| [SHOOT_BRIEF.md](SHOOT_BRIEF.md) | For the team: exactly which photos and clips are needed |
| [CINEMATIC_BRIEF.md](CINEMATIC_BRIEF.md) | The director's plan for the film and for AI-assisted shots |
| `captions/` | `instagram.md` (ready to paste), `video-posts.md`, `stories-status.md` (daily lines), `hashtags.md`, `youtube-pinterest.md` (parked) |
| `reels/` | 9 Reel scripts: hook, shot list, on-screen text, audio mood, CTA |
| `templates/` | 11 on-brand graphic templates and the PNG exporter |
| `video/` | Scripts that turn the team's clips into Reels, Stories and the cinematic film |
| `account-assets/` | Profile picture and 7 Highlight covers, ready to upload |
| `ready/` | Finished graphics (`our-story/`, `video-stills/`) |
| `photos/` | **Your** product photos go here |
| `brand.json`, `check.js` | Handle and site (one place), and the checker |

## Your week (30 minutes, on Sunday)

| Min | Do this |
|---|---|
| 5 | **Facts.** In the Owner view: what is truly ready, prices, shipping, wrap, HELLO10. Set stock counts to the truth |
| 3 | **Plan.** Find next week in `CALENDAR.md` and check the "Asset needed" column |
| 10 | **Graphics.** Put photos in `photos/` (named by SKU), add or edit entries in `templates/posts.json`, run `node social/templates/export.js`. PNGs appear in `out/` |
| 7 | **Schedule.** Paste captions from `captions/instagram.md` into Meta Business Suite. Add the HELLO10 line only if the code is live |
| 3 | **Check.** `node social/check.js` must say "All checks passed." |
| 2 | **Review.** Fill in the dashboard in `PLAN.md` |

**Not in the 30 minutes:** filming (2 to 3 clips on each pour day) and the daily 20 minutes of replies and comments.

## Making graphics and videos

```bash
cd bud-and-things/social
node templates/export.js                       # all graphics in templates/posts.json -> out/
node templates/export.js --only p01-product    # one graphic
node templates/export.js --guides              # show Story safe zones
node templates/export.js --final               # refuse temporary catalogue pictures
node video/make.js --tealights <clip.mp4> --state open   # Reel and Story from a clip (silent: add music in Instagram)
node video/cinematic.js --berry <clip.mp4> --tealights <clip.mp4>   # the cinematic film
```
Needs Node and Playwright, and ffmpeg for videos.

- Product name, price, type and scent are read from the catalogue, so they cannot drift from the site. Put real photos in `photos/` named by SKU (for example `bnt-prd-cg-002.jpg`) and they are used automatically. Without one, a temporary catalogue picture is used and flagged.
- **Brand assets come only from the website's Silk theme** (`prototype/assets/silk/`): `logo-stacked.webp`, `leaf.webp`, `emblem.webp` (profile picture), `logo-horizontal.webp`, `velvet.webp`, and the site's fonts (Playfair Display, Montserrat). The older terracotta logo set is not used.

## Before you post, every time

1. Is every product I named truly ready, or clearly "made to order" with the real days to dispatch?
2. Are the prices and shipping the ones on the site now?
3. Is HELLO10 live? If not, leave the line out.
4. Is it my own photo or footage? Is a person visible who has not said yes?
5. Does it say anything I cannot prove (natural, non-toxic, burn time, "relaxing")? Delete it.
6. If a customer is shown, did they say yes in writing (a DM counts)?
7. If a product was gifted for a post, is it labelled?
8. Is every date true? Never post a delivery or order-by date you have not tested.
9. Is there a phone number, address, building or personal legal name in the frame or caption? Remove it.
