const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('https://budandthings.com/candles/iced-latte/',{waitUntil:'load'}).catch(()=>{});await p.waitForTimeout(2500);
console.log(await p.title(), '|', await p.evaluate(()=>document.querySelector('link[rel=canonical]')?.href+' | '+document.querySelector('meta[name=description]')?.content.slice(0,120)+' | ld:'+document.querySelectorAll('script[type="application/ld+json"]').length));await b.close()})();
