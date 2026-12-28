const {chromium}=require('playwright');const fs=require('fs');
const axeSrc=fs.readFileSync(__dirname+'/axe/node_modules/axe-core/axe.min.js','utf8');
const base='http://localhost:8765/page.html';
const pages=['','#shop','#gifting','#story','#help','#shipping','#privacy','#journal'];
const widths=[320,375,390,430,768,1024,1280,1440,1920];
(async()=>{const b=await chromium.launch();const res=[];const axeAgg={};
for(const w of widths){const p=await (await b.newContext({viewport:{width:w,height:900}})).newPage();
 const errs=new Set();p.on('pageerror',e=>errs.add('PE '+e.message.slice(0,80)));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.add(m.text().slice(0,80))});
 for(const h of pages){await p.goto(base+h).catch(()=>{});await p.waitForTimeout(1200);
  const d=await p.evaluate(()=>{const W=innerWidth;const over=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>W+1&&getComputedStyle(e).position!=='fixed'&&!e.closest('[aria-hidden=true],.festive,#festive')}).slice(0,3).map(e=>e.tagName+'.'+(e.className||'').toString().slice(0,25));
   return {hs:document.documentElement.scrollWidth>W+1,over,h1:document.querySelectorAll('h1').length}});
  res.push({w,h,...d});
  if(w===390||w===1280){await p.evaluate(axeSrc.replace(/\n\/\/# source.*$/,''));const a=await p.evaluate(()=>axe.run({runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>({id:v.id,imp:v.impact,n:v.nodes.length,ex:(v.nodes[0].html||'').slice(0,90)}))));
   for(const v of a){const k=v.id+'|'+v.imp;axeAgg[k]=axeAgg[k]||{n:0,pages:new Set(),ex:v.ex};axeAgg[k].n+=v.n;axeAgg[k].pages.add(h||'home');}}
 }
 if(errs.size)res.push({w,errors:[...errs]});}
const bad=res.filter(r=>r.hs||(r.over&&r.over.length)||r.errors||r.h1>1||r.h1===0);
console.log('checks',res.length,'issues',bad.length);bad.slice(0,25).forEach(r=>console.log(JSON.stringify(r)));
console.log('AXE');for(const [k,v] of Object.entries(axeAgg))console.log(k,v.n,[...v.pages].join(','),v.ex);
fs.writeFileSync('matrix.json',JSON.stringify({res,axe:Object.fromEntries(Object.entries(axeAgg).map(([k,v])=>[k,{n:v.n,pages:[...v.pages],ex:v.ex}]))},null,1));
await b.close()})();
