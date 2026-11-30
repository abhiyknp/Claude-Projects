#!/usr/bin/env node
/* Builds the Reels / Shorts / Story videos from the team's clips with ffmpeg + brand overlays.
   Usage (from bud-and-things/social):
     node video/make.js --berry /path/berry_blast.mp4 --tealights /path/laptop_ribbon_video.mp4 [--coffee /path/coffee.mp4] [--out ready-video]
   All outputs are 1080x1920, 30 fps, H.264, SILENT: add a royalty-free track in Instagram when you post.
   Overlays are drawn with the brand fonts through Playwright. Texts are at the top of this file. */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const a = process.argv.slice(2); const arg = (k) => { const i = a.indexOf('--' + k); return i < 0 ? '' : a[i + 1]; };
const OUT = path.resolve(ROOT, arg('out') || 'ready-video'); fs.mkdirSync(OUT, { recursive: true });
const TMP = fs.mkdtempSync(path.join(require('os').tmpdir(), 'bt-video-'));
const brand = JSON.parse(fs.readFileSync(path.join(ROOT, 'brand.json'), 'utf8'));

const STATE = arg('state') === 'open' ? 'open' : 'soon';   // open = the shop is live
const TEXT = {
  berryName: 'Berry Blast', berrySub: 'Hand-poured candle',
  tlHook: STATE === 'open' ? 'Something small<br>*began here.*' : 'Something small<br>is *beginning to grow.*', tlSoon: STATE === 'open' ? 'Now open · *link in bio*' : 'Opening soon · *link in bio*', tlStory: STATE === 'open' ? 'Now open<br>*Tap the link* to shop' : 'Opening soon<br>*Tap the link* to join the list',
  endLine: 'Made by hand in Greater Noida', endCta: 'budandthings.com · Link in bio',
  ai: 'AI-generated visual · not product footage',
};
const CSS = `@font-face{font-family:'Playfair Display';src:url(../../prototype/assets/fonts/playfair.woff2);font-weight:400 900}
@font-face{font-family:'Playfair Display';src:url(../../prototype/assets/fonts/playfair-italic.woff2);font-weight:400 900;font-style:italic}
@font-face{font-family:'Montserrat';src:url(../../prototype/assets/fonts/montserrat.woff2);font-weight:100 900}
*{box-sizing:border-box;margin:0;padding:0}html,body{width:1080px;height:1920px;background:transparent;overflow:hidden}
body{position:relative;font-family:Montserrat,sans-serif;color:#F8F0E4}em{font-style:italic;color:#D6A34A}
.abs{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center}
.pill{position:absolute;left:100px;right:100px;padding:34px 40px;border-radius:28px;background:rgba(122,18,41,.9);border:2px solid #D6A34A;text-align:center;font:500 54px/1.2 'Playfair Display',serif}
.cap{font:700 26px/1 Montserrat;letter-spacing:.32em;text-transform:uppercase;color:#D6A34A}`;
const em = (s) => s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
const OV = {
  'bb-lower': `<div class="abs" style="top:1330px;gap:18px;text-shadow:0 2px 18px rgba(0,0,0,.8)"><div class="cap">${TEXT.berryName}</div><div style="font:italic 500 62px/1 'Playfair Display'">${TEXT.berrySub}</div></div>`,
  'tl-band': `<div style="position:absolute;left:0;right:0;top:1660px;height:260px;background:linear-gradient(180deg,rgba(69,10,19,0),#450A13 30%,#2A0610);"></div><div style="position:absolute;left:350px;top:1815px;width:380px;aspect-ratio:1400/320;background:url(../../prototype/assets/silk/logo-horizontal.webp) center/contain no-repeat"></div>`,
  'tl-hook': `<div class="pill" style="top:1130px">${em(TEXT.tlHook)}</div>`,
  'tl-soon': `<div class="pill" style="top:1130px;font-size:50px">${em(TEXT.tlSoon)}</div>`,
  'tl-story': `<div class="pill" style="top:1130px;font-size:48px">${em(TEXT.tlStory)}</div>`,
  'ai-label': `<div style="position:absolute;left:50px;top:300px;padding:16px 24px;background:rgba(21,2,6,.78);border:2px solid #F8F0E4;border-radius:10px;font:700 26px/1 Montserrat;letter-spacing:.1em;text-transform:uppercase">${TEXT.ai}</div>`,
};
const END = `<div style="position:absolute;inset:0;background:linear-gradient(rgba(21,2,6,.2),rgba(21,2,6,.4)),url(../../prototype/assets/silk/velvet.webp) center/cover,#450A13;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:44px;text-align:center">
<div style="width:600px;aspect-ratio:1240/944;background:url(../../prototype/assets/silk/logo-stacked.webp) center/contain no-repeat"></div>
<div style="width:150px;height:3px;background:#D6A34A"></div><div style="font:italic 500 46px/1.3 'Playfair Display';color:#F3D79B">${TEXT.endLine}</div>
<div class="cap" style="color:#F8F0E4;letter-spacing:.2em;font-size:28px">${TEXT.endCta}</div><div class="cap" style="font-size:24px">${brand.handle}</div></div>`;

const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const enc = ['-an', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart'];
const png = (n) => path.join(TMP, n + '.png');
const fadeIn = (t0, t1) => `fade=t=in:st=${t0}:d=0.4:alpha=1,fade=t=out:st=${t1}:d=0.4:alpha=1`;

(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const shot = async (name, body, opaque) => {
    const f = path.join(ROOT, 'video', `.tmp-${name}.html`);
    fs.writeFileSync(f, `<!doctype html><meta charset=utf-8><style>${CSS}</style><body>${body}</body>`);
    await page.goto('file://' + f); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: png(name), omitBackground: !opaque }); fs.unlinkSync(f);
  };
  for (const [k, v] of Object.entries(OV)) await shot(k, v);
  await shot('end', END, true); await b.close();

  const input = (img, secs) => ['-loop', '1', '-framerate', '30', '-t', String(secs), '-i', png(img)];
  const end = ['-loop', '1', '-framerate', '30', '-t', '1.6', '-i', png('end')];
  const base = (scale) => `fps=30,scale=1080:1920:flags=lanczos${scale || ''},setsar=1,format=yuv420p`;

  if (arg('berry')) { // 5.9 s of the push-in + end card
    const D = 5.9;
    ff(['-ss', '2.9', '-t', String(D), '-i', arg('berry'), ...input('bb-lower', D), ...end, '-filter_complex',
      `[0:v]${base()}[v0];[1:v]format=rgba,${fadeIn(0.7, 5.2)}[o];[v0][o]overlay=shortest=1[v1];[2:v]fps=30,format=yuv420p,fade=t=in:st=0:d=0.4[v2];[v1][v2]concat=n=2:v=1:a=0[v]`,
      '-map', '[v]', ...enc, path.join(OUT, 'reel-berry-blast-moonlight.mp4')]);
  }
  if (arg('tealights')) {
    const D = 9.2;
    // reel: ribbon reveal, hook text, then "opening soon", then end card
    ff(['-i', arg('tealights'), ...input('tl-band', D), ...input('tl-hook', D), ...input('tl-soon', D), ...end, '-filter_complex',
      `[0:v]${base()}[v0];[1:v]format=rgba[b];[2:v]format=rgba,${fadeIn(0.3, 4.3)}[h];[3:v]format=rgba,${fadeIn(4.6, 8.8)}[s];[v0][b]overlay=shortest=1[x1];[x1][h]overlay=shortest=1[x2];[x2][s]overlay=shortest=1[v1];[4:v]fps=30,format=yuv420p,fade=t=in:st=0:d=0.4[v2];[v1][v2]concat=n=2:v=1:a=0[v]`,
      '-map', '[v]', ...enc, path.join(OUT, 'reel-tealights-ribbon.mp4')]);
    // story: same footage, one "join the list" line, no end card (leave room for the link sticker)
    ff(['-i', arg('tealights'), ...input('tl-band', D), ...input('tl-story', D), '-filter_complex',
      `[0:v]${base()}[v0];[1:v]format=rgba[b];[2:v]format=rgba,${fadeIn(0.5, 8.6)}[h];[v0][b]overlay=shortest=1[x1];[x1][h]overlay=shortest=1[v]`,
      '-map', '[v]', ...enc, path.join(OUT, 'story-tealights-join-list.mp4')]);
    // clean b-roll: band only, no text
    ff(['-i', arg('tealights'), ...input('tl-band', D), '-filter_complex', `[0:v]${base()}[v0];[1:v]format=rgba[b];[v0][b]overlay=shortest=1[v]`,
      '-map', '[v]', ...enc, path.join(OUT, 'broll-tealights-ribbon.mp4')]);
  }
  if (arg('coffee')) { // HOLD: labelled AI visual, kept apart
    ff(['-i', arg('coffee'), ...input('ai-label', 10.1), '-filter_complex', `[0:v]${base()}[v0];[1:v]format=rgba[l];[v0][l]overlay=shortest=1[v]`,
      '-map', '[v]', ...enc, path.join(OUT, 'HOLD-ai-coffee-candle-labelled.mp4')]);
  }
  console.log('Done ->', OUT);
})().catch((e) => { console.error(e.message); process.exit(1); });
