// The home page on a phone: products on the first screen, photos never cropped, the welcome code in one strip and one small pop-up
// only, no countdown, no snow for visitors who ask for calm; Most loved shows price and add. Needs a preview server (tools/preview.sh).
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
  const post = (t, rows) => fetch(DB + '/rest/v1/' + t, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: 'anon', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(rows) });
  const html = require('fs').readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
  const pieces = html.split('\n').filter((l) => /^\s*\{"id": "bnt-prd-/.test(l)).map((l) => JSON.parse(l.trim().replace(/,$/, '')));
  await post('products', pieces.map((x, i) => { const d = { ...x }; delete d.id; return { id: x.id, data: d, sort: i * 10, live: true }; }));
  await post('stock', pieces.flatMap((x) => (x.variants || []).map((v) => ({ sku: v.sku, qty: 50 }))));
  await post('settings', [{ key: 'comingSoon', value: false }, { key: 'welcomeCode', value: 'HELLO10' }, { key: 'welcomeOff', value: 10 }, { key: 'festiveOn', value: true }]);
  const newCtx = async (o) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, ...(o || {}) }); await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CFG })); return c; };
  try {
    let c = await newCtx(); let p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(5000);
    const m = await p.evaluate(() => {
      const q = document.querySelector('.grid > .card'); const r = q ? q.getBoundingClientRect() : null; const add = q && q.querySelector('button[data-act="quick-add"]'); const ar = add ? add.getBoundingClientRect() : null;
      const imgs = [...document.querySelectorAll('.tile img.fill, .gh-ph img, .bn-a img')].filter((i) => i.getBoundingClientRect().width > 0);
      const text = document.querySelector('#app').innerText; const clone = document.querySelector('#app').cloneNode(true); clone.querySelectorAll('.gh-strip').forEach((e) => e.remove()); const rest = clone.textContent;
      return { sideways: document.documentElement.scrollWidth > innerWidth + 1, firstCardBottom: r && r.bottom, addInView: !!(ar && ar.bottom < innerHeight && ar.height >= 40), lovedHead: /Most loved/.test(text), cover: imgs.filter((i) => getComputedStyle(i).objectFit === 'cover').length, imgs: imgs.length,
        helloInPage: (rest.match(/HELLO10/g) || []).length, unwrap: /Tap to unwrap/.test(text), clock: !!(document.getElementById('ft-clock') && document.getElementById('ft-clock').offsetParent), snow: !!document.querySelector('.ft-wcv'), stripH: (document.getElementById('ft-strap') || {}).offsetHeight || 0 };
    });
    ok('no sideways scroll at 390 px', !m.sideways);
    ok('Most loved is on the home page', m.lovedHead);
    ok('the first product shows its price and a big enough Add button on the first screen', m.addInView, 'bottom ' + m.firstCardBottom);
    ok('no photo is cut: none of them uses object-fit cover', m.imgs > 0 && m.cover === 0, m.cover + ' of ' + m.imgs);
    ok('the welcome gift card and the Tap-to-unwrap block are gone from the page', !m.unwrap && m.helloInPage === 0, 'HELLO10 on the page outside the strip ' + m.helloInPage);
    ok('no countdown is shown', !m.clock);
    ok('the festive banner is one thin line', m.stripH === 0 || m.stripH <= 56, 'height ' + m.stripH);
    const strip = await p.evaluate(() => { const e = document.querySelector('.gh-strip'); return e ? e.textContent : 'NO STRIP; offers-slot=' + (document.getElementById('offers-slot') || {}).innerHTML; });
    ok('the offers strip still carries the welcome code (the one place on the page)', /HELLO10/.test(strip), strip.slice(0, 80));
    ok('no pop-up before a scroll or 15 s', (await p.locator('#welcome-pop').count()) === 0);
    await p.mouse.wheel(0, 500); await p.waitForTimeout(900);
    ok('the first scroll opens the small welcome pop-up with the code', (await p.locator('#welcome-pop').count()) === 1 && /HELLO10/.test(await p.locator('#welcome-pop').innerText()));
    await p.click('#welcome-pop .wpop-x'); await p.waitForTimeout(300);
    ok('the pop-up closes', (await p.locator('#welcome-pop').count()) === 0);
    await p.reload(); await p.waitForTimeout(4500); await p.mouse.wheel(0, 500); await p.waitForTimeout(900);
    ok('and does not come back for the same visitor', (await p.locator('#welcome-pop').count()) === 0);
    await c.close();
    // 15 seconds with no scroll
    c = await newCtx(); p = await c.newPage(); await p.goto(url); await p.waitForTimeout(16500);
    ok('after 15 s without scrolling the pop-up opens', (await p.locator('#welcome-pop').count()) === 1);
    await c.close();
    // visitors who ask for calm: no snow, no motion on the pop-up
    c = await newCtx({ reducedMotion: 'reduce' }); p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(5000);
    ok('reduced motion: no snow canvas', await p.evaluate(() => !document.querySelector('.ft-wcv') || !document.querySelector('.ft-wcv').offsetParent));
    await c.close();
    // the opening banner (cream wash): slides from the uploaded photos, the heading and both buttons on top, dots, swipe, no arrows
    const bannerOverlap = (pg) => (pg.evaluate(() => { const R = (e) => (e && e.offsetWidth ? e.getBoundingClientRect() : null); const btn = [...document.querySelectorAll('.gh-bn .gh-cta .btn')];
      const items = { heading: R(document.querySelector('.gh-bn h1')), line: R(document.querySelector('.gh-bn .bn-copy p')), shopGifts: R(btn[0]), shopAll: R(btn[1]), dots: R(document.querySelector('.gh-bn .bn-dots')), photo: R(document.querySelector('.gh-bn .bn-photos')) };
      const names = Object.keys(items).filter((k) => items[k]); const hit = []; for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const a = items[names[i]], b = items[names[j]]; if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) hit.push(names[i] + ' x ' + names[j]); }
      const bn = document.querySelector('.gh-bn').getBoundingClientRect(); const out = names.filter((k) => items[k].left < bn.left - 1 || items[k].right > bn.right + 1 || items[k].bottom > bn.bottom + 1); const cp = document.querySelector('.gh-bn .bn-copy').getBoundingClientRect(); const same = Math.abs(items.photo.height - cp.height) <= 1; return { hit, out, same, photoH: Math.round(items.photo.height), copyH: Math.round(cp.height) }; }));
    c = await newCtx(); p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(4500);
    const dotIdx = () => p.evaluate(() => [...document.querySelectorAll('.bn-dots button')].findIndex((d) => d.getAttribute('aria-current') === 'true'));
    const cr = await p.evaluate(() => { const li = [...document.querySelectorAll('.bn-sl')]; const dots = [...document.querySelectorAll('.bn-dots button')];
      return { slides: li.length, dots: dots.length, first: li[0] && li[0].querySelector('a').getAttribute('href'), cap: li[0] && li[0].querySelector('.bn-tag').textContent, fit: li[0] && getComputedStyle(li[0].querySelector('img')).objectFit, cur: dots.findIndex((d) => d.getAttribute('aria-current') === 'true'),
        words: !!document.querySelector('.gh-bn h1') && document.querySelectorAll('.gh-bn .gh-cta .btn').length === 2, wide: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    ok('the hero is a sliding banner of 2 to 12 pictures with one dot each', cr.slides >= 2 && cr.slides <= 12 && cr.dots === cr.slides, JSON.stringify(cr));
    ok('each slide links to a piece or the story, and the photo is whole', /^#(p-|story)/.test(cr.first || '') && cr.fit === 'contain');
    ok('the heading and both buttons are on the banner, and the page is not wider than the screen', cr.words && cr.wide);
    { const ov = await bannerOverlap(p); ok('phone banner: the heading, buttons, dots and photo never overlap, nothing sticks out, and the photo and the words are the same height', !ov.hit.length && !ov.out.length && ov.same, JSON.stringify(ov)); }
    ok('the home page has no Our Story band and no From the journal section (both are reached from inside Our Story)', await p.evaluate(() => !document.querySelector('.story-band') && !/from the journal/i.test(document.querySelector('main').innerText)));
    ok('the hero has no left and right arrow buttons (swipe on a phone, dots on a computer)', await p.evaluate(() => ![...document.querySelectorAll('.car-btn, .bn-arrow')].some((b) => b.offsetWidth > 0)));
    await p.dispatchEvent('.gh-bn', 'pointerdown', { clientX: 300, clientY: 300, bubbles: true }); // a finger on the picture, then a swipe to the left
    await p.dispatchEvent('.gh-bn', 'pointerup', { clientX: 120, clientY: 305, bubbles: true }); await p.waitForTimeout(900);
    ok('a swipe moves to the second picture and the dot follows', (await dotIdx()) === 1);
    ok('a swipe to the left slides the next picture in from the right (camera roll) and the old one out to the left', await p.evaluate(() => { const r = document.querySelector('.gh-bn'); const on = document.querySelector('.bn-sl.is-on'); return r.dataset.dir === 'next' && !!on && !on.classList.contains('bn-init') && getComputedStyle(on).animationName === 'bn-in-r'; }));
    await p.dispatchEvent('.gh-bn', 'pointerdown', { clientX: 120, clientY: 300, bubbles: true }); await p.dispatchEvent('.gh-bn', 'pointerup', { clientX: 320, clientY: 302, bubbles: true }); await p.waitForTimeout(900);
    ok('a swipe to the right brings the previous picture in from the left', await p.evaluate(() => document.querySelector('.gh-bn').dataset.dir === 'prev' && getComputedStyle(document.querySelector('.bn-sl.is-on')).animationName === 'bn-in-l') && (await dotIdx()) === 0);
    await c.close();
    c = await newCtx({ viewport: { width: 1280, height: 900 } }); p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(4500);
    await p.click('.bn-dots button:nth-child(4)'); await p.waitForTimeout(900);
    ok('on a computer a dot jumps to that picture', (await dotIdx()) === 3);
    { const ov = await bannerOverlap(p); ok('computer banner: the heading, line, buttons, dots and photo never overlap, nothing sticks out, and the photo and the words are the same height', !ov.hit.length && !ov.out.length && ov.same, JSON.stringify(ov)); }
    await c.close();
    // the festive character makes its host button overflow: visible; the shine on that button must never widen the page (it did: 518 px on a 390 px phone)
    c = await newCtx(); p = await c.newPage(); await p.goto(url); await p.waitForTimeout(3500);
    await p.evaluate(() => { const bt = document.querySelector('.gh-cta .gh-shine'); if (bt) bt.classList.add('ft-host'); });
    const sws = []; for (let i = 0; i < 24; i++) { sws.push(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.waitForTimeout(300); }
    ok('the Shop gifts shine never makes the page wider than the screen, even with the festive character on the button', Math.max(...sws) <= 0, 'widest extra ' + Math.max(...sws));
    await c.close();
    c = await newCtx(); p = await c.newPage(); await p.goto(url); await p.waitForTimeout(4000); await p.waitForTimeout(6500);
    ok('on its own it moves to the next picture after about 5 s', (await p.evaluate(() => [...document.querySelectorAll('.bn-dots button')].findIndex((d) => d.getAttribute('aria-current') === 'true'))) >= 1);
    await c.close();
    c = await newCtx({ reducedMotion: 'reduce' }); p = await c.newPage(); await p.goto(url); await p.waitForTimeout(4000); await p.waitForTimeout(6500);
    ok('with reduced motion it never moves by itself', (await p.evaluate(() => [...document.querySelectorAll('.bn-dots button')].findIndex((d) => d.getAttribute('aria-current') === 'true'))) === 0);
    await c.close();
    // the owner's own list decides the order
    await post('settings', [{ key: 'heroSlides', value: 'bnt-prd-mc-002, bnt-prd-cg-001' }]);
    c = await newCtx(); p = await c.newPage(); await p.goto(url); await p.waitForTimeout(4500);
    ok('the Owner view list (Settings → Home) sets the pieces and the order', (await p.evaluate(() => [...document.querySelectorAll('.bn-a')].map((a) => a.getAttribute('href')))).join() === '#p-bnt-prd-mc-002,#p-bnt-prd-cg-001');
    await c.close();
    await post('settings', [{ key: 'heroSlides', value: '' }]);
    // banner promo slides (offers) and banner-only pictures
    { const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'); const CLU = 'https://res.cloudinary.com/demo/image/upload/v1/banner-test.jpg';
      await post('media', [{ id: 'bn-test-1', product_id: 'brand', kind: 'photo', role: 'banner', path: CLU, alt: 'Banner test picture', published: true, sort: 0 }]);
      const slidesOf = async () => { const cx = await newCtx(); await cx.route('https://res.cloudinary.com/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG })); const pg = await cx.newPage(); await pg.goto(url); await pg.waitForTimeout(4500); const r = await pg.evaluate(() => [...document.querySelectorAll('.bn-sl')].map((li) => ({ href: li.querySelector('a').getAttribute('href'), tag: (li.querySelector('.bn-tag') || {}).textContent || '' }))); await cx.close(); return r; };
      await post('settings', [{ key: 'promoSlides', value: [] }]);
      let sl = await slidesOf();
      ok('a picture added as "Home banner picture" slides in on its own, no label, linking to the shop', sl.some((x) => x.href === '#shop' && x.tag === 'Banner test picture'), JSON.stringify(sl));
      await post('settings', [{ key: 'promoSlides', value: [{ id: 'p1', pic: 'bn-test-1', label: '10% off your first order', href: '#giftcard', from: '', to: '', on: true, first: true }, { id: 'p2', pic: 'bn-test-1', label: 'Old offer', href: '#shop', from: '2020-01-01', to: '2020-02-01', on: true }, { id: 'p3', pic: 'bn-test-1', label: 'Not yet', href: '#shop', from: '2099-01-01', to: '', on: true }, { id: 'p4', pic: 'bn-test-1', label: 'Switched off', href: '#shop', from: '', to: '', on: false }, { id: 'p5', pic: 'bn-test-1', label: 'Bad link', href: 'javascript:alert(1)', from: '', to: '', on: true }] }]);
      sl = await slidesOf();
      ok('a promo slide marked "first" leads, with its label and link', sl[0] && sl[0].href === '#giftcard' && /10% off your first order/.test(sl[0].tag), JSON.stringify(sl[0]));
      ok('promo slides outside their dates, switched off, or with an unsafe link never show as written', !sl.some((x) => /Old offer|Not yet|Switched off/.test(x.tag)) && !sl.some((x) => /^javascript:/i.test(x.href)), JSON.stringify(sl));
      // the desktop menu panels stay compact (about 170 px, never over 220 px)
      { const cx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await cx.addInitScript(() => { try { localStorage.setItem('bt-welcome-seen', '1'); } catch (e) { /* ok */ } }); await cx.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.BT_CONFIG={};' }));
        const pg = await cx.newPage(); await pg.goto(url); await pg.waitForTimeout(3000);
        for (const k of ['shop', 'gifting', 'story', 'help']) { await pg.hover('#nav a[data-mega="' + k + '"]'); await pg.waitForTimeout(500); const h = await pg.evaluate(() => { const m = document.querySelector('#mega'); const pn = m && m.querySelector('.mega-panel:not([hidden])'); return pn ? Math.round(pn.getBoundingClientRect().height) : 0; }); ok('menu panel "' + k + '" is compact (' + h + ' px)', h > 0 && h <= 220); }
        await cx.close(); }
      // the offers strip runs edge to edge on every page, not only on Home
      { const cx = await b.newContext({ viewport: { width: 1900, height: 900 } }); await cx.addInitScript(() => { try { localStorage.setItem('bt-welcome-seen', '1'); } catch (e) { /* ok */ } }); await cx.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.BT_CONFIG={};' }));
        const pg = await cx.newPage(); for (const h of ['home', 'shop', 'glass', 'story', 'faq']) { await pg.goto(url + '#' + h); await pg.waitForTimeout(h === 'home' ? 3000 : 1800); const e = await pg.evaluate(() => { const s = document.querySelector('.gh-strip.offers'); if (!s) return null; const r = s.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), w: innerWidth }; }); ok('#' + h + ': the offers strip runs edge to edge (' + JSON.stringify(e) + ')', !e || (e.l <= 0 && e.r >= e.w - 20)); }
        await cx.close(); }
      // the Owner view: Home page tab has the promo editor, and "Home banner picture" is a choice in Photos & videos
      { const cx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await cx.addInitScript(() => { try { localStorage.setItem('bt-adm-mode', 'full'); localStorage.setItem('bt-welcome-seen', '1'); } catch (e) { /* ok */ } }); await cx.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.BT_CONFIG={};' }));
        const pg = await cx.newPage(); await pg.goto(url + '#admin'); await pg.waitForTimeout(2000); await pg.click('[data-act="adm-tab"][data-v="media"]'); await pg.waitForTimeout(500);
        ok('Photos & videos offers "Home banner picture"', await pg.evaluate(() => [...document.querySelectorAll('#up-role option')].some((o) => /Home banner picture/.test(o.textContent))));
        await pg.click('[data-act="adm-tab"][data-v="homepage"]'); await pg.waitForTimeout(500);
        ok('the Home page tab has the promo slide editor', await pg.evaluate(() => /Banner promo slides/.test(document.body.innerText)));
        await pg.click('[data-act="adm-bn-add"]'); await pg.waitForTimeout(600); await pg.fill('#bn-0-l', '10% off your first order'); await pg.click('#bn-0-f'); await pg.waitForTimeout(500);
        ok('adding a promo slide keeps what is typed', await pg.evaluate(() => document.querySelectorAll('[data-bn]').length === 1 && document.querySelector('.b-label').value === '10% off your first order'));
        await pg.click('[data-act="adm-bn-del"]'); await pg.waitForTimeout(500); ok('a promo slide can be removed', await pg.evaluate(() => document.querySelectorAll('[data-bn]').length === 0));
        await cx.close(); }
      await post('settings', [{ key: 'promoSlides', value: [] }]); await post('media', [{ id: 'bn-test-1', product_id: 'brand', kind: 'photo', role: 'banner', path: CLU, alt: 'Banner test picture', published: false, sort: 0 }]); }
    // the shop page and a product page: photos whole there too
    c = await newCtx(); p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url + '#shop'); await p.waitForSelector('.card', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(3500);
    ok('#shop: no photo uses cover', await p.evaluate(() => [...document.querySelectorAll('.tile img.fill')].filter((i) => getComputedStyle(i).objectFit === 'cover').length === 0));
    await p.goto(url + '#p-bnt-prd-cg-001'); await p.waitForSelector('.pdp-info', { state: 'attached', timeout: 20000 }).catch(() => {}); await p.waitForTimeout(3000);
    ok('a product page: the main photo is whole', await p.evaluate(() => [...document.querySelectorAll('.pdp-media img, .tile img')].filter((i) => i.getBoundingClientRect().width > 100).every((i) => getComputedStyle(i).objectFit !== 'cover')));
    ok('no page errors', errs.length === 0, errs.join(' | '));
  } finally { await b.close(); mock.kill(); }
  if (fails) process.exit(1); console.log('Home polish checks passed.');
})();
