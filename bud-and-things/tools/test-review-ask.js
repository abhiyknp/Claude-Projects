// "Write a review" on a delivered order: the order page offers a button for each piece in it, which opens that product's review form.
// Not shown for an order that has not been delivered. Needs tools/preview.sh.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const fs = require('fs'), path = require('path'); const html = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
  const piece = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')))[0]; const v = piece.variants[0];
  const b = await chromium.launch(); const errs = [];
  for (const [tag, w] of [['desktop', 1280], ['phone', 390]]) {
    const c = await b.newContext({ viewport: { width: w, height: 800 } });
    const mk = (id, status) => ({ id, status, method: 'Online', items: [{ sku: v.sku, name: piece.name, label: v.label || '', qty: 1, price: v.price }], contact: { name: 'Asha Rao', phone: '9999999999', email: 'a@b.c' }, address: { line1: '1 Test Road', city: 'Noida', pin: '201301', state: 'Uttar Pradesh' }, sub: v.price, ship: 0, total: v.price, created_at: new Date().toISOString() });
    const st = { cart: [], saved: [], notify: {}, orders: [mk('BT-1-ABCDEF', 'Delivered'), mk('BT-2-ABCDEF', 'Shipped')], stock: {}, events: [], mode: 'web' };
    await c.addInitScript((s) => { localStorage.setItem('bt-welcome-seen', '1'); localStorage.setItem('bt-proto-v2', JSON.stringify(s)); }, st);
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#home'); await p.waitForTimeout(1500); const ids = { pid: piece.id };
    await p.evaluate(() => { location.hash = '#order-BT-2-ABCDEF'; }); await p.waitForTimeout(1200);
    ok(tag + ': an order that is not delivered has no review button', await p.locator('[data-act="review-from-order"]').count() === 0);
    await p.evaluate(() => { location.hash = '#order-BT-1-ABCDEF'; }); await p.waitForTimeout(1200);
    const btn = p.locator('[data-act="review-from-order"]'); ok(tag + ': a delivered order offers "Write a review" for its piece', await btn.count() === 1 && /Write a review for/.test(await btn.first().innerText()), String(await btn.count()));
    await btn.first().click(); await p.waitForTimeout(1500);
    ok(tag + ': it opens that product with the review form ready', (await p.evaluate(() => location.hash)) === '#p-' + ids.pid && await p.locator('#rv-name').count() === 1);
    await c.close();
  }
  await b.close(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Review ask checks passed.');
})();
