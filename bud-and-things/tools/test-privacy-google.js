// The privacy page says what Google sign-in shares and how to stop it, under "What we collect", before "Why we use it". Needs tools/preview.sh.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const url = process.env.BT_URL || 'http://localhost:8765/page.html';
const waitText = async (p, re, ms) => { const end = Date.now() + (ms || 15000); while (Date.now() < end) { const t = await p.locator('main').innerText().catch(() => ''); if (re.test(t)) return true; await p.waitForTimeout(300); } return false; }; // poll for the page text (waitForFunction is blocked by the built site's security policy)
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const b = await chromium.launch(); const errs = [];
  for (const [tag, w] of [['phone', 390], ['desktop', 1280]]) {
    const c = await b.newContext({ viewport: { width: w, height: 900 } }); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#privacy'); await waitText(p, /why we use it/i); const t = (await p.locator('main').innerText()).replace(/\s+/g, ' ');
    const low = t.toLowerCase(); const a = low.indexOf('what we collect'), g = t.indexOf('Continue with Google'), z = low.indexOf('why we use it');
    ok(tag + ': the Google line is there', g > 0); ok(tag + ': it sits under "What we collect", before "Why we use it"', a >= 0 && g > a && g < z, a + ' ' + g + ' ' + z);
    ok(tag + ': it names what Google shares and what we do not read', /name, your email address and the link to your Google profile picture/.test(t) && /do not read your Google contacts, mail or files/.test(t));
    ok(tag + ': it offers the emailed code and the way to stop', /emailed code/.test(t) && /third-party access page/.test(t));
    ok(tag + ': no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); await c.close();
  }
  await b.close(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Privacy Google line checks passed.');
})();
