// Occasion pages: each page opens and has its six pieces, three steps, a printed-note card and the other occasions; pages stay hidden from
// customers until the owner switches them on; the Owner view list edits them; the words make no burn-time, safety or "eco" claims; every
// piece named on a page exists. Needs a preview server (tools/preview.sh); it starts its own stand-in database (tools/mock-supabase.js) for
// the last part, so stop any other copy first.
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const url = process.env.BT_URL || 'http://localhost:8765/page.html', DB = 'http://localhost:54321';
const html = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const occ = eval(html.match(/const OCC_DEFAULT = (\[[\s\S]*?\n\]);/)[1]);
  const ids = new Set(html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')).id).concat(JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'live-product-ids.json'), 'utf8')).ids)); // the built-in draft catalogue plus the live shop's ids
  ok('twenty-six occasions: nineteen festivals plus seven life moments', occ.length === 26 && occ.filter((o) => o.kind === 'festival').length === 19, occ.length);
  ok('every occasion has six pieces that exist', occ.every((o) => o.pieces.split(',').map((x) => x.trim()).filter((x) => ids.has(x)).length === 6), occ.filter((o) => o.pieces.split(',').filter((x) => ids.has(x.trim())).length !== 6).map((o) => o.id).join());
  ok('unique web names', new Set(occ.map((o) => o.id)).size === occ.length);
  ok('the words make no burn-time, safety or eco claims', !occ.some((o) => /burn|hours|safe|non-toxic|toxin|\beco\b|natural|sustainab|organic|vegan|clean-burn/i.test([o.headline, o.lead, o.note].join(' '))));
  ok('no WhatsApp on the occasion pages', !/whatsapp/i.test(html.slice(html.indexOf('function viewOccasion'), html.indexOf('function homeJournal'))));
  ok('every festival has a date rule, so its date updates itself', occ.filter((o) => o.kind === 'festival').every((o) => o.rule));
  const b = await chromium.launch();
  const quiet = async (ctx, cfg) => { await ctx.addInitScript(() => { try { localStorage.setItem('bt-welcome-seen', '1'); } catch (e) { /* ok */ } }); await ctx.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: cfg })); };
  // 1. the demo (no database): every page is open
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); await quiet(ctx, 'window.BT_CONFIG={};');
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url + '#occ-christmas'); await p.waitForTimeout(1500);
    ok(w + ' christmas: headline', /glow under the tree/.test(await p.textContent('#occ-h')));
    ok(w + ' christmas: six pieces', (await p.$$('#occ-pieces .card')).length === 6);
    ok(w + ' christmas: three steps and the printed note', (await p.$$('.occ-steps li')).length === 3 && !!(await p.$('.occ-letter blockquote')));
    ok(w + ' christmas: other occasions listed', (await p.$$('.occ-sec .chip')).length >= 10);
    ok(w + ' christmas: email shown, no WhatsApp', !!(await p.$('.occ a[href^="mailto:hello@budandthings.com"]')) && !(await p.$('.occ a[href*="wa.me"]')));
    ok(w + ' christmas: no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await p.click('[data-act="occ-scroll"]'); await p.waitForTimeout(600); ok(w + ' the gold button stays on the page', /#occ-christmas$/.test(p.url()));
    await p.goto(url + '#occ-holi'); await p.waitForTimeout(800); ok(w + ' holi: the date is worked out by the page (22 March 2027)', /22 March/.test(await p.textContent('.occ-date')));
    await p.goto(url + '#occ-mothers-day'); await p.waitForTimeout(800); ok(w + " mother's day: second Sunday of May (9 May 2027)", /9 May/.test(await p.textContent('.occ-date')));
    await p.goto(url + '#occ-no-such'); await p.waitForTimeout(500); ok(w + ' an unknown occasion is "not found"', /find that page/i.test(await p.textContent('#app')));
    await p.goto(url + '#gifting'); await p.waitForTimeout(800); ok(w + ' Gifting lists the coming-up occasions', !!(await p.$('.occ-card')) && (await p.$$('.gh-chips .chip[href^="#occ-"]')).length >= 10);
    ok(w + ' no page errors', errs.length === 0, errs[0]); await ctx.close();
  }
  // 2. the owner view in the demo: the list is there and an edit is kept
  { const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await quiet(ctx, 'window.BT_CONFIG={};'); const p = await ctx.newPage();
    await p.goto(url + '#admin'); await p.waitForTimeout(1200); await p.click('[data-act="adm-tab"][data-v="occasions"]'); await p.waitForTimeout(400);
    ok('owner view: twenty-six occasions listed', (await p.$$('[data-occ]')).length === 26);
    await p.click('details[data-occ="holi"] summary'); await p.fill('details[data-occ="holi"] .o-head', 'Colour for every table.'); await p.click('details[data-occ="holi"] .o-lead'); await p.waitForTimeout(300);
    const save = await p.$('[data-act="adm-save-all"]'); if (save) { await save.click(); await p.waitForTimeout(600); }
    await p.goto(url + '#occ-holi'); await p.waitForTimeout(1200); ok('owner view: an edited headline shows on the page', /Colour for every table/.test(await p.textContent('#occ-h')));
    await ctx.close(); }
  // 3. with a database: pages are hidden until switched on
  { const { spawn } = require('child_process'); const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
    try {
      const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
      const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
      const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
      await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; return { id: x.id, data: d, sort: i * 10, live: true }; })); await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 50 })))); await post('settings', [{ key: 'comingSoon', value: false }]);
      const open = async (hash) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); await quiet(ctx, "window.BT_CONFIG={supabase:{url:'" + DB + "',anonKey:'anon'}};"); const p = await ctx.newPage(); await p.goto(url + hash); await p.waitForTimeout(2500); return [p, ctx]; };
      let [p, ctx] = await open('#occ-holi'); ok('database: a draft occasion is "not found" for customers', /find that page/i.test(await p.textContent('#app'))); await ctx.close();
      [p, ctx] = await open('#gifting'); ok('database: Gifting lists only the two switched on (Christmas and New Year)', (await p.$$('.gh-chips .chip[href^="#occ-"]')).length === 2); await ctx.close();
      await post('settings', [{ key: 'occList', value: occ.map((o) => ({ ...o, live: o.id === 'christmas' })) }]);
      [p, ctx] = await open('#occ-christmas'); ok('database: once switched on, the page opens', /glow under the tree/.test(await p.textContent('#occ-h'))); await ctx.close();
      [p, ctx] = await open('#occ-holi'); ok('database: the others stay hidden', /find that page/i.test(await p.textContent('#app'))); await ctx.close();
      [p, ctx] = await open('#gifting'); ok('database: Gifting lists only the one that is on', (await p.$$('.gh-chips .chip[href^="#occ-"]')).length === 1); await ctx.close();
      // an owner who saved the first fourteen before the later twelve were added: they join the list, switched off
      await post('settings', [{ key: 'occList', value: occ.slice(0, 14).map((o) => ({ ...o, live: o.id === 'christmas' })) }]);
      [p, ctx] = await open('#occ-diwali'); ok('database: a saved list of fourteen has no page for a later occasion (they join the Owner list switched off, customers see nothing)', /find that page/i.test(await p.textContent('#app'))); await ctx.close();
      [p, ctx] = await open('#gifting'); ok('database: and Gifting still lists only the one that is on', (await p.$$('.gh-chips .chip[href^="#occ-"]')).length === 1); await ctx.close();
    } finally { mock.kill(); } }
  await b.close(); console.log(fails ? fails + ' occasion check(s) failed' : 'Occasion page checks passed.'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
