// One delivery model everywhere: packed the same day, 3 to 4 working days, Sundays do not count; no old "1 to 3 working days" or "4 to 7 days";
// the cart says what the ₹79 is before a PIN; after a passed festival order-by date a kind pivot shows. Needs tools/preview.sh.
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const html = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
  ok('the default delivery time is 3 to 4 working days', /deliveryDays: '3 to 4 working days'/.test(html));
  ok('no page still says 1 to 3 working days or 4 to 7 days', !/1 to 3 working days|4 to 7 days|4 to 7 working/.test(html));
  const add = html.match(/const addWork = [^\n]*/)[0]; const ctx = {}; vm.createContext(ctx); vm.runInContext(add + '\n;this.a=addWork', ctx);
  const RealDate = Date; const at = (iso) => { class D extends RealDate { constructor(...a) { if (a.length) super(...a); else super(iso); } static now() { return new RealDate(iso).getTime(); } } return D; };
  const ctx2 = { Date: at('2026-12-19T10:00:00') }; vm.createContext(ctx2); vm.runInContext(add + '\n;this.a=addWork', ctx2); // Saturday
  const d3 = ctx2.a(3), d4 = ctx2.a(4);
  ok('3 working days from a Saturday is Wednesday (Sunday does not count)', new RealDate(d3).getDay() === 3 && new RealDate(d3).getDate() === 23, String(d3));
  ok('4 working days from a Saturday is Thursday', new RealDate(d4).getDay() === 4 && new RealDate(d4).getDate() === 24);
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#p-bnt-prd-cg-001'); await p.waitForSelector('.pdp-info', { state: 'attached', timeout: 20000 }).catch(() => {}); await p.waitForTimeout(2000);
  const t = await p.evaluate(() => document.querySelector('main').innerText);
  ok('the product page says packed the same day and 3 to 4 working days', /Packed the same day/.test(t) && /3 to 4 working days/.test(t), t.slice(0, 80));
  await p.goto(url + '#shipping'); await p.waitForTimeout(1500); const sp = await p.evaluate(() => document.querySelector('main').innerText);
  ok('the shipping page says the same', /handed to the courier the same day/.test(sp) && /3 to 4 working days/.test(sp) && !/template written/.test(sp));
  ok('the FAQ says the same and has no old promise', /'faq.a3': \['Most orders arrive in \{deliveryDays\}, and we pack the same day/.test(html) && !/whether it will reach you in time/.test(html));
  await b.close(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Delivery copy checks passed.');
})();
