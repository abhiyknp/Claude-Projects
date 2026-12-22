const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
for(const h of ['','#shop']){await p.goto('http://localhost:8765/page.html'+h);await p.waitForTimeout(1500);
 await p.evaluate(()=>document.activeElement&&document.activeElement.blur());
 let none=0,n=0,list=[];const seen=new Set();
 for(let i=0;i<40;i++){await p.keyboard.press('Tab');const r=await p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const cs=getComputedStyle(e);const vis=(cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>0)||(cs.boxShadow&&cs.boxShadow!=='none');return {t:(e.innerText||e.getAttribute('aria-label')||e.tagName).trim().slice(0,24),vis,tag:e.tagName}});
  if(!r)continue;n++;if(!r.vis){none++;if(list.length<6)list.push(r.t+'<'+r.tag+'>')}}
 console.log(h||'home','tabs',n,'no visible focus style',none,list.join(' | '));}
await b.close()})();
