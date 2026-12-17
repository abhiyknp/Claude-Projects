// The size pass: headings, card names and desktop buttons are a step smaller; phones keep 44 px buttons and the 13 px label floor. Needs tools/preview.sh.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
(async () => {
  const b = await chromium.launch(); const url = process.env.BT_URL || 'http://localhost:8765/page.html'; let fails = 0; const errs = [];
  const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  for (const [w, tag] of [[1440, 'desktop'], [390, 'phone']]) {
    const c = await b.newContext({ viewport: { width: w, height: 900 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.BT_CONFIG={};' })); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    const m = async (hash) => { await p.goto(url + hash); await p.waitForTimeout(1500); return p.evaluate(() => { const px = (e) => (e ? parseFloat(getComputedStyle(e).fontSize) : 0); const btns = [...document.querySelectorAll('main .btn')].filter((e) => e.getBoundingClientRect().width && !e.closest('.poster-card, .gh-bn')).map((e) => Math.round(e.getBoundingClientRect().height));
      return { h1: px(document.querySelector('main h1')), h2: px(document.querySelector('main h2')), name: px(document.querySelector('.card .name')), minBtn: btns.length ? Math.min(...btns) : 0 }; }); };
    const shop = await m('#shop'), pdp = await m('#p-bnt-prd-cg-001');
    if (tag === 'desktop') {
      ok('desktop: page headings are at most 40 px', shop.h1 <= 40.5 && pdp.h1 <= 40.5, shop.h1 + ' / ' + pdp.h1);
      ok('desktop: section headings are at most 28 px', pdp.h2 <= 28.5, String(pdp.h2));
      ok('desktop: card names are at most 20 px', shop.name > 0 && shop.name <= 20.5, String(shop.name));
      ok('desktop: buttons are 36 to 44 px high', shop.minBtn === 0 || (shop.minBtn >= 36 && shop.minBtn <= 44), String(shop.minBtn));
    } else {
      ok('phone: page headings are 28 px', shop.h1 === 28 && pdp.h1 === 28, shop.h1 + ' / ' + pdp.h1);
      ok('phone: card names are 16 to 20 px', shop.name >= 15.9 && shop.name <= 20.1, String(shop.name));
      ok('phone: buttons keep a 44 px touch height', shop.minBtn === 0 || shop.minBtn >= 44, String(shop.minBtn));
    }
    await c.close();
  }
  await b.close(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Size scale checks passed.');
})();
