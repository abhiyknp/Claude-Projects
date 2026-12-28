// Layout: the shop filter buttons are an even grid on phones; the poster banner runs edge to edge. Needs tools/preview.sh.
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
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'promoSlides', value: [{ id: 'p0', pic: 'w0', label: 'x', href: '#shop', on: true, poster: true }] }, { key: 'upiQrOn', value: true }, { key: 'upiId', value: 'sample@okbank' }, { key: 'onlineOn', value: false }, { key: 'shipFee', value: 79 }, { key: 'freeOver', value: 699 }]);
  await post('media', [{ id: 'w0', product_id: 'brand', kind: 'photo', role: 'poster', path: 'https://res.cloudinary.com/demo/image/upload/v1/p.jpg', alt: 'Poster', published: true, sort: 0 }]);
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const errs = [];
  for (const [w, margin] of [[390, 0], [820, 0], [1440, 0]]) {
    const c = await b.newContext({ viewport: { width: w, height: 800 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); await c.route('https://res.cloudinary.com/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG }));
    await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url + '#home'); await p.waitForTimeout(3500);
    const r = await p.evaluate(() => { const g = document.querySelector('.gh-poster .gh-bn'); const b = g.getBoundingClientRect(); return { left: Math.round(b.left * 10) / 10, right: Math.round((innerWidth - b.right) * 10) / 10 }; });
    ok(w + ' px: the banner runs edge to edge (margin ' + margin + ' px)', Math.abs(r.left - margin) <= 2 && Math.abs(r.right - margin) <= 2, JSON.stringify(r));
    if (w === 390) {
      await p.goto(url + '#shop'); await p.waitForSelector('.card', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(2000);
      const wd = await p.evaluate(() => { const g = [...document.querySelectorAll('.group')].find((x) => x.querySelector(':scope > .chip')); const cs = [...g.querySelectorAll(':scope > .chip')].map((c) => Math.round(c.getBoundingClientRect().width)); return cs; });
      ok('shop filter buttons: the first four are equal in width, two to a row', wd.length >= 4 && wd[0] === wd[1] && wd[1] === wd[2] && wd[2] === wd[3], wd.join(','));
    }
    await c.close();
  }
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Layout checks passed.');
})();
