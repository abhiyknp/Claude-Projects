// Stars on shop cards wait until a piece has enough real reviews (Settings, default 5; 0 = never on cards). The product page shows them from the first review. Needs tools/preview.sh.
const { spawn } = require('child_process'); const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };"; const b = await chromium.launch(); const errs = [];
  const rv = (i, pid) => ({ id: 'r' + i, product_id: pid, rating: 5, name: 'Guest ' + i, text: 'Lovely.', published: true, created_at: new Date().toISOString() });
  const look = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); await c.route('**/res.cloudinary.com/**', (r) => r.abort()); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#shop'); await p.waitForSelector('.card', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(2500); const onCards = await p.locator('.card .stars').count();
    await p.goto(url + '#p-bnt-prd-cg-001'); await p.waitForSelector('.pdp-info', { state: 'attached', timeout: 20000 }).catch(() => {}); await p.waitForTimeout(2000); const onPage = await p.locator('h1 ~ .stars, .pdp-info .stars').count(); await c.close(); return { onCards, onPage }; };
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'cardStarsMin', value: '' }]);
  await post('reviews', [1, 2, 3].map((i) => rv(i, 'bnt-prd-cg-001'))); let r = await look();
  ok('3 reviews, default needs 5: no stars on the card', r.onCards === 0, JSON.stringify(r)); ok('but the product page shows them from the first review', r.onPage >= 1, JSON.stringify(r));
  await post('reviews', [4, 5].map((i) => rv(i, 'bnt-prd-cg-001'))); r = await look(); ok('5 reviews: the card shows the stars', r.onCards === 1, JSON.stringify(r));
  await post('settings', [{ key: 'cardStarsMin', value: 8 }]); r = await look(); ok('the owner raises it to 8: the card hides them again', r.onCards === 0, JSON.stringify(r));
  await post('settings', [{ key: 'cardStarsMin', value: 2 }]); r = await look(); ok('the owner lowers it to 2: the card shows them', r.onCards === 1, JSON.stringify(r));
  await post('settings', [{ key: 'cardStarsMin', value: 0 }]); r = await look(); ok('0 means never on cards', r.onCards === 0 && r.onPage >= 1, JSON.stringify(r));
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Card star checks passed.');
})();
