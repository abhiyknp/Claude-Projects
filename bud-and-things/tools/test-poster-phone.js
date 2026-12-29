// Poster banner on phones: a square phone picture per poster. Phones show the tall pictures only when EVERY poster has one (paired by the same Picture
// description, or chosen on its promo slide); otherwise nothing changes. Wider screens show the wide poster edge to edge. Needs tools/preview.sh.
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  const del = (t, q) => fetch(DB + '/rest/v1/' + t + '?' + q, { method: 'DELETE', headers: { Authorization: 'Bearer ' + tok, apikey: 'anon' } });
  const CL = (n) => 'https://res.cloudinary.com/demo/image/upload/v1/' + n + '.jpg';
  const wide = (i, alt) => ({ id: 'w' + i, product_id: 'brand', kind: 'photo', role: 'poster', path: CL('w' + i), alt, published: true, sort: i });
  const tallp = (i, alt) => ({ id: 't' + i, product_id: 'brand', kind: 'photo', role: 'poster-phone', path: CL('t' + i), alt, published: true, sort: 10 + i });
  const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };"; const b = await chromium.launch(); const errs = [];

  const look = async (w, shot) => { const c = await b.newContext({ viewport: { width: w, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); await c.route('**/res.cloudinary.com/**', (r) => r.abort()); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#home'); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => { const g = document.querySelector('.gh-bn.is-poster'); const f = document.querySelector('.is-poster .bn-photos'); return g ? { tall: g.classList.contains('is-tall'), h: Math.round(f.getBoundingClientRect().height), w: Math.round(f.getBoundingClientRect().width), src: document.querySelectorAll('.is-poster picture source').length, overflow: document.documentElement.scrollWidth > innerWidth + 1 } : null; }); await c.close(); return r; };
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'heroMax', value: 6 }]);
  await post('media', [wide(1, 'Christmas gifts'), wide(2, 'Pair and save'), wide(3, 'Free shipping')]);
  let r = await look(390); ok('three wide posters, no phone pictures: the banner stays wide on a phone', r && !r.tall && r.h < 260 && r.src === 0, JSON.stringify(r));
  await post('media', [tallp(1, 'Christmas gifts'), tallp(2, 'Pair and save')]);
  r = await look(390); ok('two of three have a phone picture: still wide, nothing half-changed', r && !r.tall && r.h < 260 && r.src === 0, JSON.stringify(r));
  await post('media', [tallp(3, 'free SHIPPING ')]);
  r = await look(390); ok('all three have one (same description, case and spaces ignored): tall on a phone', r && r.tall && Math.abs(r.h - 390) <= 2 && r.src === 3 && !r.overflow, JSON.stringify(r));
  for (const [w, h] of [[768, 320], [1024, 400], [1280, 400], [1536, 480], [1920, 600]]) { r = await look(w); ok('the wide poster runs edge to edge and is not too tall (' + w + ' px)', r && r.tall && Math.abs(r.h - h) <= 6 && r.w >= w - 20 && !r.overflow, JSON.stringify(r)); }
  { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route('**/config.js', (q) => q.fulfill({ contentType: 'text/javascript', body: CFG })); const got = new Set(); const px = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    await c.route('**/res.cloudinary.com/**', (q) => { const m = q.request().url().match(/\/([wt]\d)\.jpg/); if (m && !/w_80/.test(q.request().url())) got.add(m[1]); return m && m[1] === 't1' ? null : q.fulfill({ contentType: 'image/gif', body: px }); }); // the first poster never finishes
    await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1')); const p = await c.newPage(); await p.goto(url + '#home', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3500);
    ok('while the first poster loads, no other poster is fetched', got.size === 1 && got.has('t1'), [...got].join()); await c.close(); }
  await del('media', 'id=eq.t3'); await post('media', [tallp(3, 'something else')]);
  r = await look(390); ok('a phone picture with another description does not pair', r && !r.tall, JSON.stringify(r));
  await del('media', 'id=in.(w1,w2,w3,t1,t2,t3)');
  // promo slides: a poster chosen with its phone picture
  await post('media', [wide(4, 'Poster A'), tallp(4, 'Tall A')]); await post('settings', [{ key: 'promoSlides', value: [{ id: 'promo-1', pic: 'w4', picPhone: 't4', poster: true, on: true, label: '', href: '#shop' }] }]);
  r = await look(390); ok('a promo-slide poster with its chosen phone picture: tall on a phone', r && r.tall && r.src === 1 && Math.abs(r.h - 390) <= 2, JSON.stringify(r));
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Poster phone checks passed.');
})();
