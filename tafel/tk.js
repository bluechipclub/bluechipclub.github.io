/* Tafel-Schlüssel (13.12.2026, Tim: „Der Echtzeitkanal der Tafel darf nicht mitgelesen werden.“)
   Alles, was Tafel, Fernseher und Handy über Supabase Realtime schicken, wird hier mit AES-GCM (256 Bit) verschlüsselt.
   Der Schlüssel steht NIE im Repo. Er kommt einmal pro Gerät über einen Link mit #k=… (der Teil nach # geht an keinen Server)
   und liegt danach nur im Browser (localStorage "bcc-tafel-key"). Ohne Schlüssel sendet ein Gerät nichts und zeigt nichts an.
   Nachrichten ohne gültige Verschlüsselung werden ignoriert, fremde Befehle kommen also auch nicht durch. */
(function(){
"use strict";
var LSK="bcc-tafel-key",raw="",ck=null;
function clean(s){return String(s||"").trim().replace(/[^A-Za-z0-9_-]/g,"");}
try{raw=localStorage.getItem(LSK)||"";}catch(e){}
try{var m=/[#&]k=([A-Za-z0-9_-]{16,128})/.exec(location.hash);
  if(m){raw=m[1];try{localStorage.setItem(LSK,raw);}catch(e){}
    var h=location.hash.replace(/[#&]?k=[A-Za-z0-9_-]+/,"").replace(/^#&/,"#");
    history.replaceState(null,"",location.pathname+location.search+(h&&h!=="#"?h:""));}}catch(e){}
var te=new TextEncoder(),td=new TextDecoder();
function b64(u8){var s="";for(var i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function unb64(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
function key(){if(!raw||!window.crypto||!crypto.subtle)return Promise.reject(new Error("kein Schlüssel"));
  if(!ck)ck=crypto.subtle.digest("SHA-256",te.encode("bcc-tafel|"+raw)).then(function(d){return crypto.subtle.importKey("raw",d,"AES-GCM",false,["encrypt","decrypt"]);});
  return ck;}
var CAN_Z=typeof CompressionStream==="function"&&typeof DecompressionStream==="function";
function pipe(u8,T){return new Response(new Blob([u8]).stream().pipeThrough(new T("deflate-raw"))).arrayBuffer().then(function(b){return new Uint8Array(b);});}
function enc(obj){var data=te.encode(JSON.stringify(obj));
  return (CAN_Z?pipe(data,CompressionStream):Promise.resolve(data)).then(function(body){
    return key().then(function(k){var iv=crypto.getRandomValues(new Uint8Array(12));
      return crypto.subtle.encrypt({name:"AES-GCM",iv:iv},k,body).then(function(c){var o=new Uint8Array(12+c.byteLength);o.set(iv,0);o.set(new Uint8Array(c),12);
        return CAN_Z?{x:b64(o),z:1}:{x:b64(o)};});});});}
function dec(p){if(!p||typeof p.x!=="string")return Promise.resolve(null);
  return key().then(function(k){var u=unb64(p.x);return crypto.subtle.decrypt({name:"AES-GCM",iv:u.subarray(0,12)},k,u.subarray(12));})
    .then(function(b){b=new Uint8Array(b);if(!p.z)return b;if(!CAN_Z)throw new Error("Browser zu alt");return pipe(b,DecompressionStream);})
    .then(function(b){return JSON.parse(td.decode(b));});}
/* 14.12.2026 Tim (Turnier läuft): „scheiß auf Schlüssel“ – Verschlüsselung AUS. Alles wird im Klartext gesendet, kein Gerät braucht einen Schlüssel.
   Verschlüsselte Nachrichten (alte Geräte mit Schlüssel) werden weiter gelesen, wenn ein Schlüssel da ist. Wieder einschalten: OFF=false. */
var OFF=true;
function wrap(ch){if(!ch||ch.__tk)return ch;ch.__tk=1;
  var on=ch.on,send=ch.send,rq=Promise.resolve(),sq=Promise.resolve();
  ch.on=function(type,filter,cb){
    if(type==="broadcast"&&typeof cb==="function"){var inner=cb;
      cb=function(msg){if(!msg||!msg.payload)return;var p=msg.payload;
        if(typeof p.x!=="string"){if(OFF)rq=rq.then(function(){inner(msg);}).catch(function(){});return;}
        if(!raw)return;
        rq=rq.then(function(){return dec(p);}).then(function(o){if(o&&typeof o==="object"){var m2={};for(var k in msg)m2[k]=msg[k];m2.payload=o;inner(m2);}}).catch(function(){});};}
    return on.call(this,type,filter,cb);};
  ch.send=function(a){
    if(a&&a.type==="broadcast"){var self=this;
      if(OFF){sq=sq.then(function(){return send.call(self,a);}).catch(function(){return "fehler";});return sq;}
      if(!raw)return Promise.resolve("kein-schluessel");
      sq=sq.then(function(){return enc(a.payload||{});}).then(function(x){var b={};for(var k in a)b[k]=a[k];b.payload=x;return send.call(self,b);}).catch(function(){return "fehler";});
      return sq;}
    return send.apply(this,arguments);};
  return ch;}
function set(s){s=clean(s);if(s.length<16)return false;raw=s;ck=null;try{localStorage.setItem(LSK,s);}catch(e){}return true;}
function link(u){return raw?String(u).replace(/#.*$/,"")+"#k="+raw:u;}
/* Eingabefeld im Tafel-Design, wenn der Schlüssel fehlt (keine Browser-Popups) */
function ask(opts){opts=opts||{};if(OFF||raw||document.getElementById("tkAsk"))return;
  var d=document.createElement("div");d.id="tkAsk";
  d.setAttribute("style","position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:rgba(7,7,7,.97);color:#f4f4f2;font-family:Geist,system-ui,-apple-system,sans-serif;text-align:center;padding:24px");
  d.innerHTML='<div style="max-width:460px;width:100%"><div style="font:600 12px ui-monospace,monospace;letter-spacing:.35em;color:#e2b857;text-transform:uppercase">Blue Chip Club</div>'+
    '<div style="font-size:26px;font-weight:600;margin:14px 0 10px">Tafel-Schlüssel fehlt</div>'+
    '<div style="color:#8c8c88;font-size:15px;line-height:1.5;margin-bottom:18px">Die Tafel ist verschlüsselt. Öffne auf diesem Gerät einmal den Link mit Schlüssel von Tim oder füge den Schlüssel hier ein.</div>'+
    '<input id="tkIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Schlüssel" style="width:100%;box-sizing:border-box;padding:14px 16px;border-radius:12px;border:1px solid #242424;background:#111;color:#f4f4f2;font:16px ui-monospace,monospace">'+
    '<div id="tkErr" style="color:#e5675c;font-size:14px;min-height:20px;margin-top:8px"></div>'+
    '<button id="tkOk" type="button" style="margin-top:6px;width:100%;padding:14px;border:0;border-radius:12px;background:#e2b857;color:#070707;font-weight:600;font-size:16px">Speichern</button></div>';
  (document.body||document.documentElement).appendChild(d);
  document.getElementById("tkOk").onclick=function(){var v=document.getElementById("tkIn").value;var mm=/k=([A-Za-z0-9_-]+)/.exec(v);if(mm)v=mm[1];
    if(set(v)){location.reload();}else document.getElementById("tkErr").textContent="Das ist kein gültiger Schlüssel.";};}
window.TK={has:function(){return OFF||!!raw;},set:set,link:link,wrap:wrap,enc:enc,dec:dec,ask:ask,
  need:function(){if(OFF||raw)return true;if(/[?&]embed=1/.test(location.search))return false;
    if(document.body)ask();else document.addEventListener("DOMContentLoaded",function(){ask();});return false;}};
})();
