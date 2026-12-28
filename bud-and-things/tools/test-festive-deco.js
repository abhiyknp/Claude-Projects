// Christmas decoration: a string of lights and a few baubles hang from the menu and follow it while the page scrolls, and nothing covers the
// banner (no garland picture, no snow bank, no band over the banner). The countdown strap and the menu stay at the top together. Needs tools/preview.sh.
const { spawn } = require('child_process'); const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  await fetch(DB + '/rest/v1/settings', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ key: 'comingSoon', value: false }, { key: 'festiveOn', value: true }, { key: 'festiveScene', value: 'xmas' }, { key: 'festiveUntil', value: day(9) }, { key: 'festiveOrderBy', value: day(5) }]) });
  const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };"; const b = await chromium.launch(); const errs = [];
  for (const [tag, w] of [['desktop', 1440], ['phone', 390]]) {
    const c = await b.newContext({ viewport: { width: w, height: 700 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#home'); await p.waitForTimeout(3500);
    const read = () => p.evaluate(() => { const l = document.getElementById('ft-layer'), h = document.querySelector('.site-head'); const lr = l.getBoundingClientRect(), hr = h.getBoundingClientRect(); const vis = (q) => [...document.querySelectorAll(q)].some((e) => getComputedStyle(e).display !== 'none');
      return { scene: document.body.dataset.ftScene, layerTop: Math.round(lr.top), headBottom: Math.round(hr.bottom), layerH: Math.round(lr.height), orn: document.querySelectorAll('.ft-orn').length, lights: !!document.getElementById('ft-lights'), garland: vis('.ft-garland'), drift: vis('.ft-drift') }; });
    let r = await read(); ok(tag + ': the Christmas look is on', r.scene === 'xmas', JSON.stringify(r));
    ok(tag + ': lights and baubles hang from the menu', r.lights && r.orn >= 4, JSON.stringify(r)); ok(tag + ': no garland picture or snow bank, and no band over the banner', !r.garland && !r.drift && r.layerH === 0, JSON.stringify(r));
    ok(tag + ': it starts at the menu\'s lower edge', Math.abs(r.layerTop - r.headBottom) <= 2, JSON.stringify(r));
    const before = r.headBottom; await p.evaluate(() => scrollTo(0, 300)); await p.waitForTimeout(800); r = await read(); ok(tag + ': and follows the menu when the page scrolls (the strap and menu stay where they are)', Math.abs(r.layerTop - r.headBottom) <= 2 && Math.abs(r.headBottom - before) <= 2, JSON.stringify(r) + ' before ' + before);
    const st = await p.evaluate(() => { const s = document.getElementById('ft-strap'), h = document.querySelector('.site-head'); const sr = s.getBoundingClientRect(), hr = h.getBoundingClientRect(); return { shown: getComputedStyle(s).display !== 'none', strapTop: Math.round(sr.top), strapH: Math.round(sr.height), headTop: Math.round(hr.top) }; });
    ok(tag + ': the countdown strap stays at the top when the page scrolls, with the menu right under it', st.shown && st.strapTop === 0 && Math.abs(st.headTop - st.strapH) <= 1, JSON.stringify(st));
    await c.close();
  }
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Festive decoration checks passed.');
})();
