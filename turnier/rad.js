/* Glücksrad-Auslosung Tisch 1 (21.12.2026, Tim). Die App entscheidet den Gewinner und schickt „spin“,
   die Tafel dreht das Rad genau dorthin, zeigt die Figur des Gewinners und spielt danach seinen Clip. */
(function(){
"use strict";
const T=window.TURNIER;
const FIG=["benno","chris","domi-c","jan","kevin","manu","nico","niklas","pasi","tim","zeno"];
const AV=["anonym","benno","chris","dede","domi-c","jan","jonny","kevin","magg","manu","max","nico","niklas","oli","p-diddy","pasi","patrick-schroeder","philipp","severin","tim","tobi","zeno"];
function slug(n){let s=String(n||"").toLowerCase().trim().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  if(s==="schroeder"||s==="patrick")s="patrick-schroeder";if(s==="niki")s="niklas";return s;}
const KOPF=["benno","chris","domi-c","jonny","kevin","magg","manu","nico","niklas","oli","p-diddy","pasi","philipp","severin","tim","vijii","zeno"];
function headSrc(n){const s=slug(n);if(KOPF.includes(s))return"/turnier/koepfe/"+s+".webp";if(AV.includes(s))return"/tafel/karten/av/"+s+".jpg";return null;}
const IMC={};function headIm(n){const src=headSrc(n);if(!src)return null;let i=IMC[src];if(!i){i=new Image();i.onload=()=>{if(segs.length)draw();};i.src=src;IMC[src]=i;}return i.complete&&i.naturalWidth?i:null;}
function img(n){const s=slug(n);if(FIG.includes(s))return{src:"/tafel/figuren/"+s+".webp",fig:true};const h=headSrc(n);if(h)return{src:h,fig:false};return null;}

const css=document.createElement("style");css.textContent=`
#rad{position:fixed;inset:0;z-index:70;background:radial-gradient(1300px 900px at 50% 55%,#14307a 0%,#0a1638 38%,#050814 70%,#020204 100%);display:none;font-family:Geist,system-ui,sans-serif;color:#f4f4f2;overflow:hidden}
#rad.on{display:block}
#rad .rw{position:absolute;left:50%;top:57%;width:72vh;height:72vh;transform:translate(-50%,-50%)}
#rad #radCv{width:100%;height:100%;display:block;position:relative;will-change:transform;transform:translateZ(0)}
#rad .rw::before{content:"";position:absolute;inset:-1.2vh;border-radius:50%;box-shadow:0 0 0 .5vh rgba(243,214,143,.9),0 0 5vh 1vh rgba(226,184,87,.55),0 0 14vh 3vh rgba(47,107,255,.45),0 4vh 8vh rgba(0,0,0,.8);animation:radRing 2.4s ease-in-out infinite}
@keyframes radRing{50%{box-shadow:0 0 0 .5vh #fff3cf,0 0 8vh 2vh rgba(243,214,143,.75),0 0 18vh 4vh rgba(47,107,255,.6),0 4vh 8vh rgba(0,0,0,.8)}}
#rad .rays{position:absolute;left:50%;top:57%;width:220vmax;height:220vmax;margin:-110vmax 0 0 -110vmax;background:repeating-conic-gradient(from 0deg,rgba(243,214,143,.10) 0deg 6deg,transparent 6deg 18deg);animation:radRays 90s linear infinite;will-change:transform;-webkit-mask:radial-gradient(circle,#000 0,transparent 55%);mask:radial-gradient(circle,#000 0,transparent 55%)}
@keyframes radRays{to{transform:rotate(360deg)}}
#rad .stars{position:absolute;inset:0;pointer-events:none}
#rad .stars i{position:absolute;width:.5vh;height:.5vh;border-radius:50%;background:#f3d68f;box-shadow:0 0 1.2vh #f3d68f;animation:radTw 3s ease-in-out infinite;opacity:.2}
@keyframes radTw{50%{opacity:1;transform:scale(1.8)}}
#rad .flash{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.95),rgba(243,214,143,.6) 25%,rgba(47,107,255,.25) 50%,transparent 75%);opacity:0}
#rad .flash.go{animation:radFl .9s ease-out}
@keyframes radFl{0%{opacity:1}100%{opacity:0}}
#rad .pin{position:absolute;left:50%;top:-2.6vh;transform:translateX(-50%);width:0;height:0;border-left:2.6vh solid transparent;border-right:2.6vh solid transparent;border-top:5.4vh solid #f3d68f;filter:drop-shadow(0 .6vh 1vh rgba(0,0,0,.7));z-index:2}
#rad .hub{position:absolute;left:50%;top:50%;width:15vh;height:15vh;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#2f6bff 0 44%,#fff 44% 48%,#2f6bff 48% 60%,#173a99 60%);box-shadow:0 0 0 .6vh #e2b857,0 1vh 3vh rgba(0,0,0,.6)}
#rad .ttl{position:absolute;top:3vh;left:0;right:0;text-align:center;font-size:2.4vh;letter-spacing:.42em;text-transform:uppercase;font-weight:700;background:linear-gradient(90deg,#9c7a2f,#f3d68f,#fff,#f3d68f,#9c7a2f);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:radSh 4s linear infinite}
@keyframes radSh{to{background-position:-200% 0}}
#rad .sub{position:absolute;top:6.6vh;left:0;right:0;text-align:center;font-size:4.6vh;font-weight:700;letter-spacing:-.01em}
#rad .col{position:absolute;top:16vh;bottom:6vh;width:20vw;padding:2vh 1.6vw;border:1px solid rgba(226,184,87,.35);border-radius:2.4vh;background:linear-gradient(180deg,rgba(23,58,153,.35),rgba(5,8,20,.6));box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 2vh 6vh rgba(0,0,0,.5)}
#rad .col li img{width:4.2vh;height:4.2vh;border-radius:50%;object-fit:cover;border:.25vh solid #e2b857;margin-right:1vw;flex:none}
#rad .col li span{display:flex;align-items:center}
#rad .c1{left:3vw}#rad .c2{right:3vw}
#rad .col h3{font-size:2vh;letter-spacing:.24em;text-transform:uppercase;color:#e2b857;margin-bottom:1.6vh}
#rad .col li{list-style:none;font-size:3vh;font-weight:600;padding:.7vh 0;border-top:1px solid rgba(255,255,255,.06);display:flex;justify-content:space-between;gap:1vw}
#rad .col li small{font-size:1.8vh;color:#8fb0ff;font-weight:500;align-self:center}
#rad .col li.new{color:#f3d68f;animation:radIn .6s ease}
@keyframes radIn{from{transform:translateX(-2vw);opacity:0}to{transform:none;opacity:1}}
#rad .win{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0;transition:opacity .4s}
#rad .win.on{opacity:1}
#rad .win .box{display:flex;align-items:flex-end;gap:3vw;background:rgba(5,8,20,.95);border:1px solid #9c7a2f;border-radius:3vh;padding:4vh 5vw;box-shadow:0 0 0 1px rgba(243,214,143,.2),0 4vh 12vh rgba(0,0,0,.8),0 0 10vh rgba(226,184,87,.25)}
#rad .win img{height:42vh;width:auto;object-fit:contain;filter:drop-shadow(0 2vh 3vh rgba(0,0,0,.6))}
#rad .win img.av{height:34vh;width:34vh;border-radius:50%;object-fit:cover;border:.7vh solid #e2b857;box-shadow:0 0 0 1.2vh rgba(47,107,255,.35),0 0 8vh rgba(243,214,143,.6)}
#rad .win .ey{font-size:2.4vh;letter-spacing:.4em;text-transform:uppercase;color:#e2b857;font-weight:600}
#rad .win .nm{font-size:13vh;font-weight:800;line-height:1;margin-top:1vh;background:linear-gradient(180deg,#fff,#f3d68f);-webkit-background-clip:text;background-clip:text;color:transparent}
#rad .win .tb{display:inline-block;margin-top:2.4vh;font-size:3.4vh;font-weight:700;padding:1vh 2.4vh;border-radius:1.4vh;background:#2f6bff;color:#fff;letter-spacing:.06em}
#rad .win.on .walk{animation:radWalk 1.1s cubic-bezier(.2,.8,.2,1) both}
@keyframes radWalk{0%{transform:translateX(-60vw) rotate(-6deg)}40%{transform:translateX(-30vw) rotate(5deg)}70%{transform:translateX(-6vw) rotate(-4deg)}100%{transform:none}}
#rad .win.on .pop{animation:radPop .7s .5s cubic-bezier(.2,1.4,.4,1) both}
@keyframes radPop{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}
#rad .burst{position:absolute;inset:0;pointer-events:none}
#rad .done{position:absolute;left:50%;bottom:4vh;transform:translateX(-50%);font-size:2.4vh;color:#8c8c88}
`;document.head.appendChild(css);
const el=document.createElement("div");el.id="rad";el.innerHTML='<div class="rays"></div><div class="stars" id="radStars"></div><div class="ttl">Blue Chip Club · Auslosung</div><div class="sub" id="radSub">Wer kommt an Tisch 1?</div><div class="col c1"><h3>Tisch 1</h3><ul id="radT1"></ul></div><div class="col c2"><h3>Tisch 2</h3><ul id="radT2"></ul></div><div class="rw"><div class="pin"></div><canvas id="radCv" width="1200" height="1200"></canvas><div class="hub"></div></div><canvas class="burst" id="radBurst"></canvas><div class="flash" id="radFlash"></div><div class="win" id="radWin"><div class="box"><div class="walk" id="radImg"></div><div class="pop"><div class="ey">Tisch 1</div><div class="nm" id="radNm"></div><div class="tb">Platz am Tisch 1</div></div></div></div><div class="done" id="radDone"></div>';
document.body.appendChild(el);
{const st=el.querySelector("#radStars");for(let i=0;i<46;i++){const x=document.createElement("i");x.style.left=Math.random()*100+"%";x.style.top=Math.random()*100+"%";x.style.animationDelay=(Math.random()*3).toFixed(2)+"s";st.appendChild(x);}}
const cv=el.querySelector("#radCv"),cx=cv.getContext("2d");
let skipF=false,revealT=null,curEv=null,segs=[],rot=0,anim=null,state=null,seen=new Set(),boot=Date.now();let parts=[],bAnim=null;

function applyRot(){cv.style.transform="translateZ(0) rotate("+rot+"rad)";}
function draw(){applyRot();
  const W=cv.width,R=W/2-14;cx.clearRect(0,0,W,W);cx.save();cx.translate(W/2,W/2);
  const n=Math.max(1,segs.length),a=2*Math.PI/n;
  cx.beginPath();cx.arc(0,0,R+10,0,2*Math.PI);cx.fillStyle="#e2b857";cx.fill();
  for(let i=0;i<n;i++){const s=segs[i];if(!s)break;
    const a0=i*a-Math.PI/2,a1=a0+a;
    cx.beginPath();cx.moveTo(0,0);cx.arc(0,0,R,a0,a1);cx.closePath();
    const g=cx.createRadialGradient(0,0,R*.15,0,0,R);
    if(i%2===0){g.addColorStop(0,"#2f6bff");g.addColorStop(1,"#173a99");}else{g.addColorStop(0,"#16181f");g.addColorStop(1,"#0a0b10");}
    cx.fillStyle=g;cx.fill();cx.strokeStyle="rgba(243,214,143,.55)";cx.lineWidth=3;cx.stroke();
    cx.save();cx.rotate(a0+a/2);
    /* Comic-Kopf außen am Feld, dreht mit */
    const hr=Math.max(26,Math.min(62,a*R*.36)),hx=R-hr-18;
    cx.beginPath();cx.arc(hx,0,hr+5,0,2*Math.PI);cx.fillStyle="#e2b857";cx.fill();
    cx.save();cx.beginPath();cx.arc(hx,0,hr,0,2*Math.PI);cx.clip();
    const im=headIm(s.n);
    if(im){cx.translate(hx,0);cx.rotate(Math.PI/2);cx.drawImage(im,-hr,-hr,hr*2,hr*2);}
    else{cx.fillStyle="#173a99";cx.fillRect(hx-hr,-hr,hr*2,hr*2);cx.fillStyle="#f3d68f";cx.font="800 "+Math.round(hr*1.05)+"px Geist, system-ui, sans-serif";cx.textAlign="center";cx.textBaseline="middle";cx.translate(hx,0);cx.rotate(Math.PI/2);cx.fillText(String(s.n).charAt(0).toUpperCase(),0,2);}
    cx.restore();
    cx.textAlign="right";cx.textBaseline="middle";
    const fs=Math.min(48,Math.max(20,a*R*.36));cx.font="700 "+fs+"px Geist, system-ui, sans-serif";
    cx.shadowColor="rgba(0,0,0,.7)";cx.shadowBlur=8;
    cx.fillStyle=i%2===0?"#ffffff":"#f3d68f";cx.fillText(s.n+(s.x2?" ×2":""),hx-hr-16,0);cx.restore();}
  for(let i=0;i<24;i++){const b=i*2*Math.PI/24;cx.beginPath();cx.arc(Math.cos(b)*(R+4),Math.sin(b)*(R+4),6,0,2*Math.PI);cx.fillStyle=i%2?"#fff7dc":"#9c7a2f";cx.fill();}
  cx.restore();
}
function list(id,arr,lastNew){const u=el.querySelector(id);u.innerHTML="";arr.forEach((x,k)=>{const li=document.createElement("li");if(lastNew&&k===arr.length-1)li.className="new";const b=document.createElement("span");const hs=headSrc(x.n);if(hs){const im=document.createElement("img");im.src=hs;b.appendChild(im);}b.appendChild(document.createTextNode(x.n));li.appendChild(b);if(x.tag){const s=document.createElement("small");s.textContent=x.tag;li.appendChild(s);}u.appendChild(li);});}
function derive(){
  const all=T.log().slice().sort((a,b)=>a.t-b.t);let open=null,spins=[],closed=false,undone=new Set();
  all.forEach(e=>{if(e.type==="undo")undone.add(e.ref);else if(e.type==="redo")undone.delete(e.ref);});
  all.forEach(e=>{if(undone.has(e.id))return;if(e.type==="wopen"){open=e;spins=[];closed=false;}else if(e.type==="spin"&&open)spins.push(e);else if(e.type==="wclose"&&open)closed=true;});
  if(!open||closed)return null;
  const drawn=spins.map(s=>s.winner);
  const rest=(open.names||[]).filter(x=>!drawn.includes(x.n));
  return {open,spins,drawn,rest};
}
function segsFor(rest){const out=[];rest.forEach(x=>{out.push({n:x.n,x2:false});});rest.filter(x=>x.x2).forEach(x=>out.push({n:x.n,x2:true}));
  /* doppelte Namen gegenüber anordnen */
  const a=out.filter(s=>!s.x2),b=out.filter(s=>s.x2);const r=[];const m=Math.max(a.length,b.length);
  const half=Math.ceil(a.length/2);const first=a.slice(0,half),second=a.slice(half);
  first.forEach(s=>r.push(s));b.forEach(s=>r.push(s));second.forEach(s=>r.push(s));return r.length?r:out;}
function showLists(st,lastNew){
  const o=st.open;const t1=(o.fix1||[]).map(n=>({n,tag:"Dealer"})).concat(st.drawn.map(n=>({n})));
  const full=st.drawn.length>=(o.t1n||7);
  const t2=(o.fix2||[]).map(n=>({n,tag:"Dealer"})).concat(full?st.rest.map(x=>({n:x.n})):[]);
  list("#radT1",t1,lastNew);list("#radT2",t2,false);
  el.querySelector("#radSub").textContent=full?"Die Tische stehen":"Ziehung "+(st.drawn.length+1)+" von "+(o.t1n||7)+" · Tisch 1";
  el.querySelector("#radDone").textContent=full?"Alle anderen spielen an Tisch 2":"";
}
function render(st){if(!st){el.classList.remove("on");return;}el.classList.add("on");if(anim)return;segs=segsFor(st.rest);draw();showLists(st,false);}

/* Konfetti in Blau/Gold */
const bc=el.querySelector("#radBurst"),bx=bc.getContext("2d");
let rings=[];
function boom(x,y,n,big){const C=["#e2b857","#f3d68f","#fff3cf","#2f6bff","#8fb0ff","#ffffff"];
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(big?8:5)+Math.random()*(big?22:14);const chip=Math.random()<.22;
    parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(big?5:3),r:(chip?9:3)+Math.random()*(chip?6:6),c:C[i%C.length],l:80+Math.random()*80,L:160,rot:Math.random()*6,chip,spark:!chip&&Math.random()<.5});}
  rings.push({x,y,r:10,l:40,big});}
function burst(final){bc.width=innerWidth;bc.height=innerHeight;
  const f=el.querySelector("#radFlash");f.classList.remove("go");void f.offsetWidth;f.classList.add("go");
  boom(bc.width/2,bc.height*.5,final?320:260,true);
  const extra=final?7:3;for(let k=0;k<extra;k++)setTimeout(()=>boom(bc.width*(.15+Math.random()*.7),bc.height*(.15+Math.random()*.5),final?140:90,false),250+k*(final?320:380));
  if(bAnim)return;
  const step=()=>{bx.clearRect(0,0,bc.width,bc.height);
    rings.forEach(g=>{g.r+=g.big?38:24;g.l--;bx.beginPath();bx.arc(g.x,g.y,g.r,0,2*Math.PI);bx.strokeStyle="rgba(243,214,143,"+(g.l/40*.8)+")";bx.lineWidth=g.big?10:6;bx.stroke();});rings=rings.filter(g=>g.l>0);
    bx.globalCompositeOperation="lighter";
    parts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.32;p.vx*=.982;p.vy*=.99;p.l--;p.rot+=.18;if(p.l<=0)return;const al=Math.min(1,p.l/40);bx.globalAlpha=al;
      if(p.chip){bx.save();bx.translate(p.x,p.y);bx.scale(1,Math.abs(Math.cos(p.rot)));bx.beginPath();bx.arc(0,0,p.r,0,2*Math.PI);bx.fillStyle=p.c==="#2f6bff"||p.c==="#8fb0ff"?"#2f6bff":"#e2b857";bx.fill();bx.lineWidth=p.r*.35;bx.setLineDash([p.r*.5,p.r*.5]);bx.strokeStyle="#fff";bx.stroke();bx.setLineDash([]);bx.restore();}
      else if(p.spark){bx.strokeStyle=p.c;bx.lineWidth=p.r*.6;bx.beginPath();bx.moveTo(p.x,p.y);bx.lineTo(p.x-p.vx*2.2,p.y-p.vy*2.2);bx.stroke();}
      else{bx.save();bx.translate(p.x,p.y);bx.rotate(p.rot);bx.fillStyle=p.c;bx.fillRect(-p.r,-p.r/2,p.r*2,p.r);bx.restore();}});
    bx.globalAlpha=1;bx.globalCompositeOperation="source-over";
    parts=parts.filter(p=>p.l>0&&p.y<bc.height+40);
    if(parts.length||rings.length)bAnim=requestAnimationFrame(step);else{bAnim=null;bx.clearRect(0,0,bc.width,bc.height);}};
  bAnim=requestAnimationFrame(step);}

function spinTo(st,ev){
  const before=st.rest.concat(st.open.names.filter(x=>x.n===ev.winner&&!st.rest.some(r=>r.n===x.n)));
  segs=segsFor(before);draw();
  const idx=segs.map((s,i)=>s.n===ev.winner?i:-1).filter(i=>i>=0);if(!idx.length){render(derive());return;}
  const k=idx[Math.floor(Math.random()*idx.length)],n=segs.length,a=2*Math.PI/n;
  /* Segment k soll oben unter dem Zeiger stehen: rot + k*a + a/2 = 0 (mod 2π) */
  const jitter=(Math.random()-.5)*a*.6;
  let target=-(k*a+a/2)+jitter;const base=rot%(2*Math.PI);
  target=rot-base+target;while(target<rot+2*Math.PI*6)target+=2*Math.PI;
  const from=rot,dur=6500,t0=performance.now();
  const ease=t=>1-Math.pow(1-t,4);
  anim=true;skipF=false;
  const step=now=>{let t=Math.min(1,(now-t0)/dur);if(skipF)t=1;rot=from+(target-from)*ease(t);applyRot();if(t<1)requestAnimationFrame(step);else{rot=target;reveal(ev);}};
  requestAnimationFrame(step);
}
function reveal(ev){
  const w=el.querySelector("#radWin"),box=el.querySelector("#radImg");box.innerHTML="";
  const im=img(ev.winner);if(im){const i=document.createElement("img");i.src=im.src;if(!im.fig)i.className="av";box.appendChild(i);}
  el.querySelector("#radNm").textContent=ev.winner;
  curEv=ev;const st=derive();const final=!!(st&&st.drawn.length>=(st.open.t1n||7));
  w.classList.add("on");burst(final);
  if(st)showLists(st,true);
  const fin=withClip=>{clearTimeout(revealT);if(curEv!==ev)return;curEv=null;w.classList.remove("on");anim=null;
    const st2=derive();render(st2);
    /* danach der Clip des Spielers (falls vorhanden) */
    if(withClip&&ev.clip&&window.clipCmd)window.clipCmd({op:"clip",id:ev.clip});};
  const skipped=skipF;skipF=false;revealFin=fin;revealT=setTimeout(()=>fin(!skipped),skipped?1500:5200);
}
let revealFin=null;
/* Skip (Tim 21.12.): Rad dreht → sofort anhalten (kein Clip), Gewinner steht da → weg, Clip läuft → Clip aus */
function skip(){if(anim&&curEv&&revealFin){revealFin(false);return;}if(anim){skipF=true;return;}if(window.clipPlaying&&window.clipPlaying()&&window.clipStop)window.clipStop();}
window.radSkip=skip;
function tick(){
  const st=derive();
  const evs=T.log().filter(e=>e.type==="spin"||e.type==="wopen"||e.type==="skip").sort((a,b)=>a.t-b.t);
  let fresh=null;evs.forEach(e=>{if(seen.has(e.id))return;seen.add(e.id);if(e.type==="skip"){if(Date.now()-boot>2500&&Date.now()-e.t<20000)skip();return;}if(e.type==="spin"&&Date.now()-boot>2500&&Date.now()-e.t<60000)fresh=e;});
  if(fresh&&st&&!anim){const before={open:st.open,drawn:st.drawn.filter(n=>n!==fresh.winner),rest:st.rest};
    el.classList.add("on");showLists(before,false);spinTo(before,fresh);return;}
  render(st);
}
T.log().forEach(e=>seen.add(e.id));
T.onChange(tick);setTimeout(tick,300);
window.radSlug=slug;
})();
