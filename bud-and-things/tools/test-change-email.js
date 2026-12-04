// A signed-in customer changes the email they sign in with: a code goes to the NEW address, nothing moves until it is right,
// and then their orders move to the new address (the database does that in move_customer_email; the stand-in database copies it).
// Needs a preview server (tools/preview.sh); starts the stand-in database itself.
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
  const H = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' };
  await fetch(DB + '/rest/v1/settings', { method: 'POST', headers: H, body: JSON.stringify([{ key: 'comingSoon', value: false }]) });
  await fetch(DB + '/rest/v1/orders', { method: 'POST', headers: H, body: JSON.stringify([{ id: 'BT-8001', status: 'Placed', phone: '+919876543210', total: 500, data: { email: 'old@example.com', contact: { name: 'Asha', phone: '+919876543210', email: 'old@example.com' }, items: [], placedAt: new Date().toISOString() } }]) });
  const orders = async () => (await (await fetch(DB + '/rest/v1/orders?select=*', { headers: { Authorization: 'Bearer ' + tok, apikey: 'anon' } })).json());
  try {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG }));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url + '#account'); await p.waitForTimeout(1500);
    await p.fill('#acct-email', 'old@example.com'); await p.check('#acct-agree'); await p.click('form[data-form="acct-email"] button[type="submit"]'); await p.waitForTimeout(500);
    await p.fill('#acct-code', '111111'); /* the code opens by itself on the last digit; the door shows for a moment */ await p.waitForTimeout(1900); await p.waitForTimeout(1500);
    ok('signed in: the email is shown and the Change email button is there', (await p.inputValue('#pf-email')) === 'old@example.com' && (await p.locator('[data-act="em-open"]').count()) === 1);
    await p.click('[data-act="em-open"]'); await p.waitForTimeout(300);
    // bad ones first
    await p.fill('#em-new', 'not-an-email'); await p.click('form[data-form="email-change"] button[type="submit"]'); await p.waitForTimeout(300);
    ok('a badly typed address is refused', /full email address/.test(await p.locator('#em-err').innerText().catch(() => '')));
    await p.fill('#em-new', 'old@example.com'); await p.click('form[data-form="email-change"] button[type="submit"]'); await p.waitForTimeout(300);
    ok('the same address is refused', /already your sign-in/.test(await p.locator('#em-err').innerText().catch(() => '')));
    await p.fill('#em-new', 'taken@example.com'); await p.click('form[data-form="email-change"] button[type="submit"]'); await p.waitForTimeout(600);
    ok('an address that already has an account is refused, nothing is sent', /already has an account/.test(await p.locator('#em-err').innerText().catch(() => '')));
    // the real change
    await p.fill('#em-new', 'New@Example.com'); await p.click('form[data-form="email-change"] button[type="submit"]'); await p.waitForTimeout(600);
    ok('a code step opens for the new address', /new@example\.com/.test(await p.locator('form[data-form="email-change"]').innerText()) && (await p.locator('#em-code').count()) === 1);
    ok('nothing has moved before the code is entered', (await orders()).find((o) => o.id === 'BT-8001').data.email === 'old@example.com' && (await p.inputValue('#pf-email')) === 'old@example.com');
    await p.fill('#em-code', '999999'); await p.click('form[data-form="email-change"] button[type="submit"]'); await p.waitForTimeout(600);
    ok('a wrong code is refused and nothing moves', /didn’t work|didn't work/.test(await p.locator('#em-err').innerText().catch(() => '')) && (await orders()).find((o) => o.id === 'BT-8001').data.email === 'old@example.com');
    await p.fill('#em-code', '111111'); await p.click('form[data-form="email-change"] button[type="submit"]'); await p.waitForTimeout(1500);
    ok('the account now shows the new email', (await p.inputValue('#pf-email')) === 'new@example.com', await p.inputValue('#pf-email'));
    const o = (await orders()).find((x) => x.id === 'BT-8001');
    ok('the order moved to the new address', o.data.email === 'new@example.com' && o.data.contact.email === 'new@example.com' && o.data.contact.name === 'Asha');
    ok('the change panel is closed', (await p.locator('form[data-form="email-change"]').count()) === 0);
    await p.reload(); await p.waitForTimeout(1800);
    ok('after a reload the customer is still signed in under the new address', (await p.inputValue('#pf-email').catch(() => '')) === 'new@example.com');
    ok('no page errors', errs.length === 0, errs.join(' | '));
  } finally { await b.close(); mock.kill(); }
  if (fails) process.exit(1); console.log('Change email checks passed.');
})();
