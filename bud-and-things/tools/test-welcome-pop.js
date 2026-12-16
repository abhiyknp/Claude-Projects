// The welcome gift pop-up must not sit on top of the cart, the checkout or sign-in, nor on top of the "added to your cart" note.
// Needs a preview server (tools/preview.sh).
const { spawn } = require('child_process'); const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321';
(async () => {
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const b = await chromium.launch(); let fails = 0; const errs = [];
  const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const url = process.env.BT_URL || 'http://localhost:8765/page.html';
  const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };";
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  const html = require('fs').readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
  const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; return { id: x.id, data: d, sort: i * 10, live: true }; }));
  await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 50 }))));
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'welcomeCode', value: 'HELLO10' }, { key: 'welcomeOff', value: 10 }]);
  const fresh = async () => { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); return [c, p]; };
  try {
    let [c, p] = await fresh(); await p.goto(url + '#home'); await p.waitForTimeout(2500); await p.mouse.wheel(0, 600); await p.waitForTimeout(1500);
    ok('the welcome gift shows on the home page after a scroll', (await p.locator('#welcome-pop').count()) === 1);
    await p.evaluate(() => { location.hash = '#cart'; }); await p.waitForTimeout(800);
    ok('it is gone when the visitor goes to the cart', (await p.locator('#welcome-pop').count()) === 0);
    await c.close();
    [c, p] = await fresh(); await p.goto(url + '#home'); await p.waitForTimeout(2500); await p.mouse.wheel(0, 600); await p.waitForTimeout(1500);
    ok('it shows again in a fresh visit', (await p.locator('#welcome-pop').count()) === 1);
    await p.evaluate(() => { location.hash = '#checkout'; }); await p.waitForTimeout(800);
    ok('it is gone at the checkout', (await p.locator('#welcome-pop').count()) === 0);
    await c.close();
    [c, p] = await fresh(); await p.goto(url + '#shop'); await p.waitForTimeout(2500); await p.mouse.wheel(0, 400); await p.waitForTimeout(1500);
    const had = (await p.locator('#welcome-pop').count()) === 1;
    const add = p.locator('button[data-act="quick-add"]').first(); await add.click(); await p.waitForTimeout(900);
    ok('adding to the cart removes the welcome gift so the "added" note is not covered', (!had || (await p.locator('#welcome-pop').count()) === 0), 'pop shown before: ' + had);
    await c.close();
  } finally { await b.close(); mock.kill(); }
  if (errs.length) { console.log('page errors:', errs.slice(0, 3)); fails++; }
  if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Welcome pop-up checks passed.');
})();
