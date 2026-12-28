const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:800}})).newPage();
const go=async(u)=>{await p.goto('https://budandthings.com'+u,{waitUntil:'load',timeout:45000}).catch(()=>{});await p.waitForTimeout(3000)};
await go('/#occ-christmas');console.log(p.url(), await p.title());await p.screenshot({path:'occ.png'});
await go('/');await p.click('[aria-label*="earch" i]').catch(e=>console.log('nosearch'));await p.waitForTimeout(1500);await p.screenshot({path:'search.png'});
await go('/gifting/');await p.screenshot({path:'gifting.png',fullPage:false});
await go('/candles/iced-latte/');await p.screenshot({path:'pdp.png'});
console.log(await p.evaluate(()=>[...document.querySelectorAll('h1')].map(h=>h.innerText)));
await b.close()})();
