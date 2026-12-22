/* Test the actual normal entry point, not ?skipintro.
 * CHROMIUM_EXECUTABLE=/tmp/chromium WAGON_URL=http://127.0.0.1:8156 node tools/finale-notice-browser.cjs
 * Local offline account; no production requests. Output screenshots in /tmp/finale-notice.
 */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const url=process.env.WAGON_URL||'http://127.0.0.1:8156';
const out=process.env.NOTICE_OUTPUT||'/tmp/finale-notice';
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    for(const door of [22,23,24]){
      const ctx=await browser.newContext({viewport:{width:1280,height:720}});
      await ctx.addInitScript(()=>{try{localStorage.setItem('detective-joseph:konto',JSON.stringify({name:'Local regression',token:'offline-regression'}));localStorage.setItem('detective-joseph:konto:local regression',JSON.stringify({dirty:false,data:{done:{}}}));}catch{}});
      await ctx.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
      const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
      await page.goto(url+'/?test&mute&tuer='+door);
      await page.waitForFunction(door=>window.game?.door===door&&game.overlay.card?.kind==='title'&&game.overlay.card.age>1.3,door,{timeout:35000});
      const card=await page.evaluate(()=>({title:game.overlay.card.title,notice:game.overlay.card.notice,options:game.overlay.card.options}));
      assert.equal(card.title,'Wagen '+door);
      if(door===22){assert.equal(card.notice,undefined);assert.equal(card.options,undefined);}
      else{
        assert.ok(card.notice.estimate.includes(door===23?'45–60':'60–90'));
        assert.deepEqual(card.options,['Wagen starten']);
        await page.screenshot({path:out+'/wagen-'+door+'.png'});
        await page.mouse.click(80,80);assert.equal(await page.evaluate(()=>game.overlay.card.title),'Wagen '+door);
        await page.mouse.click(640,490);
        await page.waitForFunction(()=>!game.overlay.card,{},{timeout:10000});
      }
      assert.equal(errors.length,0);console.log('PASS Wagen '+door);await ctx.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
