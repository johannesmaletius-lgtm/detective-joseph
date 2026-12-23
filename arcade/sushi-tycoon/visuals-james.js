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
      const a=waiting[g.wunsch]||(waiting[g.wunsch]={n:0,ratio:1,seconds:Infinity});
      a.n++;a.ratio=Math.min(a.ratio,g.geduld/g.geduldMax);
      if(g.rate>0)a.seconds=Math.min(a.seconds,Math.max(0,Math.ceil(g.geduld/g.rate)));
    }
    const supply=Object.create(null);
    for(const t of G.band.teller||[]) if(t.inhalt) supply[t.inhalt]=(supply[t.inhalt]||0)+1;
    return {waiting,supply};
  }
  const oldTheke=G.theke.zeichnen;
  G.theke.zeichnen=function(c){
    oldTheke.call(this,c);
    const a=G.layout.auftrag, {waiting,supply}=orders(), cards=this.karten(), cooking=G.zubereitung.aktiv?.sushiId,
      total=Object.values(waiting).reduce((n,v)=>n+v.n,0);
    c.save();
    // Same exact clickable geometry from T.karten; the order never moves under the finger.
    block(c,a.x+5,a.y+4,a.w-10,32,P.ink,9);
    label(c,'BESTELLZETTEL',a.x+14,a.y+20,a.w-82,14,900,P.cream);
    block(c,a.x+a.w-66,a.y+9,56,22,'#60422c',11);
    label(c,total+(total===1?' Gast':' Gäste'),a.x+a.w-38,a.y+20,50,12,800,P.cream,'center');
    for(const k of cards){
      const o=k.o,s=o.s, w=waiting[s.id]||{n:0,ratio:1,seconds:Infinity},
        b=supply[s.id]||0, missing=Math.max(0,w.n-b), active=cooking===s.id, compact=k.kachel,
        demand=w.n>0, critical=w.ratio<.25&&missing>0,
        accent=critical?P.salmon:missing>0?P.gold:demand?P.green:'#b7a48a';
      c.save();rect(c,k.x,k.y,k.w,k.h,11);c.clip();
      const kg=c.createLinearGradient(0,k.y,0,k.y+k.h);
      kg.addColorStop(0,active?'#ffe9ae':'#fffcf5');kg.addColorStop(1,active?'#f8d387':P.paper);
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
        const charge=G.theke.kosten(s), left=active?'In Arbeit':charge?'−'+charge+' ¥':'Vorrat bezahlt';
        label(c,left,x,k.y+54,aw,13,750,P.muted);
        if(demand){
          const timer=G.levels.aktuell===1&&!G.levels.tutorialFertig?'Probe':Number.isFinite(w.seconds)?w.seconds+' s':'';
          label(c,timer,k.x+k.w-9,k.y+54,48,13,900,critical?P.salmon:P.muted,'right');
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
  // Der Schichtabschluss (Kasse und Tagesziele) wird jetzt von der Engine selbst gezeichnet: G.levels.zeichnen.
})();
