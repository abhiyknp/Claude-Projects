const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();
const out={};
for(const [w,h] of [[360,740],[1280,800]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});
 const p=await ctx.newPage();
 const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,140))});p.on('pageerror',e=>errs.push('PE '+e.message.slice(0,140)));
 const fails=new Set();p.on('requestfailed',r=>fails.add(new URL(r.url()).host));
 for(const u of ['/','/shop/','/shipping/','/gifting/','/story/','/help/','/faq/','/privacy/','/terms/','/candles/iced-latte/']){
  errs.length=0;
  await p.goto('https://budandthings.com'+u,{waitUntil:'load',timeout:45000}).catch(e=>errs.push('GOTO '+e.message.slice(0,80)));
  await p.waitForTimeout(3500);
  const d=await p.evaluate(()=>({h1:document.querySelectorAll('h1').length,title:document.title,hscroll:document.documentElement.scrollWidth>innerWidth,text:document.body.innerText.length,url:location.href}));
  out[w+u]={...d,errs:[...errs]};
  if(u==='/'||u==='/shipping/') await p.screenshot({path:`live${w}${u.replace(/\//g,'_')}.png`});
 }
 out[w+'failedHosts']=[...fails];
 await ctx.close();
}
console.log(JSON.stringify(out,null,1));
await b.close();})();
