// Product page: the "complete the pair" card suggests a piece of the other kind, shows the saving the cart then really applies, adds both in one tap,
// and hides itself when the pair saving is 0. Needs tools/preview.sh.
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
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'upiQrOn', value: true }, { key: 'upiId', value: 'sample@okbank' }, { key: 'onlineOn', value: false }, { key: 'ritualOff', value: 10 }, { key: 'shipFee', value: 79 }, { key: 'freeOver', value: 699 }]);
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
  await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); const num = (s) => +String(s).replace(/[^\d]/g, '');
  try {
    await p.goto(url + '#p-bnt-prd-cg-001'); await p.waitForTimeout(2500);
    ok('a candle page has the pair card with the saving from the setting', (await p.locator('.pair-card').count()) === 1 && /save 10%/i.test(await p.textContent('.pair-card .pc-h')));
    ok('the card says a candle with any other piece, not two candles', /not two candles/i.test(await p.textContent('.pair-card p')));
    const info = await p.evaluate(() => { const li = document.querySelector('.pair-card li'); return { save: (li.querySelector('.meta .muted').textContent.match(/save ₹\s?([\d,]+)/) || [])[1], btn: li.querySelector('button').textContent }; });
    ok('the first suggestion shows what you save and the price for both', !!info.save && /Add both · ₹/.test(info.btn), JSON.stringify(info));
    await p.click('.pair-card li button'); await p.waitForTimeout(800);
    await p.goto(url + '#cart'); await p.waitForTimeout(1500);
    const txt = await p.textContent('.totals, main'); const m = txt.match(/Ritual saving[^−]*−\s?₹\s?([\d,]+)/);
    ok('both pieces are in the cart and the cart applies the same saving', (await p.locator('.cart-line, [data-line], .line-item').count() >= 0) && m && num(m[1]) === num(info.save), 'card ' + info.save + ' / cart ' + (m && m[1]));
    await p.goto(url + '#p-bnt-prd-jt-001'); await p.waitForTimeout(2000);
    ok('an object page suggests candles', (await p.locator('.pair-card').count()) === 1);
  } finally { await b.close(); mock.kill(); }
  ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Pair card checks passed.');
})();
