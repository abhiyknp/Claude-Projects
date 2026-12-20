const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const w of [360,1280]){
const p=await (await b.newContext({viewport:{width:w,height:800}})).newPage();
for(const u of ['/','/shop/','/gifting/']){
 await p.goto('https://budandthings.com'+u,{waitUntil:'load',timeout:45000}).catch(()=>{});await p.waitForTimeout(3000);
 const r=await p.evaluate(()=>{
  const parse=s=>{const m=s.match(/[\d.]+/g).map(Number);return {r:m[0],g:m[1],b:m[2],a:m[3]===undefined?1:m[3]}};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
  const bgOf=el=>{let layers=[];for(let e=el;e;e=e.parentElement){const cs=getComputedStyle(e);if(cs.backgroundImage!=='none'&&!cs.backgroundImage.startsWith('linear-gradient(rgba(0, 0, 0, 0)')){layers.push('IMG');break}const c=parse(cs.backgroundColor);if(c.a>0){layers.push(c);if(c.a>=1)break}}
   if(layers.includes('IMG'))return null;let base={r:255,g:255,b:255};for(const c of layers.reverse()){base={r:c.r*c.a+base.r*(1-c.a),g:c.g*c.a+base.g*(1-c.a),b:c.b*c.a+base.b*(1-c.a)}}return base};
  const out=[];
  document.querySelectorAll('button,a,.chip,[role=button],input,summary').forEach(el=>{const r=el.getBoundingClientRect();if(r.width<4||r.height<4)return;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||cs.opacity==='0')return;if(!(el.innerText||el.placeholder||'').trim())return;
   const fg=parse(cs.color);const bg=bgOf(el);if(!bg)return;const l1=lum(fg),l2=lum(bg);const cr=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
   if(cr<4.5)out.push({t:(el.innerText||el.placeholder).trim().slice(0,30),cr:+cr.toFixed(2),fg:cs.color,y:Math.round(r.top+scrollY),fs:cs.fontSize});});
  return out;});
 console.log(w,u,r.length,JSON.stringify(r.slice(0,12)));
}}
await b.close()})();
