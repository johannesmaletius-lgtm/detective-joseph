/* Guided regression of the real Wagon 24 browser flow, with known puzzle solutions.
 * Use local server (symlink ausgang -> midnight-express/ausgang for development).
 * CHROMIUM_EXECUTABLE=/tmp/chromium WAGON24_URL=http://localhost:8154 node tools/wagon24-browser-regression.cjs
 * Dialogue is advanced and room walking is shortened to keep this a functional test, not a blind duration study.
 */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('fs');
const out = process.env.WAGON24_OUTPUT || '/tmp/wagon24-regression';
const url = process.env.WAGON24_URL || 'http://localhost:8154';
const wait = (ms) => new Promise(r=>setTimeout(r,ms));
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 const ctx=await browser.newContext({viewport:{width:1280,height:720}});
 // Offline throwaway account, no communication with production backend.
 await ctx.addInitScript(()=>{localStorage.setItem('detective-joseph:konto',JSON.stringify({name:'Local regression',token:'offline-regression'}));localStorage.setItem('detective-joseph:konto:local regression',JSON.stringify({dirty:false,data:{done:{}}}));});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 const page=await ctx.newPage(),errors=[],missing=[];page.on('pageerror',e=>{errors.push(String(e));console.error('PAGE ERROR',e)});page.on('response',r=>{if(r.status()>=400 && r.url().startsWith(url))missing.push(r.url())});
 const log=(msg)=>console.log(new Date().toISOString().slice(11,19),msg);
 const ready=async(fn,timeout=45000)=>page.waitForFunction(fn,{},{timeout,polling:50});
 const poll=async(fn,timeout=50000)=>{let then=Date.now();while(!await fn()){if(Date.now()-then>timeout)throw Error('timeout '+fn.toString());await wait(60)}};
 const states=()=>page.evaluate(()=>{const g=window.game,p=g?.views.picture;return {door:g?.door,room:g?.story?.flags?.room,flags:g?.story?.flags,view:p?.isOpen,help:p?.help,busy:p?.running,spots:p?.isOpen?p.spots.map(x=>x.id):[],talk:g?.speech?.isTalking,overlay:g?.overlay?.card?.kind}});
 let skip=true;
 const timer=setInterval(()=>{if(skip&&!page.isClosed())page.evaluate(()=>{if(window.game?.speech?.isTalking)game.speech.skip()}).catch(()=>{})},120);
 async function boot(resume=false){
  await page.goto(url+'/?test&mute&tuer=24&skipintro');
  await ready(()=>window.game?.door===24 && game.story);
  if(resume){
   await ready(()=>game.views.dialogue.isOpen&&game.views.dialogue.age>.3);
   await page.evaluate(()=>{const v=game.views.dialogue;v.pointerDown({x:400,y:v.lastLayout.items[0].y+10})});
  }
  await ready(()=>!game.views.dialogue.isOpen&&!game.story.isBusy&&!game.speech.isTalking && game.overlay.fade<.1);
  // Only walking is shortened; the real hotspot responses, puzzles and scene changes run.
  await page.evaluate(()=>{game.story.approach=async()=>true;});
 }
 async function use(id,item){await page.evaluate(({id,item})=>{const s=game.story,h=s.scene.data.hotspots.find(x=>x.id===id)||{id,cursor:'use',x:600,y:450,w:20,h:20};if(item)s.useItem(item,h);else s.use(h)},{id,item});}
 async function spot(id){return page.evaluate(id=>{const p=game.views.picture;const s=p.spots.find(s=>s.id===id);if(!s) return null;return s.r!==undefined?{x:s.cx,y:s.cy}:{x:s.x+s.w/2,y:s.y+s.h/2};},id)}
 async function waitSpot(id){await poll(async()=>!!await spot(id));}
 async function click(id){await waitSpot(id);await ready(()=>game.views.picture.isOpen&&!game.views.picture.running&&!game.speech.isTalking&&game.views.picture.age>.26);const p=await spot(id);assert.ok(p,'no spot '+id);await page.mouse.click(p.x,p.y);await wait(100);}
 async function waitView(){await ready(()=>game.views.picture.isOpen&&game.views.picture.age>.3&&!game.views.picture.running&&!game.speech.isTalking)}
 async function shot(n){await page.screenshot({path:out+'/'+n+'.png'});log('screenshot '+n)}
 async function dropAt(id,x,y,mode='top'){
  await click(id);
  await ready(()=>!!game.views.picture.state.hand);
  const a=await page.evaluate(()=>({dx:game.views.picture.state.hand.dx,dy:game.views.picture.state.hand.dy}));
  await page.mouse.click(x+a.dx,y+a.dy);await wait(120);
 }
 async function openPerson(who,n,hotspot){
  await click('w'+n);
  await ready(()=>game.story.flags.room!==null&&!game.views.picture.isOpen&&!game.story.isBusy&&!game.speech.isTalking);
  await use(hotspot||who);await waitView();
 }
 async function completed(who){await poll(async()=>{let s=await states();return s.flags.helped?.includes(who)&&s.view&&s.spots.some(x=>/^w\d+$/.test(x))});log('completed '+who);}
 async function mapFromCar(){await use('speaker');await waitView();}
 async function reload(){await boot(true);}
 // ----- Play real story -----
 try {
 await boot();await use('coat');await ready(()=>game.story.flags.capOn&&!game.story.isBusy&&!game.speech.isTalking);
 await mapFromCar();for(const n of [4,5,7,12,15,21])await click('w'+n);await shot('01-pult');await click('speak');
 await poll(async()=>{const s=await states();return s.flags.announced&&s.view&&s.spots.includes('w4')&&!s.spots.includes('speak')});
 // Bruno, put one menu card, reload, continue.
 await openPerson('bruno',4,'kitchen');const menu={goose:[0,0],gravy:[0,9],soup:[1,0],chestnuts:[1,5],dumplings:[1,8],pudding:[2,0],cabbage:[2,4],wine:[2,10]};
 const menuDrop=async(id)=>{const [f,k]=menu[id];await dropAt(id,152+k*56,116+f*96);};
 await menuDrop('goose');assert.deepEqual(await page.evaluate(()=>game.views.picture.state.plan.goose),{flame:0,start:0});await reload();await mapFromCar();await openPerson('bruno',4,'kitchen');assert.deepEqual(await page.evaluate(()=>game.views.picture.state.plan.goose),{flame:0,start:0});
 // spiked labels: choose x such that center remains on canvas.
 await dropAt('trout',1000,470);await dropAt('omelette',1040,480);
 for(const id of ['gravy','soup','chestnuts','dumplings','pudding','cabbage','wine'])await menuDrop(id);
 await completed('bruno');
 await openPerson('ilse',5,'ilse');
 const pat=await page.evaluate(async()=>{const m=await import('/src/story/wagon24Puzzles.js');return m.PATTERN.flatMap((row,r)=>[...row].flatMap((c,k)=>c==='#'?[r*10+k]:[]))});
 for(const id of pat.slice(0,12))await click(id);
 await page.keyboard.press('Escape');await ready(()=>!game.views.picture.isOpen&&!game.story.isBusy);await use('ilse');await waitView();assert.equal(await page.evaluate(()=>game.views.picture.state.red.size),12);
 await reload();await mapFromCar();await openPerson('ilse',5,'ilse');assert.equal(await page.evaluate(()=>game.views.picture.state.red.size),12);await shot('02-knit');
 for(const id of pat.slice(12))await click(id);await completed('ilse');
 await openPerson('barkeeper',7,'coaster');
 const pairs=await page.evaluate(async()=>{const p=await import('/src/story/wagon24Puzzles.js'),a=await import('/src/story/art/wagon24Views.js');return p.REPORT.map((v,i)=>({word:v.word,coaster:v.coaster,gap:a.gapRect(i),seat:a.seatRect(i),home:a.wordHome(v.word),chome:a.coasterHome(v.coaster)}))});
 for(const pair of pairs){ // put card with its centre in the smaller gap/seat
  await dropAt(pair.word,pair.gap.x+pair.gap.w/2-pair.home.w/2,pair.gap.y+pair.gap.h/2-pair.home.h/2);
  await dropAt(pair.coaster,pair.seat.x+pair.seat.w/2-pair.chome.w/2,pair.seat.y+pair.seat.h/2-pair.chome.h/2);
 }
 await shot('03-case');await click('read');await completed('barkeeper');
 await openPerson('moll',12,'stand');
 for(let k=0;k<3;k++){
  let z=await page.evaluate(k=>game.views.picture.state.sheets[k],k);
  if(z.flip)await click('flip'+k);
  z=await page.evaluate(k=>game.views.picture.state.sheets[k],k);while(z.turn!==0){await click('turn'+k);z=await page.evaluate(k=>game.views.picture.state.sheets[k],k)}
  await click('on'+k);
 }
 await completed('moll');
 await openPerson('heizer',21,'switches');
 for(const [id,x,y] of [['one',300,196],['one',300,326],['any',590,261]])await dropAt(id,x,y);
 await shot('04-flag');await click('run');await completed('heizer');
 await openPerson('mira',15,'dollhouse');
 for(const [who,i] of [['mama',0],['k',1],['mira',2],['ilse',3],['bruno',4],['moll',5],['papa','train']]){
  const p=await page.evaluate(async i=>(await import('/src/story/art/wagon24Views.js')).placePoint(i),i);
  await dropAt(who,p.x-46,p.y-140);
 }
 await completed('mira');
 // Lantern, undo and reload.
 await click('w23');await waitSpot('mira');await waitView();
 const go=async(...people)=>{for(const who of people)await click(who);await click('go');await poll(async()=>page.evaluate(()=>!game.views.picture.state.walking&&!game.views.picture.running)||!game.views.picture.isOpen);};
 await go('mira','barkeeper');assert.equal(await page.evaluate(()=>game.views.picture.state.ticks),2);await click('undo');assert.equal(await page.evaluate(()=>game.views.picture.state.ticks),0);await go('mira','barkeeper');
 await reload();await mapFromCar();await click('w23');await waitSpot('mira');assert.equal(await page.evaluate(()=>game.views.picture.state.ticks),2);
 // optimal 2+1+8+2+2+1+4+2+2 = 24
 for(const g of [['mira'],['heizer','ilse'],['barkeeper'],['mira','barkeeper'],['mira'],['moll','bruno'],['barkeeper'],['mira','barkeeper']])await go(...g);
 // station is an actual animated cinematic, capture when six windows lit
 await ready(()=>game.views.picture.isOpen&&game.views.picture.state.on?.length===6);
 await shot('05-station');await ready(()=>game.story.flags.farewell&&!game.story.isBusy&&!game.speech.isTalking);
 await use('punch');await ready(()=>game.inventory.items.includes('punch')&&!game.story.isBusy&&!game.speech.isTalking);
 await use('redLever','punch');await waitSpot('lever0');
 for(const id of ['lever2','lever3','lever1'])await click(id);
 await waitSpot('slot0');await shot('06-duo');
 const board=['tower','tunnel','lantern','bell'];for(let i=0;i<4;i++){while(await page.evaluate(i=>game.views.picture.state.board[i],i)!==board[i])await click('slot'+i);}
 await click('show');await ready(()=>game.story.flags.duoDone&&!game.story.isBusy&&!game.speech.isTalking);
 await use('window');await waitView();await click('paddle');
 // the spot is named paddle; time the middle of the same visible windows.
 await ready(()=>game.views.picture.state.running&&game.views.picture.state.t>=3.3+0.48);
 await click('paddle');await ready(()=>game.story.flags.rehearsed&&!game.story.isBusy&&!game.speech.isTalking);
 await use('window');await waitView();
 await ready(()=>game.views.picture.state.t>=17*1.1+0.45);
 await click('paddle');await ready(()=>game.story.flags.signalDone);
 // Actual 3D iframe is tested separately by existing tests; here exercise the designed skip route.
 await poll(async()=>page.evaluate(()=>{const f=document.querySelector('iframe[title="Ausgang"]');return f&&Number(f.parentElement.style.opacity)===1&&Number(f.style.opacity)===1}),25000);
 const fr=page.frames().find(f=>f.url().includes('/ausgang/'));assert.ok(fr);await fr.locator('body').press('Escape').catch(()=>{});await wait(1500);
 await ready(()=>game.views.picture.isOpen&&game.views.picture.state.handAt!==null&&game.views.picture.state.handAt!==undefined);
 await wait(1200);await shot('07-hands');
 await waitSpot('candle');await shot('08-stube');await click('candle');await ready(()=>game.story.flags.candleLit);
 await page.keyboard.press('Escape');
 await ready(()=>game.overlay.card?.kind==='end',70000);await shot('09-end');assert.equal(errors.length,0);assert.equal(missing.length,0);log('PASS');
 }catch(e){console.error('FAIL',e);console.error(await states().catch(()=>null));await page.screenshot({path:out+'/failure.png'}).catch(()=>{});process.exitCode=1;}
 finally{clearInterval(timer);await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
