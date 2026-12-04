// Reviews: the home section stays hidden until there is a real one; the owner adds real ones by hand only with a permission tick, with an
// optional photo shown whole; products still on a temporary photo are flagged in the Owner view. Needs a preview server (tools/preview.sh).
const { spawn } = require('child_process'); const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321';
(async () => {
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 1500));
  const b = await chromium.launch(); let fails = 0; const errs = [];
  const ok = (l, c, extra) => { console.log(l, c ? 'ok' : 'FAIL' + (extra ? ' (' + extra + ')' : '')); if (!c) fails++; };
  const url = process.env.BT_URL || 'http://localhost:8765/page.html';
  const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };";
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const H = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' };
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: H, body: JSON.stringify(rows) });
  const html = require('fs').readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
  const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; return { id: x.id, data: d, sort: i * 10, live: true }; }));
  await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 50 }))));
  await post('settings', [{ key: 'comingSoon', value: false }]);
  const reviews = async () => (await (await fetch(DB + '/rest/v1/reviews?select=*', { headers: { Authorization: 'Bearer ' + tok, apikey: 'anon' } })).json());
  const newCtx = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); return c; };
  try {
    // 1. no real review yet: no Reviews section on the home page
    let c = await newCtx(); let p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(4500);
    ok('no real reviews: the home page has no Reviews section and no empty promise', (await p.locator('#gh-rev').count()) === 0 && !/Reviews open with our first/.test(await p.locator('body').innerText()));
    await c.close();
    // 2. the owner adds one by hand
    c = await newCtx(); await c.addInitScript(() => { try { localStorage.setItem('bt-adm-mode', 'full'); } catch (e) { /* ok */ } }); const o = await c.newPage(); o.on('pageerror', (e) => errs.push(e.message));
    await o.goto(url + '#admin'); await o.waitForTimeout(1200);
    await o.fill('#own-email', 'hello@budandthings.com'); await o.fill('#own-pass', 'demo'); await o.click('form[data-form="owner-signin"] button[type=submit]'); await o.waitForTimeout(1800);
    const start = await o.locator('.adm-tiles').innerText();
    ok('the Start tab says how many products still show a temporary photo', /still show a temporary photo/.test(start), start.slice(0, 160));
    await o.click('[data-act="adm-tab"][data-v="products"]'); await o.waitForTimeout(600);
    ok('the Products list flags a temporary photo', /Temporary photo/.test(await o.locator('table').first().innerText()));
    await o.click('[data-act="adm-tab"][data-v="reviews"]'); await o.waitForTimeout(700);
    await o.locator('summary', { hasText: 'Add a review by hand' }).click();
    await o.fill('#ra-name', 'Meera, Noida'); await o.fill('#ra-body', 'The candle lit our whole evening.');
    await o.click('form[data-form="adm-rv-add"] button[type=submit]'); await o.waitForTimeout(500);
    ok('without the permission tick nothing is added', /Tick that you have their permission/.test(await o.locator('body').innerText()) && (await reviews()).length === 0);
    await o.locator('summary', { hasText: 'Add a review by hand' }).click().catch(() => {});
    if (!(await o.locator('#ra-name').isVisible().catch(() => false))) await o.locator('summary', { hasText: 'Add a review by hand' }).click();
    await o.fill('#ra-name', 'Meera, Noida'); await o.fill('#ra-body', 'The candle lit our whole evening.');
    // a tiny real PNG as the customer's photo
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await o.setInputFiles('#ra-photo', { name: 'meera.png', mimeType: 'image/png', buffer: png });
    await o.check('#ra-ok'); await o.click('form[data-form="adm-rv-add"] button[type=submit]'); await o.waitForTimeout(1500);
    const rows = await reviews();
    ok('with the tick the review is saved, published, with a permission note', rows.length === 1 && rows[0].published === true && /permission given/.test(rows[0].consent || ''), JSON.stringify(rows[0] || {}).slice(0, 200));
    ok('and the photo path is kept', rows.length === 1 && /^reviews\//.test(rows[0].photo || ''), rows[0] && rows[0].photo);
    await c.close();
    // 3. now the home page shows it, the photo whole
    c = await newCtx(); p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(4500);
    ok('the Reviews section appears with the real review', (await p.locator('#gh-rev').count()) === 1 && /lit our whole evening/.test(await p.locator('#gh-rev').evaluate((e) => e.closest('section').innerText)));
    ok('it says Shared with permission', /Shared with permission/.test(await p.locator('body').innerText()));
    ok('the customer photo is shown whole (object-fit contain)', await p.evaluate(() => { const i = document.querySelector('.rv-photo'); return !!i && getComputedStyle(i).objectFit === 'contain'; }));
    ok('no page errors', errs.length === 0, errs.join(' | '));
    await c.close();
  } finally { await b.close(); mock.kill(); }
  if (fails) process.exit(1); console.log('Reviews and photos checks passed.');
})();
