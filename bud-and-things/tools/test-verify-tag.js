// Search Console HTML-tag verification: the code pasted in Owner view → Site text → Search & sharing is written into the built home page head
// (a whole pasted tag works too, junk is stripped, empty adds nothing). Runs build-pinterest.js against the mock database.
const { spawn, execFileSync } = require('child_process'); const path = require('path'); const fs = require('fs'); const os = require('os');
const DB = 'http://localhost:54321';
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const mock = spawn('node', [path.join(__dirname, 'mock-supabase.js')], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 1500));
  const tok = (await (await fetch(DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'anon' }, body: JSON.stringify({ email: 'hello@budandthings.com', password: 'demo' }) })).json()).access_token;
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  await post('settings', [{ key: 'comingSoon', value: false }]);
  const env = { ...process.env, BT_SUPABASE_URL: DB, BT_SUPABASE_KEY: 'anon', BT_RETRY_WAIT_MS: '10' };
  const build = (value) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bt-ver-')); fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html>\n<html lang="en-IN">\n<head>\n<meta charset="utf-8"><title>Home</title><meta name="description" content="d"></head><body></body></html>'); return post('site_text', [{ key: 'seo.verify', value }]).then(() => { execFileSync('node', [path.join(__dirname, 'build-pinterest.js'), dir], { env }); const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'); fs.rmSync(dir, { recursive: true, force: true }); return h; }); };
  let h = await build('AbC123-xyz_789'); ok('the code is written into the home page head', /<meta name="google-site-verification" content="AbC123-xyz_789">/.test(h), h.slice(0, 200));
  h = await build('<meta name="google-site-verification" content="TaG_999" />'); ok('pasting the whole tag works too', /content="TaG_999">/.test(h) && (h.match(/google-site-verification/g) || []).length === 1, h.slice(0, 220));
  h = await build('   '); ok('empty adds nothing', !/google-site-verification/.test(h));
  h = await build('x"><script>alert(1)</script>'); ok('junk is stripped so nothing can be injected', !/<script>alert/.test(h) && /google-site-verification" content="[A-Za-z0-9_-]*">/.test(h), h.slice(0, 240));
  mock.kill(); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Search Console tag checks passed.');
})();
