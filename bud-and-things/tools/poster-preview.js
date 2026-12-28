// Preview of the poster banner (not a test): needs tools/preview.sh. Usage: node tools/poster-preview.js <dir-with-pictures> <out-dir>
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const [dir, out] = [process.argv[2], process.argv[3] || '.'];
(async () => {
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const b = await chromium.launch(); const url = 'http://localhost:8765/page.html';
  const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };";
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  const html = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
  const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; return { id: x.id, data: d, sort: i * 10, live: true }; }));
  await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 50 }))));
  const files = fs.readdirSync(dir).filter((f) => /\.(webp|jpg|png)$/.test(f)).sort((a, b) => ['94', '93', '100', '101'].indexOf(a.split('.')[0]) - ['94', '93', '100', '101'].indexOf(b.split('.')[0])).slice(0, 4);
  const U = (f) => 'https://res.cloudinary.com/demo/image/upload/v1/' + f;
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'festiveOn', value: true }, { key: 'festiveScene', value: 'xmas' }, { key: 'festiveUntil', value: '2026-12-26' }, { key: 'festiveOrderBy', value: '2026-12-17' }, { key: 'welcomeCode', value: 'HELLO10' }, { key: 'welcomeOff', value: 10 }, { key: 'promoSlides', value: files.map((f, i) => ({ id: 'p' + i, pic: 'w' + i, label: f, href: '#shop', on: true, poster: true })) }]);
  await post('media', files.map((f, i) => ({ id: 'w' + i, product_id: 'brand', kind: 'photo', role: 'poster', path: U(f), alt: 'Poster ' + f, published: true, sort: i })));
  for (const [w, h, n] of [[1440, 1000, '1440'], [1920, 1100, '1920'], [390, 900, '390']]) {
    const c = await b.newContext({ viewport: { width: w, height: h } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
    await c.route('https://res.cloudinary.com/**', (r) => r.fulfill({ contentType: 'image/webp', body: fs.readFileSync(path.join(dir, decodeURIComponent(r.request().url().split('/').pop()))) }));
    await c.addInitScript(() => { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); }); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(2500); await p.evaluate(() => { const g = document.querySelector('.gh-bn'); g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 5, clientY: 5 })); g.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 5, clientY: 5 })); }); await p.waitForTimeout(3500);
    const m = await p.evaluate(() => { const r = document.querySelector('.gh-bn'); const bb = r && r.getBoundingClientRect(); return { poster: !!document.querySelector('.is-poster'), slides: document.querySelectorAll('.bn-sl').length, h1: (document.getElementById('gh-h') || {}).textContent, left: bb && bb.left, w: bb && bb.width, hgt: bb && bb.height, side: document.documentElement.scrollWidth > innerWidth + 1, copy: !!document.querySelector('.poster-band h1'), santa: !!document.querySelector('.ft-sit'), snowAbove: (() => { const a = document.querySelector('.ft-wcv'), b = document.querySelector('.gh-poster .gh-bn'); return !!a && !!b && +getComputedStyle(b).zIndex > +getComputedStyle(a).zIndex; })() }; });
    console.log(n, JSON.stringify(m), errs.join('|'));
    console.log(n, 'thumbs', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('img')].filter((i) => { const r = i.getBoundingClientRect(); return r.width > 20 && r.top < 200 && !i.closest('.nav,.gh-bn'); }).map((i) => i.className + '|' + i.parentElement.className + '|' + Math.round(i.getBoundingClientRect().width) + '|' + (i.currentSrc || '').slice(-40)))));
    await p.screenshot({ path: path.join(out, 'poster-' + n + '.png') });
    await p.evaluate(() => document.querySelector('[data-act="bn-go"][data-i="1"]').click()); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(out, 'poster-' + n + '-2.png') });
    await c.close();
  }
  await b.close(); mock.kill();
})();
