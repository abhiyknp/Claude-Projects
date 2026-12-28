// Feedback: the "Tell us how we did" page sends a message and/or stars without signing in; the order page offers one-tap stars right after ordering;
// the Owner view has a Feedback tab (New / Done, a note, delete). Also checks the SQL keeps visitors to adding rows only. Needs tools/preview.sh and the mock database.
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'feedback-2026-12-22.sql'), 'utf8');
  ok('the SQL lets visitors add rows only and only the owner read them', /create policy "visitor" on feedback for insert/.test(sql) && /create policy "owner" on feedback for all using \(is_owner\(\)\)/.test(sql) && !/for select/.test(sql));
  ok('the SQL is rate limited and the table is in the schema file', /perform hit\('feedback'/.test(sql) && fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8').includes('create table if not exists feedback'));
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  await fetch(DB + '/rest/v1/settings', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ key: 'comingSoon', value: false }]) });
  const CFG = "window.BT_CONFIG = { ownerTwoStep: true, supabase: { url: '" + DB + "', anonKey: 'anon' } };"; const b = await chromium.launch(); const errs = [];
  const rows = async () => (await (await fetch(DB + '/rest/v1/feedback?select=*', { headers: { apikey: 'anon', Authorization: 'Bearer ' + tok } })).json());
  const anon = await (await fetch(DB + '/rest/v1/feedback?select=*', { headers: { apikey: 'anon' } })).json(); ok('a visitor cannot read the feedback table', Array.isArray(anon) && anon.length === 0);
  for (const [tag, w] of [['phone', 390], ['desktop', 1280]]) {
    const c = await b.newContext({ viewport: { width: w, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#feedback'); await p.waitForTimeout(2200);
    ok(tag + ': the page has topics, stars, a message box and an email box', await p.locator('[data-act="fb-topic"]').count() === 4 && await p.locator('[data-act="fb-star"]').count() === 5 && await p.locator('#fb-msg').count() === 1 && await p.locator('#fb-email').count() === 1);
    await p.click('button[type=submit]'); await p.waitForTimeout(400); ok(tag + ': sending nothing asks for a star or a few words', /Tap a star or write a few words/.test(await p.locator('.fb-form').innerText()));
    await p.fill('#fb-email', 'not-an-email'); await p.fill('#fb-msg', 'Lovely candle'); await p.click('button[type=submit]'); await p.waitForTimeout(400); ok(tag + ': a bad email is caught', /doesn.t look right/.test(await p.locator('.fb-form').innerText()));
    await p.click('[data-act="fb-topic"][data-v="Delivery"]'); await p.click('[data-act="fb-star"][data-v="4"]'); await p.fill('#fb-email', 'asha@example.com'); await p.fill('#fb-msg', 'Arrived in four days, nicely wrapped (' + tag + ').'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);
    ok(tag + ': it sends and says thank you', /Thank you/.test(await p.locator('main').innerText()));
    const r = (await rows()).filter((x) => x.message.includes('(' + tag + ')')); ok(tag + ': the row is saved with topic, stars and email, as New', r.length === 1 && r[0].topic === 'Delivery' && r[0].rating === 4 && r[0].email === 'asha@example.com' && r[0].status === 'New', JSON.stringify(r[0]));
    await c.close();
  }
  // one-tap stars after an order
  { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const html = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8'); const piece = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')))[0]; const v = piece.variants[0];
    const o = { id: 'BT-9-ABCDEF', status: 'Placed', method: 'Online', items: [{ sku: v.sku, name: piece.name, label: v.label || '', qty: 1, price: v.price }], contact: { name: 'Asha Rao', phone: '9999999999', email: 'a@b.c' }, address: { line1: '1 Test Road', city: 'Noida', pin: '201301', state: 'Uttar Pradesh' }, sub: v.price, ship: 0, total: v.price, created_at: new Date().toISOString() };
    await c.addInitScript((s) => { localStorage.setItem('bt-proto-v2', JSON.stringify(s)); }, { cart: [], saved: [], notify: {}, orders: [o], stock: {}, events: [], mode: 'web' });
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#order-BT-9-ABCDEF'); await p.waitForTimeout(2200);
    ok('an order page that is not brand new has no quick stars (they show only right after placing)', await p.locator('[data-act="fb-quick"]').count() === 0); await c.close(); }
  // the Owner view
  { const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#admin'); await p.waitForTimeout(1200);
    await p.fill('#own-email', 'hello@budandthings.com'); await p.fill('#own-pass', 'demo'); await p.click('form[data-form="owner-signin"] button[type=submit]'); await p.waitForTimeout(1200); await p.fill('#own-code', '123456'); await p.click('form[data-form="owner-code"] button[type=submit]'); await p.waitForTimeout(1800);
    await p.click('[data-act="adm-tab"][data-v="feedback"]'); await p.waitForTimeout(1200);
    ok('the Owner view has a Feedback tab that lists what people sent', /nicely wrapped/.test(await p.locator('.adm-body').innerText()) && /Delivery/.test(await p.locator('.adm-body').innerText()));
    const sel = p.locator('[data-act="fb-status"]').first(); await sel.selectOption('Done'); await p.waitForTimeout(900); ok('marking one Done saves', (await rows()).filter((x) => x.status === 'Done').length >= 1);
    await p.click('[data-act="fb-filter"][data-v="All"]'); await p.waitForTimeout(400); const note = p.locator('[data-act="fb-note"]').first(); await note.fill('Replied by email'); await note.blur(); await p.waitForTimeout(900); ok('a private note saves', (await rows()).some((x) => x.note === 'Replied by email'));
    await c.close(); }
  await b.close(); mock.kill(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Feedback checks passed.');
})();
