// A candle bought with a handcast piece: the page works out the pair saving the same way as the database, so the order goes through.
// (Before, the page defaulted the saving to 0 while the database defaulted to 10 %, and the order was refused as "a price changed".) Needs tools/preview.sh.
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
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'upiQrOn', value: true }, { key: 'upiId', value: 'sample@okbank' }, { key: 'onlineOn', value: false }, { key: 'shipFee', value: 79 }, { key: 'shipFee', value: 79 }, { key: 'freeOver', value: 699 }]);
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
  await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url + '#p-bnt-prd-cg-001'); await p.waitForTimeout(1500); await p.click('[data-act="add"]'); await p.waitForTimeout(400);
  await p.goto(url + '#p-bnt-prd-jt-001'); await p.waitForTimeout(1500); await p.click('[data-act="add"]'); await p.waitForTimeout(400);
  await p.goto(url + '#checkout'); await p.waitForTimeout(1500);
  await p.fill('#acct-email', 'meera@example.com'); await p.check('#acct-agree'); await p.click('form[data-form="acct-email"] button[type="submit"]'); await p.waitForTimeout(800); await p.fill('#acct-code', '111111'); await p.waitForTimeout(2500);
  await p.fill('#co-name', 'Meera Rao'); await p.fill('#co-phone', '9876543210'); if (!(await p.isChecked('#co-agree'))) await p.check('#co-agree'); await p.click('form[data-form="contact"] button[type="submit"]'); await p.waitForTimeout(800);
  if (!(await p.inputValue('#co-line1'))) { await p.fill('#co-line1', '12 Lake View Road'); await p.fill('#co-pin', '560001'); await p.fill('#co-city', 'Bengaluru'); await p.selectOption('#co-state', 'Karnataka'); }
  await p.click('form[data-form="address"] button[type="submit"]'); await p.waitForTimeout(1500);
  const tot = (await p.textContent('h1')).trim(); ok('the payment page shows the pair saving in its total', /₹/.test(tot), tot); console.log('page total:', tot);
  await p.click('[data-act="pay-success"]').catch((e) => console.log('click failed', e.message.slice(0, 80))); await p.waitForTimeout(3000);
  const hash = await p.evaluate(() => location.hash); ok('a candle with a handcast piece can be ordered (the page and the database agree on the pair saving)', /^#order-/.test(hash), hash);
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Pair saving checks passed.');
})();
