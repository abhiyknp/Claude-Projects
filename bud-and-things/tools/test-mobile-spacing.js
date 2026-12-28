// Mobile spacing: every page at 360, 390 and 414 px wide. For each page it checks that nothing makes the page wider than the screen, nothing sticks out past the screen edge,
// the left and right gutters are the same on every page section (the opening banner runs the full width on purpose), text is never cut off, and neighbouring blocks never overlap. Needs a preview server (tools/preview.sh).
// Pass ROUTES=home,shop to check only some pages; SHOTS=/some/folder to save a screenshot of each page and width.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const url = process.env.BT_URL || 'http://localhost:8765/page.html';
const ALL = ['home', 'shop', 'candles', 'glass', 'moulded', 'tealight', 'urli', 'jesmonite', 'under-999', 'feeling', 'ritual', 'saved', 'cart', 'gifting', 'story', 'why', 'faq', 'help', 'bulk', 'share', 'giftcard', 'journal', 'track', 'privacy', 'terms', 'shipping', 'refunds', 'p-bnt-prd-cg-001', 'p-bnt-prd-jt-001', 'occ-christmas', 'account', 'no-such-page'];
const routes = process.env.ROUTES ? process.env.ROUTES.split(',') : ALL;
(async () => {
  const b = await chromium.launch(); let fails = 0; const seen = new Set();
  for (const w of [360, 390, 414]) {
    const c = await b.newContext({ viewport: { width: w, height: 800 }, hasTouch: true, isMobile: true }); await c.addInitScript(() => { try { localStorage.setItem('bt-welcome-seen', '1'); } catch (e) { /* ok */ } });
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    for (const r of routes) {
      await p.goto(url + '#' + r); await p.waitForTimeout(r === 'home' ? 3500 : 2000);
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + r + '-' + w + '.png', fullPage: true });
      const f = await p.evaluate(() => {
        const out = []; const W = innerWidth; const vis = (e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0 && s.opacity !== '0'; };
        const clipped = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return true; } return false; };
        const skip = (e) => e.closest('.sr, #ft-layer, .ft-wcv, .ft-sit, .ft-scn, .ft-cap, svg, #welcome-pop, .toast, .scrim, #overlay, .site-head, .tabbar, #ft-strap, .gh-strip, .proto') || getComputedStyle(e).position === 'fixed';
        if (document.documentElement.scrollWidth > W + 1) out.push('page is wider than the screen: ' + document.documentElement.scrollWidth + ' px');
        const app = document.querySelector('#app'); const all = [...app.querySelectorAll('*')].filter((e) => vis(e) && !skip(e));
        all.forEach((e) => { const r = e.getBoundingClientRect(); if ((r.right > W + 1 || r.left < -1) && !clipped(e)) out.push('sticks out: ' + (e.tagName + '.' + (e.className && e.className.baseVal === undefined ? String(e.className).split(' ')[0] : '')) + ' ' + Math.round(r.left) + '..' + Math.round(r.right) + ' ' + (e.textContent || '').trim().slice(0, 24)); });
        // gutters: every ordinary section must start and end at the same distance from the screen edges
        const wraps = [...app.querySelectorAll(':scope > .wrap, :scope > section.wrap, :scope > div > .wrap')].filter((e) => vis(e) && !e.classList.contains('gh-bn-wrap')).map((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return { l: Math.round(r.left + parseFloat(s.paddingLeft)), rr: Math.round(W - (r.right - parseFloat(s.paddingRight))), cls: String(e.className).split(' ').slice(0, 2).join('.'), t: (e.textContent || '').trim().slice(0, 18) }; });
        const L = wraps.map((x) => x.l); const mode = L.sort((a, b) => L.filter((v) => v === b).length - L.filter((v) => v === a).length)[0];
        wraps.forEach((x) => { if (Math.abs(x.l - mode) > 1) out.push('uneven left gutter ' + x.l + ' (page uses ' + mode + '): ' + x.cls + ' ' + x.t); if (Math.abs(x.l - x.rr) > 1) out.push('left ' + x.l + ' and right ' + x.rr + ' gutters differ: ' + x.cls + ' ' + x.t); if (x.l < 12) out.push('gutter under 12 px (' + x.l + '): ' + x.cls + ' ' + x.t); });
        // cut-off text
        all.forEach((e) => { const s = getComputedStyle(e); if (!e.children.length && (e.textContent || '').trim() && /(hidden|clip)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 2 && s.textOverflow !== 'ellipsis') out.push('text is cut off: ' + e.tagName + ' ' + (e.textContent || '').trim().slice(0, 28)); });
        // neighbouring blocks that overlap
        const kinds = 'h1,h2,h3,p,button,a.btn,.chip,label,input,select,textarea,li';
        const groups = new Map(); all.filter((e) => e.matches(kinds) && !e.closest('.ft-host') && getComputedStyle(e).position !== 'absolute').forEach((e) => { const k = e.parentElement; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); });
        groups.forEach((list) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { if (list[i].contains(list[j]) || list[j].contains(list[i])) continue; const a = list[i].getBoundingClientRect(), b = list[j].getBoundingClientRect(); const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (ox > 2 && oy > 2) out.push('overlap: ' + (list[i].textContent || list[i].tagName).trim().slice(0, 18) + ' / ' + (list[j].textContent || list[j].tagName).trim().slice(0, 18)); } });
        return out;
      });
      f.filter((x, i, a) => a.indexOf(x) === i).slice(0, 12).forEach((x) => { const key = r + '|' + x; const line = '#' + r + ' @' + w + ': ' + x; if (!seen.has(key)) { seen.add(key); console.log('FAIL', line); } fails++; });
    }
    if (errs.length) { console.log('FAIL page errors @' + w + ': ' + errs[0]); fails++; }
    await c.close();
  }
  await b.close(); console.log(fails ? fails + ' spacing problem(s)' : 'Mobile spacing checks passed.'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
