// The opening banner shows the number of pictures the owner chose (default 6, any number from 1 to 15), not every poster uploaded. Needs tools/preview.sh.
const { spawn } = require('child_process'); const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  await post('media', Array.from({ length: 13 }, (_, i) => ({ id: 'w' + i, product_id: 'brand', kind: 'photo', role: 'poster', path: 'https://res.cloudinary.com/demo/image/upload/v1/p' + i + '.jpg', alt: 'Poster ' + i, published: true, sort: i })));
  const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };"; const b = await chromium.launch(); const errs = [];
  const dots = async (w) => { const c = await b.newContext({ viewport: { width: w, height: 800 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); await c.route('**/res.cloudinary.com/**', (r) => r.abort()); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#home'); await p.waitForTimeout(2500); const n = await p.locator('.bn-dots button').count(); await c.close(); return n; };
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'heroMax', value: '' }]);
  ok('13 posters uploaded, nothing set: the banner shows 6 (desktop)', await dots(1280) === 6); ok('and 6 on a phone', await dots(390) === 6);
  await post('settings', [{ key: 'heroMax', value: 3 }]); ok('the owner sets 3: it shows 3', await dots(1280) === 3);
  await post('settings', [{ key: 'heroMax', value: 99 }]); ok('a number above 15 is kept to what exists (13 posters, at most 15)', await dots(1280) === 13);
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Hero count checks passed.');
})();
