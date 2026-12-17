// A piece with no photo shows a plain cream tile with the leaf mark and "Photo coming soon", never a room-scene picture that could
// pass for another product. Reads the shop file directly (no browser needed).
const fs = require('fs'); const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'index.html'), 'utf8'); let fails = 0;
const ok = (l, c) => { console.log(l, c ? 'ok' : 'FAIL'); if (!c) fails++; };
const m = html.match(/const phPlain = [\s\S]*?\nfunction art\(p, vi, sc\) \{[^\n]*\}/);
ok('the plain placeholder is defined next to art()', !!m);
if (m) {
  const run = new Function('hl', 'PH_CAM', 'esc', 'phHTML', m[0] + '\nreturn [art({ name: "x" }, 0, 1), art({ name: "y", img: "a.jpg" }, 0, 1)];');
  const [none, has] = run(() => '<svg></svg>', '<svg></svg>', (x) => x, () => '<img class="ph-img">');
  ok('a piece with no photo gets the plain tile', /ph-plain/.test(none) && /Photo coming soon/.test(none));
  ok('and no room-scene picture', !/ph-img/.test(none));
  ok('a piece with a photo still shows its photo', /<img class="fill" src="a.jpg"/.test(has));
}
ok('the plain tile has its style', /\.ph-plain\{/.test(html) && /\.ph-plain::after\{display:none\}/.test(html));
if (fails) { console.log(fails + ' failed'); process.exit(1); } console.log('Plain placeholder checks passed.');
