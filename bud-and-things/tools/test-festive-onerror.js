// A festive picture that fails to load removes itself, and the page logs no Content Security Policy error for inline handlers. Needs tools/preview.sh.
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
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'upiQrOn', value: true }, { key: 'upiId', value: 'sample@okbank' }, { key: 'onlineOn', value: false }, { key: 'festiveOn', value: true }, { key: 'festiveScene', value: 'xmas' }, { key: 'festiveUntil', value: '2099-12-26' }, { key: 'shipFee', value: 79 }, { key: 'freeOver', value: 699 }]);
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
  await c.addInitScript(() => { localStorage.setItem('bt-welcome-seen', '1'); Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); });
  await c.route('**/assets/festive/**', (r) => r.abort());
  const p = await c.newPage(); const errs = []; const csp = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy/.test(m.text())) csp.push(m.text().slice(0, 80)); });
  try {
    await p.goto(url + '#home'); await p.waitForTimeout(6000);
    ok('the festive look is on', (await p.locator('#ft-layer').count()) === 1);
    ok('no festive picture that failed to load is left on the page', (await p.locator('#ft-layer img[data-ftrm], .ft-sit img[data-ftrm]').count()) === 0);
    ok('no Content Security Policy error from inline handlers', csp.length === 0, csp.join('|'));
  } finally { await b.close(); mock.kill(); }
  ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Festive error handling checks passed.');
})();
