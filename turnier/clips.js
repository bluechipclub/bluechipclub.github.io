/* Kopie von /tafel/clips.js für /turnier/ (21.12.2026): Pfade zeigen auf /tafel/clips/. Ausgelöst über Ereignisse „clip“/„clipstop“ aus der App. */
/* Stream Deck: the phone remote sends {op:"clip",id}; the clip plays at once, full screen, with sound.
   Clips are downloaded one after another into memory when the board opens (see load()). */
(function(){
"use strict";
const css=document.createElement("style");
css.textContent=`
.clipov{position:fixed;left:0;top:0;width:100%;height:100%;z-index:80;background:#000;display:flex;align-items:center;justify-content:center;gap:4vw;opacity:0;transition:opacity .15s}
.clipov.on{opacity:1}
.clipov[hidden]{display:none}
.clipov .cbg{position:absolute;left:-5%;top:-5%;width:110%;height:110%;object-fit:cover;filter:blur(40px) brightness(.45) saturate(1.2);pointer-events:none}
.clipov .cv{position:relative;display:block;max-width:96%;max-height:94%;width:auto;height:auto;object-fit:contain;border-radius:1.2vw;box-shadow:0 3vh 8vh rgba(0,0,0,.8)}
.clipov.land .cv{width:96%;height:94%}
.clipov.port .cv{height:94%;width:auto;max-width:56%}
.clipov .ccap{position:relative;display:none;text-align:left;max-width:34vw}
.clipov.port .ccap{display:block}
.clipov .ccap .ey{font-family:var(--mono,monospace);font-size:1.6vw;letter-spacing:.3em;text-transform:uppercase;color:#e2b857}
.clipov .ccap h2{font-size:7vw;line-height:1;font-weight:800;color:#fff;margin-top:1vh;text-shadow:0 1vh 4vh rgba(0,0,0,.7)}
.clipov .ccap p{font-size:2.2vw;color:#f3d68f;margin-top:1.5vh;font-weight:650}
.clipov .crek{position:absolute;left:50%;top:3%;transform:translateX(-50%);z-index:3;text-align:center;padding:1.4vw 3vw;border-radius:1.4vw;background:linear-gradient(180deg,rgba(30,24,10,.92),rgba(12,10,6,.92));border:2px solid #e2b857;box-shadow:0 0 4vw rgba(226,184,87,.45);animation:crek 1.2s ease-out both}
.clipov .crek[hidden]{display:none}
.clipov .crek .ey{font-family:var(--mono,monospace);font-size:1.4vw;letter-spacing:.35em;text-transform:uppercase;color:#e2b857}
.clipov .crek b{display:block;font-size:4.2vw;line-height:1.05;font-weight:850;color:#fff;margin-top:.4vw}
.clipov .crek i{display:block;font-style:normal;font-size:2vw;color:#f3d68f;margin-top:.5vw;font-weight:650}
@keyframes crek{0%{opacity:0;transform:translate(-50%,-30%) scale(.8)}60%{opacity:1;transform:translate(-50%,0) scale(1.06)}100%{transform:translate(-50%,0) scale(1)}}
.clipov .cld{position:absolute;left:50%;bottom:6%;transform:translateX(-50%);z-index:4;display:flex;align-items:center;gap:1vw;padding:1vw 2vw;border-radius:99px;background:rgba(10,10,10,.8);border:1px solid rgba(226,184,87,.5);color:#f3d68f;font:700 1.6vw/1.2 var(--sans,system-ui)}
.clipov .cld[hidden]{display:none}
.clipov .cld i{width:1.6vw;height:1.6vw;border-radius:50%;border:.25vw solid rgba(226,184,87,.3);border-top-color:#e2b857;animation:cldr .8s linear infinite}
.clipov .cld small{font-weight:500;color:#bdbdb8}
@keyframes cldr{to{transform:rotate(360deg)}}
#clipUnlock{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:95;font:800 3vw/1.2 var(--sans,system-ui);padding:2.4vw 4vw;border-radius:1.6vw;border:2px solid #e2b857;background:rgba(10,10,10,.94);color:#f3d68f;box-shadow:0 2vh 6vh rgba(0,0,0,.8);cursor:pointer;text-align:center}
#clipUnlock small{display:block;font-size:1.4vw;font-weight:500;color:#bdbdb8;margin-top:.8vw}
#clipUnlock[hidden]{display:none}
`;
document.head.appendChild(css);
const ov=document.createElement("div");ov.className="clipov";ov.hidden=true;
ov.innerHTML='<video class="cbg" muted playsinline></video><div class="crek" hidden><div class="ey"></div><b></b><i></i></div><div class="ccap"><div class="ey">Blue Chip Club</div><h2></h2><p></p></div>';
document.body.appendChild(ov);
const bgv=ov.querySelector(".cbg");
const ub=document.createElement("button");ub.id="clipUnlock";ub.type="button";ub.innerHTML="";ub.hidden=true;ub.style.display="none"; /* 10.12. Tim: Ton-Knopf komplett weg. Jeder normale Tipp auf die Tafel gibt den Ton frei (unlockAll). */
document.body.appendChild(ub);
let CL={},cur=null,bgWas=false,hideT=null;
/* iPad/iPhone: only a video element that was started once by a finger tap may play sound later.
   So ALL clips play in this one element (pv); the tap on "Ton" unlocks it with a silent mini clip. */
const pv=document.createElement("video");pv.className="cv";pv.playsInline=true;pv.setAttribute("playsinline","");pv.setAttribute("webkit-playsinline","");pv.preload="auto";
ov.insertBefore(pv,ov.querySelector(".ccap"));
const ld=document.createElement("div");ld.className="cld";ld.hidden=true;ld.innerHTML='<i></i><b>Clip lädt …</b><small></small>';ov.appendChild(ld);
let pvOk=false;
/* 10.12. Fix: früher 20 versteckte Videos gleichzeitig vorgeladen -> Hostinger lieferte jeden Clip in 20-40 s, der angetippte Clip
   stand hinten in der Schlange und lud nicht. Jetzt: Clips nacheinander komplett in den Speicher laden (blob), Spieler am Tisch zuerst.
   Tippt jemand einen Clip, der noch nicht da ist, stoppt das Vorladen, damit dieser Clip die ganze Leitung bekommt. */
const PRE="/tafel/";const lite0=src=>/^clips\/[^/]+\.mp4$/.test(src)?src.replace("clips/","clips/lite/"):src;const lite=src=>PRE+lite0(src); /* 10.12.: kleine Fassung (640px, ~9 MB statt 42 MB für alle) */
let Q=[],qBusy=null,qAbort=null,qHold=false;
function today(){try{return (S&&S.players||[]).map(p=>String(p.name).toLowerCase());}catch(e){return [];}}
function own(c,names){const ps=Array.isArray(c.p)?c.p:[c.p];return ps.some(x=>names.includes(String(x).toLowerCase()));}
function queue(){const n=today();Q=Object.values(CL).filter(x=>!x.u&&!x.bad).sort((a,b)=>(own(b.c,n)?1:0)-(own(a.c,n)?1:0));pump();}
function pump(){
  if(qBusy||qHold)return;const x=Q.shift();if(!x)return;if(x.u){pump();return;}
  qBusy=x;const ac2=("AbortController" in window)?new AbortController():null;qAbort=ac2;
  const to=setTimeout(()=>{try{ac2&&ac2.abort();}catch(e){}},120000);
  fetch(x.fail?PRE+x.src:lite(x.src),ac2?{signal:ac2.signal}:{}).then(r=>{if(!r.ok)throw new Error(r.status);return r.blob();}).then(b=>{
    if(CL[x.c.id]===x&&b&&b.size>1000)x.u=URL.createObjectURL(b);
  }).catch(()=>{if(qHold)return;x.fail=(x.fail||0)+1;if(x.fail>=3)x.bad=1;}).finally(()=>{clearTimeout(to);qBusy=null;qAbort=null;
    if(!x.u&&!x.bad&&!qHold)Q.push(x);setTimeout(pump,x.u?50:3000);});
}
function hold(){qHold=true;if(qBusy&&qAbort){try{qAbort.abort();}catch(e){}}}
function release(){if(!qHold)return;qHold=false;setTimeout(queue,1500);}
function load(){
  fetch(PRE+"clips/clips.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.json()).then(j=>{
    (j.clips||[]).forEach(c=>{
      if(CL[c.id]&&CL[c.id].src===c.src){CL[c.id].c=c;return;}
      if(CL[c.id]&&CL[c.id].u)try{URL.revokeObjectURL(CL[c.id].u);}catch(e){}
      CL[c.id]={c,src:c.src,u:null};
    });
    queue();
  }).catch(()=>{});
}
load();setInterval(load,5*60000);
setInterval(()=>{if(!qBusy&&!qHold&&!cur)queue();},60000);
window.clipUrl=src=>{for(const k in CL){const x=CL[k];if(x.src===src&&x.u)return x.u;}return src;};
window.clipLoadState=()=>{const a=Object.values(CL);return {ready:a.filter(x=>x.u).length,total:a.length,busy:qBusy&&qBusy.c.id,hold:qHold};};
function unlockAll(){
  try{if(typeof ac==="function")ac();}catch(e){}
  if(pvOk||cur)return;
  try{pv.src=PRE+"clips/still.mp4";pv.dataset.src="";pv.muted=false;
    const p=pv.play();
    const ok=()=>{pvOk=true;ub.hidden=true;try{pv.pause();}catch(e){}};
    pvOk=true;ub.hidden=true;   // 10.12.: Knopf sofort weg – bei langsamem Netz blieb er stehen, obwohl der Tipp den Ton schon freigegeben hatte
    if(p&&p.then)p.then(ok).catch(e=>{if(e&&e.name==="NotAllowedError")pvOk=false;});else ok();
  }catch(e){}
  try{bgv.muted=true;bgv.play().then(()=>bgv.pause()).catch(()=>{});}catch(e){}
}
["touchend","pointerdown","click","keydown"].forEach(t=>addEventListener(t,unlockAll,true));


function duckOn(){try{if(typeof bg!=="undefined"&&bg&&!bg.paused){bgWas=true;bg.pause();}else bgWas=false;}catch(e){}
  try{if(typeof annAudio!=="undefined"&&annAudio)annAudio.pause();}catch(e){}
  document.querySelectorAll("#lobby video,#intro video").forEach(v=>{if(!v.paused){v.dataset.clipPaused="1";v.pause();}});}
function duckOff(){try{if(bgWas&&typeof bgResume==="function")bgResume();}catch(e){}bgWas=false;
  document.querySelectorAll('video[data-clip-paused="1"]').forEach(v=>{delete v.dataset.clipPaused;v.play().catch(()=>{});});}
function stop(){
  if(!cur)return false;
  cur=null;clearTimeout(hideT);
  try{pv.pause();}catch(e){}try{bgv.pause();bgv.removeAttribute("src");}catch(e){}
  ld.hidden=true;release();
  ov.classList.remove("on");setTimeout(()=>{if(!cur)ov.hidden=true;},160);
  duckOff();return true;
}
function play(id){
  const x=CL[id];if(!x){if(typeof toast==="function")toast("Clip „"+id+"“ nicht gefunden");return;}
  if(!cur)duckOn();
  ub.hidden=true;
  cur=x;const c=x.c;clearTimeout(hideT);
  try{pv.pause();}catch(e){}
  const url=x.u||lite(c.src);   // fertig geladen = sofort aus dem Speicher, sonst direkt vom Server (Vorladen pausiert)
  if(!x.u)hold();
  if(pv.dataset.src!==url){pv.src=url;pv.dataset.src=url;}
  try{pv.currentTime=0;}catch(e){}
  pv.muted=false;pv.volume=1;
  ov.querySelector("h2").textContent=c.p==="Alle"?"":c.p;ov.querySelector("p").textContent=c.t||"";
  {const r=ov.querySelector(".crek"),k=c.rekord;r.hidden=!k;if(k){r.querySelector(".ey").textContent=k.ey||"🏆 Neuer Hausrekord";r.querySelector("b").textContent=k.title||"";r.querySelector("i").textContent=k.text||"";r.style.animation="none";void r.offsetWidth;r.style.animation="";}}
  const setPort=()=>{const pt=pv.videoHeight>pv.videoWidth;ov.classList.toggle("port",pt);ov.classList.toggle("land",!pt&&pv.videoWidth>0);};setPort();pv.onloadedmetadata=setPort;
  ov.hidden=false;void ov.offsetWidth;ov.classList.add("on");
  pv.onended=()=>{if(cur===x)stop();};
  const p=pv.play();
  if(p&&p.catch)p.catch(()=>{ // browser blocked sound: play silent instead and ask for one tap
    if(cur!==x)return;pv.muted=true;pv.play().catch(()=>{});
    pvOk=false;});
  try{if(x.u){bgv.src=x.u;bgv.currentTime=0;bgv.play().catch(()=>{});}else{bgv.removeAttribute("src");}}catch(e){}  // Hintergrund nur aus dem Speicher, sonst lädt der Clip doppelt
  ld.hidden=pv.readyState>=3;
  const arm=()=>{clearTimeout(hideT);hideT=setTimeout(()=>{if(cur===x)stop();},((isFinite(pv.duration)&&pv.duration?pv.duration:60)+3)*1000);};
  pv.onplaying=()=>{if(cur!==x)return;ld.hidden=true;arm();};pv.onwaiting=()=>{if(cur===x)ld.hidden=false;};
  arm();
  clearTimeout(play.slow);play.slow=setTimeout(()=>{if(cur===x&&pv.readyState<3)ld.querySelector("small").textContent="Netz ist langsam – Clip kommt gleich";},6000);
  ld.querySelector("small").textContent="";
}
window.clipStop=stop;window.clipPlaying=()=>!!cur;window.clipHas=id=>!!CL[id];
window.clipCmd=function(c){
  if(c._ts&&Date.now()/1000-c._ts>30)return;   // a tap from long ago (reconnect) is not played
  if(c.op==="clipstop"){stop();return;}
  play(c.id);
};
addEventListener("keydown",e=>{if(e.key==="Escape"&&cur)stop();});
ov.addEventListener("click",stop);
})();
