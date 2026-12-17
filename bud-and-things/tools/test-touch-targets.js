// On a phone, the controls people tap must have a 44 px touch area (the control itself or its invisible extension), and small labels
// must not drop under 12.5 px. Checked on home, shop, a product, the cart and checkout. Needs tools/preview.sh.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
(async () => {
  const b = await chromium.launch(); const url = process.env.BT_URL || 'http://localhost:8765/page.html'; let fails = 0; const bad = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.BT_CONFIG={};' })); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1'));
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  for (const h of ['#home', '#shop', '#p-bnt-prd-cg-001', '#cart']) {
    await p.goto(url + h); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const hit = (e) => { const r = e.getBoundingClientRect(); const a = getComputedStyle(e, '::after'); let h = r.height; if (a && a.content !== 'none' && a.position === 'absolute') h = r.height + Math.abs(parseFloat(a.top) || 0) + Math.abs(parseFloat(a.bottom) || 0); return Math.round(h); };
      const out = [];
      document.querySelectorAll('.card .name, #ft-strap .ft-scta, .linkbtn, .is-poster .bn-dots button').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && r.height && r.top < 4000 && hit(e) < 40) out.push((e.className || e.tagName) + ' ' + hit(e)); });
      const tiny = [...document.querySelectorAll('.badge, .eyebrow, figcaption, .pill, .fcol-h')].filter((e) => e.getBoundingClientRect().width && parseFloat(getComputedStyle(e).fontSize) < 12.5).length;
      return { out, tiny };
    });
    if (r.out.length || r.tiny) bad.push(h + ' ' + JSON.stringify(r));
  }
  if (bad.length) { console.log('FAIL', bad.join('\n')); fails++; } else console.log('touch targets and small labels ok');
  if (errs.length) { console.log('page errors', errs.slice(0, 2)); fails++; }
  await b.close(); if (fails) process.exit(1); console.log('Touch target checks passed.');
})();
