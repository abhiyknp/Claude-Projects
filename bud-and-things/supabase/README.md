# The shop's database

Everything on the site that changes without a code change lives in one Supabase project:

- products, prices, options and SKUs;
- the candle and object rituals;
- every line of site text, and settings such as shipping, cash on delivery, gift wrap and the welcome code;
- stock;
- photos and videos;
- orders, reviews, newsletter and WhatsApp sign-ups, and restock requests.

Ashi edits all of it from the website's **Owner view** (`#admin`). The site reads Supabase over its plain HTTP API, so there is no build step and no library to load. Until a project is connected, the site runs on its built-in draft content, and Owner view edits stay in that one browser ("demo mode").

## Set it up (about 15 minutes, once)

1. **Create the project.** Sign up at [supabase.com](https://supabase.com), then choose New project. Pick the Mumbai region, and keep the database password somewhere safe. The free plan is enough to start.
2. **Name the owner.** Open `schema.sql` in this folder. Change the email on its last line to the address Ashi will sign in with.
3. **Create the tables.** In Supabase, open SQL Editor, choose New query, paste the whole of `schema.sql` and press Run. You can run it again safely after any change.
4. **Create Ashi's login.** Open Authentication, then Users, then Add user. Enter the same email and a strong password, and tick "Auto confirm".
5. **Let customers sign in with an emailed code.** Customers must sign in before they order. Open Authentication, then Sign In / Providers, and keep "Allow new users to sign up" and the Email provider on (a customer's first code creates their account). Leave "Confirm email" and "Secure email change" on. Then open Authentication → Emails → Templates and put the code in **both** the **Confirm sign up** template (a customer's first email) and the **Magic Link** template (every later one), for example: `<h2>Your BUD & THINGS code</h2><p>Type this code on the site to sign in: <strong>{{ .Token }}</strong></p><p>It works for one hour. If you didn't ask for it, ignore this email.</p>`. Under Authentication → Emails → SMTP Settings, connect your own email sender (for example Resend, Brevo or Zoho Mail on hello@budandthings.com): Supabase's built-in sender only allows a few emails an hour and is meant for testing. Customers can never edit anything: only the confirmed email from step 2, listed in the owners table, can.
6. **Connect the site.** Open Project Settings, then API. Copy the Project URL and the `anon` `public` key into `prototype/config.js`:
   ```js
   window.BT_CONFIG = { supabase: { url: 'https://abcdefghijkl.supabase.co', anonKey: 'eyJhbGciOi…' } };
   ```
   The anon key is meant to be public. The rules in `schema.sql` decide what it can do. Never put the `service_role` key in the site.
7. **Set up the second step.** It is on from 2026-11-17: `ownerTwoStep: true` in `prototype/config.js` and `owner_two_step()` returns `true` in `schema.sql`. Order matters the first time: the site change goes live first, then sign in and scan the code, and only then run `create or replace function owner_two_step() returns boolean language sql immutable as $$ select true $$;` in the SQL editor. Then open the site at `#admin` and sign in. The first time, the site shows a code to scan with an authenticator app on Ashi's phone (Google Authenticator, Microsoft Authenticator or 1Password); type the 6-digit code it shows. From then on, signing in needs the password and a code from the app. The database only lets a sign-in that has passed both steps change anything, so a stolen password alone can't. Do this straight after connecting the site. If the phone is lost, remove the factor under Authentication → Users → Ashi's user, then sign in again to set up the new phone.
8. **Fill it.** In the Owner view, go to **Setup** and press **Copy into the database**. This saves the built-in products, rituals and current stock counts. From then on, edit everything in the Owner view.

## Coming soon page (until launch)

While the site is connected to the database, visitors see only a Coming soon page: the logo, a short line and a sign-up form (email or WhatsApp number, saved to the sign-ups list with the source `coming-soon`). The heading and text are under Site text → Coming soon page. It is on by default, so a fresh deploy never shows the unfinished shop. Demo mode (no database) is not affected.

- **Ashi** opens `#admin` (it always works), signs in, and then sees the whole site.
- **Testers** open the preview link from Owner view → Settings → Coming soon page (`…/?preview=budpreview` by default). That browser remembers it; `?preview=off` forgets it. Changing the preview code turns off every old link.
- **Launch:** Owner view → Settings → untick "Show visitors the Coming soon page". Everyone sees the shop at once.

The preview code only keeps casual visitors out. It is not security: settings are public, so anyone who looks can find the code, and the products and prices can still be read from the database. Nothing private is behind it.

## Who can do what

| | Visitors | Ashi (signed in) |
|---|---|---|
| Products, rituals, text, settings, stock, photos | Read what is live | Read and change everything, including hidden items |
| Orders | Signed-in customers place one and see their own orders and Bud Points; anyone can look one up with the order number and mobile | See all, mark paid, move them along, cancel |
| Reviews | Send one; it waits until Ashi publishes it | Publish, unpublish, delete |
| Sign-ups and restock requests | Send one | See, download as a spreadsheet |
| Gift reminders | Save one (a date within the next year) | See what is coming up, message each customer |
| Gift cards | Check a code's balance (20 tries an hour), spend it at checkout | Issue cards, see what is left on each |
| Share links | Get their own link (5 an hour) | See which customers brought orders, send each a thank-you card |

**Bud Points.** Each order earns the setting `rewardPct` (5% by default) of what was paid for the pieces as points; 1 point is ₹1 off a later order. Points count once the order is **Delivered**. Points spent are held from the moment an order is placed and come back if it is cancelled. The database works all of this out from the customer's own orders (`points_of` and `my_orders` in `schema.sql`), so the page can't add points.

When an order is placed, the database rebuilds it from what it knows (`place_order` in `schema.sql`): every price from the products table, and the ritual saving, welcome code, shipping, gift wrap and cash on delivery fee from settings. If the total the visitor saw isn't the same, the order is refused and they're asked to check their cart. It takes the stock off in the same step, so two people can never buy the last piece.

### Limits

So a script can't flood the shop, the database counts what each visitor sends, by connection (a one-way hash of the IP address, never the address itself), by mobile number and for the whole shop:

| | Limit |
|---|---|
| Orders | 5 an hour per connection, 3 a day per mobile, 40 an hour for the whole shop (setting `maxOrdersHour`) |
| One order | up to 5 of one option (`maxQty`) and 10 pieces in all (`maxPieces`) |
| Order lookups | 20 an hour per connection |
| Reviews | 3 an hour per connection, 60 an hour in all |
| Sign-ups | 5 an hour per connection; the same email or number is only saved once |
| Gift reminders | 10 an hour per connection; the same date for the same person is saved once |
| Gift card checks | 20 an hour per connection, so codes can't be guessed |
| Restock requests | 10 an hour per connection; once per piece per person |

To change a limit, add a row with the name in brackets as its key and a number as its value in Supabase → Table Editor → settings. Names, phone numbers, addresses, PIN codes, emails and the payment method are checked as well.

### Paid online, cash on delivery, cancelled

- The shop is prepaid. **Cash on delivery** stays off unless you turn on `codOn` in Settings; its orders start as **Placed**.
- Orders paid online start as **Awaiting payment** until Razorpay confirms the payment, and then move to **Placed** on their own. Their stock is held for 2 hours (setting `payHoldMins`), then released, and the order shows as **Cancelled**. The Razorpay payment link lapses at the same time. If a payment still arrives after that, the order comes back when its pieces are still in stock. Otherwise it stays cancelled and Owner view marks it **Paid late: refund it in Razorpay**. **Mark paid** is still there for a payment you received another way.
- An order fully covered by a gift card or Bud Points needs no payment and starts as **Placed**.
- **Cancel** in the Owner view puts an order's pieces back in stock. It works until the order is shipped.
- Order numbers have a random part, such as `BT-1042-7F3A9C`, so nobody can find other people's orders by counting.

## Locked prices (26 November 2026)

Run `apply-price-master-2026-11-26.sql` once in the SQL editor. It sets the locked names and prices on the 31 live products (tealights become packs of 6) and hides Paint Your Starfish. It does not touch stock, photos, orders or settings. The check query at the end lists every live product with its price. Then, in Owner view → Settings, set the shipping fee to 79 and the free-shipping limit to 699 (the code defaults are now the same). The source of truth is `data/BUD-and-THINGS_MASTER_Products-and-Prices.xlsx`.

## Photos and videos

Upload them in the Owner view under **Photos & videos**. Pick the product (or "Brand" for packaging, gifting and story shots), say what each one shows, and describe it for screen readers. Photos are resized to 2000 px before upload. Videos up to 50 MB are accepted; keep loops short (6 to 10 seconds) and silent.

The site uses them as follows:

- **Pack shot:** the product card, and the first image on the product page.
- **In a room:** the second photo, shown on hover in the shop and on the home page category tiles.
- **Lit candle, Close-up detail, In the hand and short looping videos:** the product page gallery.
- **Brand photos:** the packaging section, the gifting page, the Our Story page and the home page story band.

A photo tied to one option (such as "220 g" or "Sand") shows when that option is chosen. The **Checklist** on the same tab ticks off what each product still needs, following the photo brief.

Files live in the public `media` storage bucket. Only Ashi can add, change or delete them, and it accepts only JPG, PNG and WebP photos and MP4 and WebM videos, up to 50 MB each.

## Testing without an account

`tools/mock-supabase.js` is a small in-memory stand-in that answers the same requests with the same rules:

```sh
node bud-and-things/tools/mock-supabase.js        # http://localhost:54321, owner hello@budandthings.com / demo
```

Point a local preview's `config.js` at `http://localhost:54321` (any anon key works). The second step's code is always `123456`, and a customer's emailed code is always `111111`. Everything is lost when it stops.

## Still to do before taking real money

- Set up Razorpay and Shiprocket (the two sections below). Until Razorpay is set up, the live checkout says online payment isn't switched on yet.
- For cash on delivery, consider a one-time code by SMS or WhatsApp to the customer's mobile before the order is accepted (the delivery partner or an SMS service can send it); until then, the limits above keep a script from taking all the stock.
- Set up the messages below (email first), so customers hear about their order without asking.
- Back up: Supabase's free plan keeps daily backups for a short time only. Export orders regularly from the Table Editor, or move to a paid plan at launch.


## Gift cards, reminders and share links (October 2026)

Run `schema.sql` again in the SQL Editor to add them. It is safe to re-run. Then:

- **Gift cards.** A shopper asks for a card on `#giftcard` (it opens WhatsApp or email). Once they have paid, open Owner view → Gift cards and make a card for that amount. The site generates the code (for example `BT-7KQM-3XRA`). Write it on the printed card, or send it on WhatsApp. At checkout, the code goes in the same box as the welcome code. It pays for as much of the order as its balance covers, and the balance goes down in the same step. If the order is cancelled, or never paid, the balance comes back.
- **Gift reminders.** Shoppers save a date on the Gifting page. Owner view → Sign-ups lists them with the soonest first and a Message link for each. Send one about a week before the date.
- **Share links.** On `#share`, a customer gets their own link (`?ref=ABC123`). An order placed through that link is credited to them, but never to their own number. Owner view → Gift cards lists the customers who brought orders, so you can send each one the thank-you card set in Settings → `refReward`.

## Online payments (Razorpay)

The checkout opens Razorpay's own payment window (UPI, cards, net banking and wallets), so card and bank details never pass through the site. The `pay` Edge Function (`supabase/functions/pay`) asks Razorpay for exactly the total the database worked out. It marks an order paid only when Razorpay itself reports it paid for the full amount, either straight after checkout or through Razorpay's webhook if the customer closes the page.

1. **Account.** Sign up at razorpay.com, and complete the KYC (PAN, bank account, business details and website). Until it is approved, use the **Test** mode keys.
2. **Keys.** Razorpay dashboard → Account & Settings → API keys → Generate key: copy the **Key Id** and the **Key Secret**. Keep the secret out of this repository and out of `config.js`. Test keys start `rzp_test_`, live keys `rzp_live_`; that prefix is what switches the site between test and live.
3. **Install the Supabase command line** once (`npm i -g supabase`, then `supabase login` and `supabase link --project-ref cgccziskvqyatrjqdtka` in `bud-and-things`).
4. **Secrets** (from `bud-and-things`):
   ```sh
   supabase secrets set RAZORPAY_KEY_ID=... RAZORPAY_KEY_SECRET=... RAZORPAY_WEBHOOK_SECRET=<any long random text> \
     SITE_URL=https://budandthings.com SITE_ORIGINS="https://budandthings.com https://abhiyknp.github.io"
   ```
   Switch to the `rzp_live_` keys once you're ready to take real money.
5. **Deploy:** `supabase functions deploy pay --no-verify-jwt`. The function checks Razorpay's signature itself, because Razorpay can't send a Supabase sign-in.
6. **Webhook.** Razorpay dashboard → Account & Settings → Webhooks → Add: URL `https://cgccziskvqyatrjqdtka.supabase.co/functions/v1/pay`, the same secret as `RAZORPAY_WEBHOOK_SECRET`, and the events **order.paid** and **payment.captured**. Keep payment capture on **automatic** (Settings → Payment capture), so paid orders show as paid.
7. **Try it** in test mode with Razorpay's test UPI ID (`success@razorpay`) or test card. The order should move to **Placed** by itself.

Unlike a payment link, a Razorpay order does not expire. The 2 hour stock hold still applies: a payment that arrives after it is handled by the late-payment rule above.

### Backup: manual UPI QR (if the gateway is not ready in time)

A fallback that needs no gateway account. The customer scans a QR that carries the exact amount and the order number. Nothing tells the site when the money arrives, so the owner checks the bank and confirms each order by hand.

1. Run `schema.sql` again in the SQL Editor (safe to re-run). It adds the `UPI QR` payment method and a `note_payment` function.
2. Owner view → Settings: turn on **Offer manual UPI QR payment**, set **UPI ID for the QR** (a business or merchant UPI ID, not a personal one) and **Name shown in the UPI app**.
3. Checkout then shows **Pay online** and **UPI QR**. A UPI QR order is saved as **Awaiting payment**, and its order page shows the QR, the UPI ID, and a box for the bank's transaction reference (UTR).
4. Each day open Owner view → Orders. Match the amount and the UTR with your bank app, then press **Mark paid**. The order moves to **Placed**.
5. Pieces are held for `payHoldMins` (120 by default). While you confirm by hand, raise it in Settings (for example 720) so a paid order is not released before you see the payment.

Turn the setting off when online payment is live. A customer's UTR is only a note: never mark an order paid from a screenshot or a UTR alone without seeing the money in the bank.

## Delivery (Shiprocket)

The `delivery` Edge Function (`supabase/functions/delivery`) does three things:
- It checks the PIN code on product pages with real couriers.
- It books the courier from Owner view → Orders → **Book courier**. That makes the Shiprocket order, gets the AWB number, asks for a pickup and fetches the label, all in one step.
- It moves orders to **Shipped** and **Delivered** as Shiprocket tracks them. The customer's order page shows the courier, the tracking number and a tracking link.

1. **Account.** Sign up at shiprocket.in, finish the KYC, and add money to the Shiprocket wallet (couriers are paid from it).
2. **Pickup address.** Shiprocket → Settings → Pickup addresses: add the studio and note its name (often `Primary`).
3. **API user.** Shiprocket → Settings → API → Configure → **Create an API user**, with a separate email and password. This is not your own login.
4. **Settings in Owner view:** `pickupPin` (the studio's PIN code, which also turns on the live PIN check), `shiprocketPickup` (the pickup name from step 2), and your usual box: `parcelKg`, `parcelL`, `parcelB` and `parcelH`.
5. **Secrets and deploy:**
   ```sh
   supabase secrets set SHIPROCKET_EMAIL=... SHIPROCKET_PASSWORD=... SHIPROCKET_WEBHOOK_TOKEN=<any long random text>
   supabase functions deploy delivery --no-verify-jwt
   ```
6. **Tracking webhook.** Shiprocket → Settings → API → Webhooks: URL `https://cgccziskvqyatrjqdtka.supabase.co/functions/v1/delivery`, with the token from step 5.
7. **Each day:** in Owner view → Orders, press **Book courier** on each paid order, print the label, and hand the parcels over at pickup.

Testing without accounts: `tools/mock-supabase.js` stands in for both functions. A payment goes through at once, every PIN is reachable, and booking gives a made-up AWB.

### Live shipping rates and automatic booking (November 2026)

Three switches, all in Owner view → Settings, all **off** until you turn them on:

- **Live shipping rates** (`shipAuto`). At the payment step the shop asks Shiprocket (through `delivery`, action `quote`) for the rates to the customer's PIN code for this cart's weight and value, picks the **quickest** courier (fewest days; the cheaper one if two tie), rounds its price up to `shipRound` (₹10), adds `shipBuffer`, and keeps the result between `shipMin` and `shipMax` (0 = no highest). The price is saved as a quote for 30 minutes in the `ship_quotes` table; `place_order` checks that the quote is for the same PIN and weight band and still fresh, so a browser can never set its own shipping fee. If Shiprocket cannot be reached, or no courier serves the PIN, the flat `shipFee` applies and the order still goes through.
- **Weight.** A cart weighs the sum of each product's `weight` (grams, set in Owner view → Products; `pieceG`, 300 by default, for a piece with none) plus `packG` (100 by default) for the box and wrap, rounded up to the next half kilo. Set real weights once the team has measured them.
- **Automatic booking** (`autoBook`). When Razorpay confirms a payment, the `pay` function books the courier by itself: Shiprocket order, AWB, pickup request and label, using the courier saved with the quote (or Shiprocket's own choice if that courier can no longer take it). If it fails the payment stays recorded and the order shows the reason; press **Book courier** as before. Orders paid by hand (UPI QR) or on delivery are still booked with the button.
- **Free shipping.** `freeOver` works as before: orders at or above it ship free, with live rates on or off.

**To switch on:** run `supabase/live-shipping.sql` in the SQL Editor (the short way; running all of `schema.sql` again does the same), redeploy `pay` and `delivery` (GitHub → Actions → Deploy shop functions → "pay and delivery"), make sure `pickupPin` is set, then try one order of each kind with a test payment before ticking **Live shipping rates**. Turn the two switches on separately.

## Sign-in code and emails in the shop's luxury look (December 2026)

The sign-in page now has a welcome card, then "We sent you a key": the code goes into gold tiles that fill as you type or paste, it opens by itself on the last digit, there is a 30-second "send a new code" countdown, and "The door is open" before the page carries on. Every shop email (orders, shipping, welcome, bulk enquiries and the rest) uses one design: a dark header with the gold logo, a band of pieces, an ivory letter, a signed close and a dark footer with the tagline, shop links, Instagram and the shop email.

Owner steps:
1. **Code length.** Supabase → Authentication → Sign In / Providers → Email → "Email OTP Length": set it to **6**. In Owner view → Settings set "Sign-in code: number of digits" to the same number (it is 6 by default). If they ever differ, people can still type the longer code and use "Open the door".
2. **Sign-in emails.** Supabase → Authentication → Email Templates. For each template, paste the matching file from `supabase/email-templates/` and the subject from `SUBJECTS.md`: Magic link, Confirm sign up, Change email address, Reauthentication, Reset password and Invite user. Rebuild them any time with `node --experimental-strip-types bud-and-things/tools/build-email-templates.mjs`.
3. **Shop emails.** Redeploy the `notify` function (GitHub → Actions → Deploy functions). The logo, band, signature and leaf pictures are on the site in `assets/email-*`.

## Bulk, wedding and corporate enquiries (December 2026)

The Bulk page (`#bulk`) has a form: type of order, pieces (at least the minimum in Settings, 50), needed-by date (at least the lead time in Settings, 30 days after today), budget, city and PIN, what goes on the card, and a message. There is no WhatsApp on that page; people reach you by email or Instagram. Each enquiry is saved (Owner view → Enquiries, with a status New, Quoted, Won or Lost and your own note), emailed to your shop inbox, and the sender gets a thank-you email.

Two owner steps: run `supabase/bulk-enquiries-2026-12-04.sql` once in the SQL editor, then redeploy the `notify` function (it now knows the two new emails). The minimum and the lead time are in Owner view → Settings.

## Real reviews with a customer's photo (December 2026)

Reviews stay hidden on the home page until there is a real one. In Owner view → Reviews → "Add a review by hand" you can copy kind words sent on Instagram or email. It now asks you to tick that you have the customer's permission, and takes an optional photo (shown whole on the page). Run `supabase/reviews-photo-2026-12-04.sql` once in the SQL editor to turn the photo and the permission note on; until then reviews are still added, without the photo.

## Changing the sign-in email (December 2026)

A signed-in customer can press **Change email** under My account → Your details. They type the new address, we send a code to it, and only when the code is right does the address change. The database then moves their orders, Bud Points, saved details, review marks, referral link and your notes about them to the new address (`move_customer_email` in `schema.sql`). Invoices and bills keep the address printed on them.

Three one-time steps, all by the owner:
1. Supabase → SQL Editor: run `supabase/change-email-2026-12-04.sql` (or `schema.sql` again). Safe to repeat.
2. Supabase → Authentication → Sign In / Providers → Email: switch **Secure email change** OFF. With it on, Supabase also wants a second confirmation from the old address, which this page does not ask for (the customer would see "write to us").
3. Supabase → Authentication → Email Templates → **Change Email Address**: show the code, not a link. Replace the body with the same style as your sign-in email, for example `<h2>Confirm your new email</h2><p>Your code is: <strong>{{ .Token }}</strong></p>`.

Test it with your own two addresses: sign in as the first, change to the second, check that My orders still lists the old orders.

## Customer profiles (October 2026)

Run `schema.sql` again. Signed-in customers get **Your details** on their account page: name, mobile, up to 5 saved addresses (one is the usual) and how they want to be reached. Checkout starts from these (name, mobile, and the usual address unless the order is a gift), and every order adds its address to the profile. "Clear my saved details" empties the profile and keeps past orders. "Download my data" gives the customer one JSON file with their profile, all their orders, Bud Points adjustments, reviews, sign-ups, restock requests and gift reminders (`export_my_data`, at most 5 a hour). Ashi's private notes and tags about a customer are not in it. A customer can only read and change their own profile (`my_profile`, `save_profile`, `forget_me`); Ashi can read all of them in the `profiles` table.

## Messages to customers (October 2026)

The database queues a message when something happens (the `notifications` table, readable in Supabase → Table Editor); the `notify` Edge Function sends what is queued, once each.

| Happening | Customer | Ashi |
|---|---|---|
| First sign-in (welcome) | email | |
| Order placed and paid, or cash on delivery | email, WhatsApp/SMS if chosen | email: new orderemail: new order; WhatsApp too if `ownerWhatsappOn` is on |
| Shipped, Delivered, Cancelled | email, WhatsApp/SMS if chosen | |
| Payment arrived after the order was released | email: refund coming | email: refund needed |
| A piece they asked about is back in stock | email or WhatsApp/SMS (whichever they left) | |
| Gift date coming up (`reminderDays`, 7 by default) | email or WhatsApp/SMS | |

To get new-order alerts on WhatsApp too, set the shop WhatsApp number and switch on "Also tell me about every new order" in Settings (`ownerWhatsappOn`). It sends only once the WhatsApp provider is set up (`WHATSAPP_URL`, below). WhatsApp usually only lets a business start a conversation with a template the provider has had approved, so ask the provider about one for new-order alerts. Until then, the email alert is the one that works.

Sign-in codes stay with Supabase's own email. Email always works. WhatsApp, SMS and phone notifications only go to customers who ticked them (account page, or the WhatsApp tick at checkout), and only once Ashi switches the channel on in Owner view → Settings (`whatsappOn`, `smsOn`, `pushOn`). New orders go to `orderAlerts` (the contact email when empty).

**Email (Resend), about 10 minutes:**
1. Resend → API Keys → create one. The domain budandthings.com is already set up there for sign-in codes.
2. Secrets and deploy, from `bud-and-things`:
   ```sh
   supabase secrets set RESEND_API_KEY=... NOTIFY_TOKEN=<any long random text> SITE_URL=https://budandthings.com
   supabase functions deploy notify --no-verify-jwt
   ```
   Optional: `NOTIFY_FROM="BUD & THINGS <hello@budandthings.com>"` (defaults to the contact email).
3. **Schedule it.** In Supabase → Database → Extensions turn on `pg_cron` and `pg_net`, then run this in the SQL Editor with your own token (keep this query out of the repository):
   ```sql
   select cron.schedule('bt-notify', '* * * * *', $$select net.http_post('https://cgccziskvqyatrjqdtka.supabase.co/functions/v1/notify', '{"action":"run"}'::jsonb, headers := '{"Content-Type":"application/json","x-notify-token":"YOUR_TOKEN"}'::jsonb)$$);
   select cron.schedule('bt-notify-daily', '30 3 * * *', $$select net.http_post('https://cgccziskvqyatrjqdtka.supabase.co/functions/v1/notify', '{"action":"daily"}'::jsonb, headers := '{"Content-Type":"application/json","x-notify-token":"YOUR_TOKEN"}'::jsonb)$$);
   ```
   The second one queues gift reminders at 9:00 am India time. A failed send is retried up to 5 times; what still fails shows as `failed`, with its error, in the `notifications` table.

**WhatsApp, SMS and phone push (later).** Each needs a provider account that Ashi must open, and `notify` calls a small adapter URL for it (`WHATSAPP_URL`, `SMS_URL`, `PUSH_URL`, with `PROVIDER_TOKEN`; it receives `{channel, to, text, event, order_id, subject}`):
- *WhatsApp:* a WhatsApp Business API account (through Gupshup, Interakt, Wati or Meta directly). Every business-started message needs a template approved by WhatsApp, which takes a day or two.
- *SMS:* in India, SMS needs DLT registration (business entity, sender ID and each template) with the operator, then a sender such as MSG91 or Twilio. It takes about a week, so start early if wanted.
- *Push:* there is no mobile app yet. Web push (browser notifications) needs a service worker and the site installed on the phone, and suits orders least; real app push can come with the app.


## Coupons, points, invoices and delayed orders

Run `schema.sql` again in the SQL editor (it is safe to repeat): it adds the `coupons`, `points_log`, `invoices` and `invoice_counters` tables, moves the old welcome code into the first coupon (HELLO10 or whatever Settings had), and adds `check_coupon`, `issue_invoice`, `void_invoice` and `set_delay`. Then redeploy the `notify` function so the "running late" email can be sent. Nothing else changes.

## Sign-ups, Analytics and Reviews (October 2026)

Run `schema.sql` again in the SQL Editor to add them. It is safe to re-run.

- **Sign-ups → Customers.** One row per person, joined by email and mobile from orders, saved accounts, sign-ups, gift dates, restock requests and share links. Search, filter by group, source or city, download as a spreadsheet. Open a customer for orders, addresses, consent, gift dates, timeline, tags, a private note and a birthday. "Delete their details" removes everything except orders and invoices.
- **Analytics.** Visits are now saved to the `events` table (anonymous: a random id per browser and per visit, no names or numbers). Add `?utm_source=instagram` to shared links to count sources. Settings has a monthly goal and the Monday email. Events older than `eventDays` (400) are cleared.
- **Reviews.** Waiting / Published tabs, star and piece filters, bulk actions, replies, Featured (shown first on the home page), reviews added by hand, a Verified buyer tick for signed-in customers who received the piece, one review per piece per customer, email alerts for 1 and 2 stars, a review request email `reviewAskDays` after delivery, and `reviewPoints` Bud Points for published reviews. Product pages carry star markup for Google.
- **WhatsApp.** A 10-digit number in Settings gets `91` added. Real WhatsApp alerts still need a Business API provider (not connected yet).
- **Site text.** About 30 more labels (festive banner, offer banners, house walk labels, home links) are now editable. The festive banner has an on/off switch in Settings.

## Mobile numbers (October 2026)

Every mobile number is saved as `+` the country code and the number, such as `+919876543210` or `+447911123456` (E.164), in orders, saved accounts, gift recipients, sign-ups, restock requests, gift reminders and share links. Forms show an editable country code box (it starts at `91`) beside the number box, so a customer abroad can change it. India (`+91`) takes exactly 10 digits starting with 6, 7, 8 or 9; any other country takes 6 to 12 digits. A number typed without a country code, such as `9876543210`, `919876543210` or `09876543210`, is read as Indian. The database does the conversion (`norm_phone()` in `schema.sql`), so it holds whatever the page sends. Run `schema.sql` again to convert numbers saved earlier (already-correct ones are left alone). Exports and the Customers list show the `+` form, ready for WhatsApp providers and spreadsheets, and a country can be read from the start of the number. Razorpay and Shiprocket receive the plain 10 digits for an Indian number and the full digits for any other country.


## Rebuild the site after a save (the `rebuild` function)

The real pages (an address, title and description for every product and page) are built into the site by GitHub. When the owner saves a product or a Search & links field, the Owner view calls the `rebuild` function (20 seconds after the last save), which asks GitHub to build the site again. The new pages are live about three minutes later. Without this, the site still rebuilds by itself once a day.

One-time setup:

1. **Token.** GitHub → your profile picture → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token. Name it `bud-things-rebuild`, expiry one year (put a reminder in your calendar), Repository access: **Only select repositories** → `Claude-Projects`. Under Repository permissions set **Actions: Read and write** (nothing else). Generate and copy the token once. Never paste it in a chat, a file or the repository.
2. **Secret.** Supabase dashboard → Edge Functions → Secrets → add `GITHUB_DISPATCH_TOKEN` with the token. (Or, from `bud-and-things`: `supabase secrets set GITHUB_DISPATCH_TOKEN=...`.)
3. **Deploy.** GitHub → Actions → "Deploy shop functions (manual)" → Run workflow → choose `rebuild`.
4. **Check.** Owner view → Search & links → "Update the live site now". The note under the button says the site is updating; the Actions tab shows a new "Prototype preview (GitHub Pages)" run.

Until the secret is saved the function answers "not set up" and nothing else happens. When the token expires, the note says the update could not be started: make a new token and save it in the same place.


## Google sign-in (December 2026)

The shop's sign-in page offers "Continue with Google" above the emailed code. The button appears by itself once Supabase's Google provider is switched on (the page asks Supabase), and stays hidden before that, so nothing breaks while you set it up. Google blocks sign-in inside Instagram and Facebook's built-in browsers, so there the page shows only the emailed code and a hint to open the page in the phone's browser. Someone who signs in with Google using the same email as before gets the same account (same orders and Bud Points) because Supabase links accounts with the same verified email.

One-time set-up (about 30 to 45 minutes, free):

1. **Google Cloud** (console.cloud.google.com): create a project, for example "BUD and THINGS". Open Google Auth Platform → Branding (the OAuth consent screen): choose **External**, set the app name, a support email, your logo, and the authorized domain `budandthings.com`; add `https://budandthings.com/privacy/` and `https://budandthings.com/terms/`. Under Data Access ask only for email and profile (no Google review needed). Create credentials → **OAuth client ID** → **Web application**; add the authorized redirect URI `https://cgccziskvqyatrjqdtka.supabase.co/auth/v1/callback`. Copy the Client ID and Client Secret. Set the app to **In production**.
2. **Supabase:** Authentication → Sign In / Providers → **Google**: switch it on and paste the Client ID and Client Secret. Authentication → URL Configuration: Site URL `https://budandthings.com`, and add `https://budandthings.com/**` to the Redirect URLs. Keep "Link accounts with the same email" on.
3. **Privacy page:** done 2026-12-22, it is in the built-in policy text ("What we collect"). If you have saved your own Privacy policy text in Owner view → Policy pages, add the same line there (the wording below is the shorter first draft; the live wording also names the profile-picture link, which Google sends and we do not use): *If you choose "Continue with Google", Google shares with us your name and email address (and nothing else), and we use them only to create your account and sign you in. We do not receive your Google password, and we do not read your Google contacts, mail or files. You can instead sign in with an emailed code at any time. To stop using Google sign-in, remove BUD & THINGS from your Google account's third-party access page, and write to us if you would like your account deleted.* Have your CA read it.
4. **Try it once** on the live site from a normal phone browser: Account → Continue with Google. Never paste the Client Secret into chat or the repository.

Customers who sign in with Google are customers only: owners still sign in with a password and the authenticator code, and `is_owner()` still checks the owners table.
