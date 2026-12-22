const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:800}})).newPage();
for(const u of ['/','/shipping/','/help/','/faq/','/privacy/','/terms/','/refunds/','/story/','/gifting/','/shop/','/journal/','/candles/iced-latte/']){
 await p.goto('https://budandthings.com'+u,{waitUntil:'load',timeout:45000}).catch(()=>{});await p.waitForTimeout(3000);
 fs.writeFileSync('t'+u.replace(/\//g,'_')+'.txt',await p.evaluate(()=>document.body.innerText));}
await b.close()})();
