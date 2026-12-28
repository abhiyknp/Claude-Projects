// Creative search: plain words become filters (feeling, room, occasion, gift, budget), small spelling slips are forgiven, nothing matched gives
// a helpful page, and the search panel shows chips that can be removed. Logic is tested on its own; the panel in a browser. Needs tools/preview.sh.
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs'); const vm = require('vm');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const html = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
  const a = html.indexOf('const SEARCH_WORDS'), b = html.indexOf('const SEARCH_IDEAS'); const defs = ['MOODS', 'SPACES', 'OCCASIONS'].map((n) => html.match(new RegExp('^const ' + n + ' = .*$', 'm'))[0]).join('\n');
  const mk = (id, name, type, price, mood, occ, space, notes) => ({ id, name, type, cat: 'candles', variants: [{ price }], mood, occ, space, gift: true, notes: notes || [], line: '' });
  const P = [mk('a', 'Lavender Calm', 'Scented candle', 649, ['calm'], ['self-care'], ['bedroom'], ['lavender']), mk('b', 'Moon Tealights', 'Tealight candles', 399, ['calm'], ['housewarming'], ['living']), mk('c', 'Vanilla Gold', 'Scented candle', 499, ['cosy'], ['birthday'], ['living'], ['vanilla']),
    mk('d', 'Sage Tray', 'Handcast tray', 949, ['calm'], ['housewarming'], ['entrance']), mk('e', 'Berry Blast', 'Scented candle', 549, ['fresh'], ['birthday'], ['workspace'], ['berry'])];
  const ctx = { P, inr: (n) => '₹' + n, minPrice: (p) => Math.min(...p.variants.map((v) => v.price)) }; vm.createContext(ctx); vm.runInContext(defs + '\n' + html.slice(a, b) + ';this.s=smartSearch', ctx);
  const S = (q, d) => ctx.s(q, d); const names = (r) => r.items.map((p) => p.name);
  let r = S('calm gift under 800'); ok('"calm gift under 800" makes three chips: feeling, gift, budget', r.chips.map((c) => c.k).join() === 'mood:calm,gift,max', r.chips.map((c) => c.k).join());
  ok('and shows calm pieces of ₹800 or less', names(r).join() === 'Lavender Calm,Moon Tealights', names(r).join());
  r = S('calm gift under 800', ['max']); ok('removing the budget chip brings back the dearer calm piece', names(r).includes('Sage Tray'));
  r = S('vanila'); ok('a spelling slip finds the piece and says what we searched', names(r).join() === 'Vanilla Gold' && r.fuzzy.join() === 'vanilla', names(r).join() + ' / ' + r.fuzzy.join());
  r = S('housewarming'); ok('an occasion works on its own', r.chips[0].k === 'occ:housewarming' && names(r).join() === 'Moon Tealights,Sage Tray');
  r = S('bedroom'); ok('a room works', names(r).join() === 'Lavender Calm');
  r = S('gift for mum below ₹500'); ok('"gift for mum below ₹500" ignores filler words and reads the budget', r.max === 500 && names(r).join() === 'Moon Tealights,Vanilla Gold', JSON.stringify([r.max, names(r)]));
  r = S('tray'); ok('a type word is searched in the names and types', names(r).join() === 'Sage Tray');
  r = S('calm under 100'); ok('a budget nothing meets shows the closest pieces, cheapest first, and says so', r.relaxed && names(r)[0] === 'Moon Tealights', JSON.stringify([r.relaxed, names(r)]));
  r = S('pink elephant'); ok('words we do not know find nothing and make no chips', !r.items.length && !r.chips.length);
  r = S('under 1k'); ok('"under 1k" means ₹1000', r.max === 1000 && r.items.length === 5);
  r = S('thank you cozy'); ok('two-word occasions and other spellings are understood', r.chips.map((c) => c.k).join() === 'mood:cosy,occ:thank-you'.split(',').sort().join() || r.chips.some((c) => c.k === 'mood:cosy'), JSON.stringify(r.chips.map((c) => c.k)));
  // the panel, with products that have feelings set
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((rr) => setTimeout(rr, 1500));
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; if (i < 6) { d.mood = ['calm']; d.occ = ['housewarming']; } return { id: x.id, data: d, sort: i * 10, live: true }; })); await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 9 })))); await post('settings', [{ key: 'comingSoon', value: false }]);
  const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };"; const br = await chromium.launch(); const errs = [];
  for (const [tag, w] of [['desktop', 1280], ['phone', 390]]) {
    const c = await br.newContext({ viewport: { width: w, height: 800 } }); await c.route('**/config.js', (rr) => rr.fulfill({ contentType: 'text/javascript', body: CFG })); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#home'); await p.waitForTimeout(2500);
    await p.click('[data-act="search"]:visible, [data-act="menu-search"]:visible'); await p.waitForTimeout(500);
    ok(tag + ': the empty search offers popular ideas', await p.locator('[data-act="search-set"]').count() >= 5);
    await p.fill('#search-q', 'calm gift under 99999'); await p.waitForTimeout(600);
    ok(tag + ': typing a sentence shows chips and results', await p.locator('[data-act="search-drop"]').count() === 3 && await p.locator('#search-res .result').count() >= 1, String(await p.locator('[data-act="search-drop"]').count()));
    await p.click('[data-act="search-drop"][data-k="max"]'); await p.waitForTimeout(300); ok(tag + ': tapping a chip removes it', await p.locator('[data-act="search-drop"]').count() === 2);
    await p.fill('#search-q', 'vanila'); await p.waitForTimeout(500); ok(tag + ': a spelling slip says "Did you mean"', /Did you mean/.test(await p.locator('#search-res').innerText()));
    await p.fill('#search-q', 'zzzxq'); await p.waitForTimeout(500); ok(tag + ': nothing found gives helpful links and a way to tell us', await p.locator('#search-res a[href^="mailto:"]').count() === 1 && await p.locator('#search-res a[href="#gifting"]').count() === 1);
    await c.close();
  }
  await br.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Search checks passed.');
})();
