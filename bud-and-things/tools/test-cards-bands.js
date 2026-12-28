// Shop cards show scent and size (only what the owner entered); the gifting page has price bands that filter the gifts and no "Photo coming soon" card.
// Needs tools/preview.sh.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const b = await chromium.launch(); const errs = [];
  for (const [tag, w] of [['phone', 390], ['desktop', 1280]]) {
    const c = await b.newContext({ viewport: { width: w, height: 800 } }); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#shop'); await p.waitForSelector('.card', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(500);
    const m = await p.evaluate(() => { const cards = [...document.querySelectorAll('.card')]; const withMeta = cards.filter((x) => x.querySelector('.card-meta')); const sample = withMeta[0] ? withMeta[0].querySelector('.card-meta').innerText : ''; return { cards: cards.length, withMeta: withMeta.length, sample, tiny: withMeta.filter((x) => parseFloat(getComputedStyle(x.querySelector('.card-meta')).fontSize) < 13).length }; });
    ok(tag + ': most shop cards show scent and size', m.cards > 10 && m.withMeta >= m.cards * 0.6, JSON.stringify(m)); ok(tag + ': the line is readable (13 px or more)', m.tiny === 0);
    await p.goto(url + '#gifting'); await p.waitForSelector('[data-act="gift-band"]', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(500);
    ok(tag + ': the gifting page has no "Photo coming soon" card', !/Photo coming soon/i.test(await p.evaluate(() => document.querySelector('main').innerText)) && await p.locator('.ph').count() === 0);
    ok(tag + ': it has the three budget bands and All gifts', await p.locator('[data-act="gift-band"]').count() === 4);
    await p.click('[data-act="gift-band"][data-v="499"]'); await p.waitForTimeout(500);
    const prices = await p.evaluate(() => [...document.querySelectorAll('.grid .card .num')].map((e) => +e.innerText.replace(/[^0-9]/g, '')));
    ok(tag + ': under ₹499 shows only gifts that start at ₹499 or less', prices.length > 0 && prices.every((x) => x <= 499) && /Gifts under/.test(await p.evaluate(() => document.querySelector('main').innerText)), JSON.stringify(prices.slice(0, 6)));
    await p.click('[data-act="gift-band"][data-v="0"]'); await p.waitForTimeout(500); ok(tag + ': All gifts brings the curated picks back', await p.locator('.grid .card').count() > 0 && !/Gifts under/.test(await p.evaluate(() => document.querySelector('main').innerText)));
    await c.close();
  }
  await b.close(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Cards and bands checks passed.');
})();
