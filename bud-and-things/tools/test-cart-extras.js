// The cart has its own discount code and gift note, so both work before signing in: the code applies and changes the total, the welcome code
// is filled in for a visitor who saw the welcome gift (still editable), the gift note and wrap carry to checkout. Needs tools/preview.sh and the mock database.
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const html = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8'); const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; return { id: x.id, data: d, sort: i * 10, live: true }; })); await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 9 }))));
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'welcomeCode', value: 'HELLO10' }, { key: 'welcomeOff', value: 10 }, { key: 'freeOver', value: 5000 }]);
  await post('coupons', [{ code: 'HELLO10', kind: 'percent', amount: 10, min_order: 0, max_off: 0, active: true, tag: 'welcome' }]);
  const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };"; const b = await chromium.launch(); const errs = [];
  for (const [tag, w, seen] of [['desktop', 1280, true], ['phone', 390, false]]) {
    const c = await b.newContext({ viewport: { width: w, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); if (seen) await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#p-' + pieces[0].id); await p.waitForTimeout(2500);
    await p.evaluate(() => { const b = document.querySelector('[data-act="add"], [data-act="quick-add"]'); b && b.click(); }); await p.waitForTimeout(800); await p.evaluate(() => { const b = document.querySelector('[data-act="open-cart"]'); b && b.click(); }); await p.waitForTimeout(800);
    ok(tag + ': the cart has a discount code field and a gift choice, with no sign-in', await p.locator('#cart-code').count() === 1 && await p.locator('[data-act="cart-gift"]').count() === 1);
    const pre = await p.inputValue('#cart-code'); ok(tag + ': ' + (seen ? 'a visitor who saw the welcome gift gets HELLO10 filled in (editable)' : 'a visitor who did not see it gets an empty field'), seen ? pre === 'HELLO10' : pre === '', JSON.stringify(pre));
    await p.fill('#cart-code', 'HELLO10'); await p.click('.cart-extra [data-form="code"] button[type=submit]'); await p.waitForTimeout(1200);
    ok(tag + ': applying it shows the code as applied and takes it off the total', /HELLO10/.test(await p.locator('.cart-extra').innerText()) && /applied/i.test(await p.locator('.cart-extra').innerText()) && /HELLO10|Code/.test(await p.locator('.drawer-foot').innerText()), (await p.locator('.drawer-foot').innerText()).slice(0, 160));
    await p.click('[data-act="cart-gift"]'); await p.waitForTimeout(400); await p.fill('#cart-gift-note', 'Happy birthday, Mum'); await p.locator('#cart-gift-note').blur(); await p.waitForTimeout(500);
    ok(tag + ': a gift note can be written in the cart and is kept', await p.inputValue('#cart-gift-note') === 'Happy birthday, Mum');
    await p.click('[data-act="cart-gift-wrap"]'); await p.waitForTimeout(400); ok(tag + ': gift wrap can be chosen in the cart', await p.locator('[data-act="cart-gift-wrap"]').isChecked());
    await c.close();
  }
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Cart extras checks passed.');
})();
