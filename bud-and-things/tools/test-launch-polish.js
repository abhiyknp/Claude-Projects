// First load and checkout comfort: the page paints in Silk (no flash of the old Signature colours) with the leaf loader on top
// until the first screen is ready; what the shopper typed at checkout survives opening another page and a reload, and is cleared
// by the order; a code or gift card gives a confetti burst (not when the visitor asks for less motion).
// Needs a preview server (tools/preview.sh); starts the stand-in database itself.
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
  const post = (table, rows) => fetch(DB + '/rest/v1/' + table, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  const html = require('fs').readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
  const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; return { id: x.id, data: d, sort: i * 10, live: true }; }));
  await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 50 }))));
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'codOn', value: true }]);
  const newCtx = async (o) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, ...(o || {}) }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); return c; };
  try {
    // 1. first paint: Silk by default, the stored look when there is one; the leaf loader is there and then goes
    let c = await newCtx(); let p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction(() => !!document.querySelector('#boot'), null, { timeout: 5000 }).catch(() => {});
    const early = await p.evaluate(() => ({ skin: document.documentElement.dataset.skin, leaf: !!document.querySelector('#boot canvas') }));
    ok('first paint is Silk, set before anything is drawn', early.skin === 'silk', early.skin);
    ok('the loader (the logo that fills) is on the page while it loads', early.leaf);
    await p.waitForTimeout(3500);
    ok('the loader is gone once the page is ready', !(await p.evaluate(() => !!document.querySelector('#boot'))));
    await c.close();
    c = await newCtx(); await c.addInitScript(() => { try { localStorage.setItem('bt-skin', 'evening'); } catch (e) { /* ok */ } });
    await c.route('**/app.*.js', (r) => r.abort()); // hold the app back: what is left is what the very first paint used
    p = await c.newPage(); await p.goto(url, { waitUntil: 'domcontentloaded' }).catch(() => {}); await p.waitForTimeout(300);
    ok('the shop has one look: an old stored theme is ignored', (await p.evaluate(() => document.documentElement.dataset.skin)) === 'silk');
    await c.close();

    // 1b. a first visit on a slow connection: the Coming soon page must never show once the loader has gone (the shop is open in the database)
    c = await newCtx(); await c.route('**/rest/v1/**', async (r) => { await new Promise((x) => setTimeout(x, 1500)); r.continue(); });
    await c.addInitScript(() => { window.__seen = []; setInterval(() => { try { window.__seen.push([!document.getElementById('boot') || document.getElementById('boot').classList.contains('boot-done'), document.body && document.body.classList.contains('cs')]); } catch (e) { /* early */ } }, 40); });
    p = await c.newPage(); await p.goto(url + '#shop'); await p.waitForTimeout(4500);
    const seen = await p.evaluate(() => window.__seen);
    ok('slow first visit: the Coming soon page never shows after the loader is lifted', seen.length > 20 && !seen.some(([gone, cs]) => gone && cs), 'samples ' + seen.length);
    ok('slow first visit: the loader waited for the settings (it was still up at 1 s)', seen.slice(0, 25).every(([gone]) => !gone));
    await c.close();

    // 2. checkout details survive another page and a reload
    c = await newCtx(); p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url + '#p-bnt-prd-jt-001'); await p.waitForTimeout(1500); await p.click('[data-act="add"]'); await p.keyboard.press('Escape');
    await p.goto(url + '#checkout'); await p.waitForTimeout(600);
    await p.fill('#acct-email', 'draft@example.com'); await p.check('#acct-agree'); await p.click('form[data-form="acct-email"] button[type="submit"]'); await p.waitForTimeout(500);
    await p.fill('#acct-code', '111111'); await p.click('form[data-form="acct-code"] button[type="submit"]'); await p.waitForTimeout(900);
    await p.fill('#co-name', 'Meera Rao'); await p.fill('#co-phone', '9876543210'); // typed, not submitted
    await p.evaluate(() => { location.hash = '#faq'; }); await p.waitForTimeout(500); await p.evaluate(() => { location.hash = '#checkout'; }); await p.waitForTimeout(600);
    ok('typed contact details are still there after opening another page', (await p.inputValue('#co-name').catch(() => '')) === 'Meera Rao' && /9876543210/.test(await p.inputValue('#co-phone').catch(() => '')));
    await p.check('#co-agree'); await p.click('form[data-form="contact"] button[type="submit"]'); await p.waitForTimeout(600);
    await p.fill('#co-line1', '12 Lake View Road'); await p.fill('#co-pin', '208024'); await p.waitForTimeout(400);
    await p.reload(); await p.waitForTimeout(1800);
    ok('after a reload the delivery step opens with the address still typed', (await p.inputValue('#co-line1').catch(() => '')) === '12 Lake View Road' && (await p.inputValue('#co-pin').catch(() => '')) === '208024', await p.locator('h1').first().innerText().catch(() => ''));
    ok('no card number is kept', !/cnum|ccvv|cexp/.test(await p.evaluate(() => localStorage.getItem('bt-co-draft') || '')));

    // 3. confetti on a code: a burst canvas appears; with reduced motion there is none
    await p.fill('#co-city', 'Kanpur'); await p.selectOption('#co-state', 'Uttar Pradesh'); await p.click('form[data-form="address"] button[type="submit"]'); await p.waitForTimeout(800);
    if (process.env.DBG) console.log('step:', await p.locator('h1').first().innerText(), 'ids:', await p.evaluate(() => [...document.querySelectorAll('[id^="co-"]')].map((e) => e.id).join(',')));
    await p.locator('.sum-toggle').first().click().catch(() => {}); await p.waitForTimeout(300);
    await p.fill('#co-code', 'HELLO10'); await p.click('form[data-form="code"] button[type="submit"]'); await p.waitForTimeout(250);
    ok('a code gives a confetti burst', await p.evaluate(() => [...document.querySelectorAll('canvas')].some((x) => x.style.zIndex === '9500')));
    await p.waitForTimeout(3200);
    ok('the burst clears itself', await p.evaluate(() => ![...document.querySelectorAll('canvas')].some((x) => x.style.zIndex === '9500')));
    await c.close();
    c = await newCtx({ reducedMotion: 'reduce' }); p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url + '#p-bnt-prd-jt-001'); await p.waitForTimeout(1500); await p.click('[data-act="add"]'); await p.keyboard.press('Escape');
    await p.goto(url + '#checkout'); await p.waitForTimeout(600);
    await p.fill('#acct-email', 'calm@example.com'); await p.check('#acct-agree'); await p.click('form[data-form="acct-email"] button[type="submit"]'); await p.waitForTimeout(500);
    await p.fill('#acct-code', '111111'); await p.click('form[data-form="acct-code"] button[type="submit"]'); await p.waitForTimeout(900);
    await p.fill('#co-name', 'Calm Visitor'); await p.fill('#co-phone', '9876543211'); await p.check('#co-agree'); await p.click('form[data-form="contact"] button[type="submit"]'); await p.waitForTimeout(600);
    await p.fill('#co-line1', '1 Quiet Road'); await p.fill('#co-pin', '208024'); await p.fill('#co-city', 'Kanpur'); await p.selectOption('#co-state', 'Uttar Pradesh'); await p.click('form[data-form="address"] button[type="submit"]'); await p.waitForTimeout(800);
    await p.locator('.sum-toggle').first().click().catch(() => {}); await p.waitForTimeout(300);
    await p.fill('#co-code', 'HELLO10'); await p.click('form[data-form="code"] button[type="submit"]'); await p.waitForTimeout(250);
    ok('with reduced motion there is no confetti', await p.evaluate(() => ![...document.querySelectorAll('canvas')].some((x) => x.style.zIndex === '9500')));
    ok('no page errors', errs.length === 0, errs.join(' | '));
  } finally { await b.close(); mock.kill(); }
  if (fails) process.exit(1); console.log('Launch polish checks passed.');
})();
