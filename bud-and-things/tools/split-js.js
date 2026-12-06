// Moves the page's big inline script into its own minified file, so the browser can cache it between visits and the
// home page HTML stays small. The source page is not changed (it is also published as a Claude artifact, which needs the
// script inline); this runs on the built site only.
//   node bud-and-things/tools/split-js.js _site            (run by .github/workflows/pages.yml, before add-csp.js)
//   node bud-and-things/tools/split-js.js <folder> page.html   (tools/preview.sh: the local preview and the tests load the page the way the site does)
// ESBUILD_PATH points at an installed esbuild; without it the script is moved as it is, not minified.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const dir = process.argv[2]; if (!dir) { console.error('usage: split-js.js <site folder>'); process.exit(1); }
const file = path.join(dir, process.argv[3] || 'index.html'); // page.html in the local preview
const html = fs.readFileSync(file, 'utf8');
// the app script is the one plain <script> block that holds the app itself (the others are tiny or have attributes)
const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].filter((m) => m[1].length > 100000);
if (blocks.length !== 1) { console.error(`split-js: expected one big inline script, found ${blocks.length}; leaving the page as it is`); process.exit(0); }
let js = blocks[0][1];
// the four small helper scripts (invoice, database link, sheet import, festive looks) are each wrapped in their own function, so they can ride in the same file as the app:
// four fewer round trips before the app starts, which is the biggest wait on a slow phone (config.js stays separate: it is the owner's file and must load first)
const HELPERS = ['invoice.js', 'db.js', 'import.js', 'festive.js']; let helperJs = ''; let page = html;
for (const m of [...html.matchAll(/<script src="([^"?]+)(\?[^"]*)?"><\/script>\n?/g)]) {
  if (!HELPERS.includes(m[1])) continue; const f = path.join(dir, m[1]); if (!fs.existsSync(f)) continue;
  helperJs += fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '') + '\n;\n'; page = page.replace(m[0], '');
}
js = helperJs + js;
if (process.env.ESBUILD_PATH) js = require(process.env.ESBUILD_PATH).transformSync(js, { minify: true, target: 'es2020' }).code;
const name = 'app.' + crypto.createHash('sha256').update(js).digest('hex').slice(0, 10) + '.js';
fs.writeFileSync(path.join(dir, name), js);
fs.writeFileSync(file, page.replace(blocks[0][0], () => `<script src="${name}"></script>`));
console.log(`split-js: ${blocks[0][1].length} bytes inline → ${name} (${js.length} bytes)`);
