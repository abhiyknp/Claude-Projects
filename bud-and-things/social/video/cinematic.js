#!/usr/bin/env node
/* Cinematic cut (about 22 s, 1080x1920, silent): real 60 fps slow motion, text-free crop, grade, bloom, grain,
   dip-to-black transitions, titles and the brand end card.
   Usage: node video/cinematic.js --berry <berry.mp4> --tealights <ribbon.mp4> [--out ready-video] */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const a = process.argv.slice(2); const arg = (k) => { const i = a.indexOf('--' + k); return i < 0 ? '' : a[i + 1]; };
if (!arg('berry') || !arg('tealights')) { console.error('Need --berry and --tealights'); process.exit(1); }
const OUT = path.resolve(ROOT, arg('out') || 'ready-video'); fs.mkdirSync(OUT, { recursive: true });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'bt-cine-'));
const brand = JSON.parse(fs.readFileSync(path.join(ROOT, 'brand.json'), 'utf8'));
const STATE = arg('state') === 'soon' ? 'soon' : 'open';   // default: for posting after launch
const em = (s) => s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
const CSS = `@font-face{font-family:'Playfair Display';src:url(../../prototype/assets/fonts/playfair.woff2);font-weight:400 900}
@font-face{font-family:'Playfair Display';src:url(../../prototype/assets/fonts/playfair-italic.woff2);font-weight:400 900;font-style:italic}
@font-face{font-family:'Montserrat';src:url(../../prototype/assets/fonts/montserrat.woff2);font-weight:100 900}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;background:transparent;overflow:hidden}
body{position:relative;font-family:Montserrat,sans-serif;color:#F8F0E4}em{font-style:italic;color:#D6A34A}
.abs{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center;text-shadow:0 3px 28px rgba(0,0,0,.85)}
.cap{font:700 26px/1 Montserrat;letter-spacing:.34em;text-transform:uppercase;color:#D6A34A}`;
const OV = {
  t1: `<div class="abs" style="top:1300px;font:italic 500 88px/1.12 'Playfair Display'">Meet me in<br>the moonlight.</div>`,
  t2: `<div class="abs" style="top:1390px;gap:22px"><div class="cap">Hand-poured · Small batch</div><div style="font:italic 500 50px/1 'Playfair Display';color:#F3D79B">by Ashi, in Greater Noida</div></div>`,
  t3: `<div style="position:absolute;left:0;right:0;top:980px;height:640px;background:linear-gradient(180deg,rgba(21,2,6,0),rgba(21,2,6,.72) 45%,rgba(21,2,6,0))"></div><div class="abs" style="top:1150px;font:500 78px/1.1 'Playfair Display';white-space:nowrap"><div>Something small<br>${em(STATE === 'open' ? '*began here.*' : 'is *beginning to grow.*')}</div></div>`,
  t4: `<div class="abs cap" style="top:1480px;font-size:28px;color:#F8F0E4;letter-spacing:.28em">${STATE === 'open' ? 'Now open · Link in bio' : 'Opening soon · Link in bio'}</div>`,
  band: `<div style="position:absolute;left:0;right:0;top:1660px;height:260px;background:linear-gradient(180deg,rgba(69,10,19,0),#450A13 30%,#2A0610)"></div><div style="position:absolute;left:350px;top:1815px;width:380px;aspect-ratio:1400/320;background:url(../../prototype/assets/silk/logo-horizontal.webp) center/contain no-repeat"></div>`,
  end: `<div style="position:absolute;inset:0;background:linear-gradient(rgba(21,2,6,.2),rgba(21,2,6,.4)),url(../../prototype/assets/silk/velvet.webp) center/cover,#450A13;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:44px;text-align:center"><div style="width:600px;aspect-ratio:1240/944;background:url(../../prototype/assets/silk/logo-stacked.webp) center/contain no-repeat"></div><div style="width:150px;height:3px;background:#D6A34A"></div><div style="font:italic 500 46px/1.3 'Playfair Display';color:#F3D79B">Made with thought. Given with feeling.</div><div class="cap" style="color:#F8F0E4;letter-spacing:.2em;font-size:28px">budandthings.com · Link in bio</div><div class="cap" style="font-size:24px">${brand.handle}</div></div>`,
};
const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const P = (n) => path.join(TMP, n);
const img = (n, s) => ['-loop', '1', '-framerate', '30', '-t', String(s), '-i', P(n + '.png')];
const fade = (i, o) => `format=rgba,fade=t=in:st=${i}:d=0.7:alpha=1,fade=t=out:st=${o}:d=0.7:alpha=1`;
// grade: warm contrast, highlight bloom, vignette, film grain
const grade = (sat, con) => `eq=contrast=${con}:saturation=${sat}:gamma=0.96,colorbalance=rs=.04:gm=-.01:bs=-.05:rh=.03:bh=-.03,split[g1][g2];[g2]curves=all='0/0 0.62/0 1/1',gblur=sigma=26[bl];[g1][bl]blend=all_mode=screen:all_opacity=0.5,vignette=PI/4.2,noise=alls=9:allf=t,format=yuv420p`;
const enc = ['-an', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', '30'];

(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [k, v] of Object.entries(OV)) {
    const f = path.join(ROOT, 'video', `.tmp-c-${k}.html`); fs.writeFileSync(f, `<!doctype html><meta charset=utf-8><style>${CSS}</style><body>${v}</body>`);
    await pg.goto('file://' + f); await pg.evaluate(() => document.fonts.ready); await pg.screenshot({ path: P(k + '.png'), omitBackground: k !== 'end' }); fs.unlinkSync(f);
  } await b.close();

  // 1) Berry Blast: crop below the burned-in caption, 0.6x slow motion from the 60 fps source, titles
  const D1 = 6.4 / 0.6;
  ff(['-ss', '1.8', '-t', '6.4', '-i', arg('berry'), ...img('t1', D1), ...img('t2', D1), '-filter_complex',
    `[0:v]crop=1122:1996:159:512,scale=1080:1920:flags=lanczos,setsar=1,setpts=(PTS-STARTPTS)/0.6,fps=30,${grade(1.12, 1.08)}[v];[1:v]${fade(1.2, 4.6)}[a];[2:v]${fade(5.6, 9.6)}[c];[v][a]overlay=shortest=1[x];[x][c]overlay=shortest=1,fade=t=in:st=0:d=0.8[o]`,
    '-map', '[o]', ...enc, P('s1.mp4')]);
  // 2) Ribbon reveal: slight slow motion, footer band over the burned-in text, title
  const D2 = 8.7 / 0.85;
  ff(['-ss', '0.3', '-t', '8.7', '-i', arg('tealights'), ...img('band', D2), ...img('t3', D2), ...img('t4', D2), '-filter_complex',
    `[0:v]fps=60,scale=1080:1920:flags=lanczos,setsar=1,setpts=(PTS-STARTPTS)/0.85,fps=30,${grade(1.18, 1.1)}[v];[1:v]format=rgba[b];[2:v]${fade(3.6, D2 - 1)}[h];[3:v]${fade(5.4, D2 - 0.8)}[s];[v][b]overlay=shortest=1[x];[x][h]overlay=shortest=1[y];[y][s]overlay=shortest=1[o]`,
    '-map', '[o]', ...enc, P('s2.mp4')]);
  // 3) End card
  ff([...img('end', 2.4), '-filter_complex', '[0:v]fps=30,format=yuv420p,fade=t=out:st=2.0:d=0.4[o]', '-map', '[o]', ...enc, P('s3.mp4')]);
  // 4) Join with dip-to-black
  const x = 0.5, o1 = D1 - x, o2 = D1 + D2 - x - x;
  ff(['-i', P('s1.mp4'), '-i', P('s2.mp4'), '-i', P('s3.mp4'), '-filter_complex',
    `[0:v][1:v]xfade=transition=fadeblack:duration=${x}:offset=${o1.toFixed(2)}[m];[m][2:v]xfade=transition=fadeblack:duration=${x}:offset=${o2.toFixed(2)}[v]`,
    '-map', '[v]', ...enc, '-crf', '22', '-maxrate', '9M', '-bufsize', '18M', '-movflags', '+faststart', path.join(OUT, 'cinematic-moonlight-and-ribbon.mp4')]);
  console.log('Done ->', path.join(OUT, 'cinematic-moonlight-and-ribbon.mp4'));
})().catch((e) => { console.error(e.message); process.exit(1); });
