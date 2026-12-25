/* Kaiten Sushi Tycoon – James Visuals 01
 * Presentation only. DATA/G/state, input routing, timer and save are owned by Claude.
 * Load after the existing inline game script. Remove the script tag to revert.
 */
(() => {
  'use strict';
  if (typeof G === 'undefined' || !G.theke || !G.levels || !G.automaten) return;
  const P = { ink:'#2b1d14', cream:'#fffaf0', paper:'#f5e8d0', salmon:'#b85b41', green:'#548348', gold:'#c99738', wood:'#8b5e3c', muted:'#81694f', navy:'#264c63' };
  const rect=(c,x,y,w,h,r=8)=>{c.beginPath();c.roundRect(x,y,Math.max(0,w),Math.max(0,h),r);};
  function block(c,x,y,w,h,color,r=8){rect(c,x,y,w,h,r);c.fillStyle=color;c.fill()}
  function line(c,x,y,w,h,color,r=8){rect(c,x,y,w,h,r);c.strokeStyle=color;c.lineWidth=1.2;c.stroke()}
  function label(c,t,x,y,max,size=14,weight=700,color=P.ink,align='left'){
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
    let font=size;
    do { c.font=G.ui.font(weight,font); if(c.measureText(t).width<=max||font<=9)break;font--; } while(true);
    c.fillText(t,x,y,Math.max(1,max));
  }
  function dot(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
  function orders() {
    const waiting=Object.create(null);
    for(const t of G.gaeste.tische||[]){
      const g=t.gast;if(!g||g.status!=='wartet')continue;
      // Every open item of a guest counts, not only the first one.
      for(const p of G.auftrag.posten(g)){
        if(p.da>=p.n)continue;
        const a=waiting[p.was]||(waiting[p.was]={n:0,ratio:1,seconds:Infinity});
        a.n+=p.n-p.da;a.ratio=Math.min(a.ratio,g.geduld/g.geduldMax);
        if(g.rate>0)a.seconds=Math.min(a.seconds,Math.max(0,Math.ceil(g.geduld/(g.rate*G.abwasch.hygiene().faktor))));
      }
    }
    const supply=Object.create(null);
    for(const t of G.band.teller||[]) if(t.inhalt) supply[t.inhalt]=(supply[t.inhalt]||0)+1;
    return {waiting,supply};
  }
  const oldTheke=G.theke.zeichnen;
  G.theke.zeichnen=function(c){
    oldTheke.call(this,c);
    if(G.service.phase!=='service')return; // prep screen has no order tickets
    const a=G.layout.auftrag, {waiting,supply}=orders(), cards=this.karten(), cooking=G.zubereitung.aktiv?.sushiId,
      total=cards.reduce((n,k)=>n+(waiting[k.id]?.n||0),0);
    c.save();
    // Same exact clickable geometry from T.karten; the order never moves under the finger.
    block(c,a.x+5,a.y+4,a.w-10,32,'#163a33',9);
    label(c,'BESTELLZETTEL',a.x+14,a.y+20,a.w-82,14,900,P.cream);
    block(c,a.x+a.w-66,a.y+9,56,22,'#60422c',11);
    label(c,total+' offen',a.x+a.w-38,a.y+20,50,12,800,P.cream,'center');
    for(const k of cards){
      const o=k.o,s=o.s, w=waiting[s.id]||{n:0,ratio:1,seconds:Infinity},
        b=supply[s.id]||0, active=cooking===s.id, ready=G.theke.fertig?.sushiId===s.id, pending=active||ready ? 1 : 0, missing=Math.max(0,w.n-b-pending), compact=k.kachel,
        demand=w.n>0, critical=w.ratio<.25&&missing>0,
        accent=critical?P.salmon:missing>0?P.gold:demand?P.green:'#b7a48a';
      c.save();rect(c,k.x,k.y,k.w,k.h,11);c.clip();
      const unavailable=!!(G.zubereitung.aktiv||G.theke.fertig)&&!active&&!ready;
      const kg=c.createLinearGradient(0,k.y,0,k.y+k.h);
      kg.addColorStop(0,active?'#ffe9ae':unavailable?'#e7dfd0':'#fffcf5');kg.addColorStop(1,active?'#f8d387':unavailable?'#e0d4c2':P.paper);
      block(c,k.x,k.y,k.w,k.h,kg,10);
      c.fillStyle=accent;c.fillRect(k.x,k.y,5,k.h);
      line(c,k.x+.5,k.y+.5,k.w-1,k.h-1,active?P.gold:'#ceb58c',10);
      if(compact){
        // Viele Sorten: Bild links, Anzahl rechts groß, Name unten. Ohne Bestellung bleibt die Kachel ruhig.
        G.grafik.sushi(c,s.id,k.x+(demand?k.w*.36:k.w*.5),k.y+(k.h-18)*.52,Math.min(50,k.h-22));
        label(c,s.name,k.x+k.w/2+2,k.y+k.h-11,k.w-12,13,800,P.ink,'center');
        if(demand){
          block(c,k.x+k.w-39,k.y+6,33,22,missing?accent:P.green,11);
          label(c,missing?missing+'×':'✓',k.x+k.w-22.5,k.y+17.5,28,15,900,'#fff','center');
        }
      }else{
        G.grafik.sushi(c,s.id,k.x+40,k.y+k.h/2,60);
        const x=k.x+75, aw=k.w-83;
        label(c,s.name,x,k.y+15,aw,16,900,P.ink);
        if(demand||b)label(c,(demand?w.n+' bestellt':'')+(demand&&b?' · ':'')+(b?b+' auf dem Band':''),x,k.y+35,aw,14,800,missing?P.salmon:P.green);
        const charge=G.theke.kosten(s), left=active?'In Arbeit':ready?'Fertig auf dem Brett':charge?'−'+charge+' ¥':'Vorrat bezahlt';
        label(c,left,x,k.y+54,active||ready?aw:Math.max(28,aw-48),13,750,P.muted);
        if(demand){
          const timer=G.levels.aktuell===1&&!G.levels.tutorialFertig?'Probe':Number.isFinite(w.seconds)?w.seconds+' s':'';
          if(!active&&!ready) label(c,timer,k.x+k.w-9,k.y+54,42,12,900,critical?P.salmon:P.muted,'right');
          block(c,x,k.y+k.h-7,aw,3,'#d7c6a9',2);
          block(c,x,k.y+k.h-7,aw*Math.max(0,Math.min(1,w.ratio)),3,accent,2);
        }
      }
      c.restore();
    }
    // Tagesziele auf dem leeren Brett: nur wenn nichts in Arbeit ist und kein fertiger Teller liegt.
    if(!G.zubereitung.aktiv&&!this.fertig&&G.state.szene!=='levelende'&&(G.levels.tutorialFertig||G.levels.aktuell!==1)){
      const w=G.layout.arbeit, endless=G.endless.aktiv||G.endless.vorbei;
      if(w.w>300&&w.h>192&&!endless) {
        const ziele=G.levels.ziele(), stil=G.levels.stilDaten(), bw=Math.min(420,w.w*.6), bh=136, x=w.x+(w.w-bw)/2,y=w.y+(w.h-bh)/2;
        block(c,x,y,bw,bh,'#fff8e6',14);line(c,x,y,bw,bh,'#b88d55',14);
        label(c,'Tagesziele',x+18,y+20,140,16,900,P.ink);
        if(stil)label(c,stil.name,x+bw-18,y+20,bw-170,14,800,P.salmon,'right');
        ziele.forEach((z,i)=>{
          const yy=y+52+i*30, cx=x+28;
          c.save();c.translate(cx,yy);G.ui.sternForm(c,10,z.ok?P.gold:'#d9cdb4');c.restore();
          label(c,z.text,x+48,yy,bw-190,17,700,P.ink);
          label(c,z.stand,x+bw-18,yy,130,17,900,z.hoechstens&&!z.ok?P.salmon:P.ink,'right');
        });
      }
    }
    c.restore();
  };
  // Actual bought-machine count and distinguishable silhouettes, no fabricated busy state.
  function machine(c,id,x,y,r){
    c.save();c.translate(x,y);c.scale(r/20,r/20);c.lineJoin='round';c.lineCap='round';c.strokeStyle='#49321f';c.lineWidth=2.2;c.fillStyle='#ffecb6';
    const box=(x,y,w,h,q=3)=>{rect(c,x,y,w,h,q);c.fill();c.stroke()};
    const path=(p)=>{c.beginPath();p(c);c.stroke()};
    if(id==='reis_kocher'){box(-12,-5,24,16,5);path(z=>{z.moveTo(-14,-6);z.lineTo(14,-6);z.moveTo(-5,-9);z.lineTo(5,-9);z.moveTo(0,-13);z.lineTo(0,-9)});}
    else if(id==='spuelmaschine'){box(-12,-13,24,26);c.beginPath();c.arc(0,3,7,0,Math.PI*2);c.stroke();dot(c,7,-8,2,P.green);}
    else if(id==='schneidemaschine'){box(-13,5,26,6);path(z=>{z.moveTo(-11,1);z.lineTo(7,-13);z.lineTo(12,-5);z.lineTo(-7,1);z.closePath()});}
    else if(id==='rollmaschine'){box(-13,-6,26,13,6);c.beginPath();c.arc(7,0,5,0,Math.PI*2);c.stroke();path(z=>{z.moveTo(-8,-11);z.lineTo(-8,-6);z.moveTo(5,7);z.lineTo(5,12)});}
    else if(id==='auto_nachfueller'||id==='auto_sprueher'){box(-9,-7,18,19);path(z=>{z.moveTo(0,-7);z.lineTo(0,-12);z.lineTo(14,-12);z.lineTo(14,-7);z.moveTo(12,-4);z.lineTo(12,-1);z.moveTo(16,-4);z.lineTo(16,-1)})}
    else if(id==='wasserkocher'||id==='milchaufschaeumer'){box(-8,-11,16,22,5);path(z=>{z.moveTo(8,-5);z.quadraticCurveTo(20,0,8,7);z.moveTo(-8,-5);z.lineTo(-13,-10)})}
    else if(id==='herdplatte'||id==='fritteuse'){box(-13,-7,26,19,3);c.beginPath();c.ellipse(0,-2,8,4,0,0,Math.PI*2);c.stroke();path(z=>{z.moveTo(-5,-10);z.lineTo(-3,-14);z.moveTo(2,-10);z.lineTo(4,-14)})}
    else if(id==='teller_automat'){for(let i=0;i<3;i++){c.beginPath();c.ellipse(0,7-i*6,12,4,0,0,Math.PI*2);c.fill();c.stroke()}}
    else {box(-12,-8,24,17,5);path(z=>{z.moveTo(-7,-12);z.lineTo(7,-12);z.moveTo(0,-12);z.lineTo(0,-8);z.moveTo(-5,0);z.lineTo(5,0)})}
    c.restore();
  }
  G.automaten.zeichnen=function(c,b){
    if(!b||!this.gekauft.length)return;
    const ids=this.gekauft, visible=Math.min(ids.length,5), count=ids.length;
    // Keep inside the assigned HUD rectangle, respecting existing money/series area.
    const x=b.x+4,y=b.y+b.h/2, maxW=Math.max(100,Math.min(b.w,G.layout.geldText.x-b.x-270));
    if(maxW<130){label(c,count+' Geräte',x,y,maxW,12,800,'#f7e3ae');return}
    const step=Math.min(31,(maxW-37)/visible);
    c.save();const bw=Math.min(maxW,visible*step+42);
    block(c,x-4,y-15,bw,30,'rgba(24,16,11,.72)',13);
    for(let i=0;i<visible;i++){dot(c,x+i*step+12,y,12,'#e7c171');machine(c,ids[i],x+i*step+12,y,12)}
    label(c,'×'+count,x+bw-14,y,34,13,900,'#f8e6af','right');c.restore();
  };
  // Visuals 02: Warm lacquer, printed kitchen tickets and precise order cues.
  const cream='#fff5e3', jade='#163a33', deep='#182c28', coral='#b74b3a', brass='#d7aa69';
  const baseWall=G.grafik.gaesteWand, wall=new Image();
  wall.src='restaurant-wall.webp';
  G.grafik.gaesteWand=function(c,b,h,t){
    baseWall.call(this,c,b,h,t);
    const wh=Math.max(0,b.h-h);
    if(wall.complete&&wall.naturalWidth&&wh>0&&b.h<230){
      c.save();c.beginPath();c.rect(b.x,b.y,b.w,wh);c.clip();
      const ww=b.w, dh=wall.naturalHeight*ww/wall.naturalWidth;
      const scale=Math.max(1,wh/dh);
      c.drawImage(wall,b.x-(ww*scale-ww)/2,b.y-(dh*scale-wh)*.4,ww*scale,dh*scale);
      c.restore();
    }
    c.save();c.beginPath();c.rect(b.x,b.y,b.w,wh);c.clip();
    // Warm shoji paper alternating with narrow ceramic accents. No extra hitboxes.
    const grd=c.createLinearGradient(0,b.y,0,b.y+wh);
    grd.addColorStop(0,'rgba(49,31,20,.25)');grd.addColorStop(.24,'rgba(255,235,184,.06)');grd.addColorStop(1,'rgba(26,64,58,.21)');
    c.fillStyle=grd;c.fillRect(b.x,b.y,b.w,wh);
    c.fillStyle='#324a3e';c.fillRect(b.x,b.y+wh-7,b.w,7);
    c.fillStyle='#c89e61';c.fillRect(b.x,b.y+wh-7,b.w,1);
    c.restore();
  };
  // Full station treatment: glazed jade and linen underlay plus a rich hinoki worktop.
  // Existing station renderer and slide geometry are kept exactly.
  G.stationen.zeichneStation=function(c,name,versatz){
    const L=G.layout,f=L.flaeche,b=L.station,sw=L.werkzeuge.x-6;
    c.save();c.beginPath();c.rect(0,f.y,sw,f.h);c.clip();c.translate(versatz,0);
    const colors=name==='links'?['#e1e9e2','#93b3a5']:name==='rechts'?['#dedacc','#a9b3a1']:['#e8c797','#b18a58'];
    const gr=c.createLinearGradient(0,f.y,0,f.y+f.h);
    gr.addColorStop(0,colors[0]);gr.addColorStop(1,colors[1]);c.fillStyle=gr;c.fillRect(f.x,f.y,f.w,f.h);
    // subtle native tile seams or wood grain, drawn deterministically, no randomness in render
    c.save();
    if(name!=='mitte'){
      for(let y=f.y;y<f.y+f.h;y+=46)for(let x=0;x<sw;x+=82){
        c.fillStyle=((x/82+Math.round((y-f.y)/46))%2)?'rgba(53,91,78,.04)':'rgba(255,255,255,.07)';
        c.fillRect(x+1,y+1,81,45);
        c.strokeStyle='rgba(53,91,78,.13)';c.lineWidth=1;c.strokeRect(x,y,82,46);
      }
    }else{
      for(let y=f.y;y<f.y+f.h;y+=48){
        c.fillStyle='rgba(80,51,26,.17)';c.fillRect(0,y,sw,1);
        c.strokeStyle='rgba(119,74,37,.10)';c.lineWidth=.9;
        for(let i=0;i<3;i++){c.beginPath();c.moveTo(0,y+6+i*11);for(let x=0;x<sw+32;x+=160)c.bezierCurveTo(x+35,y+6+i*11-4,x+82,y+6+i*11+4,x+160,y+6+i*11);c.stroke();}
      }
    }
    const shade=c.createLinearGradient(0,f.y,0,f.y+28);shade.addColorStop(0,'rgba(24,43,38,.44)');shade.addColorStop(1,'rgba(24,43,38,0)');
    c.fillStyle=shade;c.fillRect(0,f.y,sw,28);
    c.restore();
    // dark green porcelain trim at the outside edge
    c.fillStyle='#21483c';c.fillRect(0,f.y,sw,4);c.fillStyle='#c2a16a';c.fillRect(0,f.y+4,sw,1);
    const station=this.inhalt[name];
    if(station&&station.zeichnen)station.zeichnen(c,{x:b.x,y:b.y,w:b.w,h:b.h});
    c.restore();
  };
  // Freshness marks are attached to real moving food, never change the plate geometry.
  const oldBand=G.band.draw;
  G.band.draw=function(c){
    oldBand.call(this,c);
    const b=G.layout.band,r=this.tellerR(),limit=this.frische();
    c.save();c.beginPath();c.rect(b.x,b.y,b.w,b.h);c.clip();
    for(const t of this.teller){
      if(t.versteckt || t.x < -r || t.x>G.W+r)continue;
      const y=this.tellerY(t.lane)+r*.53,ratio=Math.max(0,Math.min(1,1-(t.alter||0)/limit));
      const col=ratio>.5?'#b9d1a5':ratio>.28?'#eabb72':'#ee8571';
      block(c,t.x-23,y,46,5,'rgba(25,41,38,.85)',2.5);
      if(ratio>0)block(c,t.x-22,y+1,44*ratio,3,col,1.5);
      if(ratio<=.25){dot(c,t.x+29,y-1,9,coral);label(c,'!',t.x+29,y-1,14,12,900,cream,'center');}
    }
    c.restore();
  };
  // Tabs keep the exact original input rectangles, but show which job is waiting.
  const oldTabs=G.stationen.werkzeugeZeichnen;
  G.stationen.werkzeugeZeichnen=function(c){
    oldTabs.call(this,c);
    const hygiene=G.abwasch.hygiene(), tab=G.layout.tabs.links, dr=G.layout.tabs.rechts;
    const drinkOrders=G.gaeste.tische.reduce((n,t)=>n+(t.gast?.status==='wartet'?G.auftrag.posten(t.gast).reduce((s,p)=>s+(DATA.DRINKS.some(d=>d.id===p.was)?p.n-p.da:0),0):0),0);
    c.save();
    function badge(r,num,color){
      if(!num)return;
      block(c,r.x+r.w-33,r.y+4,28,21,color,10);
      label(c,String(num),r.x+r.w-19,r.y+14.5,26,13,900,cream,'center');
    }
    badge(tab,hygiene.stapel,hygiene.aktiv&&hygiene.stapel>=hygiene.warn?coral:jade);
    badge(dr,drinkOrders,drinkOrders>1?coral:jade);
    c.restore();
  };
  const oldWash=G.abwasch.zeichnen;
  G.abwasch.zeichnen=function(c,b){
    oldWash.call(this,c,b);
    const h=this.hygiene();
    if(!h.aktiv)return;
    const w=Math.min(440,b.w*.45),x=b.x+12,y=b.y+b.h-42;
    c.save();
    block(c,x,y,w,34,h.faktor>1?coral:jade,10);
    if(h.faktor===1)label(c,'Hygiene in Ordnung',x+12,y+17,w-24,14,800,cream);
    // Concise, exact mechanic: patience loss multiplier, not a percent cut in remaining time.
    if(h.faktor>1){block(c,x,y,w,34,coral,10);label(c,'Spülen: Geduld sinkt '+Math.round((h.faktor-1)*100)+'% schneller',x+12,y+17,w-24,15,800,cream);}
    c.restore();
  };
  // Illustrated title (keeps original input semantics and exact Endless hitbox).
  const previousTitle=G.startZeichnen, art=new Image();
  art.src='restaurant-title.webp';
  G.startZeichnen=function(c){
    if(!art.complete||!art.naturalWidth)return previousTitle(c);
    const W=G.W,H=G.H,stand=G.save.blick();
    const scale=Math.max(W/art.naturalWidth,H/art.naturalHeight);
    const iw=art.naturalWidth*scale,ih=art.naturalHeight*scale;
    c.save();c.drawImage(art,(W-iw)/2,(H-ih)/2,iw,ih);
    let g=c.createLinearGradient(0,0,W,0);
    g.addColorStop(0,'rgba(9,24,22,.95)');g.addColorStop(.44,'rgba(15,35,29,.77)');g.addColorStop(.73,'rgba(15,35,29,.08)');g.addColorStop(1,'rgba(15,35,29,0)');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    g=c.createLinearGradient(0,H*.68,0,H);
    g.addColorStop(0,'rgba(8,21,17,0)');g.addColorStop(1,'rgba(8,21,17,.92)');
    c.fillStyle=g;c.fillRect(0,H*.68,W,H*.32);
    const x=Math.max(44,W*.074),mw=W*.53;
    label(c,'回転寿司',x,H*.22,mw,30,800,brass);
    block(c,x,H*.265,68,3,brass,1);
    label(c,'Kaiten Sushi',x,H*.365,mw,Math.min(79,W*.064),900,cream);
    label(c,'TYCOON',x,H*.46,mw,40,800,'#f1a184');
    label(c,'Frische Zutaten. Volle Theke.',x,H*.55,mw,25,700,cream);
    label(c,'Dein eigenes kleines Sushi-Restaurant.',x,H*.61,mw,19,500,'#e1cfb1');
    const btn={x:W/2-160,y:H-92,w:320,h:68};
    const txt=stand.level?'Level '+stand.level+(stand.schicht?' fortsetzen':' starten'):'Restaurant eröffnen';
    block(c,btn.x,btn.y+4,btn.w,btn.h,'#102520',18);
    block(c,btn.x,btn.y,btn.w,btn.h,brass,18);
    line(c,btn.x+4,btn.y+4,btn.w-8,btn.h-8,'#efd6a4',14);
    label(c,txt,W/2,H-58,btn.w-24,25,900,deep,'center');
    if(stand.endlessFrei)G.ui.knopf(c,G.endlessKnopf(),{farbe:jade,text:'Endless Run',textFarbe:cream,px:21,radius:16});
    c.restore();
  };

  // Der Schichtabschluss (Kasse und Tagesziele) wird jetzt von der Engine selbst gezeichnet: G.levels.zeichnen.
})();
