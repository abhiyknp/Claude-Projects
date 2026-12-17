const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
// When both payment ways are on, checkout opens on the UPI QR option, QR is listed first, and a customer's own pick is kept. Needs tools/preview.sh.
let fails = 0; const ok = (l, c) => { console.log(l, c ? 'ok' : 'FAIL'); if (!c) fails++; };
const REPO = path.join(__dirname, '..'); const DB = 'http://localhost:54321'; const url = 'http://localhost:8765/page.html';
(async () => {
  const mock = spawn('node', [path.join(REPO, 'tools/mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const b = await chromium.launch(); const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };";
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  const html = fs.readFileSync(path.join(REPO, 'prototype/index.html'), 'utf8'); const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; return { id: x.id, data: d, sort: i * 10, live: true }; })); await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 50 }))));
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'upiQrOn', value: true }, { key: 'upiId', value: 'sample@okbank' }, { key: 'onlineOn', value: true }, { key: 'shipFee', value: 79 }, { key: 'freeOver', value: 699 }]);
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
  await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1')); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url + '#p-bnt-prd-cg-001'); await p.waitForTimeout(1500); await p.click('[data-act="add"]'); await p.goto(url + '#checkout'); await p.waitForTimeout(1500);
  await p.fill('#acct-email', 'meera@example.com'); await p.check('#acct-agree'); await p.click('form[data-form="acct-email"] button[type="submit"]'); await p.waitForTimeout(800); await p.fill('#acct-code', '111111'); await p.waitForTimeout(2500);
  await p.fill('#co-name', 'Meera Rao'); await p.fill('#co-phone', '9876543210'); if (!(await p.isChecked('#co-agree'))) await p.check('#co-agree'); await p.click('form[data-form="contact"] button[type="submit"]'); await p.waitForTimeout(800);
  if (!(await p.inputValue('#co-line1'))) { await p.fill('#co-line1', '12 Lake View Road'); await p.fill('#co-pin', '560001'); await p.fill('#co-city', 'Bengaluru'); await p.selectOption('#co-state', 'Karnataka'); }
  await p.click('form[data-form="address"] button[type="submit"]'); await p.waitForTimeout(1500);
  const sel = async () => p.$$eval('[data-act="pay-method"]', (e) => e.map((x) => x.innerText.split('\n')[0] + (x.getAttribute('aria-checked') === 'true' ? ' *' : '')));
  const s1 = await sel(); ok('checkout opens on UPI QR, listed first', s1[0] === 'UPI QR *' && /Pay online/.test(s1[1]));
  await p.click('[data-act="pay-method"][data-v="online"]'); await p.waitForTimeout(500); ok('the customer\'s own pick (online) is kept', (await sel())[1] === 'Pay online *');
  await p.click('[data-act="pay-method"][data-v="upiqr"]'); await p.waitForTimeout(500); await p.click('[data-act="pay-success"]'); await p.waitForTimeout(2500); ok('the QR order is placed', /^#order-/.test(await p.evaluate(() => location.hash)));
  ok('no page errors', !errs.length); await b.close(); mock.kill(); if (fails) process.exit(1); console.log('QR-first checks passed.');
})();
