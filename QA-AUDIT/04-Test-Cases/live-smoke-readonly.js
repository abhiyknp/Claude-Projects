// Read-only smoke check of the live shop. GET/page loads only: no forms, no sign-in, no cart writes.
// Usage: PLAYWRIGHT_PATH=$(npm root -g)/playwright node live-smoke-readonly.js [baseUrl]
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const base = process.argv[2] || 'https://budandthings.com';
const pages = ['/', '/shop/', '/gifting/', '/story/', '/help/', '/faq/', '/shipping/', '/privacy/', '/terms/', '/refunds/', '/journal/', '/candles/iced-latte/'];
const bad = [];
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 1280]) {
    const p = await (await b.newContext({ viewport: { width: w, height: 800 } })).newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 100)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 100)); });
    for (const u of pages) {
      errs.length = 0;
      const r = await p.goto(base + u, { waitUntil: 'load', timeout: 45000 }).catch(() => null);
      await p.waitForTimeout(2500);
      const d = await p.evaluate(() => ({ h1: document.querySelectorAll('h1').length, hs: document.documentElement.scrollWidth > innerWidth + 1, text: document.body.innerText,
        noAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length }));
      const f = [];
      if (!r || r.status() !== 200) f.push('status ' + (r && r.status()));
      if (d.h1 !== 1) f.push('h1=' + d.h1);
      if (d.hs) f.push('sideways scroll');
      if (d.noAlt) f.push(d.noAlt + ' images without alt');
      if (/lorem ipsum|\[[A-Za-z’' ]+ goes here/i.test(d.text)) f.push('placeholder text');
      if (/\bfamily\b/i.test(d.text)) f.push('word "family" found');
      if (errs.length) f.push('console: ' + errs.join(' | '));
      if (f.length) bad.push(`${w}px ${u}: ${f.join('; ')}`);
    }
  }
  await b.close();
  console.log(bad.length ? 'ISSUES\n' + bad.join('\n') : 'Smoke: no issues');
  process.exit(bad.length ? 1 : 0);
})();
