// Nur Prüfung – kein ElevenLabs-Aufruf, keine Änderungen an Manifest, Audio oder Quellen.
// Erfasst ausdrücklich auch die ausgelagerten Nahansichten und Fahrgasträume (die
// alten Sammler laufen nur über wagonNN.js). Ausgabe: JSON der fehlenden oder
// falsch zugeordneten wörtlichen Sätze; dynamische Ausdrücke sind separat gelistet.
import { readFileSync, existsSync } from 'node:fs';
import { parse } from 'acorn';
import { full } from 'acorn-walk';
const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('assets/voices/manifest.json', root), 'utf8'));
const names = ['wagon23.js','wagon23Views.js','wagon24.js','wagon24Rooms.js','wagon24Views.js'];
const list = new Map(), unresolved = new Set();
const property = (n,k) => n?.properties?.find(p=>(p.key.name??p.key.value)===k)?.value;
const literal = n => n?.type==='Literal'&&typeof n.value==='string'?n.value:null;
const method = c => c?.callee?.type==='MemberExpression'?c.callee.property.name:c?.callee?.name;
const strings = n => {
  if(!n)return [];
  if(literal(n)!==null)return [n.value];
  if(n.type==='TemplateLiteral'&&n.expressions.length===0)return [n.quasis[0].value.cooked];
  if(n.type==='ConditionalExpression')return [...strings(n.consequent),...strings(n.alternate)];
  if(n.type==='ArrayExpression')return n.elements.flatMap(strings);
  if(n.type==='ObjectExpression')return n.properties.flatMap(p=>strings(p.value));
  if(n.type==='MemberExpression'&&n.object?.type==='ObjectExpression')return strings(n.object);
  return [];
};
const add = (speaker,text,file,loc,spokenText=text) => {
  if(!speaker||!text||!/[\p{L}]/u.test(text))return;
  const key=speaker+'|'+text;
  if(list.has(key))return;
  const fileAt=manifest[text];
  const present=Boolean(fileAt&&existsSync(new URL(fileAt,root)));
  const right=present&&fileAt.includes('/'+speaker+'/');
  list.set(key,{speaker,text,...(spokenText!==text?{spokenText}:{}),source:file+':'+loc,status:right?'present':present?'speaker-review':'missing',...(present?{existing:fileAt}:{})});
};
for(const name of names){
  const source=readFileSync(new URL('src/story/'+name,root),'utf8');
  const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true});
  // In der Stube ist Joseph wieder der erwachsene Schaffner; bis dahin jung.
  // Die drei Sätze seiner eigenen Einladungsdurchsage gehören dem jungen Joseph.
  const stubeStart=name==='wagon24.js'?source.indexOf('const state = { lit: Boolean(f.candleLit)'):-1;
  const callStart=name==='wagon24.js'?source.indexOf('async function theCall(story)'):-1;
  const callEnd=name==='wagon24.js'?source.indexOf('const touring ='): -1;
  const narrator=node=>stubeStart>=0&&node.start>stubeStart?'conductor':'joseph';
  const consts=new Map();
  full(ast,node=>{if(node.type==='VariableDeclarator'&&node.id.type==='Identifier')consts.set(node.id.name,node.init)});
  const emit=(speaker,arg,loc)=>{const a=arg?.type==='Identifier'?consts.get(arg.name):arg;const hits=strings(a);if(!hits.length&&arg)unresolved.add(name+':'+loc+' '+arg.type);for(const t of hits)add(speaker,t,name,loc)};
  full(ast,node=>{
    if(node.type==='CallExpression'){
      const m=method(node),a=node.arguments,l=node.loc.start.line,isStory=node.callee.object?.name==='story';
      if(isStory&&m==='say')emit(narrator(node),a[0],l);
      if(isStory&&m==='speakAs')emit(literal(a[0]),a[1],l);
      if(isStory&&m==='speak'){
        if(name==='wagon24Views.js'||literal(a[0])===null&&a[0]?.name==='line')return;
        emit(name==='wagon24Rooms.js'?'ilse':name==='wagon23.js'?'conductor':literal(a[0])==='Jetzt!'?'joseph':literal(a[0])==='Frohe Weihnachten, Papa.'?'mira':'conductor',a[0],l);
      }
      if(m==='overSpeaker'&&a[1]?.name!=='reason')emit(callStart>=0&&node.start>callStart&&node.start<callEnd?'joseph':'conductor',a[1],l);
      if(m==='tell')emit(literal(a[1]),a[2],l);
      if(m==='procession')emit('joseph',a[1],l);
      if(m==='wagonIntro')emit('joseph',property(a[1],'lines'),l);
      if(m==='stationView'&&a[1]?.type==='ArrayExpression')for(const e of a[1].elements)emit('joseph',e.elements?.[1],l);
    }
    if(node.type==='ForOfStatement'&&node.left.declarations?.[0]?.id?.name==='line'&&node.right.type==='ArrayExpression')
      emit(narrator(node),node.right,node.loc.start.line);
    if(node.type==='VariableDeclarator'&&node.id.name==='TRACED')emit('joseph',node.init,node.loc.start.line);
    if(node.type==='VariableDeclarator'&&node.id.name==='SLIPS')for(const p of node.init.properties)emit('joseph',p.value,node.loc.start.line);
    if(node.type==='VariableDeclarator'&&node.id.name==='REASONS'){
      const speakers=['bruno','heizer','moll','barkeeper','ilse','mira'];
      for(const [i,t] of strings(node.init).entries())add(speakers[i],t,name,node.loc.start.line,t.replace(/^.*?:\s*„/,'').replace(/“$/,''));
    }
    if(node.type==='VariableDeclarator'&&node.id.name==='ROOMS'){
      for(const p of node.init.properties){
        const speaker=p.key.name??p.key.value,room=p.value;
        emit(speaker,property(room,'candle'),p.loc.start.line);
        emit('joseph',property(room,'arrive'),p.loc.start.line);
        emit('joseph',property(room,'look'),p.loc.start.line);
      }
    }
  });
}
const rows=[...list.values()],missing=rows.filter(r=>r.status!=='present');
const bySpeaker={};for(const r of missing){const a=bySpeaker[r.speaker]??={sentences:0,characters:0};a.sentences++;a.characters+=(r.spokenText??r.text).length;}
console.log(JSON.stringify({scanned:rows.length,missingOrWrongSpeaker:missing.length,bySpeaker,missing,unresolved:[...unresolved],note:'Kandidatenliste: auch optionale Objektreaktionen. Vor dem Vertonen Sprecher und Nutzungsstelle prüfen. Dynamische Sätze und Varianten separat prüfen. Bei Ziffern Originalschlüssel behalten, natürliche Aussprache in tools/aussprache.mjs eintragen. Kein Audio generiert.'},null,2));
