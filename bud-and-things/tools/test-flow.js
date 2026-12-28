// End-to-end shop flow at desktop and phone width: add to cart, checkout validation, UPI payment, order page,
// sign-in, the 3D owner view, finder. Prints what it sees and any page errors. Needs a preview server (tools/preview.sh).
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const url = process.env.BT_URL || 'http://localhost:8765/page.html';
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const pg = await b.newPage({ viewport: { width: w, height: h } });
    await pg.addInitScript(() => { try { localStorage.setItem('bt-adm-mode', 'full'); localStorage.setItem('bt-welcome-seen', '1'); /* the welcome pop-up is tested in test-home-polish.js */ } catch (e) { /* ok */ } });
    // config.js now points at the live project, where the Coming soon page hides the shop; this flow runs on the built-in draft content
    await pg.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.BT_CONFIG = {};' }));
    pg.on('pageerror', (e) => errs.push(w + ' pageerror: ' + e.message));
    pg.on('response', (r) => { if (r.status() === 404) errs.push(w + ' 404: ' + r.url()); });
    pg.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text()) && !/ERR_/.test(m.text())) errs.push(w + ' console: ' + m.text()); });
    pg.on('response', (r) => { if (r.status() >= 400) console.log(w, 'HTTP', r.status(), r.url()); });
    await pg.goto(url + '#home');
    await pg.mouse.wheel(0, 1500); await pg.waitForTimeout(300);
    const over = async (tag) => { const o = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (o > 0) errs.push(`${w} overflow ${o}px on ${tag}`); };
    await over('home');
    await pg.goto(url + '#p-bnt-prd-cg-001'); await pg.waitForSelector('.pdp-info', { state: 'attached', timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(100); await over('product');
    await pg.click('[data-act="pdp-qty"][data-d="1"]');
    await pg.click('[data-act="add"]');
    await pg.waitForTimeout(300);
    if (await pg.$('.drawer')) throw new Error('the cart slid open on add');
    console.log(w, 'added card:', (await pg.textContent('.added-pop')).replace(/\s+/g, ' ').trim().slice(0, 90));
    await pg.click('.added-pop [data-act="open-cart"]'); await pg.waitForTimeout(150);
    if (!(await pg.$('.drawer'))) throw new Error('View cart did not open the cart');
    await pg.click('.drawer a[href="#checkout"]'); await pg.waitForTimeout(100);
    // checkout asks for sign-in first; the preview shows the emailed code on screen
    console.log(w, 'checkout gate:', (await pg.textContent('.so-h')).trim());
    await pg.fill('#acct-email', 'meera@example.com'); await pg.check('#acct-agree'); await pg.click('form[data-form="acct-email"] button[type="submit"]'); await pg.waitForTimeout(100);
    await pg.fill('#acct-code', '000000'); /* it opens by itself on the 6th digit */ await pg.waitForTimeout(300);
    console.log(w, 'wrong code:', (await pg.textContent('#acct-err')).trim());
    await pg.fill('#acct-code', (await pg.textContent('.so-demo strong')).trim()); await pg.waitForTimeout(1900);
    await pg.click('form[data-form="contact"] button[type="submit"]');
    console.log(w, 'contact errors:', await pg.$$eval('.err', (e) => e.map((x) => x.textContent)));
    await pg.fill('#co-name', 'Meera Rao'); await pg.fill('#co-phone', '9876543210');
    await pg.click('form[data-form="contact"] button[type="submit"]');
    if (await pg.$('#co-line1')) throw new Error('checkout moved on without the agree tick');
    await pg.check('#co-agree');
    await pg.click('form[data-form="contact"] button[type="submit"]');
    await pg.fill('#co-line1', '12 Lake View Road'); await pg.fill('#co-pin', '560001'); await pg.fill('#co-city', 'Bengaluru'); await pg.selectOption('#co-state', 'Karnataka');
    await pg.click('form[data-form="address"] button[type="submit"]'); await over('payment');
    console.log(w, 'pay heading:', (await pg.textContent('h1')).trim(), '| summary total:', (await pg.textContent('.checkout-side .grand')).trim());
    await pg.click('[data-act="pay-success"]'); await pg.waitForTimeout(150);
    console.log(w, 'order page:', (await pg.textContent('h1')).trim(), '|', (await pg.textContent('.checkout-side .grand')).trim());
    await pg.goto(url + '#admin'); await pg.waitForTimeout(100); await over('admin');
    await pg.click('[data-act="adm-tab"][data-v="orders"]');
    await pg.click('[data-act="advance"]');
    console.log(w, 'admin status:', await pg.$$eval('td .pill', (e) => e.map((x) => x.textContent).slice(0, 1)));
    // each step saves before the next is clicked: on a slow machine two quick clicks left the order at Shipped, so no points were earned
    const pill = (t) => pg.waitForFunction((x) => (document.querySelector('td .pill') || {}).textContent === x, t);
    await pg.click('[data-act="advance"]'); await pill('Shipped'); await pg.click('[data-act="advance"]'); await pill('Delivered');
    console.log(w, 'admin status now:', await pg.$$eval('td .pill', (e) => e.map((x) => x.textContent).slice(0, 1)));
    // Bud Points: earned once delivered, then spent at the next checkout
    await pg.goto(url + '#account'); await pg.waitForTimeout(100);
    console.log(w, 'points:', (await pg.textContent('.ah-pts .ring-n')).trim());
    await pg.goto(url + '#p-bnt-prd-jt-001'); await pg.click('[data-act="add"]'); await pg.keyboard.press('Escape'); await pg.goto(url + '#checkout'); await pg.waitForTimeout(100);
    const before = (await pg.textContent('.checkout-side .grand')).trim(); const sumBar = await pg.$('.sum-toggle'); if (sumBar && await sumBar.isVisible()) { console.log(w, 'phone: order summary is a bar at the top:', (await sumBar.textContent()).replace(/\s+/g, ' ').trim()); if ((await pg.$eval('.checkout-side', (e) => e.getBoundingClientRect().top)) > (await pg.$eval('.checkout-main', (e) => e.getBoundingClientRect().top))) errs.push(w + ' the summary bar is not above the form'); await sumBar.click(); } else if (w < 800) errs.push(w + ' no summary bar on the phone');
    await pg.click('[data-act="pts-use"]'); await pg.waitForTimeout(100);
    console.log(w, 'with points:', before, '→', (await pg.textContent('.checkout-side .grand')).trim());
    await pg.goto(url + '#admin'); await pg.waitForTimeout(100);
    await pg.click('[data-act="adm-tab"][data-v="stock"]'); console.log(w, 'stock CG-001:', await pg.inputValue('#st-BNT-PRD-CG-001'));
    await pg.goto(url + '#feeling'); await pg.click('[data-act="finder-opt"][data-v="calm"]');
    for (let i = 0; i < 5; i++) await pg.click('[data-act="finder-next"]');
    console.log(w, 'finder:', await pg.$$eval('.finder-main .name', (e) => e.map((x) => x.textContent)));
    await over('finder');
    await pg.close();
  }
  console.log('ERRORS:', errs.length ? errs : 'none');
  if (errs.length) process.exitCode = 1;
  await b.close();
})();
