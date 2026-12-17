// Product page: no subtitle line, the scent is part of the description (no separate scent card), accordion text is 14 px. Needs tools/preview.sh.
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
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; if (x.id === 'bnt-prd-cg-001') { d.smellsLike = 'Fresh coffee, sweet cream'; d.pyramid = { top: ['Citrus'], heart: ['Lemongrass'], base: ['Green herbs'] }; } return { id: x.id, data: d, sort: i * 10, live: true }; })); await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 50 }))));
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'upiQrOn', value: true }, { key: 'upiId', value: 'sample@okbank' }, { key: 'onlineOn', value: false }, { key: 'shipFee', value: 79 }, { key: 'freeOver', value: 699 }]);
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
  await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  try {
    await p.goto(url + '#p-bnt-prd-cg-001'); await p.waitForTimeout(2500);
    ok('there is no subtitle line under the name', (await p.locator('.pdp-info p.line').count()) === 0);
    ok('there is no separate scent card', (await p.locator('.pdp-info .scent').count()) === 0);
    const d = (await p.textContent('.pdp-desc')) || '';
    ok('the description carries the scent story', /Scent:/.test(d) && /Fresh coffee, sweet cream\./.test(d), d);
    ok('and the notes, top heart base, in one sentence', /Top citrus, heart lemongrass, base green herbs\./.test(d), d);
    await p.click('.acc summary >> nth=0').catch(() => {}); await p.waitForTimeout(300);
    const fs14 = await p.evaluate(() => { const els = [...document.querySelectorAll('.acc-body li, .acc-body dd, .acc-body dt, .acc-body p')].filter((e) => e.getBoundingClientRect().width); return els.length ? Math.min(...els.map((e) => parseFloat(getComputedStyle(e).fontSize))) : 0; });
    ok('text inside the accordion is 14 px (not smaller)', fs14 === 14, String(fs14));
  } finally { await b.close(); mock.kill(); }
  ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Product page checks passed.');
})();
