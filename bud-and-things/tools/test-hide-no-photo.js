// Owner switch "Hide pieces that have no photo yet": off, a piece without a photo shows the plain tile; on, it is left out of the shop. Needs tools/preview.sh.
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
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; if (x.id === 'bnt-prd-mc-001') { delete d.img; d.variants = d.variants.map((v) => ({ ...v, sku: 'BNT-PRD-ZZ-999' })); } return { id: x.id, data: d, sort: i * 10, live: true }; })); await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: x.id === 'bnt-prd-mc-001' ? 'BNT-PRD-ZZ-999' : v.sku, qty: 50 }))));
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'upiQrOn', value: true }, { key: 'upiId', value: 'sample@okbank' }, { key: 'onlineOn', value: false }, { key: 'shipFee', value: 79 }, { key: 'freeOver', value: 699 }]);
  const visit = async (hash) => { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + hash); await p.waitForTimeout(2500); const r = await p.evaluate(() => ({ h1: (document.querySelector('main h1') || {}).innerText || '', plain: document.querySelectorAll('.ph-plain').length, hrefs: [...document.querySelectorAll('a[href^="#p-"]')].map((a) => a.getAttribute('href')) })); await c.close(); return r; };
  const errs = [];
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'hideNoPhoto', value: false }]);
  let r = await visit('#moulded'); ok('switch off: the piece without a photo is listed with the plain tile', r.hrefs.includes('#p-bnt-prd-mc-001') && r.plain >= 1, JSON.stringify(r.hrefs.slice(0, 3)));
  await post('settings', [{ key: 'hideNoPhoto', value: true }]);
  r = await visit('#moulded'); ok('switch on: the piece without a photo is left out of the list', !r.hrefs.includes('#p-bnt-prd-mc-001') && r.hrefs.length > 0);
  r = await visit('#p-bnt-prd-mc-001'); ok('switch on: its page says it is not available', /isn.t available/i.test(r.h1), r.h1);
  r = await visit('#shop'); ok('switch on: pieces with photos are all still there', r.hrefs.length >= 20, String(r.hrefs.length));
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Hide-no-photo checks passed.');
})();
