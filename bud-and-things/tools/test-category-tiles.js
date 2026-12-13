// Category tiles on the home page: a category whose pieces have only a plain product photo (no lifestyle photo) still shows that photo, never a blank tile (the Urli tile was blank on phones).
// Needs a preview server (tools/preview.sh); it starts its own stand-in database, so stop any other copy first.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || require('child_process').execSync('npm root -g').toString().trim() + '/playwright');const {spawn}=require('child_process');const fs=require('fs');const path=require('path');
const DB='http://localhost:54321';const url=process.env.BT_URL||'http://localhost:8765/page.html';
(async()=>{const mock=spawn('node',[path.join(__dirname,'mock-supabase.js')],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1500));
try{const tok=(await (await fetch(DB+'/auth/v1/token?grant_type=password',{method:'POST',headers:{'Content-Type':'application/json',apikey:'anon'},body:JSON.stringify({email:'hello@budandthings.com',password:'demo'})})).json()).access_token;
const post=(t,rows)=>fetch(DB+'/rest/v1/'+t,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok,apikey:'anon',Prefer:'resolution=merge-duplicates'},body:JSON.stringify(rows)});
const html=fs.readFileSync(path.join(__dirname,'..','prototype','index.html'),'utf8');
const pieces=html.split('\n').filter(l=>/^\s*\{"id": "bnt-prd-/.test(l)).map(l=>JSON.parse(l.trim().replace(/,$/,'')));
const u={id:'bnt-prd-ul-001',name:'Urli Test',cat:'candles',type:'Urli Candle',line:'Urli',desc:'x',notes:[],variants:[{sku:'BNT-PRD-UL-001',label:'One',price:99,stock:5}],material:'x',size:'x',weight:50,care:[]};
await post('products',pieces.concat([u]).map((x,i)=>{const d={...x};delete d.id;return{id:x.id,data:d,sort:i*10,live:true}}));
await post('stock',pieces.concat([u]).flatMap(x=>(x.variants||[]).map(v=>({sku:v.sku,qty:50}))));
await post('settings',[{key:'comingSoon',value:false}]);
await post('media',[{id:'u1',product_id:'bnt-prd-ul-001',kind:'photo',role:'packshot',path:'https://res.cloudinary.com/demo/image/upload/v1/urli-test.jpg',alt:'Urli test',published:true,sort:0}]);
const JPG=fs.readFileSync(path.join(__dirname,'..','catalogue','img','bnt-prd-cg-001.jpg'));
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await c.addInitScript(()=>{try{localStorage.setItem('bt-welcome-seen','1')}catch(e){}});
await c.route('**/config.js',r=>r.fulfill({contentType:'text/javascript',body:"window.BT_CONFIG={supabase:{url:'"+DB+"',anonKey:'anon'}};"}));
await c.route('https://res.cloudinary.com/**',r=>r.fulfill({contentType:'image/jpeg',body:JPG}));
const p=await c.newPage();await p.goto(url+'#home');await p.waitForTimeout(4000);
const tiles=await p.evaluate(()=>[...document.querySelectorAll('.cat-tile')].map(a=>({name:a.querySelector('.cat-label strong').textContent,photo:!!a.querySelector('img')})));
await b.close();const bad=tiles.filter(t=>!t.photo);console.log(tiles.map(t=>t.name+': '+(t.photo?'photo':'NO PHOTO')).join(' | '));console.log(bad.length?'FAIL: tiles with no photo: '+bad.map(t=>t.name).join(', '):'Category tile checks passed.');process.exitCode=bad.length||tiles.length<5?1:0;}finally{mock.kill()}})().catch((e)=>{console.error(e);process.exit(1)});
