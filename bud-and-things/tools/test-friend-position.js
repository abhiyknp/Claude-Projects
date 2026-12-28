// The festive friend rests on top of the Shop gifts button in the poster hero: on desktop and phone, for every friend picture, it sits above
// the button (not on its label), stays inside the card, and never covers the heading or the description. Needs tools/preview.sh.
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
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'festiveOn', value: true }, { key: 'festiveScene', value: 'xmas' }, { key: 'festiveUntil', value: '2099-12-26' }, { key: 'promoSlides', value: [{ id: 'p0', pic: 'w0', label: 'x', href: '#shop', on: true, poster: true }] }]);
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await post('media', [{ id: 'w0', product_id: 'brand', kind: 'photo', role: 'poster', path: 'https://res.cloudinary.com/demo/image/upload/v1/p.jpg', alt: 'Poster', published: true, sort: 0 }]);
  const CH = ['xmas-peek-elf', 'xmas-peek-reindeer', 'xmas-peek-santa', 'xmas-peek-snowman', 'val-peek-bear', 'ny-peek-owl', 'eid-peek-girl'];
  const errs = [];
  for (const [w, h, tag] of [[1440, 800, 'desktop'], [390, 800, 'phone']]) {
    const c = await b.newContext({ viewport: { width: w, height: h } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
    await c.route('https://res.cloudinary.com/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG }));
    await c.addInitScript(() => { localStorage.setItem('bt-welcome-seen', '1'); Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#home'); await p.waitForTimeout(5000);
    ok(tag + ': a friend is sitting on the Shop gifts button', (await p.locator('.poster-card .gh-cta .btn.ft-host .ft-sit').count()) === 1);
    for (const ch of CH) {
      const m = await p.evaluate((ch) => { const s = document.querySelector('.poster-card .ft-sit'); const im = s.querySelector('img, image'); if (im) { im.setAttribute('src', 'assets/festive/chars/' + ch + '.webp'); im.setAttribute('href', 'assets/festive/chars/' + ch + '.webp'); } return null; }, ch); await p.waitForTimeout(300);
      const r = await p.evaluate(() => { const s = document.querySelector('.poster-card .ft-sit').getBoundingClientRect(); const btn = document.querySelector('.poster-card .gh-cta .btn.ft-host').getBoundingClientRect(); const card = document.querySelector('.poster-card').getBoundingClientRect(); const strip = document.querySelector('.poster-strip').getBoundingClientRect();
        const over = [...document.querySelectorAll('.poster-card h1, .poster-card p')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && !(s.right <= r.left + 1 || s.left >= r.right - 1 || s.bottom <= r.top + 1 || s.top >= r.bottom - 1)).length;
        return { onEdge: s.bottom <= btn.top + 8, notOnLabel: s.bottom <= btn.top + 8, inCard: s.left >= card.left - 4 && s.right <= card.right + 4, gripsEdge: btn.top - s.bottom <= 2 && btn.top - s.bottom >= -10, still: getComputedStyle(document.querySelector('.poster-card .ft-sit')).animationName === 'none', notAboveStrip: s.top >= strip.top - 2, centred: Math.abs((s.left + s.right) / 2 - (btn.left + btn.right) / 2) < 30, over, bottomGap: Math.round(btn.top - s.bottom) }; });
      ok(tag + ' ' + ch + ': peeks over the button edge (centred on desktop, hands on the edge, not floating), inside the card, no overlap', r.onEdge && r.gripsEdge && r.still && r.inCard && r.over === 0 && r.notAboveStrip && (tag !== 'desktop' || r.centred), JSON.stringify(r));
    }
    await c.close();
  }
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Friend position checks passed.');
})();
