// Shop page: the old Type drop-down is gone; kinds of piece show as chips only where a category holds more than one kind. Needs tools/preview.sh.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const U = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  const b = await chromium.launch(); let fails = 0; const ok = (l, c, x) => { console.log(c ? 'ok  ' : 'FAIL', l, c ? '' : (x || '')); if (!c) fails++; };
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const get = () => p.evaluate(() => ({ nChips: document.querySelectorAll('.type-chips .chip').length, n: document.querySelectorAll('.grid .card').length, sel: !!document.querySelector('#f-type'), small: [...document.querySelectorAll('.type-chips .chip')].filter((c) => c.getBoundingClientRect().height < 44).length, pressed: [...document.querySelectorAll('.type-chips .chip[aria-pressed=true]')].length }));
    await p.goto(U + '#glass'); await p.waitForTimeout(1800); let r = await get(); ok(w + ' glass: one kind, so no kind chips, no Type drop-down', r.nChips === 0 && !r.sel && r.n > 0);
    await p.goto(U + '#jesmonite'); await p.waitForTimeout(1800); r = await get(); const all = r.n; ok(w + ' handcast: kind chips shown (' + r.nChips + '), All pressed, no drop-down', r.nChips > 2 && r.pressed === 1 && !r.sel);
    ok(w + ' kind chips are at least 44 px high', r.small === 0);
    await p.locator('.type-chips .chip').nth(1).click(); await p.waitForTimeout(700); r = await get(); ok(w + ' choosing a kind narrows the list (' + r.n + ' of ' + all + ')', r.n > 0 && r.n < all && r.pressed === 1);
    ok(w + ' focus stays on the chosen chip', await p.evaluate(() => /^f-type-/.test(document.activeElement.id)));
    await p.locator('.type-chips .chip').nth(0).click(); await p.waitForTimeout(700); r = await get(); ok(w + ' All brings every piece back', r.n === all);
    ok(w + ' no page errors', errs.length === 0, errs.join('|'));
  }
  await b.close(); if (fails) process.exit(1); console.log('Type chip checks passed.');
})();
