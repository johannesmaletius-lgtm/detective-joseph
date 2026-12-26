/* Kaiten / Service Room — v3
 * Rendering adapter only. Load after visuals-james.js. No input, save or economy changes.
 */
(() => {
  'use strict';
  if(typeof G==='undefined'||!G.ui||!G.theke||!G.grafik||!G.layout||!G.stationen) return;
  const P=Object.freeze({
    ink:'#293849', night:'#16293c', jade:'#334d58', muted:'#666457',
    cream:'#fff3da', paper:'#efe0be', edge:'#bda87c',
    coral:'#ae493d', rust:'#812f25', honey:'#e5b678', green:'#42674d',
    bright:'#f4cc91', pale:'#dfeddf', white:'#fffdf7'
  });
  const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
  const motion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)');
  const fmt=new Intl.NumberFormat('de-DE',{maximumFractionDigits:0});
  const yen=x=>fmt.format(Math.round(Number(x)||0))+' ¥';
  const rounded=(c,x,y,w,h,r=6)=>{c.beginPath();c.roundRect(x,y,Math.max(0,w),Math.max(0,h),Math.max(0,Math.min(r,w/2,h/2)))};
  function rect(c,x,y,w,h,col,r=5){if(w<=0||h<=0)return;rounded(c,x,y,w,h,r);c.fillStyle=col;c.fill()}
  function stroke(c,x,y,w,h,col,r=6,line=1){if(w<=0||h<=0)return;rounded(c,x,y,w,h,r);c.lineWidth=line;c.strokeStyle=col;c.stroke()}
  function txt(c,t,x,y,max,size=14,weight=700,color=P.ink,align='left',min=10){
    if(max<=0||t==null)return; t=String(t);
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
    let s=size; do{c.font=weight+' '+s+'px system-ui, sans-serif';if(c.measureText(t).width<=max||s<=min)break;s--}while(true);
    c.fillText(t,x,y,Math.max(1,max));
  }
  function rule(c,x1,y1,x2,y2,col=P.edge,w=1){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  function disc(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()}
  function badge(c,x,y,w,h,value,color=P.jade,fg=P.white){rect(c,x,y,w,h,color,4);txt(c,value,x+w/2,y+h/2,w-5,Math.min(15,h*.68),800,fg,'center',9)}
  function icon(c,type,x,y,s,col=P.ink){
    c.save();c.translate(x,y);c.scale(s/24,s/24);c.strokeStyle=col;c.fillStyle=col;c.lineWidth=1.8;c.lineJoin='round';c.lineCap='round';
    c.beginPath();
    if(type==='pause'){c.moveTo(-4,-7);c.lineTo(-4,7);c.moveTo(4,-7);c.lineTo(4,7)}
    else if(type==='wash'){c.ellipse(0,4,10,5,0,0,Math.PI*2);c.moveTo(-6,4);c.quadraticCurveTo(0,7,6,4);c.moveTo(-5,-1);c.lineTo(-5,-7);c.moveTo(0,-2);c.lineTo(0,-10);c.moveTo(5,-1);c.lineTo(5,-5)}
    else if(type==='food'){c.moveTo(-9,6);c.quadraticCurveTo(-11,-1,-5,-4);c.quadraticCurveTo(4,-8,9,-2);c.lineTo(9,5);c.quadraticCurveTo(0,9,-9,6);c.moveTo(-9,0);c.lineTo(8,-2);c.moveTo(-5,-3);c.lineTo(-1,1);c.moveTo(1,-5);c.lineTo(5,-1)}
    else if(type==='drink'){c.moveTo(-8,-3);c.lineTo(-6,8);c.quadraticCurveTo(0,11,6,8);c.lineTo(8,-3);c.moveTo(8,-1);c.quadraticCurveTo(16,0,8,6);c.moveTo(-4,-7);c.quadraticCurveTo(-7,-10,-4,-12);c.moveTo(3,-7);c.quadraticCurveTo(0,-10,3,-12)}
    else if(type==='map'){c.moveTo(-10,-8);c.lineTo(-3,-5);c.lineTo(3,-8);c.lineTo(10,-5);c.lineTo(10,8);c.lineTo(3,5);c.lineTo(-3,8);c.lineTo(-10,5);c.closePath();c.moveTo(-3,-5);c.lineTo(-3,8);c.moveTo(3,-8);c.lineTo(3,5)}
    else if(type==='shop'){c.rect(-9,-5,18,14);c.moveTo(-10,-5);c.lineTo(-8,-9);c.lineTo(8,-9);c.lineTo(10,-5);c.moveTo(-2,9);c.lineTo(-2,1);c.lineTo(3,1);c.lineTo(3,9)}
    else {c.moveTo(-7,0);c.lineTo(-1,6);c.lineTo(8,-7)}
    c.stroke();c.restore();
  }

  // Original art: 10 separate transparent 144 px cells, no CDN. Promise-free fallback.
  const sprite=new Image();
  sprite.src='service-food-atlas.png';
  const foods=['lachs_nigiri','thun_nigiri','gurken_maki','garnelen_nigiri','sashimi','thun_maki','temaki','tempura_rolle','drachen_rolle','mochi'];
  const foodNames={lachs_nigiri:'Lachs-Nigiri',thun_nigiri:'Thun-Nigiri',gurken_maki:'Gurken-Maki',garnelen_nigiri:'Garnele',sashimi:'Sashimi',thun_maki:'Thun-Maki',temaki:'Temaki',tempura_rolle:'Tempura',drachen_rolle:'Drachenrolle',mochi:'Mochi'};
  const atlasReady=()=>sprite.complete&&sprite.naturalWidth===720&&sprite.naturalHeight===288;
  function food(c,id,x,y,size,st){
    const i=foods.indexOf(id);
    if(i<0||!atlasReady())return false;
    c.save();
    // Age/quality presentation: respect the engine's existing faded/half state.
    if(st==='halb'){c.globalAlpha*=.78;if('filter' in c)c.filter='saturate(.58) sepia(.1)'}
    c.drawImage(sprite,(i%5)*144,Math.floor(i/5)*144,144,144,x-size/2,y-size/2,size,size);
    c.restore();return true;
  }
  const oldSushi=G.grafik.sushi,oldPlate=G.grafik.tellerMit,oldWish=G.grafik.wunsch;
  G.grafik.sushi=function(c,id,x,y,size,st,shadow){
    if(food(c,id,x,y,size,st))return true;
    return oldSushi.call(this,c,id,x,y,size,st,shadow);
  };
  G.grafik.tellerMit=function(c,id,x,y,r,st){
    if(!foods.includes(id)||!atlasReady())return oldPlate.call(this,c,id,x,y,r,st);
    this.teller(c,x,y,r,this.tellerFarbe(id));
    food(c,id,x,y-r*.27,r*1.72,st);
  };
  G.grafik.wunsch=function(c,x,y,r,id,pat,t,zx,zy){
    if(!foods.includes(id)||!atlasReady())return oldWish.call(this,c,x,y,r,id,pat,t,zx,zy);
    const k=clamp(pat),accent=k>.5?P.green:k>.25?'#a16a25':P.coral;
    c.save();c.translate(x,y);
    disc(c,1,2.5,r,'rgba(22,31,26,.24)');disc(c,0,0,r,P.white);
    const a=Math.atan2(zy-y,zx-x);c.fillStyle=P.white;c.beginPath();c.moveTo(Math.cos(a-.35)*r*.9,Math.sin(a-.35)*r*.9);c.lineTo(Math.cos(a)*r*1.3,Math.sin(a)*r*1.3);c.lineTo(Math.cos(a+.35)*r*.9,Math.sin(a+.35)*r*.9);c.closePath();c.fill();
    food(c,id,0,0,r*1.78);
    c.strokeStyle='#bbbda8';c.lineWidth=Math.max(1,r*.14);c.beginPath();c.arc(0,0,r+1.5,0,Math.PI*2);c.stroke();
    if(k>0){c.strokeStyle=accent;c.lineCap='round';c.beginPath();c.arc(0,0,r+1.5,-Math.PI/2,-Math.PI/2+k*Math.PI*2);c.stroke()}
    if(k<=.25){disc(c,r*.67,-r*.67,Math.max(5,r*.31),P.coral);txt(c,'!',r*.67,-r*.67,r*.5,12,900,P.white,'center',8)}
    c.restore();
  };

  // Shared panel and button primitives: no new hit areas, use every engine-specified rectangle.
  // Keep the text colors and icon callbacks supplied by the existing renderer.
  const oldBtn=G.ui.knopf,oldPanel=G.ui.tafel;
  G.ui.knopf=function(c,r,o={}){
    if(!r||r.w<3||r.h<3)return oldBtn.call(this,c,r,o);
    c.save();
    const pressed=G.ui.gedrueckt(r),dy=pressed?2:0,depth=o.flach?0:3,
      h=Math.max(2,r.h-depth),radius=Math.min(4,o.radius||4),base=o.farbe||P.honey;
    const color=G.grafik.P[base]||base;
    if(depth)rect(c,r.x,r.y+depth,r.w,h,'rgba(21,27,24,.25)',radius);
    rect(c,r.x,r.y+dy,r.w,h,color,radius);
    stroke(c,r.x+.5,r.y+dy+.5,r.w-1,h-1,'rgba(255,255,255,.25)',radius,1);
    // Primary controls have a fine contrasting inlay instead of constant animated glare.
    if(o.glanz)rect(c,r.x+6,r.y+dy+4,r.w-12,1.2,'rgba(255,255,255,.55)',.6);
    let cx=r.x+r.w/2,cy=r.y+dy+h/2;
    const ts=o.text?String(o.text):'',max=r.w-18,fg=o.textFarbe||G.grafik.P.nori;
    if(o.icon){let s=Math.min(22,h*.45);if(ts){const reserve=Math.min(s+10,r.w*.35);c.font='800 '+(o.px||18)+'px system-ui';const w=Math.min(c.measureText(ts).width,max-reserve);o.icon(c,cx-(w+reserve)/2+s/2,cy,s);cx+=reserve/2;txt(c,ts,cx,cy,max-reserve,o.px||18,o.gewicht||800,fg,'center')}else{o.icon(c,cx,cy,s)}}else if(ts)txt(c,ts,cx,cy,max,o.px||18,o.gewicht||800,fg,'center');
    c.restore();
  };
  G.ui.tafel=function(c,r,o={}){
    if(!r||r.w<10||r.h<10)return oldPanel.call(this,c,r,o);
    c.save();const rad=Math.min(o.radius||5,5);
    G.ui.schatten(c,30,10,.4);rect(c,r.x-5,r.y-5,r.w+10,r.h+10,P.night,rad+4);G.ui.ohneSchatten(c);
    rect(c,r.x,r.y,r.w,r.h,P.cream,rad);
    stroke(c,r.x+.5,r.y+.5,r.w-1,r.h-1,'#c7a46d',rad);
    rect(c,r.x+8,r.y+8,Math.min(52,r.w*.22),2,P.coral,1);
    rect(c,r.x+r.w-8-Math.min(52,r.w*.22),r.y+8,Math.min(52,r.w*.22),2,P.jade,1);
    c.restore();
  };

  // Phase/day HUD. Read actual shift state, no false target progress or invented balances.
  // Original machine overlay is replaced by a compact count, not hidden game controls.
  const oldHud=G.hudZeichnen,oldMachines=G.automaten.zeichnen;
  function serviceHud(c){
    const L=G.layout;if(!L?.hud||!L.pause||!L.shopKnopf||!G.gaeste||!G.levels)return oldHud(c);
    c.save();
    const hud=L.hud,y=L.pause.y,cy=y+24,p=L.pause,k=L.shopKnopf;
    c.fillStyle=P.night;c.fillRect(0,0,hud.w,hud.h);
    rect(c,0,hud.h-3,hud.w,3,'#c5a06a',0);
    rect(c,p.x+3,p.y+5,p.w-6,p.h-10,'#263f54',3);stroke(c,p.x+3.5,p.y+5.5,p.w-7,p.h-11,'#8797a0',3);
    icon(c,'pause',p.x+p.w/2,cy,26,P.white);
    const lv=G.levels.aktuell||1,endless=G.endless?.aktiv;
    let x=L.levelText.x;
    disc(c,x-4,cy-12,7,P.coral);disc(c,x-4,cy-12,3,P.bright);txt(c,'KAITEN',x+9,cy-11,93,11,850,P.bright);
    txt(c,endless?'ENDLESS':'SCHICHT '+String(lv).padStart(2,'0'),x,cy+7,111,19,850,P.white);
    x+=125;rule(c,x-10,y+8,x-10,y+40,'#52667a');
    const phase=!endless&&G.service?.hud?.(c,x,cy);
    const guests=Number(G.gaeste.bedient)||0,goal=G.levels.limit||0;
    const loss=Math.max(0,(G.gaeste.verloren||0)-(G.levels.verlorenStart||0)),progress=goal?clamp(guests/goal):0;
    if(phase){}
    else if(endless){txt(c,'SERVIERT',x,cy-10,134,11,800,'#c8d8ca');txt(c,String(guests),x,cy+9,134,20,800,P.white)}
    else{
      txt(c,'SERVIERT',x,cy-10,100,11,800,'#c8d8ca');
      txt(c,guests+' / '+goal,x+142,cy-10,65,16,850,P.white,'right');
      rect(c,x,cy+3,142,5,'#4f6170',2);if(progress>0)rect(c,x,cy+3,142*progress,5,'#b5dfb8',2);
      if(loss)txt(c,loss+' verloren',x,cy+17,145,10,700,'#ffc6af');
    }
    const cashW=132,cashX=k.x-cashW-12;
    const elapsed=Math.max(0,Math.floor(G.state.zeit||0));
    const clock=Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0');
    let slot=x+(phase?312:164),usable=cashX-slot-12;
    if(usable>=96){rule(c,slot-8,y+8,slot-8,y+40,'#52667a');txt(c,'ZEIT',slot,cy-11,70,10,800,'#c8d8ca');txt(c,clock,slot,cy+8,74,19,750,P.white);slot+=84;usable=cashX-slot-12}
    const series=G.theke.serie||0,f=G.theke.faktor?G.theke.faktor():1;
    if(usable>=101&&series>=2){badge(c,slot,cy-13,100,27,'SERIE '+series+(f>1?' ×'+f:''),P.honey,P.night);slot+=112;usable=cashX-slot-12}
    const machines=G.automaten?.gekauft?.length||0;
    if(usable>=83&&machines){txt(c,'TECHNIK',slot,cy-11,86,10,800,'#c8d8ca');txt(c,machines+' Geräte',slot,cy+7,100,16,750,P.white)}
    rect(c,cashX,y+3,cashW,42,'#0f2030',6);txt(c,'KASSE',cashX+10,cy-10,cashW-20,10,750,'#c3d6c6');
    txt(c,yen(G.hudGeld),cashX+cashW-9,cy+8,cashW-18,22,850,G.hudGeld<0?'#ffd0bd':P.bright,'right');
    G.ui.knopf(c,k,{farbe:P.honey,text:'Shop',px:19,textFarbe:P.night,icon:(cc,xx,yy,s)=>icon(cc,'shop',xx,yy,s,P.night)});
    c.restore();
  }
  G.hudZeichnen=serviceHud;
  G.automaten.zeichnen=function(c,b){if(G.hudZeichnen!==serviceHud)return oldMachines.call(this,c,b)};

  // True positions are retained. The station strip is a compact rail with functional badges.
  const oldTabs=G.stationen.werkzeugeZeichnen;
  G.stationen.werkzeugeZeichnen=function(c){
    const L=G.layout;if(!L?.tabs?.links||!L.tabs.mitte||!L.tabs.rechts||!L.mapKnopf)return oldTabs.call(this,c);
    const f=L.flaeche,sx=L.werkzeuge.x-6,sw=G.W-sx;
    c.save();rect(c,sx,f.y,sw,f.h,P.night,0);rect(c,sx,f.y,3,f.h,'#ba9b69',0);
    const dirt=G.abwasch?.hygiene?G.abwasch.hygiene():null;
    const {wait}=readOrders();
    const drinks=DATA.DRINKS.reduce((n,d)=>n+(wait[d.id]?.n||0),0);
    const stations=[['links','Abwasch','wash',dirt?.stapel||0,dirt?.faktor>1],['mitte','Küche','food',0,false],['rechts','Getränke','drink',drinks,false],['map','Plan','map',0,false]];
    for(const [id,title,ico,n,urgent] of stations){const r=id==='map'?L.mapKnopf:L.tabs[id],active=id===this.aktiv,pressed=G.ui.gedrueckt(r);
      const ix=r.x+4,iy=r.y+2+(pressed?1:0),iw=r.w-8,ih=r.h-4;
      rect(c,ix,iy,iw,ih,active?P.paper:'#263f54',2);stroke(c,ix+.5,iy+.5,iw-1,ih-1,active?'#ba9b69':'#4c6578',2);
      if(active){rect(c,ix,iy+4,3,ih-8,P.coral,0);}
      const col=active?P.ink:'#e9eadb',tall=ih>=54;
      if(tall)icon(c,ico,ix+iw/2,iy+ih*.32,Math.min(29,ih*.42),col);
      txt(c,title,ix+iw/2,iy+ih*(tall?.78:.52),iw-12,15,800,col,'center',11);
      if(n)badge(c,ix+iw-30,iy+4,26,19,Math.min(99,n),urgent?P.coral:P.honey,urgent?P.white:P.night);
    }
    c.restore();
  };

  // Kitchen docket: recipe controls remain in the order they were supplied by the engine.
  function readOrders(){
    const wait=Object.create(null),band=Object.create(null),free=Object.create(null);
    const view=G.serviceView();
    const hygiene=G.abwasch?.hygiene?G.abwasch.hygiene().faktor:1;
    for(const order of view.orders){
      const guest=G.gaeste.tische[order.seatId]?.gast;
      for(const item of order.items){
        const open=Math.max(0,item.qty-item.served);
        if(!open)continue;
        const q=wait[item.id]||(wait[item.id]={n:0,reserved:0,ratio:1,seconds:Infinity});
        q.n+=open;
        q.reserved+=Math.min(open,Math.max(0,item.reserved||0));
        q.ratio=Math.min(q.ratio,clamp(order.patience01));
        if(guest?.rate>0)q.seconds=Math.min(q.seconds,Math.max(0,Math.ceil(guest.geduld/(guest.rate*(hygiene||1)))));
      }
    }
    for(const t of view.belt){
      if(!t.recipeId)continue;
      band[t.recipeId]=(band[t.recipeId]||0)+1;
      if(t.reservedSeatId==null)free[t.recipeId]=(free[t.recipeId]||0)+1;
    }
    return {wait,band,free};
  }
  function missingFor(id,orders,working,ready){
    const g=orders.wait[id]||{n:0,reserved:0};
    // Reservations are counted once at the order, whether on the belt or on the counter.
    const unreservedReady=ready?.sushiId===id&&ready.fuer==null;
    return Math.max(0,g.n-g.reserved-(orders.free[id]||0)-(working===id||unreservedReady?1:0));
  }
  const oldTheke=G.theke.zeichnen;
  G.theke.zeichnen=function(c){
    oldTheke.call(this,c);
    if(G.service.phase!=='service')return; // preserve the planning/prep controls.
    const a=G.layout.auftrag,cards=this.karten();if(!a||cards.some(k=>!k.o?.s||k.w<=0||k.h<=8))return;
    c.save();
    c.beginPath();c.rect(a.x,a.y,a.w,a.h);c.clip();rect(c,a.x,a.y,a.w,a.h,'#513821',2);rect(c,a.x+3,a.y+3,a.w-6,a.h-6,'#dec49c',2);rect(c,a.x+5,a.y+5,a.w-10,30,P.night,1);
    const orders=readOrders(),{wait,band}=orders,active=G.zubereitung.aktiv?.sushiId,ready=this.fertig?.sushiId;
    const open=cards.reduce((n,k)=>n+(wait[k.id]?.n||0),0);
    txt(c,'KÜCHENBON',a.x+12,a.y+19,a.w-75,14,850,P.white);badge(c,a.x+a.w-55,a.y+9,45,19,open+' offen',P.coral,P.white);
    rule(c,a.x+9,a.y+36,a.x+a.w-9,a.y+36,'#a48960');
    let next=null;
    for(const k of cards){
      const s=k.o.s,g=wait[s.id]||{n:0,ratio:1,seconds:Infinity},onBelt=band[s.id]||0,working=s.id===active,done=s.id===ready;
      const missing=missingFor(s.id,orders,active,this.fertig),urgent=missing>0&&g.ratio<=.25;
      if(missing>0&&(!next||g.ratio<next.ratio))next={name:s.name,n:missing,ratio:g.ratio};
      const locked=!!(active||ready)&&!working&&!done;
      let bg=working?'#fae3b5':done?'#dcebd8':g.n?P.cream:'#e3dcc7';
      const accent=urgent?P.coral:missing>0?'#aa722a':g.n?P.green:'#a99e84';
      c.save();rect(c,k.x+1,k.y+2,k.w,k.h,'rgba(63,40,20,.25)',2);rect(c,k.x,k.y,k.w,k.h,bg,1);stroke(c,k.x+.5,k.y+.5,k.w-1,k.h-1,working?P.honey:'#c6b28a',1);
      rect(c,k.x+1,k.y+4,3,k.h-8,accent,1);if(locked)c.globalAlpha*=.75;
      if(k.kachel){
        const compact=k.h<54,sy=k.y+(k.h-13)*.48,sx=k.x+(g.n?k.w*.38:k.w*.5);
        G.grafik.sushi(c,s.id,sx,sy,Math.min(k.h-12,k.w*.64,52));
        txt(c,foodNames[s.id]||s.name,k.x+k.w/2+1,k.y+k.h-8,k.w-12,compact?11:12,800,P.ink,'center',9);
        if(working||done){badge(c,k.x+k.w-31,k.y+4,27,17,working?'…':'✓',working?P.honey:P.green,working?P.night:P.white)}
        else if(g.n){badge(c,k.x+k.w-32,k.y+4,28,17,missing?missing+'×':'✓',missing?(urgent?P.coral:P.honey):P.green,missing&&!urgent?P.night:P.white)}
        if(urgent)rect(c,k.x+5,k.y+k.h-3,Math.max(0,(k.w-10)*g.ratio),2,P.coral,1);
      }else{
        const sx=k.x+35,tx=k.x+67,tw=k.w-77;
        G.grafik.sushi(c,s.id,sx,k.y+k.h*.48,Math.min(60,k.h*.87));
        txt(c,s.name,tx,k.y+15,tw,15,850,P.ink);
        const status=working?'In Arbeit':done?'Fertig':missing?'Noch '+missing+'× kochen':g.n?'Bedarf gedeckt':'Keine Bestellung';
        txt(c,status,tx,k.y+32,tw,13,750,urgent?P.rust:missing?P.ink:P.green);
        let sub=g.n?(g.n+' bestellt · '+onBelt+' Band'):(onBelt?onBelt+' auf dem Band':'');
        const timer=g.n&&(G.levels.aktuell===1&&!G.levels.tutorialFertig)?'Probe':g.n&&Number.isFinite(g.seconds)?g.seconds+' s':'';
        if(!sub&&!working&&!done){const cost=this.kosten(s);sub=cost?'−'+cost+' ¥ Zutaten':'Vorrat bezahlt';}
        if(sub)txt(c,sub,tx,k.y+k.h-18,Math.max(5,tw-(timer?39:0)),11,650,P.muted,'left',9);
        if(timer)txt(c,timer,k.x+k.w-8,k.y+k.h-18,40,11,850,urgent?P.rust:P.muted,'right',9);
        if(g.n){rect(c,tx,k.y+k.h-6,tw,3,'#d7cdb5',1);rect(c,tx,k.y+k.h-6,tw*g.ratio,3,accent,1)}
      }
      c.restore();
    }
    c.restore();
    // Replace the previous static objective box only when it was visible, preserve tutorial and board geometry.
    const w=G.layout.arbeit;
    if(!active&&!ready&&G.state.szene!=='levelende'&&(G.levels.tutorialFertig||G.levels.aktuell!==1)&&w.w>300&&w.h>192&&!G.endless?.aktiv&&!G.endless?.vorbei){
      const bw=Math.min(420,w.w*.6),bh=136,x=w.x+(w.w-bw)/2,y=w.y+(w.h-bh)/2;
      if(bw<180)return;
      c.save();rect(c,x,y,bw,bh,P.cream,12);stroke(c,x,y,bw,bh,P.edge,12);
      rect(c,x+1,y+1,bw-2,28,P.night,8);rect(c,x+1,y+20,bw-2,9,P.night,0);
      txt(c,'KÜCHENPASS',x+14,y+15,bw-25,12,850,P.white);
      txt(c,next?'Als Nächstes: '+next.name+' ×'+next.n:'Wähle links ein Gericht',x+15,y+45,bw-30,17,850,next?.ratio<.25?P.rust:P.ink);
      const z=G.levels.ziele();
      for(let i=0;i<Math.min(z.length,3);i++){const yy=y+70+i*21;
        if(z[i].ok)icon(c,'check',x+18,yy,13,P.green);else disc(c,x+18,yy,3.2,'#bfae8a');
        txt(c,z[i].text,x+32,yy,bw-118,12,700,P.muted,'left',10);
        txt(c,z[i].stand,x+bw-13,yy,76,13,850,z[i].ok?P.green:P.ink,'right',10);
      }
      c.restore();
    }
  };

  // UI contract for Claudia/Claude integration: view-layer-only functions. Do not invent unavailable model state.
  // New prep and reservation UI should call the same primitives, but actual inputs remain engine-owned.
  G.serviceRoomVisuals=Object.freeze({palette:P,food,icon,badge,txt,rect,stroke,rule,readOrders,missingFor,atlasReady});
})();

