// Real links: builds a small site the way .github/workflows/pages.yml does (split app script, real pages, security policy) from the local
// mock database, serves it from its root, and checks that each product, category and page has its own address that opens the right page,
// the address bar follows the page, Back works, old # links and old addresses still work, and the sitemap lists the real addresses.
const { spawn, execFileSync } = require('child_process'); const path = require('path'); const fs = require('fs'); const os = require('os');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const PORT = 8767; const BASE = 'http://localhost:' + PORT;
const proto = path.join(__dirname, '..', 'prototype');
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  const html = fs.readFileSync(path.join(proto, 'index.html'), 'utf8'); const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; if (x.id === 'bnt-prd-cg-001') d.seo = { slug: 'my-rose', title: 'My own title', desc: 'My own description.', keywords: 'rose, candle', old: ['candles/old-rose'] }; return { id: x.id, data: d, sort: i * 10, live: true }; }));
  await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 9 }))));
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'seoOld', value: { gifting: ['old-gifts'] } }]); await post('site_text', [{ key: 'seo.u.gifting', value: 'gifts' }]);
  // the site, built like the workflow does
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bt-real-')); fs.cpSync(proto, out, { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), '<!doctype html>\n<html lang="en-IN">\n<head>\n<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Home</title><meta name="description" content="Home desc"><meta property="og:title" content="Home"><meta property="og:description" content="Home desc"><meta property="og:url" content="https://budandthings.com/"><link rel="canonical" href="https://budandthings.com/"></head><body>\n' + html + '\n</body></html>');
  const env = { ...process.env, BT_SUPABASE_URL: DB, BT_SUPABASE_KEY: 'anon', BT_CSP_CONNECT: DB, BT_RETRY_WAIT_MS: '10' };
  execFileSync('node', [path.join(__dirname, 'build-pinterest.js'), out], { env }); // the same order as the workflow
  execFileSync('node', [path.join(__dirname, 'split-js.js'), out], { env }); const log = execFileSync('node', [path.join(__dirname, 'build-real-links.js'), out], { env }).toString(); execFileSync('node', [path.join(__dirname, 'add-csp.js'), out], { env });
  console.log(log.trim());
  const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: out, stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1200));
  const read = (p) => fs.readFileSync(path.join(out, p), 'utf8');
  const pg = read('candles/my-rose/index.html');
  ok('the product has its own page at the address the owner chose', /<title>My own title<\/title>/.test(pg) && /rel="canonical" href="https:\/\/budandthings.com\/candles\/my-rose\/"/.test(pg) && /name="keywords" content="rose, candle"/.test(pg) && /"@type":"Product"/.test(pg));
  ok('the page starts the app on the real address (base and switch present)', /<base href="\/">/.test(pg) && /window\.BT_REAL=1/.test(pg));
  ok('the old address is a page that sends people to the new one', /candles\/my-rose\//.test(read('candles/old-rose/index.html')) && /refresh/.test(read('candles/old-rose/index.html')));
  ok('the page address the owner set is used (gifts)', fs.existsSync(path.join(out, 'gifts', 'index.html')));
  ok('a page whose address changed keeps its old address (a page sends people to the new one)', fs.existsSync(path.join(out, 'old-gifts', 'index.html')) && /gifts\//.test(read('old-gifts/index.html')));
  const old = read('p/bnt-prd-cg-001/index.html'); ok('the old /p/<id>/ page sends people to the real address and tells Google so', /rel="canonical" href="https:\/\/budandthings.com\/candles\/my-rose\/"/.test(old) && /location\.replace\("\/candles\/my-rose\/"/.test(old) && /noindex/.test(old) && !/#p-/.test(old), old.slice(old.indexOf('<link rel="canonical"'), old.indexOf('<link rel="canonical"') + 120));
  ok('a journal article has its own page', fs.existsSync(path.join(out, 'journal', 'first-burn', 'index.html')) && /rel="canonical" href="https:\/\/budandthings.com\/journal\/first-burn\/"/.test(read('journal/first-burn/index.html')));
  const sm = read('sitemap.xml'); ok('the sitemap lists the real addresses', sm.includes('https://budandthings.com/candles/my-rose/') && sm.includes('https://budandthings.com/gifts/') && sm.includes('https://budandthings.com/journal/first-burn/') && !sm.includes('#'));
  const b = await chromium.launch(); const errs = [];
  const open = async (p) => { const c = await b.newContext({ viewport: { width: 1280, height: 800 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };" })); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1')); const pgx = await c.newPage(); pgx.on('pageerror', (e) => errs.push(p + ': ' + e.message)); await pgx.goto(BASE + p); await pgx.waitForTimeout(2500); return pgx; };
  let p = await open('/candles/my-rose/');
  ok('opening the real address shows that product', /./.test(await p.evaluate(() => (document.querySelector('main h1') || {}).innerText || '')) && await p.evaluate(() => /My own title/.test(document.title)), await p.title());
  ok('the address bar keeps the real address', new URL(p.url()).pathname === '/candles/my-rose/' && !new URL(p.url()).hash, p.url());
  const h1a = await p.evaluate(() => (document.querySelector('main h1') || {}).innerText);
  const links = await p.evaluate(() => [...document.querySelectorAll('a[data-r]')].map((a) => a.getAttribute('href')));
  ok('links to pages carry their real address', links.length > 3 && links.every((h) => h.startsWith('http://localhost:' + PORT + '/') || h.startsWith('/')), links.slice(0, 3).join(' '));
  const other = await p.evaluate(() => { const a = [...document.querySelectorAll('a[data-r^="p-"]')].find((x) => x.dataset.r !== 'p-bnt-prd-cg-001'); return a ? { r: a.dataset.r, h: a.getAttribute('href') } : null; });
  if (other) { await p.click('a[data-r="' + other.r + '"]'); await p.waitForTimeout(1200); const u = new URL(p.url()); ok('going to another product changes the address to its real address', u.pathname === new URL(other.h).pathname && !u.hash, p.url()); const h1b = await p.evaluate(() => (document.querySelector('main h1') || {}).innerText); ok('and shows that product', h1b && h1b !== h1a, h1a + ' / ' + h1b); await p.goBack(); await p.waitForTimeout(1200); ok('Back returns to the first product', new URL(p.url()).pathname === '/candles/my-rose/' && (await p.evaluate(() => (document.querySelector('main h1') || {}).innerText)) === h1a, p.url()); } else ok('a link to another product exists', false);
  await p.context().close();
  p = await open('/#p-bnt-prd-cg-002'); ok('an old # link opens the product and shows its real address', /^\/candles\/[a-z0-9-]+\/$/.test(new URL(p.url()).pathname) && !new URL(p.url()).hash, p.url()); await p.context().close();
  p = await open('/candles/old-rose/'); ok('an old address lands on the new one', new URL(p.url()).pathname === '/candles/my-rose/', p.url()); await p.context().close();
  p = await open('/old-gifts/'); ok('the old address of a page lands on its new address', new URL(p.url()).pathname === '/gifts/', p.url()); await p.context().close();
  p = await open('/journal/first-burn/'); ok('a journal article opens at its real address and shows the article', /first burn/i.test(await p.evaluate(() => (document.querySelector('main h1') || {}).innerText || '')) && new URL(p.url()).pathname === '/journal/first-burn/', p.url()); await p.context().close();
  p = await open('/gifts/'); ok('a page opens at the address the owner set', /gift/i.test(await p.evaluate(() => (document.querySelector('main h1') || {}).innerText || '')), p.url()); await p.context().close();
  ok('a switched-on occasion has its own page under gifting', fs.existsSync(path.join(out, 'gifts', 'christmas', 'index.html')) && sm.includes('https://budandthings.com/gifts/christmas/') && /<title>Gifts for Christmas/.test(read('gifts/christmas/index.html')));
  p = await open('/gifts/christmas/'); ok('the occasion address opens that occasion and stays', new URL(p.url()).pathname === '/gifts/christmas/' && /Christmas/.test(await p.title()), p.url() + ' ' + await p.title()); await p.context().close();
  p = await open('/#occ-christmas'); ok('an old # occasion link shows the real address', new URL(p.url()).pathname === '/gifts/christmas/' && !new URL(p.url()).hash, p.url()); await p.context().close();
  ok('a product with no written title is named with what it is', /<title>[^<]*, [^<]*candle[^<]*BUD/i.test(read(sm.match(/candles\/(?!my-rose)([a-z0-9-]+)\//)[0] + 'index.html')));
  p = await open('/#cart'); ok('a page with no real address (the cart) keeps its # link', new URL(p.url()).pathname === '/' && new URL(p.url()).hash === '#cart', p.url()); await p.context().close();
  await b.close(); srv.kill(); mock.kill(); fs.rmSync(out, { recursive: true, force: true });
  ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Real link checks passed.');
})();
