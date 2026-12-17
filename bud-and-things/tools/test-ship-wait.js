// With live shipping on, the payment step must not show a total or a Pay button until the courier price has arrived, and the amount
// shown to pay must be the amount on the order. The delivery function is held back for 4 s here. Needs tools/preview.sh.
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const b = await chromium.launch(); const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };";
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  const html = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8'); const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; return { id: x.id, data: d, sort: i * 10, live: true }; })); await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 50 }))));
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'upiQrOn', value: true }, { key: 'upiId', value: 'sample@okbank' }, { key: 'onlineOn', value: false }, { key: 'shipAuto', value: true }, { key: 'shipFee', value: 79 }, { key: 'freeOver', value: 699 }]);
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
  await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
  await c.route('**/functions/v1/delivery', async (r) => { await new Promise((x) => setTimeout(x, 4000)); r.continue(); });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  try {
    await p.goto(url + '#p-bnt-prd-cg-001'); await p.waitForTimeout(1500); await p.click('[data-act="add"]'); await p.goto(url + '#checkout'); await p.waitForTimeout(1500);
    await p.fill('#acct-email', 'meera@example.com'); await p.check('#acct-agree'); await p.click('form[data-form="acct-email"] button[type="submit"]'); await p.waitForTimeout(800); await p.fill('#acct-code', '111111'); await p.waitForTimeout(2500);
    await p.fill('#co-name', 'Meera Rao'); await p.fill('#co-phone', '9876543210'); if (!(await p.isChecked('#co-agree'))) await p.check('#co-agree'); await p.click('form[data-form="contact"] button[type="submit"]'); await p.waitForTimeout(800);
    if (!(await p.inputValue('#co-line1'))) { await p.fill('#co-line1', '12 Lake View Road'); await p.fill('#co-city', 'Bengaluru'); await p.selectOption('#co-state', 'Karnataka'); }
    await p.fill('#co-pin', '560001'); await p.waitForTimeout(300); await p.click('form[data-form="address"] button[type="submit"]'); await p.waitForTimeout(800);
    const h1a = (await p.textContent('h1')).trim();
    ok('while the courier price is on its way the heading shows no amount', /Pay\s*…/.test(h1a), h1a);
    ok('and there is no Pay or Place order button yet', (await p.locator('[data-act="pay-success"]').count()) === 0);
    ok('the summary says the total is being worked out', /Working it out/.test(await p.textContent('.checkout-side')));
    await p.waitForSelector('[data-act="pay-success"]', { timeout: 15000 });
    const h1b = (await p.textContent('h1')).trim(); const amt = (h1b.match(/₹\s?([\d,]+)/) || [])[1];
    ok('when the price arrives the heading shows the amount and the button appears', !!amt, h1b);
    await p.click('[data-act="pay-success"]'); await p.waitForTimeout(3000);
    const scan = (await p.textContent('body')).match(/Scan and pay\s*₹\s?([\d,]+)/);
    ok('the amount to pay on the order is the amount that was shown before', scan && scan[1] === amt, 'shown ' + amt + ' / order ' + (scan && scan[1]));
  } finally { await b.close(); mock.kill(); }
  ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Shipping wait checks passed.');
})();
