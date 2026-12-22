// BUD & THINGS · real links. Writes one real page per product, category and page into the built site, so each has its own address
// (budandthings.com/candles/rose-glass-candle) with its own title, description, keywords and Product data, and rewrites the sitemap.
//   node bud-and-things/tools/build-real-links.js _site      (run by .github/workflows/pages.yml after the app script is split out)
// Addresses, titles, descriptions and keywords are the owner's (Owner view → Search & links); empty ones are made from the product or page.
// Each page is the finished home page with its own head, a <base href="/"> and window.BT_REAL = 1, so the app starts on that page and keeps
// the real address in the bar. An address the owner changed (or a product renamed) keeps working: a small page sends people to the new one.
// Reads the live products and Site text with the public key in prototype/config.js, like build-pinterest.js. No packages.
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const bp = require('./build-pinterest.js');
const { esc, SITE, BRAND } = bp;
const out = path.resolve(process.argv[2] || '_site');

// the same address and title rules the app uses, taken from the app's own source so the two can never drift apart
function rules() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
  const a = src.indexOf("TEXT['seo.title']"); const b = src.indexOf('const seoPath', a); const e = src.indexOf('\n', b);
  if (a < 0 || b < 0) throw new Error('SEO rules not found in index.html');
  const ctx = { TEXT: {} }; vm.createContext(ctx);
  vm.runInContext(src.slice(a, e) + ';this.R={SEO_PAGES,SEO_PATH,seoPath,seoName,seoCat,seoSlug,TEXT}', ctx);
  const oa = src.indexOf('const OCC_DEFAULT = ['); const oe = src.indexOf('\n];', oa);
  if (oa < 0 || oe < 0) throw new Error('Occasion list not found in index.html');
  ctx.R.OCC = vm.runInNewContext('(' + src.slice(oa + 'const OCC_DEFAULT = '.length, oe + 2) + ')');
  return ctx.R;
}
// Search-result length: 70 to 160 characters. Too long is cut at a word; too short gets one plain sentence about the shop. An owner-written description (Search & links) is never changed.
const DESC_TAIL = 'Handmade in small batches in India by BUD & THINGS by Ashi.';
const fitDesc = (d) => { d = String(d || '').replace(/\s+/g, ' ').trim(); if (d.length > 160) { const c = d.slice(0, 157); return c.slice(0, c.lastIndexOf(' ')).replace(/[ ,.;:]+$/, '') + '…'; } return d.length && d.length < 70 ? (/[.!?]$/.test(d) ? d : d + '.') + ' ' + DESC_TAIL : d; };
const clean = (p) => String(p || '').replace(/^\/+|\/+$/g, '');
const swapTag = (h, re, val) => h.replace(re, (m, x, y) => x + esc(val) + (y || ''));

function pageHtml(shell, m) {
  let h = shell;
  h = swapTag(h, /(<title>)[^<]*(<\/title>)/, m.title);
  h = swapTag(h, /(<meta name="description" content=")[^"]*(")/, m.desc);
  h = swapTag(h, /(<meta property="og:title" content=")[^"]*(")/, m.ogTitle || m.title);
  h = swapTag(h, /(<meta property="og:description" content=")[^"]*(")/, m.desc);
  h = swapTag(h, /(<meta property="og:url" content=")[^"]*(")/, m.url);
  h = swapTag(h, /(<link rel="canonical" href=")[^"]*(")/, m.url);
  if (m.image) h = swapTag(h, /(<meta property="og:image" content=")[^"]*(")/, m.image);
  const extra = (m.keywords ? `<meta name="keywords" content="${esc(m.keywords)}">` : '') + (m.ld ? `<script type="application/ld+json">${JSON.stringify(m.ld).replace(/</g, '\\u003c')}</script>` : '');
  h = h.replace(/(<meta name="description" content="[^"]*">)/, (x) => x + extra);
  return h.replace('<head>', '<head>\n<base href="/"><script>window.BT_REAL=1</script>');
}
const stub = (to) => `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><title>Moved</title><meta name="robots" content="noindex"><link rel="canonical" href="${esc(to)}"><meta http-equiv="refresh" content="0;url=${esc(to)}"><script>location.replace(${JSON.stringify(to)}+location.search+location.hash)</script></head><body><a href="${esc(to)}">This page has moved</a></body></html>\n`;

async function main() {
  const idx = path.join(out, 'index.html'); if (!fs.existsSync(idx)) { console.log('Real links: no index.html in ' + out); return; }
  const c = bp.config(); if (!c.url || !c.key) { console.log('Real links: no database in config.js, nothing to build.'); return; }
  let d, lastErr;
  for (let i = 0; i < 3 && !d; i++) { try { d = await bp.load(c); } catch (e) { lastErr = e; if (i < 2) await new Promise((r) => setTimeout(r, +process.env.BT_RETRY_WAIT_MS || 20000)); } }
  if (!d) { console.log('::warning::Real links were not built: the database could not be read (' + lastErr.message + ').'); if (process.env.BT_REQUIRE_DB) process.exit(1); return; }
  const fileUrl = (p) => (/^https?:/.test(p) ? p : /^assets\//.test(p) ? SITE + '/' + p : c.url + '/storage/v1/object/public/media/' + p.split('/').map(encodeURIComponent).join('/'));
  const { products, qty, comingSoon } = bp.prepare(d, fileUrl);
  const R = rules(); const tx = Object.fromEntries((d.text || []).map((r) => [r.key, r.value]));
  const T = (k) => (k in tx ? String(tx[k]) : (R.TEXT[k] || [''])[0]);
  const shell = fs.readFileSync(idx, 'utf8'); const suffix = T('seo.suffix'); const siteDesc = T('seo.desc');
  const taken = new Set(fs.readdirSync(out)); const made = new Map(); const warn = [];
  // a top-level name already on the site (assets, catalogue, p, pinterest…) is never overwritten
  const put = (p, html, kind) => { const top = p.split('/')[0]; if (!p || made.has(p) || taken.has(top)) { if (p) warn.push(p); return; } made.set(p, kind); const f = path.join(out, p, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
  const urls = [];
  // the home page itself: the same page, with the base and the real-links switch
  fs.writeFileSync(idx, shell.replace('<head>', '<head>\n<base href="/"><script>window.BT_REAL=1</script>'));
  if (!comingSoon) {
    for (const p of products) {
      const sp = clean(R.seoPath(p)); const url = `${SITE}/${sp}/`; const seo = p.seo || {};
      const desc = seo.desc || p.desc || p.text || siteDesc; const img = p.photos[0] ? p.photos[0].url : '';
      const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: desc, url, image: p.photos.length ? p.photos.map((x) => x.url) : [SITE + '/assets/share-v2.jpg'], brand: { '@type': 'Brand', name: BRAND }, category: p.type,
        offers: p.variants.map((v) => ({ '@type': 'Offer', sku: v.sku, name: `${p.name}, ${v.label}`, price: v.price, priceCurrency: 'INR', url, availability: 'https://schema.org/' + ((qty[v.sku] || 0) > 0 ? 'InStock' : 'OutOfStock') })) };
      put(sp, pageHtml(shell, { title: seo.title || R.seoName(p) + suffix, ogTitle: seo.title || p.name, desc: seo.desc ? desc : fitDesc(desc), keywords: seo.keywords || '', url, image: img, ld }), 'product'); urls.push(url);
    }
    for (const [r, label, t, dsc] of R.SEO_PAGES) {
      if (r === 'track') continue; const pp = clean(T('seo.u.' + r)) || clean(R.SEO_PATH[r] || r); if (!/^[a-z0-9][a-z0-9\-\/]*$/.test(pp)) { warn.push(pp); continue; } const url = `${SITE}/${pp}/`;
      const title = T('seo.t.' + r) + suffix; put(pp, pageHtml(shell, { title, ogTitle: T('seo.t.' + r), desc: fitDesc(T('seo.d.' + r) || siteDesc), keywords: T('seo.k.' + r), url }), 'page'); urls.push(url);
    }
    // each switched-on occasion page, under the gifting page
    const saved = (d.settings.find((x) => x.key === 'occList') || {}).value; const occ = Array.isArray(saved) && saved.every((o) => o && o.id && o.name) ? saved : R.OCC;
    const gifting = clean(T('seo.u.gifting')) || clean(R.SEO_PATH.gifting || 'gifting');
    for (const o of occ) { if (!o.live || !/^[a-z0-9-]+$/.test(o.id)) continue; const pp = `${gifting}/${o.id}`; const url = `${SITE}/${pp}/`; const name = 'Gifts for ' + o.name;
      put(pp, pageHtml(shell, { title: name + suffix, ogTitle: name, desc: fitDesc(o.lead || siteDesc), url }), 'occasion'); urls.push(url); }
    // old addresses (renamed products, changed addresses) send people to the new one
    const oldPages = (d.settings.find((x) => x.key === 'seoOld') || {}).value || {};
    for (const [r, list] of Object.entries(oldPages)) { const pp = clean(T('seo.u.' + r)) || clean(R.SEO_PATH[r] || r); if (!R.SEO_PAGES.some((x) => x[0] === r)) continue; for (const old of [].concat(list)) { const o = clean(old); if (o && o !== pp && /^[a-z0-9][a-z0-9\-\/]*$/.test(o)) put(o, stub(`${SITE}/${pp}/`), 'moved'); } }
    for (const p of products) for (const old of ((p.seo && p.seo.old) || [])) { const o = clean(old); if (o && /^[a-z0-9][a-z0-9\-\/]*$/.test(o)) put(o, stub(`${SITE}/${clean(R.seoPath(p))}/`), 'moved'); }
  }
  fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${SITE}/</loc></url>\n${urls.map((u) => `<url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`);
  console.log(`Real links: ${[...made.values()].filter((k) => k === 'product').length} products, ${[...made.values()].filter((k) => k === 'page').length} pages, ${[...made.values()].filter((k) => k === 'occasion').length} occasion pages, ${[...made.values()].filter((k) => k === 'moved').length} old addresses${comingSoon ? ' (Coming soon is on: only the home page)' : ''}.` + (warn.length ? ` Skipped (clash or not allowed): ${warn.join(', ')}.` : ''));
}
main().catch((e) => { console.error('::error::Real links: ' + e.message); process.exit(1); });
