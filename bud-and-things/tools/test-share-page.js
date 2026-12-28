const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
// Share page: the customer's own link comes first, so a shared message always carries it; sharing without a reward stays possible. Needs tools/preview.sh.
let fails = 0; const ok = (l, c) => { console.log(l, c ? 'ok' : 'FAIL'); if (!c) fails++; };
const DB = 'http://localhost:54321'; const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500, deviceScaleFactor: process.env.SHOTS ? 2 : 1 });
    await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };" }));
    await c.route(DB + '/**', (r) => { const u = r.request().url(); r.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: /my_referral/.test(u) ? '"AB12CD"' : /v1\/settings\?/.test(u) ? '[{"key":"comingSoon","value":false}]' : '[]' }); });
    await c.addInitScript(() => { localStorage.setItem('bt-welcome-seen', '1'); }); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const shot = async (n) => { if (!process.env.SHOTS) return; await p.evaluate(() => { document.querySelectorAll('.wpop,.consent').forEach((x) => x.remove()); const t = document.createTreeWalker(document.body, 4); let x; while ((x = t.nextNode())) x.data = x.data.replace(/http:\/\/localhost:8765\/(page\.html)?/, 'https://budandthings.com/'); }); await p.screenshot({ path: `${process.env.SHOTS}/sh-${w}-${n}.png` }); };
    await p.goto('http://localhost:8765/page.html'); await p.waitForTimeout(2500); ok(w + ': no share strip on the home page', !(await p.$('.share-strip')));
    await p.goto('http://localhost:8765/page.html#p-bnt-prd-cg-002'); await p.waitForTimeout(1200); const strip = p.locator('.share-strip');
    ok(w + ': one share strip on a product page, says conditions apply', await strip.count() === 1 && /₹100 gift card\. Conditions apply/.test(await strip.innerText()));
    ok(w + ': product page has no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.evaluate(() => { document.querySelector('.share-strip').scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(700); await shot('p');
    await p.goto('http://localhost:8765/page.html#p-bnt-prd-cg-002'); await p.waitForTimeout(1200); await p.click('.share-strip a'); await p.waitForTimeout(1200); ok(w + ': the strip opens the Share page', await p.evaluate(() => location.hash) === '#share'); await shot(1);
    ok(w + ': the link box is first, no share button yet', await p.isVisible('#ref-contact') && !(await p.$('[data-act="share-wa"]')));
    ok(w + ': the reward rule is on the page', /first order of ₹699 or more/.test(await p.innerText('main')));
    await p.click('[data-act="share-plain"]'); await p.waitForTimeout(400);
    const plain = decodeURIComponent(await p.getAttribute('[data-act="share-wa"]', 'href'));
    ok(w + ': sharing without a reward has no personal link', /^https:\/\/wa\.me\/\?text=/.test(plain) && !/\?ref=/.test(plain));
    await p.click('[data-act="share-reward"]'); await p.fill('#ref-contact', 'nope'); await p.click('form[data-form="myref"] button[type="submit"]'); await p.waitForTimeout(400);
    ok(w + ': a wrong contact is explained', await p.isVisible('form[data-form="myref"] [role="alert"]'));
    await p.fill('#ref-contact', 'meera@example.com'); await p.click('form[data-form="myref"] button[type="submit"]'); await p.waitForTimeout(800); await shot(2);
    const href = decodeURIComponent(await p.getAttribute('[data-act="share-wa"]', 'href'));
    ok(w + ': the WhatsApp message carries their own link, with no shop number', /^https:\/\/wa\.me\/\?text=/.test(href) && /\?ref=AB12CD$/.test(href));
    ok(w + ': no sideways scroll, no page errors', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && !errs.length);
    await c.close();
    const d = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500, deviceScaleFactor: process.env.SHOTS ? 2 : 1 });
    await d.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "window.BT_CONFIG = { supabase: { url: '', anonKey: '' } };" }));
    await d.addInitScript(() => { if (location.protocol === 'about:') return; localStorage.setItem('bt-welcome-seen', '1'); const o = { id: 'BT-1001', status: 'Placed', placedAt: new Date().toISOString(), method: 'UPI', contact: { name: 'Meera Rao', phone: '9876543210', email: 'meera@example.com' }, address: { line1: '12 Lake View Road', city: 'Bengaluru', pin: '560001', state: 'Karnataka' }, items: [{ sku: 'x', name: 'Vanilla Gold', label: '', qty: 1, price: 329 }], sub: 329, ship: 79, total: 408, gift: {} };
      localStorage.setItem('bt-proto-v2', JSON.stringify({ account: { name: 'Meera Rao', email: 'meera@example.com', phone: '9876543210' }, orders: [o, Object.assign({}, o, { id: 'BT-1002', status: 'Cancelled' })] })); });
    const q = await d.newPage(); const e2 = []; q.on('pageerror', (e) => e2.push(e.message));
    for (const [r, n, t] of [['order-BT-1001', 1, 'a paid order shows the strip'], ['order-BT-1002', 0, 'a cancelled order does not'], ['account', 1, 'the account page shows the strip']]) {
      await q.goto('about:blank'); await q.goto('http://localhost:8765/page.html#' + r); await q.waitForTimeout(1800); ok(w + ': ' + t, /Meera|BT-100/.test(await q.innerText('main')) && await q.locator('.share-strip').count() === n);
      if (process.env.SHOTS && n) { await q.evaluate(() => { document.querySelectorAll('.wpop,.consent').forEach((x) => x.remove()); document.querySelector('.share-strip').scrollIntoView({ block: 'center' }); }); await q.waitForTimeout(700); await q.screenshot({ path: `${process.env.SHOTS}/sh-${w}-${r[0]}.png` }); }
    }
    ok(w + ': no page errors on order and account pages', !e2.length); if (e2.length) console.log(e2); await d.close();
  }
  await b.close(); if (fails) process.exit(1); console.log('Share page checks passed.');
})();
