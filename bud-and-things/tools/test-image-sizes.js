// Pictures on product cards and on the page's framed photos carry a width and height, so the browser keeps their place before they load; the cards keep their size. Needs tools/preview.sh.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const b = await chromium.launch(); const errs = [];
  for (const [tag, w] of [['phone', 390], ['desktop', 1280]]) {
    const c = await b.newContext({ viewport: { width: w, height: 900 } }); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1')); await c.route('**/res.cloudinary.com/**', (r) => r.abort());
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#shop'); await p.waitForSelector('.card', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => { const im = [...document.querySelectorAll('.card .tile img.fill')]; const t = [...document.querySelectorAll('.card .tile')].slice(0, 8).map((x) => x.getBoundingClientRect()); return { n: im.length, sized: im.filter((i) => +i.getAttribute('width') > 0 && +i.getAttribute('height') > 0).length, square: t.every((x) => Math.abs(x.width - x.height) < 2), overflow: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(tag + ': product card pictures are there', r.n > 10, r.n); ok(tag + ': every card picture has width and height', r.sized === r.n, r.sized + ' of ' + r.n);
    ok(tag + ': the cards keep their square shape', r.square); ok(tag + ': no sideways scroll', !r.overflow);
    await c.close();
  }
  await b.close(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Image size checks passed.');
})();
