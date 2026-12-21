// Search description length rule in build-real-links.js: 70 to 160 characters, owner text untouched. No browser needed.
const fs = require('fs'); const src = fs.readFileSync(__dirname + '/build-real-links.js', 'utf8');
const m = src.match(/const DESC_TAIL[^\n]*\nconst fitDesc[^\n]*/); if (!m) { console.error('fitDesc not found'); process.exit(1); }
const fitDesc = new Function(m[0] + '; return fitDesc;')();
let bad = 0; const ok = (n, c) => { console.log(n, c ? 'ok' : 'FAIL'); if (!c) bad++; };
const short = fitDesc('Hand-poured scented candles in glass.'); ok('short text gets the shop sentence, within 70-160', short.length >= 70 && short.length <= 160 && /Ashi\.$/.test(short));
const long = fitDesc('A hand-poured urli candle made with the names you choose, lemongrass scent, 7 inches across. Tick Send it as a gift at checkout and write the names in the card note. Notes: Lemon grass. Hand-poured candle in an urli.');
ok('long text is cut at a word to 160 or less', long.length <= 160 && long.endsWith('…') && !/\s…$/.test(long));
const mid = 'x'.repeat(30) + ' ' + 'y'.repeat(60); ok('text already 70-160 is unchanged', fitDesc(mid) === mid);
ok('empty stays empty', fitDesc('') === '');
if (bad) process.exit(1); console.log('Meta description checks passed.');
