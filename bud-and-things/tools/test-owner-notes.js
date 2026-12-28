// The owner's handwritten list of 25 Dec: the Our Story page carries the journal stories; the invoice and the emailed invoice show the area address only;
// +91 is ready on the bulk-enquiry phone; no day/evening switch in the room preview; an invoiced order says "View invoice". Needs tools/preview.sh.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const fs = require('fs'); const path = require('path');
const url = process.env.BT_URL || 'http://localhost:8765/page.html';
const waitText = async (p, re, ms) => { const end = Date.now() + (ms || 15000); while (Date.now() < end) { const t = await p.locator('main').innerText().catch(() => ''); if (re.test(t)) return true; await p.waitForTimeout(300); } return false; }; // poll for the page text (waitForFunction is blocked by the built site's security policy)
(async () => {
  let fails = 0; const ok = (l, c, x) => { console.log(l, c ? 'ok' : 'FAIL' + (x ? ' (' + x + ')' : '')); if (!c) fails++; };
  const b = await chromium.launch(); const errs = [];
  for (const [tag, w] of [['phone', 390], ['desktop', 1280]]) {
    const c = await b.newContext({ viewport: { width: w, height: 900 } }); await c.addInitScript(() => localStorage.setItem('bt-welcome-seen', '1')); await c.route('**/res.cloudinary.com/**', (r) => r.abort());
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url + '#story'); await waitText(p, /get to know us/i); await p.waitForTimeout(500);
    const st = await p.locator('main').innerText(); ok(tag + ': the Our Story page shows From the journal, with a link to all stories', /from the journal/i.test(st) && await p.locator('main a[href="#journal"]').count() > 0);
    ok(tag + ': that section is not squeezed (no sideways scroll)', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await p.goto(url + '#home'); await waitText(p, /shop by category/i); await p.waitForTimeout(500); ok(tag + ': the home page has neither the story band nor From the journal', await p.evaluate(() => !document.querySelector('.story-band') && !/from the journal/i.test(document.querySelector('main').innerText)));
    await p.goto(url + '#bulk'); await p.waitForTimeout(1500);
    ok(tag + ': the bulk enquiry phone starts with +91', await p.locator('#bk-phone-cc').count() === 1 && (await p.inputValue('#bk-phone-cc')) === '91');
    await c.close();
  }
  // the invoice's "Sold by" shows the area address (the website's own line), not a stored full address, unless GST is on
  const src = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8'); const fn = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'notify', 'index.ts'), 'utf8');
  ok('a new bill of supply is made with the area address, a GST tax invoice with the registered address', /address: gst \? \(SET\.bizAddress \? SET\.bizAddress \+ ', India' : ''\) : String\(SET\.siteAddress \|\| ''\)\.trim\(\)/.test(src));
  ok('the printed invoice shows the area address when not GST', /esc\(d\.gst \? sl\.address : String\(SET\.siteAddress \|\| ''\)\.trim\(\)\)/.test(src));
  ok('the emailed invoice and its attached file use the area address when not GST', /!inv\.data\.gst && inv\.data\.seller/.test(fn) && /key=eq\.siteAddress/.test(fn));
  ok('the On its way email names the customer from the order when the queue has no name, and never says "Good news, there"', /n\.name \|\| o\.contact\?\.name \|\| o\.address\?\.name/.test(fn) && /Good news\$\{realFirst \? ', ' \+ realFirst : ''\}: your order is on its way/.test(fn));
  ok('the room preview has no Daylight / Evening switch', !/'Daylight'/.test(src) && !/data-act="room-look"/.test(src.split('case \'room-look\'')[0].split('function roomBar')[0] || ''));
  ok('an invoiced order says View invoice', /data-act="adm-inv-view"[^>]*>View invoice<\/button>/.test(src));
  await b.close(); ok('no page errors', !errs.length, errs.slice(0, 2).join('|')); if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Owner notes checks passed.');
})();
