/* Blue Chip Club · Einfache Turnier-Tafel (20.12.2026, Tim: „nur Levels, Rebuys, Knockouts, Auswertung“)
   Alles ist ein Verlauf aus Ereignissen. Jedes Gerät (2 Handys + TV) hat den ganzen Verlauf,
   schickt neue Ereignisse sofort und alle 15 s den kompletten Verlauf. Zusammenführen = Vereinigung nach id.
   Daraus rechnet jedes Gerät Uhr, Spieler, Pot und Abrechnung selbst aus. */
(function(){
"use strict";
const Q=new URLSearchParams(location.search);
const KEY0="tnc-2026-12-29"; /* 29.12. Tim: Turnier heute, 9 Spieler, frisch auf 0 (Weihnachten bleibt unter ?t=xmas-2026-12-25) */
const KEY=(Q.get("t")||KEY0).replace(/[^a-z0-9-]/gi,"").slice(0,40)||KEY0;
const LS="bcc-turnier-"+KEY;
const SB_URL="https://zquwffzeracrvpemlgtc.supabase.co",SB_KEY="sb_publishable_ExDEeB9yQOHJIOBF4zuBJA_nunxEoMK";

/* Blinds wie die große Tafel (fest seit 10.12.: L8 800/1600, L9 1000/2000) */
const LEVELS=[ /* 29.12. Tim: 150.000 Stack, Blinds 500/1000, 1000/2000, 1500/3000 und so weiter, 22 Min (cfg.min), BB-Ante ab Level 3 */
 {sb:500,bb:1000},{sb:1000,bb:2000},{sb:1500,bb:3000,ante:3000},{sb:2000,bb:4000,ante:4000},{sb:2500,bb:5000,ante:5000},
 {brk:10,note:"Pause"},
 {sb:3000,bb:6000,ante:6000},{sb:4000,bb:8000,ante:8000},{sb:5000,bb:10000,ante:10000},{sb:6000,bb:12000,ante:12000},
 {brk:10,note:""},
 {sb:8000,bb:16000,ante:16000},{sb:10000,bb:20000,ante:20000},{sb:12000,bb:24000,ante:24000},{sb:15000,bb:30000,ante:30000},
 {sb:20000,bb:40000,ante:40000},{sb:25000,bb:50000,ante:50000},{sb:30000,bb:60000,ante:60000},{sb:40000,bb:80000,ante:80000},
 {sb:50000,bb:100000,ante:100000},{sb:60000,bb:120000,ante:120000},{sb:80000,bb:160000,ante:160000},{sb:100000,bb:200000,ante:200000}
];
/* Turnier-Rechnung (Tim 22.11., fest): Entry 20 P = 15 Pot + 5 an Tim, Rebuy 15 P komplett Pot, Tim zahlt nie die 5 P. */
/* 25.12. Tim: erster Entry 15, zweiter Entry (Rebuy) 10, alles in den Pot; zweiter Entry in den ersten 3 Leveln. re = Preis Rebuy (leer = wie pot) */
/* 29.12.: Standard-Rechnung (Tim 22.11.): Entry 20 = 15 Pot + 5 an Tim, Rebuy 15, Rebuys bis Ende Level 8 */
const CFG0={fixPause:"",fixMin:10,title:"Tuesday Night Classic",sub:"Blue Chip Club · 150.000 Chips · BB-Ante ab Level 3",min:22,stack:150000,pot:15,re:"",fee:5,reBis:8,feeFree:["Tim"],showPot:true,
  angemeldet:["Tim","Jonny","P. Diddy","Zeno","Kevin","Magg","Niklas","Nico","Domi C"]};
const CLUB=["Simon","Linus","Tim","Manu","Niklas","Magg","Zeno","Jonny","P. Diddy","Max","Kevin","Oli","Benno","Domi C","Philipp","Felix","Nico","Chris","Tobi","Julian","Dede","Esben","Marco","Vici","Jan","Pasi","Timo","Viji","Severin"];

const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
let DEV=localStorage.getItem("bcc-turnier-dev");if(!DEV){DEV=rid();localStorage.setItem("bcc-turnier-dev",DEV);}

let LOG=new Map();
try{(JSON.parse(localStorage.getItem(LS)||"[]")||[]).forEach(e=>{if(e&&e.id)LOG.set(e.id,e);});}catch(e){}
const subs=[];let dirtyAt=0;
function save(){try{localStorage.setItem(LS,JSON.stringify([...LOG.values()]));}catch(e){}}
function changed(){save();dirtyAt=Date.now();subs.forEach(f=>{try{f();}catch(e){console.error(e);}});}
function merge(arr,fromNet){let n=0;(Array.isArray(arr)?arr:[arr]).forEach(e=>{if(e&&e.id&&e.type&&typeof e.t==="number"&&!LOG.has(e.id)){LOG.set(e.id,e);n++;}});if(n)changed();return n;}

/* ---------- Netz: Supabase Realtime + BroadcastChannel (gleicher Browser) ---------- */
let chan=null,sbc=null,net={ok:false,peers:0,last:0};
let bch=null;try{if(!Q.has("nobc"))bch=new BroadcastChannel("bcc-turnier-"+KEY);}catch(e){}
if(bch)bch.onmessage=m=>{const d=m.data||{};if(d.k==="ev")merge(d.p);else if(d.k==="hello")bch.postMessage({k:"ev",p:[...LOG.values()]});};
function send(kind,payload){
  if(bch)try{bch.postMessage({k:kind==="all"?"ev":kind,p:payload});}catch(e){}
  if(chan&&net.ok)try{chan.send({type:"broadcast",event:kind,payload:{from:DEV,p:payload}});}catch(e){}
}
function loadSb(){return window.supabase?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
async function connect(){
  try{await loadSb();}catch(e){setTimeout(connect,8000);return;}
  try{
    if(!sbc)sbc=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
    if(chan)try{sbc.removeChannel(chan);}catch(e){}
    chan=sbc.channel("bcc-turnier-"+KEY,{config:{broadcast:{self:false,ack:false},presence:{key:DEV}}});
    chan.on("broadcast",{event:"ev"},({payload})=>{net.last=Date.now();merge(payload&&payload.p,true);})
        .on("broadcast",{event:"all"},({payload})=>{net.last=Date.now();merge(payload&&payload.p,true);})
        .on("broadcast",{event:"hello"},()=>{net.last=Date.now();send("all",[...LOG.values()]);})
        .on("presence",{event:"sync"},()=>{try{net.peers=Object.keys(chan.presenceState()).filter(k=>k!==DEV).length;}catch(e){}changedNet();})
        .subscribe(st=>{net.ok=st==="SUBSCRIBED";changedNet();
          if(net.ok){try{chan.track({kind:window.TURNIER_ROLE||"?",at:Date.now()});}catch(e){}send("hello",{});send("all",[...LOG.values()]);}
          if(st==="CHANNEL_ERROR"||st==="TIMED_OUT"||st==="CLOSED"){net.ok=false;changedNet();clearTimeout(connect.t);connect.t=setTimeout(connect,4000);}});
  }catch(e){setTimeout(connect,8000);}
}
const netSubs=[];function changedNet(){netSubs.forEach(f=>{try{f(net);}catch(e){}});}
setInterval(()=>{if(LOG.size)send("all",[...LOG.values()]);},15000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){if(!net.ok)connect();else{send("hello",{});send("all",[...LOG.values()]);}}});
if(bch)bch.postMessage({k:"hello"});

function add(type,data){
  const e=Object.assign({id:rid(),t:Date.now(),type,dev:DEV,by:localStorage.getItem("bcc-turnier-who")||""},data||{});
  LOG.set(e.id,e);changed();send("ev",[e]);return e;
}

/* ---------- Ausrechnen ---------- */
const isBrk=l=>!!(l&&l.brk);
const rePrice=cfg=>(cfg.re===""||cfg.re==null||!(+cfg.re>=0))?+cfg.pot:+cfg.re;
let CUR=LEVELS; /* aktuelle Blindstruktur (Standard oder aus den Einstellungen) */
function levelNo(i){let n=0;for(let k=0;k<=i&&k<CUR.length;k++)if(!isBrk(CUR[k]))n++;return n;}
/* Blinds als Text: eine Zeile pro Level, „100/200“ oder „200/400/400“ (mit Ante), „Pause 10 Text“ */
function parseLevels(txt){const out=[];String(txt||"").split(/\n/).forEach(z=>{z=z.trim();if(!z)return;
  const b=z.match(/^pause\s*(\d+)?\s*(.*)$/i);if(b){out.push({brk:Math.max(1,+(b[1]||10)),note:(b[2]||"").replace(/^[·:\-\s]+/,"")});return;}
  let mn=0;z=z.replace(/(\d+)\s*min\w*/i,(a,m)=>{mn=+m;return"";});
  const n=(z.replace(/\./g,"").match(/\d+/g)||[]).map(Number);if(n.length>=2&&n[0]>0&&n[1]>0){const l={sb:n[0],bb:n[1]};if(n[2])l.ante=n[2];if(mn>0)l.min=mn;out.push(l);}});return out;}
function levelsText(L){return L.map(l=>isBrk(l)?"Pause "+l.brk+(l.note?" "+l.note:""):l.sb+"/"+l.bb+(l.ante?"/"+l.ante:"")+(l.min?" "+l.min+" Min":"")).join("\n");}
function compute(now){
  now=now||Date.now();
  const all=[...LOG.values()].sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));
  const undone=new Set();
  /* undo / redo: das letzte gewinnt */
  all.forEach(e=>{if(e.type==="undo")undone.add(e.ref);else if(e.type==="redo")undone.delete(e.ref);});
  let resetAt=0;all.forEach(e=>{if(e.type==="reset"&&!undone.has(e.id))resetAt=Math.max(resetAt,e.t);});
  const evs=all.filter(e=>!undone.has(e.id)&&e.t>=resetAt&&e.type!=="undo"&&e.type!=="redo"&&e.type!=="reset");
  const cfg=Object.assign({},CFG0);evs.forEach(e=>{if(e.type==="cfg")Object.assign(cfg,e.set||{});});
  CUR=Array.isArray(cfg.levels)&&cfg.levels.length?cfg.levels:LEVELS;const LEVELS_=CUR;
  const dur=i=>{const l=LEVELS_[i];return Math.max(1,(isBrk(l)?l.brk:(+l.min||+cfg.min||22)))*60000;};
  const last=LEVELS_.length-1;
  const ck={i:0,run:false,anchor:0,into:0,started:false,startedAt:0};
  /* feste Pause nach Uhrzeit (Tim 21.12.: 21 Uhr, 10 Min, egal welches Level): Levelzeit steht in dem Fenster */
  let W0=0,W1=0;const fpm=String(cfg.fixPause||"").match(/^(\d{1,2}):(\d{2})$/);
  if(fpm&&+cfg.fixMin>0){const st=evs.find(e=>e.type==="start");const d=new Date(st?st.t:now);d.setHours(+fpm[1],+fpm[2],0,0);W0=+d;W1=W0+(+cfg.fixMin)*60000;}
  const ov=(a,b)=>W1?Math.max(0,Math.min(b,W1)-Math.max(a,W0)):0;
  const norm=t=>{if(ck.run){let el=ck.into+(t-ck.anchor)-ov(ck.anchor,t);while(el>=dur(ck.i)&&ck.i<last){el-=dur(ck.i);ck.i++;}ck.into=Math.min(el,dur(ck.i));ck.anchor=t;}};
  const P=new Map(),order=[];const hist=[];
  const pl=n=>P.get(String(n||"").trim().toLowerCase());
  evs.forEach(e=>{
    switch(e.type){
      case "start":norm(e.t);if(!ck.run){ck.run=true;ck.anchor=e.t;if(!ck.started){ck.started=true;ck.startedAt=e.t;}}break;
      case "pause":norm(e.t);ck.run=false;break;
      case "next":norm(e.t);ck.i=Math.min(ck.i+1,last);ck.into=0;ck.anchor=e.t;break;
      case "prev":norm(e.t);ck.i=Math.max(ck.i-1,0);ck.into=0;ck.anchor=e.t;break;
      case "setlevel":norm(e.t);ck.i=Math.max(0,Math.min(last,e.i|0));ck.into=0;ck.anchor=e.t;break;
      case "addtime":norm(e.t);ck.into=Math.max(0,Math.min(dur(ck.i)-1000,ck.into-(+e.ms||0)));break;
      case "settime":norm(e.t);ck.into=Math.max(0,dur(ck.i)-Math.max(1000,+e.left||0));break;
      case "entry":{const k=String(e.name||"").trim().toLowerCase();if(!k)break;
        if(P.has(k)){/* doppelt eingetragen = wie Rebuy behandeln wäre falsch: ignorieren */break;}
        const free=(cfg.feeFree||[]).some(f=>f.toLowerCase()===k);
        const p={name:String(e.name).trim(),tisch:e.tisch||1,in:true,buys:[],kos:0,outAt:0,outBy:"",outLvl:0};
        p.buys.push({id:e.id,kind:"Entry",pay:e.pay==="offen"?"offen":"bar",pot:+cfg.pot,fee:free?0:+cfg.fee,t:e.t,paidAt:0});
        P.set(k,p);order.push(k);break;}
      case "rebuy":{const p=pl(e.name);if(!p)break;
        p.buys.push({id:e.id,kind:"Rebuy",pay:e.pay==="offen"?"offen":"bar",pot:rePrice(cfg),fee:0,t:e.t,paidAt:0});p.in=true;p.outAt=0;p.outBy="";break;}
      case "ko":{const p=pl(e.name);if(!p||!p.in)break;norm(e.t);p.in=false;p.outAt=e.t;p.outBy=e.from||"";p.outLvl=levelNo(ck.i);
        const w=pl(e.from);if(w)w.kos++;break;}
      case "move":{const p=pl(e.name);if(p)p.tisch=e.tisch||1;break;}
      case "paid":{P.forEach(p=>p.buys.forEach(b=>{if(b.id===e.ref&&b.pay==="offen"){b.pay="bar";b.paidAt=e.t;b.later=true;}}));break;}
    }
    hist.push(e);
  });
  norm(now);
  const fix=!!(W1&&ck.run&&now>=W0&&now<W1);
  const i=ck.i,lv=fix?{brk:+cfg.fixMin,note:"Feste Pause · "+cfg.fixPause+" Uhr",fix:true}:LEVELS_[i],left=fix?W1-now:Math.max(0,dur(i)-ck.into);
  const players=order.map(k=>P.get(k));
  const inP=players.filter(p=>p.in),outP=players.filter(p=>!p.in).sort((a,b)=>b.outAt-a.outAt);
  outP.forEach((p,k)=>{p.place=inP.length+k+1;});
  if(inP.length===1&&players.length>1)inP[0].place=1;
  let entries=0,rebuys=0,pot=0,fees=0,bar=0,offen=0;
  players.forEach(p=>{p.bar=0;p.offen=0;p.buys.forEach(b=>{entries++;if(b.kind==="Rebuy")rebuys++;pot+=b.pot;fees+=b.fee;const amt=b.pot+b.fee;if(b.pay==="offen"){p.offen+=amt;offen+=amt;}else{p.bar+=amt;bar+=amt;}});});
  /* nächste Pause */
  let toBreak=null;if(!isBrk(lv)){let ms=left;for(let k=i+1;k<LEVELS_.length;k++){if(isBrk(LEVELS_[k])){toBreak=ms;break;}ms+=dur(k);}
    if(W1&&ck.run&&now<W0&&(toBreak==null||W0-now<toBreak))toBreak=W0-now;}
  const lvlN=levelNo(i);
  const reOpen=isBrk(lv)?lvlN<cfg.reBis:lvlN<=cfg.reBis;
  const have=new Set(players.map(p=>p.name.toLowerCase()));const pending=(cfg.angemeldet||[]).filter(n=>!have.has(String(n).toLowerCase()));
  return {fix,fixW0:W0,pending,cfg,i,lv,lvlN,left,dur:fix?(+cfg.fixMin)*60000:dur(i),run:ck.run,started:ck.started,startedAt:ck.startedAt,next:fix?LEVELS_[i]:(LEVELS_[i+1]||null),nextN:fix?levelNo(i):levelNo(i+1),
    players,inP,outP,entries,rebuys,pot,fees,bar,offen,toBreak,reOpen,hist,undone,all,
    avg:inP.length?Math.round(cfg.stack*entries/inP.length):0,chips:cfg.stack*entries};
}

/* ---------- Hilfen ---------- */
const fmt=n=>Math.round(n).toLocaleString("de-DE");
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0");};
const hhmm=t=>new Date(t).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"});
function blinds(l){if(!l)return"";if(isBrk(l))return"Pause";return fmt(l.sb)+" / "+fmt(l.bb);}
function describe(e,c){
  const who=e.by?" · "+e.by:"";
  switch(e.type){
    case "entry":return`${e.name} eingetragen (Tisch ${e.tisch||1}, ${e.pay==="offen"?"offen":"bar"})`;
    case "rebuy":return`Rebuy ${e.name} (${e.pay==="offen"?"offen":"bar"})`;
    case "ko":return`Knockout ${e.name}${e.from?" durch "+e.from:""}`;
    case "move":return`${e.name} an Tisch ${e.tisch}`;
    case "paid":return`Offen bezahlt (${e.name||""})`;
    case "start":return"Uhr läuft";case "pause":return"Pause gedrückt";
    case "next":return"Level vor";case "prev":return"Level zurück";case "setlevel":return`Level gesetzt (${levelNo(e.i)})`;
    case "addtime":return(e.ms>0?"+":"−")+Math.abs(Math.round(e.ms/60000))+" Min";case "settime":return"Restzeit gesetzt "+mmss(e.left);
    case "cfg":return"Einstellungen geändert";case "reset":return"Turnier zurückgesetzt";
    case "clip":return"Clip "+(e.label||e.clip);case "clipstop":return"Clip gestoppt";case "intro":return"Spielervorstellung";case "wopen":return"Glücksrad geöffnet";case "spin":return"Glücksrad: "+e.winner+" an Tisch 1";case "wclose":return"Glücksrad geschlossen";case "skip":return"Skip";case "undo":return"Rückgängig";case "redo":return"Wiederhergestellt";
  }return e.type;
}
let wl=null;async function wakeLock(){try{if(navigator.wakeLock&&document.visibilityState==="visible"&&!wl){wl=await navigator.wakeLock.request("screen");wl.addEventListener("release",()=>{wl=null;});}}catch(e){}}
document.addEventListener("visibilitychange",wakeLock);document.addEventListener("pointerdown",wakeLock,{once:true});wakeLock();

window.TURNIER={KEY,KEY0,rePrice,DEV,LEVELS,levels:()=>CUR,parseLevels,levelsText,CFG0,CLUB,add,compute,merge,onChange:f=>subs.push(f),onNet:f=>netSubs.push(f),net:()=>net,connect,
  fmt,mmss,hhmm,blinds,describe,levelNo,isBrk,log:()=>[...LOG.values()]};
connect();
})();
