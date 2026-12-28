// The top strap: only while a last-order countdown is running; light cream and gold; above the menu; no button; the whole strap is one link to
// Gifting; gone by itself when the date passes or the look is off; the garland takes no room. Needs tools/preview.sh.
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
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const setFest = (o) => post('settings', [{ key: 'comingSoon', value: false }, { key: 'festiveOn', value: true }, { key: 'festiveScene', value: o.scene === undefined ? 'xmas' : o.scene }, { key: 'festiveUntil', value: o.until || day(20) }, { key: 'festiveOrderBy', value: o.orderBy || '' }]);
  const look = async (w) => { const c = await b.newContext({ viewport: { width: w, height: 800 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
    await c.addInitScript(() => { localStorage.setItem('bt-welcome-seen', '1'); Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#home'); await p.waitForTimeout(4000);
    const r = await p.evaluate(() => { const s = document.getElementById('ft-strap'); const vis = !!s && getComputedStyle(s).display !== 'none' && s.getBoundingClientRect().height > 0; const h = document.querySelector('.site-head');
      const bg = s ? getComputedStyle(s).backgroundImage + getComputedStyle(s).backgroundColor : ''; const m = bg.match(/rgb\((\d+), (\d+), (\d+)\)/); const lum = m ? (0.2126 * +m[1] + 0.7152 * +m[2] + 0.0722 * +m[3]) / 255 : 0;
      const hero = document.querySelector('.gh-hero'); return { vis, above: !!s && !!h && s.nextElementSibling === h, text: s ? s.innerText.trim() : '', btn: s ? s.querySelectorAll('button, .ft-scta').length : 0, href: s && s.querySelector('a') ? s.querySelector('a').getAttribute('href') : '', h: s ? Math.round(s.getBoundingClientRect().height) : 0, lum: Math.round(lum * 100) / 100, heroMargin: hero ? parseFloat(getComputedStyle(hero).marginTop) : -1, layer: !!document.getElementById('ft-layer') }; });
    await c.close(); return r; };
  const errs = [];
  await setFest({ orderBy: day(3) });
  for (const w of [1440, 390]) { const r = await look(w);
    ok(w + ': the countdown strap shows while orders can still be placed', r.vis && /orders close in/i.test(r.text), JSON.stringify(r));
    ok(w + ': it sits above the menu bar', r.above);
    ok(w + ': it has no button and the whole strap links to Gifting', r.btn === 0 && r.href === '#gifting', r.btn + ' ' + r.href);
    ok(w + ': it is light cream and gold, one slim line', r.lum > 0.8 && r.h <= 44, 'lum ' + r.lum + ' h ' + r.h);
    ok(w + ': the garland takes no room (the banner is not pushed down)', r.heroMargin === 0 && r.layer, 'margin ' + r.heroMargin); }
  await setFest({ orderBy: day(-2) }); let r = await look(390);
  ok('once the last-order date has passed the strap keeps counting while the look is on (to the festival), never claiming orders close', r.vis && r.layer && !/orders close/i.test(r.text), JSON.stringify(r));
  await setFest({}); r = await look(390); ok('with no last-order date the strap still counts down while the look is on', r.vis, JSON.stringify(r));
  await setFest({ scene: '' }); r = await look(390); ok('with the festive look off, no strap and no garland', !r.vis && !r.layer, JSON.stringify(r));
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Top strap checks passed.');
})();
