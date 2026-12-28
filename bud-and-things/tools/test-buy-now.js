// "Buy now" on a product page: puts the chosen piece in the cart and goes straight to checkout, which asks the buyer to sign in first when they are not;
// a signed-in buyer lands on the checkout. Not offered for a sold-out piece. Needs tools/preview.sh.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const b = await chromium.launch(); const errs = [];
  for (const [tag, w] of [['phone', 390], ['desktop', 1280]]) {
    const c = await b.newContext({ viewport: { width: w, height: 844 } }); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#p-bnt-prd-cg-001'); await p.waitForSelector('.pdp-info', { state: 'attached', timeout: 20000 }).catch(() => {}); await p.waitForTimeout(2200);
    ok(tag + ': the product page has Add to cart and Buy now side by side', await p.locator('.pdp-info .buy .add').count() === 1 && await p.locator('.pdp-info .buy .buynow').count() === 1);
    await p.click('.pdp-info .buy .buynow'); await p.waitForTimeout(1500);
    const cart = await p.evaluate(() => JSON.parse(localStorage.getItem('bt-proto-v2') || '{}').cart || []);
    ok(tag + ': the piece is in the cart', cart.length === 1 && cart[0].qty === 1, JSON.stringify(cart));
    ok(tag + ': the buyer is taken to checkout, which asks them to sign in first', (await p.evaluate(() => location.hash)) === '#checkout' && await p.locator('#acct-email').count() === 1, await p.evaluate(() => location.hash));
    ok(tag + ': no "added to cart" pop-up gets in the way', await p.locator('.added-pop').count() === 0);
    await c.close();
  }
  await b.close(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Buy now checks passed.');
})();
