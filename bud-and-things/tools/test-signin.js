// The sign-in key: email first, then the code in tiles that follow typing and pasting, opens by itself on the last digit, a resend
// countdown, "use a different email", and a short "the door is open" moment before the page carries on. Needs a preview server.
const { spawn } = require('child_process'); const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const DB = 'http://localhost:54321';
(async () => {
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 1500));
  const b = await chromium.launch(); let fails = 0; const errs = [];
  const ok = (l, c, extra) => { console.log(l, c ? 'ok' : 'FAIL' + (extra ? ' (' + extra + ')' : '')); if (!c) fails++; };
  const url = process.env.BT_URL || 'http://localhost:8765/page.html';
  const CFG = "window.BT_CONFIG = { supabase: { url: '" + DB + "', anonKey: 'anon' } };";
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  await fetch(DB + '/rest/v1/settings', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ key: 'comingSoon', value: false }, { key: 'otpLength', value: 6 }]) });
  const newCtx = async () => { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); await c.addInitScript(() => { try { localStorage.setItem('bt-welcome-seen', '1'); } catch (e) { /* ok */ } }); return c; };
  try {
    const c = await newCtx(); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url + '#account'); await p.waitForTimeout(4500);
    ok('step 1: the welcome card with the email box', (await p.locator('.so #acct-email').count()) === 1 && /Sign in to/.test(await p.locator('.so-h').innerText()));
    await p.fill('#acct-email', 'meera@example.com'); await p.check('#acct-agree'); await p.click('form[data-form="acct-email"] button[type=submit]'); await p.waitForTimeout(900);
    ok('step 2: "We sent you a key" with 6 empty tiles', /key/i.test(await p.locator('.so-h').innerText()) && (await p.locator('.otp-tiles .tile-d').count()) === 6);
    ok('the email it was sent to is shown', /meera@example\.com/.test(await p.locator('.so-p').innerText()));
    ok('Send a new code is waiting for the 30 s countdown', await p.locator('#so-resend').isDisabled() && /in \d+ s/.test(await p.locator('#so-wait').innerText()));
    await p.locator('#acct-code').focus(); await p.keyboard.type('48'); await p.waitForTimeout(200);
    ok('typing fills the tiles', (await p.locator('.tile-d.f').count()) === 2 && (await p.locator('.tile-d.f').first().innerText()) === '4');
    // a wrong code: opens by itself on the 6th digit and says so
    await p.keyboard.type('9999'); await p.waitForTimeout(1200);
    ok('a wrong code is refused with a clear line and the tiles stay', /didn.t work/.test(await p.locator('.so-err').innerText().catch(() => '')) && (await p.locator('.tile-d.f').count()) === 6);
    // the right code, pasted
    await p.fill('#acct-code', ''); await p.evaluate(() => { const i = document.getElementById('acct-code'); i.value = '111111'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(900);
    ok('the right code opens the door by itself: "The door is open"', /open/i.test(await p.locator('.so-h').innerText().catch(() => '')) && (await p.locator('.so-done').count()) === 1);
    await p.waitForTimeout(2200);
    ok('then the page carries on, signed in', (await p.locator('.so').count()) === 0 && (await p.evaluate(() => !!localStorage.getItem('bt-customer'))));
    ok('no sideways scroll', !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
    ok('no page errors', errs.length === 0, errs.join(' | '));
    await c.close();
    // use a different email
    const c2 = await newCtx(); const q = await c2.newPage(); await q.goto(url + '#account'); await q.waitForTimeout(4000);
    await q.fill('#acct-email', 'a@example.com'); await q.check('#acct-agree'); await q.click('form[data-form="acct-email"] button[type=submit]'); await q.waitForTimeout(900);
    await q.click('[data-act="acct-change"]'); await q.waitForTimeout(400);
    ok('"Use a different email" goes back to the email box', (await q.locator('#acct-email').count()) === 1);
    await c2.close();
  } finally { await b.close(); mock.kill(); }
  if (fails) process.exit(1); console.log('Sign-in checks passed.');
})();
