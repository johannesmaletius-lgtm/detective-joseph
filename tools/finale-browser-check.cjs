// Browser-Endprüfung für Wagen 23/24 (lokaler Testmodus, ohne Konto und Netzwerk zu Dritten).
// Ausführung im Projekt: node tools/finale-browser-check.cjs
// Optional: WAGON=23 (oder 24), CHROMIUM_EXECUTABLE=/pfad/zum/browser, FINALE_OUTPUT=/tmp/finale.
// Playwright wird wie bei ruckel-check.mjs benötigt. Dialoge werden im Test übersprungen.
// Hotspot-Aktionen gehen über die echten Story-Methoden; nur Laufweg/Wartezeit am Sichtfenster
// werden für reproduzierbare Tests verkürzt. Kein echter Gerätetest, keine Live-Änderungen.
const { chromium }=require('playwright');
const fs=require('fs');const path=require('path');const http=require('http');const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.FINALE_OUTPUT||'/tmp/finale-browser-check');fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wasm':'application/wasm','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');let p=decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';if(p.startsWith('/ausgang/'))p='/midnight-express'+p;const f=path.join(root,p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);res.end('Missing');return;}res.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);});
let browser;
async function wait(page,fun,arg,timeout=40000){await page.waitForFunction(fun,arg,{timeout})}
async function gamePage(n){
 const ctx=await browser.newContext({viewport:{width:1280,height:720}});const page=await ctx.newPage();let errors=[],missing=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',n,e.message)});page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))missing.push(r.url().replace(origin,''))})
 await ctx.route(u=>!u.href.startsWith(origin),r=>r.abort());
 await page.goto(origin+'/?test&mute&tuer='+n+'&skipintro');
 await page.waitForSelector('input',{timeout:20000});await page.fill('input >> nth=0','pruefung');await page.fill('input >> nth=1','pruefung1');await page.click('text=Einloggen');await page.click('.login-offline',{timeout:15000});
 await wait(page,()=>window.game?.scene&&window.game.story);
 await page.evaluate(()=>{window.__errors=[];const g=window.game;g.frameMonitor.enabled=false;g.story.approach=async()=>true;window.__skip=setInterval(()=>g.speech.skip(),110);window.__action=null;});
 await wait(page,()=>!window.game.story.isBusy&&window.game.overlay.fade<.1);
 return {page,ctx,errors,missing};
}
async function act(page,id,item=null,kind='use'){
 await page.evaluate(({id,item,kind})=>{const g=window.game;const s=g.story;const spot=g.scene.hotspots.find(x=>x.id===id);if(!spot&&kind!=='lookItem')throw Error('Missing hotspot '+id);window.__action='running';const p=kind==='lookItem'?s.lookItem(item):item?s.useItem(item,spot):s.use(spot);Promise.resolve(p).then(()=>window.__action='done',e=>{window.__action='error:'+e.message;window.__errors.push(e.stack)});},{id,item,kind});
}
async function done(page,timeout=40000){await wait(page,()=>window.__action!=='running',null,timeout);assert.equal(await page.evaluate(()=>window.__action),'done');}
async function openView(page){await wait(page,()=>window.game.view?.isOpen===true);}
async function clickSpot(page,id,{time=null,whileRunning=false}={}){
 await page.evaluate(({id,time,whileRunning})=>{const v=window.game.view;if(!v)throw Error('No view for '+id);const s=v.spots.find(x=>String(x.id)===String(id));if(!s)throw Error('No view spot '+id+' / '+v.spots.map(x=>x.id));if(time!==null)v.state.t=time;const point=s.r!==undefined?{x:s.cx,y:s.cy}:{x:s.x+s.w/2,y:s.y+s.h/2};if(whileRunning) v.options.onClick(s,v);else v.pointerDown(point);},{id,time,whileRunning});
}
async function flags(page){return page.evaluate(()=>({...window.game.story.flags}));}
async function snapshot(page,name){await page.waitForTimeout(300);await page.screenshot({path:path.join(out,name+'.png')});}
async function card(page,kind){await wait(page,k=>window.game.overlay.card?.kind===k,kind);}
async function closeCard(page){await page.evaluate(()=>{const o=window.game.overlay;o.card.age=5;o.handleClick(o.card.options?o.buttons()[0]:{x:640,y:360});});}
async function check23(){
 const {page,ctx,errors,missing}=await gamePage(23);
 try{
  console.log('23 started');
  await act(page,'archLeft');await done(page);assert.equal((await flags(page)).junction,0);
  await act(page,null,'headphones','lookItem');await done(page);assert.equal((await flags(page)).headphonesOn,true);
  await act(page,'archLeft');await done(page);assert.equal((await flags(page)).junction,0);
  const routes=[1,5,2],pulses=[2,3,3],ways=['archLeft','ahead','archRight','ahead','archLeft','archRight'];
  for(let n=0;n<6;n++){
   if(n%2===0){await act(page,'chalk');await openView(page);await wait(page,num=>window.game.view?.state?.pulses>=num,pulses[n/2]);await snapshot(page,'23-plan-'+n);
    if(n===0){let has=await page.evaluate(()=>window.game.view.spots.some(x=>x.id===0));if(has){await clickSpot(page,0);await page.waitForTimeout(800);assert.equal((await flags(page)).route?.length||0,0)}}
    await clickSpot(page,routes[n/2]);await done(page);assert.equal((await flags(page)).route.length,n/2+1);
   }
   if(n===3){await act(page,'ahead');await done(page);assert.equal((await flags(page)).junction,3);await act(page,'chalk','flashlight');await done(page);}
   if(n===1){await act(page,'archRight');await done(page);assert.equal((await flags(page)).junction,1)}
   await act(page,ways[n]);await done(page);assert.equal((await flags(page)).junction,n+1);
  }
  await act(page,'gearGap','gear');await openView(page);await snapshot(page,'23-exit');
  await card(page,'paper');await snapshot(page,'23-letter');await closeCard(page);
  await card(page,'end');await snapshot(page,'23-end');await closeCard(page);await wait(page,()=>window.game.inCalendar);
  assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>window.__errors),[]);assert.deepEqual(missing,[]);console.log('PASS 23: blocked paths, map selection, flashlight, wrong turn, gear, letter, end, calendar. Missing',missing.length);
 }finally{await ctx.close();}
}
async function check24(){
 const {page,ctx,errors,missing}=await gamePage(24);
 try{
  console.log('24 started');
  await act(page,'speaker');await done(page);assert.ok(!(await flags(page)).announced);
  await act(page,'coat');await done(page);assert.equal((await flags(page)).capOn,true);
  await act(page,'speaker');await openView(page);
  await clickSpot(page,'w1');await clickSpot(page,'speak');await page.waitForTimeout(900);assert.ok(!(await flags(page)).announced);
  await clickSpot(page,'w1');
  for(const n of [4,5,7,12,15,21])await clickSpot(page,'w'+n);
  await snapshot(page,'24-panel');
  await clickSpot(page,'speak');await done(page,75000);assert.equal((await flags(page)).announced,true);
  await act(page,'punch');await done(page);await act(page,'redLever','punch');await done(page);assert.equal((await flags(page)).sealCut,true);
  await act(page,'window');await openView(page);
  let id=await page.evaluate(()=>window.game.view.spots[0].id);await clickSpot(page,id);
  const every=await page.evaluate(async()=> (await import('/src/story/art/wagon24.js')).STONE_EVERY);
  await snapshot(page,'24-probe');
  await clickSpot(page,id,{time:3.05*every});await page.waitForTimeout(300);assert.equal((await flags(page)).rehearsed||false,false);
  // After failed rehearsal, restart and click exactly inside the valid window.
  await clickSpot(page,id);await clickSpot(page,id,{time:3.5*every});await done(page);assert.equal((await flags(page)).rehearsed,true);
  // Wrong live attempt, then proper retry.
  await act(page,'window');await openView(page);await clickSpot(page,id,{time:17.05*every});await done(page);
  await act(page,'window');await openView(page);await snapshot(page,'24-live');await clickSpot(page,id,{time:17.50*every});await page.waitForTimeout(500);await snapshot(page,'24-cab');
  // If the 3D scene starts, verify iframe rendering and use its supported skip.
  await wait(page,()=>document.querySelector('iframe[title="Ausgang"]')?.parentElement?.style.opacity==='1'||window.game.view?.state?.ready!==undefined||window.game.view?.help==='Klicken: die letzte Kerze anzünden',null,30000);
  const frame=page.frames().find(f=>f.url().includes('/ausgang/index.html'));
  let exitStatus='fallback';
  if(frame){try{await frame.waitForFunction(()=>window.__ausgang?.state,null,{timeout:15000});await page.waitForTimeout(1300);await snapshot(page,'24-exit3d');await frame.evaluate(()=>dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true})));exitStatus='3D started + escape';}catch(e){console.log('3D optional',e.message.slice(0,120));}}
  await wait(page,()=>window.game.view?.state?.ready===true,null,45000);await snapshot(page,'24-candle');
  const candle=await page.evaluate(()=>window.game.view.spots[0].id);await clickSpot(page,candle);
  await page.waitForTimeout(100);
  // Schließen nach dem Klick darf den Schluss nicht blockieren.
  await page.evaluate(()=>window.game.view?.close(false));
  await card(page,'end');await snapshot(page,'24-end');await closeCard(page);await wait(page,()=>window.game.inCalendar);
  assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>window.__errors),[]);assert.deepEqual(missing,[]);console.log('PASS 24: cap, wrong+right announcement, punch, practice fail+retry, live fail+retry, '+exitStatus+', candle, credits, end, calendar. Missing',missing.length);
 }finally{await ctx.close();}
}
let origin;
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});let fail=false;for(const [n,fn] of [[23,check23],[24,check24]]){if(process.env.WAGON&&String(n)!==process.env.WAGON)continue;try{await fn()}catch(e){fail=true;console.error('FAIL',n,e.stack)}}await browser.close();server.close();process.exitCode=fail?1:0;})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
