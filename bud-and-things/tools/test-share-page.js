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
    await p.goto('http://localhost:8765/page.html#share'); await p.waitForTimeout(2500); await shot(1);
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
  }
  await b.close(); if (fails) process.exit(1); console.log('Share page checks passed.');
})();
