// Countdown stages and the "Only N left" tag. Source-level: the countdown is numbers only, has a gold last-day and a dark last-hours stage,
// only runs while the festive look is on; the card tag shows only for real stock of 1 to 3 and never over Sold out.
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const dir = path.join(__dirname, '..', 'prototype');
const fj = fs.readFileSync(path.join(dir, 'festive.js'), 'utf8'), fc = fs.readFileSync(path.join(dir, 'festive.css'), 'utf8'), ix = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
let fails = 0; const ok = (l, c) => { console.log(l, c ? 'ok' : 'FAIL'); if (!c) fails++; };
const fmt = fj.match(/function fmtLeft2\(ms\)\{[\s\S]*?\n/)[0]; const ctx = { reduce: false }; vm.createContext(ctx); vm.runInContext(fmt + ';this.f=fmtLeft2', ctx);
const H = 3600e3;
ok('days left: 04d : 05h : 12m : 08s', ctx.f(4 * 24 * H + 5 * H + 12 * 60e3 + 8e3) === '04d : 05h : 12m : 08s');
ok('under a day: hours, minutes, seconds', ctx.f(9 * H + 12 * 60e3 + 8e3) === '09h : 12m : 08s');
ok('last 3 hours: a plain clock', ctx.f(2 * H + 41 * 60e3 + 8e3) === '02:41:08');
ok('the stages are set from the time left (last 3 hours, last day)', /ms<10800000\?'last':ms<86400000\?'late'/.test(fj));
ok('the strap only runs while the festive look is on', /const on=!!fest&&strapOn/.test(fj) && /if\(!c\|\|!fest\)return/.test(fj));
ok('gold and dark strap styles exist', /#ft-strap\.ft-late/.test(fc) && /#ft-strap\.ft-last/.test(fc));
const low = ix.match(/const lowLeft = [^\n]*/)[0]; const c2 = { AUTO: () => ({ best: ['p-best'] }), stockOf: (s) => ({ a: 3, b: 4, c: 0, d: 1 })[s] ?? 0 }; vm.createContext(c2); vm.runInContext(low + ';this.l=lowLeft', c2);
const P = (o, ...s) => ({ ...o, variants: s.map((sku) => ({ sku })) });
ok('low stock on a limited piece shows Limited stock', c2.l(P({ tag: 'limited' }, 'a')) === true);
ok('low stock on a best seller (automatic) shows Limited stock', c2.l(P({ id: 'p-best' }, 'a')) === true);
ok('low stock on an ordinary piece shows nothing', c2.l(P({}, 'a')) === false);
ok('plenty of stock shows nothing', c2.l(P({ tag: 'best' }, 'b')) === false);
ok('sold out shows nothing here (Sold out handles it)', c2.l(P({ tag: 'best' }, 'c')) === false);
ok('stock is added across sizes', c2.l(P({ tag: 'fast' }, 'd', 'c')) === true);
ok('the card says Limited stock, not a number', /<span class="badge hot">Limited stock<\/span>/.test(ix));
ok('Sold out wins over the tag on the card', /out \? '<span class="badge out">Sold out<\/span>' : lowLeft\(p\) \?/.test(ix));
process.exit(fails ? 1 : 0);
