// BUD & THINGS · pages and feeds for Pinterest, written into the published site by .github/workflows/pages.yml.
//   node bud-and-things/tools/build-pinterest.js _site
// Reads the live products, stock, photos and settings from Supabase with the public key in prototype/config.js
// (the same reads any visitor's browser makes) and writes:
//   p/<id>/index.html        one address per product, with its own title, description, picture, price and Product data,
//                            for Pinterest, Google and link previews. People who open it go straight to /#p-<id>.
//   pinterest/products.xml   RSS feed for Pinterest auto-publishing (Settings → Bulk create Pins → RSS feed)
//   pinterest/catalog.csv    data source for Pinterest Catalogs, one row per size or finish
//   sitemap.xml, robots.txt  for Google: the home page and every live product page
// It also writes the owner's site title, description, tab icon and link picture (Owner view → Site text → Search & sharing,
// and Photos & videos → Brand) into the head of index.html, where Google and link previews read them.
// The two feeds list only live products that have a published photo, and stay empty while the Coming soon page is
// on, so nothing is pinned before launch or without a real picture. No packages: Node's built-in fetch only.
'use strict';
const fs = require('fs');
const path = require('path');

const { rules } = require('./seo-rules.js');
const SITE = 'https://budandthings.com';
const BRAND = 'BUD & THINGS';
const out = path.resolve(process.argv[2] || '_site');
const ROLE_ORDER = ['packshot', 'lifestyle', 'lit', 'detail', 'hand', 'ritual'];

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const csv = (s) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return /[",]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const write = (rel, body) => { const f = path.join(out, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, body); };

function config() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'config.js'), 'utf8');
  const pick = (k) => ((new RegExp(k + ":\\s*'([^']*)'")).exec(src) || [])[1] || '';
  return { url: process.env.BT_SUPABASE_URL || pick('url').replace(/\/+$/, ''), key: process.env.BT_SUPABASE_KEY || pick('anonKey') };
}

async function load({ url, key }) {
  const get = async (q) => {
    const r = await fetch(url + '/rest/v1/' + q, { headers: { apikey: key, Authorization: 'Bearer ' + key } });
    if (!r.ok) throw new Error(q.split('?')[0] + ': HTTP ' + r.status);
    return r.json();
  };
  const [products, stock, media, settings, text] = await Promise.all([
    get('products?select=*&live=eq.true&order=sort'), get('stock?select=*'), get('media?select=*&published=eq.true&order=sort'), get('settings?select=*'),
    get('site_text?select=*').catch(() => [])]);
  return { products, stock, media, settings, text };
}

let R = null; // address rules, read once from the app's own source
function prepare(d, fileUrl) {
  if (!R) R = rules();
  const qty = Object.fromEntries(d.stock.map((r) => [r.sku, r.qty]));
  const set = Object.fromEntries(d.settings.map((r) => [r.key, r.value]));
  const products = d.products.filter((r) => !(r.data && r.data.upcoming)).map((r) => {
    const p = Object.assign({ name: r.id, cat: 'candles', line: '', material: '', size: '', variants: [] }, r.data, { id: r.id });
    p.variants = (p.variants || []).filter((v) => v && v.sku && v.price > 0);
    p.photos = d.media.filter((m) => m.product_id === p.id && m.kind === 'photo' && ROLE_ORDER.includes(m.role))
      .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || (a.sort || 0) - (b.sort || 0))
      .map((m) => ({ url: fileUrl(m.path), alt: m.alt || '', variant: m.variant || '' }));
    p.link = `${SITE}/${String(R.seoPath(p)).replace(/^\/+|\/+$/g, '')}/`; // the real address (the old /p/<id>/ page now sends people and Google here)
    p.text = [p.line, p.notes && p.notes.length ? 'Notes: ' + p.notes.join(', ') + '.' : '', p.material].filter(Boolean).join(' ');
    p.type = p.type || (p.cat === 'candles' ? 'Scented candle' : 'Jesmonite object');
    p.updated = r.updated_at;
    return p;
  }).filter((p) => p.variants.length && /^[a-z0-9][a-z0-9-]*$/i.test(p.id)); // the id becomes a folder name
  return { products, qty, comingSoon: set.comingSoon !== false }; // the site treats a missing setting as on
}

// Only what the owner has changed is written; anything left alone keeps the default already in index.html.
function patchHome(d, fileUrl) {
  const f = path.join(out, 'index.html'); if (!fs.existsSync(f)) return [];
  let h = fs.readFileSync(f, 'utf8'); const done = [];
  const tx = Object.fromEntries((d.text || []).map((r) => [r.key, r.value]));
  const brand = (role) => { const m = d.media.find((x) => x.product_id === 'brand' && x.kind === 'photo' && x.role === role); return m ? fileUrl(m.path) : ''; };
  const swap = (re, val, name) => { const n = h.replace(re, (m, a, b) => a + val + (b || '')); if (n !== h) { h = n; done.push(name); } };
  const title = String(tx['seo.title'] || '').trim(); const desc = String(tx['seo.desc'] || '').trim();
  if (title) { swap(/(<title>)[^<]*(<\/title>)/, esc(title), 'title'); swap(/(<meta property="og:title" content=")[^"]*(")/, esc(title), 'og:title'); swap(/(<meta property="og:site_name" content=")[^"]*(")/, esc(title), 'site name'); }
  if (desc) { swap(/(<meta name="description" content=")[^"]*(")/, esc(desc), 'description'); swap(/(<meta property="og:description" content=")[^"]*(")/, esc(desc), 'og:description'); }
  const ver = String(tx['seo.verify'] || '').trim().replace(/^.*content="?([^"\s>]+).*$/i, '$1').replace(/[^A-Za-z0-9_\-]/g, ''); // the code Google gives for the HTML-tag way of verifying (pasting the whole tag also works)
  if (ver && !/google-site-verification/.test(h)) { const n = h.replace('</head>', `<meta name="google-site-verification" content="${ver}"></head>`); if (n !== h) { h = n; done.push('Search Console code'); } }
  const kws = String(tx['seo.keywords'] || '').trim(); if (kws) { const n = h.replace(/(<meta name="description" content="[^"]*">)/, (m) => m + `<meta name="keywords" content="${esc(kws)}">`); if (n !== h) { h = n; done.push('keywords'); } }
  const share = brand('share'); if (share) swap(/(<meta property="og:image" content=")[^"]*(")/, esc(share), 'share picture');
  const icon = brand('favicon');
  if (icon) { const n = h.replace(/<link rel="icon"[^>]*>\s*<link rel="icon"[^>]*>\s*<link rel="apple-touch-icon"[^>]*>/, () => `<link rel="icon" href="${esc(icon)}"><link rel="apple-touch-icon" href="${esc(icon)}">`); if (n !== h) { h = n; done.push('tab icon'); } }
  if (done.length) fs.writeFileSync(f, h);
  return done;
}

function productPage(p, qty) {
  const prices = p.variants.map((v) => v.price);
  const inStock = p.variants.some((v) => (qty[v.sku] || 0) > 0);
  const img = p.photos[0] ? p.photos[0].url : SITE + '/assets/share-v2.jpg';
  const seo = p.seo || {};
  const title = seo.title || `${p.name} · ${BRAND} by Ashi`; // the owner's own title wins
  const metaDesc = seo.desc || p.text;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.text, url: p.link,
    image: p.photos.length ? p.photos.map((x) => x.url) : [img], brand: { '@type': 'Brand', name: BRAND }, category: p.type,
    offers: p.variants.map((v) => ({ '@type': 'Offer', sku: v.sku, name: `${p.name}, ${v.label}`, price: v.price, priceCurrency: 'INR', url: p.link,
      availability: 'https://schema.org/' + ((qty[v.sku] || 0) > 0 ? 'InStock' : 'OutOfStock') }))
  };
  const go = new URL(p.link).pathname;
  return `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(metaDesc)}">
${seo.keywords ? `<meta name="keywords" content="${esc(seo.keywords)}">\n` : ''}<link rel="canonical" href="${esc(p.link)}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="${esc(BRAND)} by Ashi">
<meta property="og:title" content="${esc(seo.title || p.name)}">
<meta property="og:description" content="${esc(metaDesc)}">
<meta property="og:url" content="${esc(p.link)}">
<meta property="og:image" content="${esc(img)}">
<meta property="product:price:amount" content="${Math.min(...prices)}">
<meta property="product:price:currency" content="INR">
<meta property="og:availability" content="${inStock ? 'instock' : 'oos'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/assets/favicon-32.png">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<meta name="robots" content="noindex,follow">
<meta http-equiv="refresh" content="0;url=${esc(p.link)}"><script>location.replace(${JSON.stringify(new URL(p.link).pathname)} + location.search);</script>
</head>
<body>
<p><a href="${esc(go)}">${esc(p.name)} at ${esc(BRAND)}</a></p>
</body>
</html>
`;
}

function rss(items) {
  const now = new Date().toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
<title>${esc(BRAND)} by Ashi</title>
<link>${SITE}/</link>
<description>Candles and Jesmonite objects, made in small batches for everyday rituals and meaningful giving.</description>
<language>en-IN</language>
<lastBuildDate>${now}</lastBuildDate>
${items.map((p) => `<item>
<title>${esc(p.name)}</title>
<link>${esc(p.link)}</link>
<guid isPermaLink="true">${esc(p.link)}</guid>
<description>${esc(p.text)}</description>
${p.updated ? `<pubDate>${new Date(p.updated).toUTCString()}</pubDate>\n` : ''}<enclosure url="${esc(p.photos[0].url)}" type="${/\.png$/i.test(p.photos[0].url) ? 'image/png' : 'image/jpeg'}" length="0"/>
<media:content url="${esc(p.photos[0].url)}" medium="image"/>
</item>`).join('\n')}
</channel>
</rss>
`;
}

function catalog(items, qty) {
  const cols = ['id', 'item_group_id', 'title', 'description', 'link', 'image_link', 'additional_image_link', 'price', 'availability', 'condition', 'brand', 'product_type'];
  const rows = [];
  for (const p of items) {
    for (const v of p.variants) {
      const own = p.photos.filter((x) => !x.variant || x.variant === v.label);
      const pics = (own.length ? own : p.photos).map((x) => x.url);
      rows.push([v.sku, p.id, `${p.name}, ${v.label}`, p.text, p.link, pics[0], pics.slice(1, 11).join(','), `${v.price.toFixed(2)} INR`,
        (qty[v.sku] || 0) > 0 ? 'in stock' : 'out of stock', 'new', BRAND, p.cat === 'candles' ? 'Home > Candles' : 'Home > Jesmonite Objects']);
    }
  }
  return [cols, ...rows].map((r) => r.map(csv).join(',')).join('\n') + '\n';
}

async function main() {
  const c = config();
  if (!c.url || !c.key) { console.log('Pinterest: no database in config.js, nothing to build.'); return; }
  let d, lastErr;
  // the database can answer 503 for a minute (waking up, a short outage): try three times before giving up
  for (let i = 0; i < 3 && !d; i++) {
    try { d = await load(c); } catch (e) { lastErr = e; if (i < 2) await new Promise((r) => setTimeout(r, +process.env.BT_RETRY_WAIT_MS || 20000)); }
  }
  if (!d) {
    console.log('::warning::Pinterest pages and feeds were not built: the database could not be read (' + lastErr.message + ').');
    // Google's files must never disappear because the database was down at build time
    write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
    write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${SITE}/</loc></url>\n</urlset>\n`);
    // the daily rebuild sets BT_REQUIRE_DB: then stop here, so the last good site (with product pages and feeds) stays up
    if (process.env.BT_REQUIRE_DB) { console.log('::error::Stopping so the last good site stays online.'); process.exit(1); }
    return; // a push that changes code still deploys
  }
  const fileUrl = (p) => (/^https?:/.test(p) ? p : /^assets\//.test(p) ? SITE + '/' + p : c.url + '/storage/v1/object/public/media/' + p.split('/').map(encodeURIComponent).join('/'));
  const { products, qty, comingSoon } = prepare(d, fileUrl);
  for (const p of products) write(`p/${p.id}/index.html`, productPage(p, qty));
  const ready = comingSoon ? [] : products.filter((p) => p.photos.length);
  write('pinterest/products.xml', rss(ready));
  write('pinterest/catalog.csv', catalog(ready, qty));
  // sitemap.xml and robots.txt: the home page and every live product page. Pages reached with a # (journal, policies) are part of the home page to a crawler.
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${SITE}/</loc></url>\n${(comingSoon ? [] : products).map((p) => `<url><loc>${esc(p.link)}</loc>${p.updated ? `<lastmod>${new Date(p.updated).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  const head = patchHome(d, fileUrl); if (head.length) console.log('Page head from Owner view: ' + head.join(', ') + '.');
  const noPhoto = products.filter((p) => !p.photos.length).map((p) => p.id);
  console.log(`Pinterest: ${products.length} product pages; ${ready.length} products in the feeds` +
    (comingSoon ? ' (Coming soon is on, so the feeds are empty).' : '.') + (noPhoto.length && !comingSoon ? ` No photo yet: ${noPhoto.join(', ')}.` : ''));
}
module.exports = { config, load, prepare, esc, SITE, BRAND };
if (require.main === module) main();
