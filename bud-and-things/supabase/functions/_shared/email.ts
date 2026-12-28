// The shop's emails, one look: a dark header with the gold logo, a band of pieces, an ivory letter with a gold divider, a signed close,
// and a dark footer with the tagline, links and contact. Plain tables and inline styles so it reads the same in Gmail, Apple Mail and Outlook.
// Used by the notify function and by tools/build-email-templates.js (the sign-in code and account emails pasted into Supabase).
export type EmailOpts = {
  site: string;                       // https://budandthings.com (images and links); empty = words only
  preheader?: string;                 // the grey line shown next to the subject in the inbox
  eyebrow?: string;                   // small gold line above the title
  title: string;                      // the headline
  lines?: string[];                   // paragraphs (plain text)
  code?: { label: string; value: string; note?: string }; // the sign-in code box
  items?: { name: string; qty?: number; price?: string; img?: string }[]; // pieces in an order
  facts?: [string, string][];         // label and value rows (an enquiry, an order total)
  extraHtml?: string;                 // ready-made HTML block (the invoice table); the caller escapes it
  button?: [string, string];          // label and link
  hero?: boolean;                     // the band of pieces under the header
  sign?: boolean;                     // end with Ashi's signature
  tail?: string;                      // small print above the footer links
  instagram?: string; email?: string; address?: string;
};
const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const GOLD = '#D6A34A', INK = '#150206', MAROON = '#8F1834', CREAM = '#F8F0E4', TEXT = '#3D281E';
export function luxuryEmail(o: EmailOpts): string {
  const site = (o.site || '').replace(/\/$/, ''); const img = (f: string) => `${site}/assets/${f}`;
  const serif = "Georgia,'Times New Roman',serif", sans = "'Helvetica Neue',Helvetica,Arial,sans-serif";
  const logo = site ? `<img src="${img('email-logo.png')}" alt="BUD &amp; THINGS by Ashi" width="250" style="display:block;margin:0 auto;width:250px;max-width:80%;height:auto;border:0">` : `<div style="font:600 22px ${serif};letter-spacing:.2em;color:${GOLD};text-align:center">BUD &amp; THINGS</div>`;
  const divider = `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr><td style="width:70px;border-top:1px solid ${GOLD};font-size:0;line-height:0">&nbsp;</td><td style="padding:0 12px">${site ? `<img src="${img('email-leaf.png')}" alt="" width="26" style="display:block;width:26px;height:auto;border:0">` : `<span style="color:${GOLD}">&#9670;</span>`}</td><td style="width:70px;border-top:1px solid ${GOLD};font-size:0;line-height:0">&nbsp;</td></tr></table>`;
  const paras = (o.lines || []).filter(Boolean).map((l) => `<p style="margin:0 0 16px;font:400 16px/1.75 ${serif};color:${TEXT}">${esc(l)}</p>`).join('');
  const code = o.code ? `<table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="margin:26px 0"><tr><td align="center" bgcolor="${INK}" style="background:${INK};border:1px solid ${GOLD};padding:26px 12px">
      <div style="font:600 11px ${sans};letter-spacing:.32em;color:${GOLD};text-transform:uppercase">${esc(o.code.label)}</div>
      <div style="font:400 38px/1.2 ${serif};letter-spacing:.28em;color:#F3D79B;margin:12px 0 4px;padding-left:.28em">${esc(o.code.value)}</div>
      ${o.code.note ? `<div style="font:italic 400 13px ${serif};color:#cdb98f">${esc(o.code.note)}</div>` : ''}</td></tr></table>` : '';
  const items = (o.items && o.items.length) ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;border-top:1px solid #e3d3b8">${o.items.map((i) => `<tr>${i.img && site ? `<td width="64" style="padding:12px 12px 12px 0;border-bottom:1px solid #e3d3b8"><img src="${esc(i.img.startsWith('http') ? i.img : site + '/' + i.img.replace(/^\//, ''))}" alt="" width="56" height="56" style="display:block;width:56px;height:56px;object-fit:cover;border:0"></td>` : ''}<td style="padding:12px 0;border-bottom:1px solid #e3d3b8;font:400 15px/1.4 ${serif};color:${TEXT}">${esc(i.name)}${i.qty && i.qty > 1 ? ` <span style="color:#8a7766">× ${i.qty}</span>` : ''}</td><td align="right" style="padding:12px 0;border-bottom:1px solid #e3d3b8;font:400 15px ${serif};color:${TEXT};white-space:nowrap">${esc(i.price || '')}</td></tr>`).join('')}</table>` : '';
  const facts = (o.facts && o.facts.length) ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 20px">${o.facts.map(([k, v]) => `<tr><td style="padding:7px 0;border-bottom:1px solid #e3d3b8;font:600 11px ${sans};letter-spacing:.16em;color:${MAROON};text-transform:uppercase;width:38%;vertical-align:top">${esc(k)}</td><td style="padding:7px 0;border-bottom:1px solid #e3d3b8;font:400 15px/1.5 ${serif};color:${TEXT}">${esc(v)}</td></tr>`).join('')}</table>` : '';
  const btn = o.button ? `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:26px auto 8px"><tr><td align="center" bgcolor="${MAROON}" style="background:${MAROON};border:1px solid ${GOLD}"><a href="${esc(o.button[1])}" style="display:inline-block;padding:15px 34px;font:600 13px ${sans};letter-spacing:.2em;color:${CREAM};text-decoration:none;text-transform:uppercase">${esc(o.button[0])}</a></td></tr></table>` : '';
  const sign = o.sign ? `<p style="margin:26px 0 0;font:italic 400 15px ${serif};color:${TEXT}">With thought and feeling,</p>${site ? `<img src="${img('email-sign.png')}" alt="Ashi" width="150" style="display:block;width:150px;height:auto;border:0;margin-top:2px">` : `<p style="margin:4px 0 0;font:italic 22px ${serif};color:${MAROON}">Ashi</p>`}` : '';
  const hero = (o.hero && site) ? `<tr><td style="padding:0;background:${INK}"><img src="${img('email-hero.jpg')}" alt="" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>` : '';
  const links = site ? ['Shop|#shop', 'Gifting|#gifting', 'Our Story|#story', 'Help|#help'].map((x) => { const [t, h] = x.split('|'); return `<a href="${site}/${h}" style="color:#F3D79B;text-decoration:none">${t}</a>`; }).join(' &nbsp;&middot;&nbsp; ') : '';
  const contact = [o.instagram ? `<a href="https://instagram.com/${esc(String(o.instagram).replace(/^@/, ''))}" style="color:#F3D79B;text-decoration:none">Instagram</a>` : '', o.email ? `<a href="mailto:${esc(o.email)}" style="color:#F3D79B;text-decoration:none">${esc(o.email)}</a>` : ''].filter(Boolean).join(' &nbsp;&middot;&nbsp; ');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(o.title)}</title></head>
<body style="margin:0;padding:0;background:#0b0103"><div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#0b0103">${esc(o.preheader || '')}&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0b0103" style="background:#0b0103"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
<tr><td align="center" bgcolor="${INK}" style="background:${INK};padding:34px 20px 22px;border-top:3px solid ${GOLD}">${logo}<div style="margin-top:14px;font:500 10px ${sans};letter-spacing:.34em;color:${GOLD};text-transform:uppercase">Handmade candles &amp; Jesmonite</div></td></tr>
${hero}
<tr><td bgcolor="${CREAM}" style="background:${CREAM};padding:44px 40px 40px">
${o.eyebrow ? `<div style="text-align:center;font:600 11px ${sans};letter-spacing:.32em;color:${MAROON};text-transform:uppercase;margin-bottom:12px">${esc(o.eyebrow)}</div>` : ''}
<h1 style="margin:0 0 18px;text-align:center;font:400 31px/1.2 ${serif};color:${INK}">${esc(o.title)}</h1>${divider}
<div style="height:22px;line-height:22px">&nbsp;</div>${paras}${code}${items}${facts}${o.extraHtml ? `<div style="margin:8px 0 18px">${o.extraHtml}</div>` : ''}${btn}${sign}</td></tr>
<tr><td align="center" bgcolor="${INK}" style="background:${INK};padding:34px 24px 30px;border-bottom:3px solid ${GOLD}">
${site ? `<img src="${img('email-leaf.png')}" alt="" width="34" style="display:block;margin:0 auto 12px;width:34px;height:auto;border:0">` : ''}
<div style="font:italic 400 17px ${serif};color:${GOLD}">Made with thought. Given with feeling.</div>
${links ? `<div style="margin-top:18px;font:600 11px ${sans};letter-spacing:.18em;text-transform:uppercase">${links}</div>` : ''}
${contact ? `<div style="margin-top:14px;font:400 13px ${sans}">${contact}</div>` : ''}
${o.address ? `<div style="margin-top:14px;font:400 12px/1.6 ${sans};color:#9d8a78">${esc(o.address)}</div>` : ''}
${o.tail ? `<div style="margin-top:14px;font:400 11px/1.6 ${sans};color:#8a7766">${esc(o.tail)}</div>` : ''}</td></tr>
</table></td></tr></table></body></html>`;
}
