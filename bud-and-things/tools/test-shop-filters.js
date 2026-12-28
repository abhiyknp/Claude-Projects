// Shop page: a Scent drop-down (the scents the pieces in view really have) and Under-₹ price chips, both working with the other filters and Clear-able. Needs tools/preview.sh.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const b = await chromium.launch(); const errs = [];
  for (const [tag, w] of [['phone', 390], ['desktop', 1280]]) {
    const c = await b.newContext({ viewport: { width: w, height: 844 } }); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#shop'); await p.waitForSelector('.card', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(2200);
    const count = async () => +((await p.locator('[role=status]').first().innerText()).match(/^(\d+)/) || [0, -1])[1];
    const all = await count(); ok(tag + ': the shop lists pieces', all > 3, all);
    ok(tag + ': a Scent drop-down is there with a few scents', await p.locator('#f-scent').count() === 1 && (await p.locator('#f-scent option').count()) > 2);
    const first = await p.locator("#f-scent option").nth(1).getAttribute("value"); const firstLabel = (await p.locator("#f-scent option").nth(1).innerText()).trim(); await p.selectOption('#f-scent', first); await p.waitForTimeout(500);
    const n1 = await count(); ok(tag + ': choosing a scent narrows the list', n1 > 0 && n1 < all, n1 + ' of ' + all);
    const cards = await p.locator('.card .card-meta').allInnerTexts(); ok(tag + ': every card shown has that scent', cards.length > 0 && cards.every((t) => t.toLowerCase().replace(/[^a-z+]/g, "").includes(first)), first + ' | ' + cards.slice(0, 3).join(' / '));
    await p.selectOption('#f-scent', 'all'); await p.waitForTimeout(400); ok(tag + ': Any scent brings everything back', await count() === all);
    ok(tag + ': price chips are there', await p.locator('.band-chips .chip').count() === 4);
    await p.click('#f-band-499'); await p.waitForTimeout(500); const n2 = await count(); ok(tag + ': Under ₹499 narrows the list', n2 > 0 && n2 < all, n2 + ' of ' + all);
    ok(tag + ': that chip shows as pressed', (await p.getAttribute('#f-band-499', 'aria-pressed')) === 'true');
    await p.click('#f-band-0'); await p.waitForTimeout(400); ok(tag + ': Any price brings everything back', await count() === all);
    await p.click('#f-band-999'); await p.selectOption('#f-scent', first).catch(() => {}); await p.waitForTimeout(500); ok(tag + ': scent and price work together', await count() <= n1);
    ok(tag + ': no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await c.close();
  }
  await b.close(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Shop filter checks passed.');
})();
