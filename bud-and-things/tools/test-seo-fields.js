// Search and link: a product's own title, description and keywords reach the page; page keywords too; the Owner form has the four fields
// and a Search & links overview. Needs tools/preview.sh.
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const vm = require('vm');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const html = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
  ok('the product form has the address, title, description and keywords boxes', ['seo-slug', 'seo-title', 'seo-desc', 'seo-keywords'].every((n) => html.includes("f('" + n + "'")));
  ok('the Owner view has a Search & links list', /\['seo', 'Search & links'\]/.test(html) && /seo: admSeo/.test(html));
  const helpers = html.match(/const SEO_CAT = [^\n]*\nconst seoCat = [^\n]*\nconst seoSlug = [^\n]*\nconst seoPath = [^\n]*/)[0]; const c = {}; vm.createContext(c); vm.runInContext(helpers + ';this.p=seoPath', c);
  ok('the address starts with the category and is made from the name', c.p({ id: 'x', cat: 'candles', name: 'Rose Glass Candle' }) === 'candles/rose-glass-candle', c.p({ id: 'x', cat: 'candles', name: 'Rose Glass Candle' }));
  ok('the owner can set the end of the address', c.p({ id: 'x', cat: 'jesmonite', name: 'Tray', seo: { slug: 'my-tray' } }) === 'handcast-trays/my-tray');
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const b = await chromium.launch(); const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };";
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; if (x.id === 'bnt-prd-cg-001') d.seo = { title: 'My own title', desc: 'My own description.', keywords: 'rose, candle' }; return { id: x.id, data: d, sort: i * 10, live: true }; }));
  await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 9 }))));
  await post('settings', [{ key: 'comingSoon', value: false }]); await post('site_text', [{ key: 'seo.k.glass', value: 'glass candles, scented' }, { key: 'seo.keywords', value: 'handmade candles' }]);
  const errs = [];
  const meta = async (hash) => { const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); await ctx.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); await ctx.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + hash); await p.waitForTimeout(2500);
    return p.evaluate(() => ({ t: document.title, d: (document.querySelector('meta[name=description]') || {}).content, k: (document.querySelector('meta[name=keywords]') || {}).content })); };
  let m = await meta('#p-bnt-prd-cg-001'); ok('a product uses its own title', m.t === 'My own title', m.t); ok('and its own description', m.d === 'My own description.', m.d); ok('and its own keywords', m.k === 'rose, candle', m.k);
  m = await meta('#p-bnt-prd-cg-002'); ok('a product with nothing set keeps the automatic title and has no keywords', /BUD & THINGS/.test(m.t) && !m.k, JSON.stringify(m));
  m = await meta('#glass'); ok('a page uses the keywords set for it', m.k === 'glass candles, scented', JSON.stringify(m));
  m = await meta('#home'); ok('the home page uses the home keywords', m.k === 'handmade candles', JSON.stringify(m));
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('SEO field checks passed.');
})();
