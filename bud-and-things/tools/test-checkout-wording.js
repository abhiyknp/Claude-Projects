// Checkout wording and errors: the agree tick-box error sits under the box (no toast), and the account page says when an order waits for payment. Needs tools/preview.sh.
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
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'upiQrOn', value: true }, { key: 'upiId', value: 'sample@okbank' }, { key: 'onlineOn', value: false }, { key: 'shipFee', value: 79 }, { key: 'freeOver', value: 699 }]);
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
  await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  try {
    await p.goto(url + '#p-bnt-prd-cg-001'); await p.waitForSelector('.pdp-info', { state: 'attached', timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500); await p.click('[data-act="add"]'); await p.goto(url + '#checkout'); await p.waitForTimeout(1500);
    for (const w of [390, 360]) { await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(300); const h = await p.$eval('.steps', (e) => e.getBoundingClientRect().height); ok('the checkout steps stay on one line at ' + w + ' px', h < 34, 'height ' + h); }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.fill('#acct-email', 'meera@example.com'); await p.check('#acct-agree'); await p.click('form[data-form="acct-email"] button[type="submit"]'); await p.waitForTimeout(800); await p.fill('#acct-code', '111111'); await p.waitForTimeout(2500);
    await p.fill('#co-name', 'Meera Rao'); await p.fill('#co-phone', '9876543210'); if (await p.isChecked('#co-agree')) await p.uncheck('#co-agree');
    await p.click('form[data-form="contact"] button[type="submit"]'); await p.waitForTimeout(500);
    ok('the agree error is a line under the tick-box', (await p.locator('#co-agree-err').count()) === 1 && /tick the box/i.test(await p.textContent('#co-agree-err')));
    ok('and the box is marked invalid for screen readers', (await p.getAttribute('#co-agree', 'aria-invalid')) === 'true');
    await p.check('#co-agree'); await p.click('form[data-form="contact"] button[type="submit"]'); await p.waitForTimeout(800);
    ok('ticking it moves on to delivery with no leftover error', (await p.locator('#co-agree-err').count()) === 0 && (await p.locator('#co-line1').count()) === 1);
    if (!(await p.inputValue('#co-line1'))) { await p.fill('#co-line1', '12 Lake View Road'); await p.fill('#co-pin', '560001'); await p.fill('#co-city', 'Bengaluru'); await p.selectOption('#co-state', 'Karnataka'); }
    await p.click('form[data-form="address"] button[type="submit"]'); await p.waitForTimeout(1500); await p.click('[data-act="pay-success"]'); await p.waitForTimeout(2500);
    await p.goto(url + '#account'); await p.waitForTimeout(1500);
    ok('the account page says an order is waiting for payment', /waiting for payment/i.test(await p.textContent('.ah-hero, .acct-hero, main')) && !/Nothing is on its way/.test(await p.textContent('main')));
  } finally { await b.close(); mock.kill(); }
  ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Checkout wording checks passed.');
})();
