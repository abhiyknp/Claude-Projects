// Google sign-in: the button shows only when Supabase's Google provider is on and the buyer is not inside an Instagram/Facebook built-in browser;
// the trip to Google and back signs the buyer in, cleans the address, and fills in their name; a refusal gives a kind message and the emailed
// code still works. Uses the mock database (it plays Google). Needs tools/preview.sh.
const { spawn } = require('child_process'); const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321'; const url = process.env.BT_URL || 'http://localhost:8765/page.html';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };"; const b = await chromium.launch(); const errs = [];
  const run = async (env, fn) => { const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore', env: { ...process.env, ...env } }); await new Promise((r) => setTimeout(r, 1500));
    const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
    await fetch(DB + '/rest/v1/settings', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ key: 'comingSoon', value: false }]) });
    try { await fn(); } finally { mock.kill(); await new Promise((r) => setTimeout(r, 400)); } };
  const page = async (ua) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: ua || undefined }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1')); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); return p; };
  await run({}, async () => {
    let p = await page(); await p.goto(url + '#account'); await p.waitForTimeout(2500);
    ok('Google is on: the sign-in page offers "Continue with Google" above the email box', await p.locator('.so-google').count() === 1 && await p.locator('.so-or').count() === 1);
    ok('the emailed code is still there', await p.locator('#acct-email').count() === 1);
    await p.click('.so-google'); await p.waitForURL(/code=|account|page\.html/, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(3000);
    const u = new URL(p.url()); ok('coming back from Google signs the buyer in', /google\.buyer@example\.com/.test(await p.evaluate(() => (document.body.innerText || '')) ) || await p.evaluate(() => (localStorage.getItem('bt-customer') || '').includes('google.buyer@example.com')), p.url());
    ok('the address is cleaned (no ?code= left)', !u.searchParams.has('code'), p.url());
    const acct = await p.evaluate(() => JSON.parse(localStorage.getItem('bt-proto-v2') || '{}').account || null); ok('their name from Google is kept', acct && acct.email === 'google.buyer@example.com' && acct.name === 'Gita Rao', JSON.stringify(acct));
    await p.context().close();
    p = await page('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 300.0.0.0'); await p.goto(url + '#account'); await p.waitForTimeout(2500);
    ok('inside Instagram\'s built-in browser there is no Google button, only a hint and the emailed code', await p.locator('.so-google').count() === 0 && /open this page in your phone/i.test(await p.locator('.so').innerText()) && await p.locator('#acct-email').count() === 1);
    await p.context().close();
  });
  await run({ GOOGLE: '0' }, async () => { const p = await page(); await p.goto(url + '#account'); await p.waitForTimeout(2500); ok('Google off: no button, the emailed code works as before', await p.locator('.so-google').count() === 0 && await p.locator('#acct-email').count() === 1); await p.context().close(); });
  await run({ GOOGLE_FAIL: '1' }, async () => { const p = await page(); await p.goto(url + '#account'); await p.waitForTimeout(2500); await p.click('.so-google'); await p.waitForTimeout(3500);
    ok('a refusal gives a kind message and the email box stays', /did not finish/i.test(await p.locator('.so').innerText()) && await p.locator('#acct-email').count() === 1, (await p.locator('.so').innerText()).slice(0, 120)); ok('and the address is cleaned', !new URL(p.url()).searchParams.has('error')); await p.context().close(); });
  await b.close(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Google sign-in checks passed.');
})();
