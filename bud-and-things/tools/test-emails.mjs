// The luxury emails: every part is there (logo, footer, contact), text is escaped, nothing says undefined, they stay under Gmail's 102 KB clip,
// and the Supabase sign-in templates carry the code or the link exactly once. Run through test-emails.js (Node 22.6 or newer).
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { luxuryEmail } from '../supabase/functions/_shared/email.ts';
const dir = path.dirname(fileURLToPath(import.meta.url)); let n = 0; const ok = (l) => { n++; console.log('ok  ', l); };
const base = { site: 'https://budandthings.com', instagram: 'budandthings_official', email: 'hello@budandthings.com' };
const h = luxuryEmail({ ...base, hero: true, sign: true, eyebrow: 'Order BT-1', title: 'Thank you <b>Meera</b>', lines: ['Line one', 'Line two & more'], items: [{ name: 'Iced Latte', qty: 2, price: '₹658', img: 'assets/catalogue/bnt-prd-cg-001.jpg' }], facts: [['Total', '₹658']], button: ['See your order', 'https://budandthings.com/#order'], tail: 'Reply any time.' });
for (const [l, re] of [['the gold logo', /assets\/email-logo\.png/], ['the band of pieces', /assets\/email-hero\.jpg/], ['the signature', /assets\/email-sign\.png/], ['the footer tagline', /Made with thought\. Given with feeling\./], ['Instagram', /instagram\.com\/budandthings_official/], ['the official email', /mailto:hello@budandthings\.com/], ['the button', /See your order/], ['a piece with its photo', /bnt-prd-cg-001\.jpg/]]) { assert.match(h, re, l + ' is missing'); ok('the order email has ' + l); }
assert.ok(!/<b>Meera/.test(h) && /&lt;b&gt;Meera/.test(h)); ok('text is escaped');
assert.ok(!/undefined|\[object/.test(h)); ok('nothing says undefined');
assert.ok(h.length < 100000); ok('under the 102 KB Gmail clip (' + Math.round(h.length / 1024) + ' KB)');
const bare = luxuryEmail({ site: '', title: 'Plain', lines: ['x'] }); assert.ok(/BUD &amp; THINGS/.test(bare) && !/<img/.test(bare)); ok('without a site address it falls back to words, no broken images');
const dirT = path.join(dir, '..', 'supabase', 'email-templates');
for (const f of fs.readdirSync(dirT).filter((x) => x.endsWith('.html'))) { const t = fs.readFileSync(path.join(dirT, f), 'utf8'); const tok = (t.match(/\{\{ \.Token \}\}/g) || []).length, url = (t.match(/\{\{ \.ConfirmationURL \}\}/g) || []).length; assert.ok(tok + url >= 1 && tok <= 1 && url <= 1, f + ' needs the code or the link once'); assert.ok(t.length < 100000, f + ' too big'); assert.ok(/email-logo\.png/.test(t) && /Made with thought/.test(t), f + ' lacks the logo or footer'); ok('template ' + f + ' carries ' + (tok ? 'the code' : 'the link') + ' once and the brand look'); }
console.log('Email checks passed (' + n + ').');
