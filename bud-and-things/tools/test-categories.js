// Category filters: every category page, shop chip and home chip lists the right pieces, the five categories add up to the whole shop, every piece sits in the right one (checked on its own page),
// and the menu links exist. Phone (touch) and desktop. Needs a preview server (tools/preview.sh).
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const U = process.env.BT_URL || 'http://localhost:8765/page.html';
const keys=['glass','moulded','tealight','urli','jesmonite'];
const rx={glass:/glass|murphy|jar/i,moulded:/moulded/i,tealight:/tealight/i,urli:/urli/i,jesmonite:/tray|dish|paint kit|jesmonite/i};
(async()=>{const b=await chromium.launch();let fails=0;const ok=(l,c,x)=>{console.log(c?'ok  ':'FAIL',l,c?'':(x||''));if(!c)fails++};
for(const [w,h,mob] of [[390,844,true],[1280,800,false]]){
 const c=await b.newContext({viewport:{width:w,height:h},hasTouch:mob,isMobile:mob});await c.addInitScript(()=>{try{localStorage.setItem('bt-welcome-seen','1')}catch(e){}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const click=(l)=>l[mob?'tap':'click']();
 await p.goto(U+'#shop');await p.waitForTimeout(2500);
 const all=await p.evaluate(()=>[...document.querySelectorAll('.grid .card > a.tile')].map(a=>a.getAttribute('href')));
 const per={};
 for(const k of keys){await p.goto(U+'#'+k);await p.waitForTimeout(1800);per[k]=await p.evaluate(()=>[...document.querySelectorAll('.grid .card > a.tile')].map(a=>a.getAttribute('href')));
  ok(w+' page #'+k+' has pieces ('+per[k].length+')',per[k].length>0);
  ok(w+' page #'+k+' title',await p.evaluate(()=>!!document.querySelector('h1')&&document.querySelector('h1').textContent.length>3));}
 const flat=keys.flatMap(k=>per[k]);
 ok(w+' categories add up to the whole shop ('+flat.length+' of '+all.length+')',flat.length===all.length&&new Set(flat).size===flat.length&&all.every(x=>flat.includes(x)));
 if(w===390){ // every piece is in the right category: check its type on its own page
  const bad=[];for(const k of keys)for(const href of per[k]){await p.goto(U+href);await p.waitForTimeout(900);const t=await p.evaluate(()=>(document.querySelector('.pdp-info .eyebrow')?.textContent||'')+' '+(document.querySelector('h1')?.textContent||''));if(!rx[k].test(t))bad.push(k+':'+t.slice(0,40));}
  ok('every piece sits in the right category (checked all '+flat.length+')',bad.length===0,bad.slice(0,6).join(' | '));}
 // shop page chips
 await p.goto(U+'#shop');await p.waitForTimeout(2000);
 for(const k of keys){const ch=p.locator(`.gh-chips [data-act][data-v="${k}"], a.chip[href="#${k}"]`).first();if(!(await ch.count())){ok(w+' shop chip '+k,false,'missing');continue}
  await ch.scrollIntoViewIfNeeded();await click(ch);await p.waitForTimeout(1200);const n=await p.evaluate(()=>document.querySelectorAll('.grid .card').length);ok(w+' shop chip '+k+' -> '+n,n===per[k].length,'expected '+per[k].length);await p.goto(U+'#shop');await p.waitForTimeout(1200);}
 // home chips
 await p.goto(U+'#home');await p.waitForTimeout(3000);
 for(const k of keys){const ch=p.locator(`section[aria-labelledby="gh-best"] [data-act="gh-cat"][data-v="${k}"]`);await ch.scrollIntoViewIfNeeded();const y0=await p.evaluate(()=>scrollY);await click(ch);await p.waitForTimeout(800);
  const r=await p.evaluate(()=>({n:document.querySelectorAll('section[aria-labelledby="gh-best"] .card').length,hrefs:[...document.querySelectorAll('section[aria-labelledby="gh-best"] .card > a.tile')].map(a=>a.getAttribute('href')),h2:document.querySelector('#gh-best')?.textContent,pressed:[...document.querySelectorAll('section[aria-labelledby="gh-best"] [aria-pressed="true"]')].map(e=>e.dataset.v),y:scrollY}));
  ok(w+' home chip '+k+' shows '+r.n+', all in the category, button pressed, no jump',r.n>0&&r.hrefs.every(x=>per[k].includes(x))&&r.pressed.join()===k&&Math.abs(r.y-y0)<5,JSON.stringify(r));}
 ok(w+' home: back to Best sellers works',await (async()=>{const ch=p.locator('section[aria-labelledby="gh-best"] [data-act="gh-cat"][data-v="all"]');await click(ch);await p.waitForTimeout(700);return (await p.evaluate(()=>document.querySelectorAll('section[aria-labelledby="gh-best"] .card').length))===4})());
 // menu links
 if(mob){await p.goto(U+'#home');await p.waitForTimeout(2500);await p.locator('#menu-btn, [data-act="menu"], button[aria-label*="enu"]').first().tap().catch(()=>{});await p.waitForTimeout(700);}
 else{await p.goto(U+'#home');await p.waitForTimeout(2500);}
 const links=await p.evaluate(()=>keys=>keys.map(k=>[k,[...document.querySelectorAll('a[href="#'+k+'"]')].map(a=>a.textContent.trim()).filter(Boolean)]),keys).catch(()=>null);
 const lk=await p.evaluate((ks)=>ks.map(k=>[k,[...document.querySelectorAll('a[href="#'+k+'"]')].map(a=>a.textContent.trim()).filter(Boolean).join('/')]),keys);
 for(const [k,t] of lk)ok(w+' a link to #'+k+' exists ('+t.slice(0,50)+')',t.length>0);
 ok(w+' no "Jesmonite Trays" label in menus',!(await p.evaluate(()=>/Jesmonite Trays/.test(document.body.innerText))));
 ok(w+' no page errors',errs.length===0,errs[0]);ok(w+' no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await c.close()}
console.log(fails?fails+' FAILED':'ALL FILTER CHECKS PASSED');await b.close();process.exit(fails?1:0)})();
