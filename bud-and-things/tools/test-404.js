// The branded 404 page: GitHub Pages shows 404.html for any unknown address. It must stand alone (absolute asset paths, no app script), say what happened,
// offer the shop, gifting and home, stay out of search results, and look right at phone and desktop width. Needs python3 to serve it.
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const dir = path.join(__dirname, '..', 'prototype'); const html = fs.readFileSync(path.join(dir, '404.html'), 'utf8');
  ok('it is a full page that says it was not found, kept out of search results', /<title>Page not found/.test(html) && /name="robots" content="noindex"/.test(html));
  ok('it uses only absolute paths for its pictures, fonts and links (it is shown at any address)', !/(src|href)="(?!\/|https?:|mailto:|#)/.test(html) && !/url\((?!\/)/.test(html.replace(/url\(\/[^)]*\)/g, '')));
  ok('it runs no scripts', !/<script/i.test(html));
  ok('it offers the shop, gifting and home', ['/shop/', '/gifting/', '/'].every((h) => html.includes('href="' + h + '"')));
  ok('it carries the brand line and the contact email, and no WhatsApp', /Made with thought\. Given with feeling\./.test(html) && /hello@budandthings\.com/.test(html) && !/whatsapp|wa\.me/i.test(html));
  const srv = spawn('python3', ['-m', 'http.server', '8768'], { cwd: dir, stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1000));
  const b = await chromium.launch(); const errs = [];
  for (const [tag, w] of [['phone', 390], ['desktop', 1280]]) {
    const c = await b.newContext({ viewport: { width: w, height: 800 } }); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto('http://localhost:8768/404.html'); await p.waitForTimeout(800);
    const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, h1: document.querySelector('h1').innerText, logo: document.querySelector('.logo').complete && document.querySelector('.logo').naturalWidth > 0, small: [...document.querySelectorAll('a.btn, a.chip')].filter((a) => a.getBoundingClientRect().height < 44).length }));
    ok(tag + ': no sideways scroll, the logo loads and every link is at least 44 px tall', r.sw <= r.w && r.logo && r.small === 0, JSON.stringify(r));
    await c.close();
  }
  await b.close(); srv.kill(); ok('no page errors', !errs.length, errs.join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('404 page checks passed.');
})();
