// The address and title rules the app uses (product and page addresses, occasion and journal lists), read from the app's own source so the
// site build and the app can never drift apart. Used by build-real-links.js and build-pinterest.js.
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm');
function rules() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8');
  const a = src.indexOf("TEXT['seo.title']"); const b = src.indexOf('const seoPath', a); const e = src.indexOf('\n', b);
  if (a < 0 || b < 0) throw new Error('SEO rules not found in index.html');
  const ctx = { TEXT: {} }; vm.createContext(ctx);
  vm.runInContext(src.slice(a, e) + ';this.R={SEO_PAGES,SEO_PATH,seoPath,seoName,seoCat,seoSlug,TEXT}', ctx);
  const oa = src.indexOf('const OCC_DEFAULT = ['); const oe = src.indexOf('\n];', oa);
  if (oa < 0 || oe < 0) throw new Error('Occasion list not found in index.html');
  ctx.R.OCC = vm.runInNewContext('(' + src.slice(oa + 'const OCC_DEFAULT = '.length, oe + 2) + ')');
  const ja = src.indexOf('const JOURNAL = ['); const je = src.indexOf('\n];', ja);
  if (ja < 0 || je < 0) throw new Error('Journal list not found in index.html');
  ctx.R.JOURNAL = vm.runInNewContext('(' + src.slice(ja + 'const JOURNAL = '.length, je + 2) + ')');
  return ctx.R;
}
module.exports = { rules };
