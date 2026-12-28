// Rebuild after a save: saving a Search & links field asks for one rebuild (after a short wait), the button asks at once, the note says
// what happened, and with no token set up the note says so. The function is faked in the browser. Needs tools/preview.sh.
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const fn = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'rebuild', 'index.ts'), 'utf8');
  ok('the function is for the owner only', /isOwner\(req\)/.test(fn) && /owner_only/.test(fn));
  ok('it is rate limited and says not_set_up without a token', /allowed\(req, 'rebuild'/.test(fn) && /not_set_up/.test(fn));
  const bare = fn.replace(/token_rejected|not_set_up/g, ''); ok('it never prints or returns the token', !/console\.[a-z]+\([^)]*\btoken\b/i.test(bare) && !/reply\([^)]*\btoken\b/i.test(bare));
  ok('it can be deployed from the website', /rebuild/.test(fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'deploy-functions.yml'), 'utf8')));
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const b = await chromium.launch(); const errs = []; const url = process.env.BT_URL || 'http://localhost:8765/page.html';
  const CFG = "window.BT_CONFIG = { ownerTwoStep: true, supabase: { url: 'http://localhost:54321', anonKey: 'anon' } };";
  try {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
    await ctx.addInitScript(() => { window.BT_REBUILD_WAIT = 1500; });
    let calls = 0, answer = { ok: true }; await ctx.route('**/functions/v1/rebuild', (r) => { calls++; r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(answer) }); });
    const o = await ctx.newPage(); o.on('pageerror', (e) => errs.push(e.message));
    await o.goto(url + '#admin'); await o.waitForTimeout(1200);
    await o.fill('#own-email', 'hello@budandthings.com'); await o.fill('#own-pass', 'demo'); await o.click('form[data-form="owner-signin"] button[type=submit]'); await o.waitForTimeout(1200);
    await o.fill('#own-code', '123456'); await o.click('form[data-form="owner-code"] button[type=submit]'); await o.waitForTimeout(1800);
    await o.click('[data-act="adm-tab"][data-v="seo"]'); await o.waitForTimeout(600);
    ok('the Search & links tab shows the button and the note', await o.locator('[data-act="adm-rebuild"]').count() === 1 && /updates by itself/.test(await o.locator('#rb-note').innerText()));
    await o.click('[data-act="adm-rebuild"]'); await o.waitForTimeout(900); ok('the button asks for a rebuild at once', calls === 1, String(calls)); ok('and the note says it is updating', /live site is updating/.test(await o.locator('#rb-note').innerText()));
    answer = { ok: false, reason: 'not_set_up' }; await o.click('[data-act="adm-rebuild"]'); await o.waitForTimeout(900); ok('with no token the note says automatic updating is not set up', /not set up yet/.test(await o.locator('#rb-note').innerText()), await o.locator('#rb-note').innerText());
    // a saved keyword field asks for one rebuild after the wait
    answer = { ok: true }; calls = 0; await o.click('[data-act="adm-seo-pages"]'); await o.waitForTimeout(500);
    const box = o.locator('[data-act="adm-text"][data-k="seo.k.glass"]'); await box.fill('glass candles'); await box.blur(); await o.click('[data-act="adm-save-all"]'); await o.waitForTimeout(250); ok('it waits a moment before asking', calls === 0, String(calls));
    await box.fill('glass candles, scented'); await box.blur(); await o.click('[data-act="adm-save-all"]'); await o.waitForTimeout(2600); ok('two quick saves make one rebuild', calls === 1, 'calls ' + calls);
    // changing a page's address remembers the old one
    const addr = o.locator('[data-act="adm-text"][data-k="seo.u.glass"]'); await addr.fill('Glass Candles Shop!'); await addr.blur(); await o.click('[data-act="adm-save-all"]'); await o.waitForTimeout(1200);
    const rows = await (await fetch('http://localhost:54321/rest/v1/settings?select=*&key=eq.seoOld', { headers: { apikey: 'anon' } })).json(); const old = rows[0] && rows[0].value;
    ok('a changed page address is cleaned up (lower case, dashes)', (await (await fetch('http://localhost:54321/rest/v1/site_text?select=*&key=eq.seo.u.glass', { headers: { apikey: 'anon' } })).json())[0].value === 'glass-candles-shop');
    ok('and the old address is remembered so it keeps working', old && old.glass && old.glass.includes('candles/glass'), JSON.stringify(old));
  } catch (e) { console.log('FAIL', e.message); fails++; }
  await b.close(); mock.kill(); ok('no page errors', !errs.length); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Rebuild checks passed.');
})();
