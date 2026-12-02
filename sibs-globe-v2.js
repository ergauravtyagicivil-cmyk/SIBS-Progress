/* © 2026 Gaurav Tyagi. SIBS Trunk Sewer Progress. All rights reserved. Not for copying or reuse. */
/* Earth view: live drives on tilted satellite imagery (Esri World Imagery, MapLibre GL). Reads window.MAPGEO from the page, redraws when it changes. */
(function(){
'use strict';
if(window.__sibsGlobe)return;window.__sibsGlobe=true;
const GEO={"s":{"MHB-11.1":[50.4739573,26.173675,"BS"],"MHB-11":[50.4744559,26.1735931,"A1"],"MHB-10":[50.4775383,26.1731733,"A1"],"MHB-9.1":[50.4810669,26.1748635,"BS"],"MHB-9":[50.4812774,26.1745921,"A2"],"MHB-8":[50.4830041,26.1749354,"A1"],"MHB-8.1":[50.4840288,26.1727697,"BS"],"MHB-7":[50.4864613,26.1764263,"A1"],"MHB-6":[50.4888865,26.1777869,"A1"],"MHB-5":[50.4913697,26.1791024,"A1"],"MHB-4":[50.4948934,26.1802239,"A1"],"MHB-3":[50.4977129,26.182864,"A2"],"MHB-3.1":[50.4978775,26.1832171,"BS"],"MHB-2":[50.4994943,26.1839296,"A1"],"MHA-20.1":[50.5004738,26.186818,"BS"],"MHB-1":[50.5005829,26.1860533,"A1"],"MHA-20":[50.5012989,26.1869322,"A1"],"MHA-19A":[50.5023459,26.1869242,"A1"],"MHA-19":[50.5033172,26.1883296,"A1"],"MHA-18":[50.5048626,26.1882743,"A1"],"MHA-17":[50.5064151,26.18767,"A1"],"MHA-16.1":[50.507921,26.1867022,"BS"],"MHA-16":[50.5080119,26.1874117,"A1"],"MHA-14":[50.5127743,26.1899031,"A1"],"MHA-13":[50.5160015,26.1917062,"A1"],"MHA-12.1":[50.5164777,26.1929535,"A1"],"MHA-12":[50.5179914,26.1924268,"A2"],"MHA-11.1":[50.5195515,26.1923197,"BS"],"MHA-11":[50.5203664,26.1931385,"A2"],"MHA-10.1":[50.52552,26.1953052,"BF"],"MHA-10":[50.5256392,26.1944153,"A2"],"MHA-9":[50.5276383,26.194641,"A1"],"MHA-7":[50.532906,26.1948455,"A1"],"MHA-6":[50.5366306,26.1951162,"A1"],"MHA-5.1":[50.5388799,26.1965341,"BS"],"MHA-5":[50.539015,26.195307,"A1"],"MHA-2":[50.5468638,26.1964274,"END"]},"b":[[50.5012897,26.1983756],[50.5014014,26.1715707]]};
const ML='https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/';
const root_hooks=[],click_hooks=[],close_hooks=[];
const NUDGE_KEY='sibs:globe:nudge2';
const SC={done:'#3BF08C',bored:'#3BF08C',run:'#FFC83D',stop:'#FF3B30',mob:'#22D3EE',idle:'#FF5B4F'};
const TYPE={A1:['Type A1 manhole','#FFE14D'],A2:['Type A2 manhole','#2BD46B'],BF:['Baffle manhole','#2F6BFF'],BS:['Blind shaft / stub-out','#22D3EE'],END:['Connection (MHA-2 Add.)','#FFFFFF']};
const NOTE={'MHA-12.1':'Connection to Buqwah scheme project','MHA-5.1':'Connection to greenbelt','MHA-2':'MHA-2 Add. · connection to ZTS project','MHA-10.1':'Baffle manhole'};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nk=s=>{const v=String(s||'').trim().toUpperCase().replace(/\s+/g,'').replace(/^MHSA-/,'MHA-');const m=v.match(/^(MH[AB])-0*(\d+(?:\.\d+)?[A-Z]?)$/);return m?m[1]+'-'+m[2]:v};
const nf=(v,d)=>Number(v||0).toLocaleString('en-GB',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
const fmt=d=>{if(!d)return'—';const x=new Date(d+'T00:00:00');return isNaN(x)?d:x.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'2-digit'})};
function status(o){const c=o.c||{};if(c.stop)return'stop';const s=c.status||'idle';if(s==='done'||s==='bored'||s==='run'||s==='mob')return s;if(c.pct>=1)return'done';if(c.pct>0)return'run';return'idle'}
let nudge={e:0,n:0};try{nudge=Object.assign(nudge,JSON.parse(localStorage.getItem(NUDGE_KEY)||'{}'))}catch(e){}
const pos=k=>{const s=GEO.s[k];if(!s)return null;const dl=nudge.n/110850,dg=nudge.e/(111320*Math.cos(s[1]*Math.PI/180));return[s[0]+dg,s[1]+dl]};

/* ---------- styles ---------- */
const css=`
#sg{position:fixed;inset:0;z-index:10000;background:#05090D;color:#E4EDF3;font:14px/1.45 Barlow,system-ui,-apple-system,"Segoe UI",Arial,sans-serif}
#sg .gv{position:absolute;inset:0}
#sg .maplibregl-ctrl-attrib{font-size:10.5px}
#sg .mk{width:12px;height:12px;border-radius:50%;border:2px solid #0A0F14;box-sizing:border-box;cursor:pointer}
#sg .mk.live{border:3px solid #3BF08C;width:15px;height:15px}
#sg .ml{position:absolute;left:50%;top:14px;transform:translateX(-50%);white-space:nowrap;font:600 12px Barlow,Arial,sans-serif;color:#E4EDF3;text-shadow:0 0 3px #000,0 0 3px #000,0 1px 2px #000;pointer-events:none}
#sg.far .ml{display:none}
#sg .mt{display:flex;flex-direction:column;align-items:center;cursor:pointer}
#sg .mt .tag{font:600 13px Barlow,Arial,sans-serif;background:rgba(10,22,32,.9);border:1px solid var(--c);color:#fff;border-radius:6px;padding:3px 8px;white-space:nowrap;margin-bottom:6px}
#sg .mt .tag b{color:var(--c)}
#sg .mt .p{width:16px;height:16px;border-radius:50%;background:var(--c);border:2px solid #FFF6D6;position:relative}
#sg .mt .p::after{content:'';position:absolute;inset:-6px;border-radius:50%;border:2px solid var(--c);animation:sgp 1.6s ease-out infinite}
@keyframes sgp{0%{transform:scale(.5);opacity:1}100%{transform:scale(1.9);opacity:0}}
@media(prefers-reduced-motion:reduce){#sg .mt .p::after{animation:none}}
#sg header{position:absolute;left:0;right:0;top:0;display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 14px;background:linear-gradient(180deg,rgba(5,12,18,.92),rgba(5,12,18,0));pointer-events:none}
#sg header>*{pointer-events:auto}
#sg h1{margin:0;font:600 20px/1.1 "Barlow Condensed",Barlow,Arial,sans-serif;color:#F3F8FB}
#sg h1 small{display:block;font:500 12px Barlow,Arial,sans-serif;color:#9DB2C1;margin-top:2px}
#sg .btn{font:600 13px Barlow,Arial,sans-serif;color:#E4EDF3;background:rgba(10,22,32,.9);border:1px solid #2D4458;border-radius:7px;padding:8px 12px;cursor:pointer;min-height:36px}
#sg .btn:hover{border-color:#5CB8FF}
#sg .btn.on{background:#5CB8FF;color:#06121C;border-color:#5CB8FF}
#sg .pan{position:absolute;background:rgba(10,22,32,.9);border:1px solid #24394C;border-radius:9px;padding:11px 13px;backdrop-filter:blur(4px)}
#sg .sum{left:14px;top:70px;width:250px}
#sg .sum b.big{display:block;font:600 32px/1 "Barlow Condensed",Arial;color:#3BF08C}
#sg .row{display:flex;justify-content:space-between;gap:8px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.06);font-variant-numeric:tabular-nums}
#sg .row:last-child{border:0}#sg .row span{color:#9DB2C1;display:flex;align-items:center;gap:7px}
#sg .dot{width:8px;height:8px;border-radius:50%;display:inline-block}
#sg .go{right:14px;top:70px;width:220px;display:flex;flex-direction:column;gap:6px;max-height:calc(100vh - 170px);overflow:auto}
#sg .go h4,#sg .sum h4{margin:2px 0 4px;font:600 12px Barlow,Arial;color:#9DB2C1}
#sg .go .btn{text-align:left}
#sg .info{left:14px;bottom:44px;width:290px;display:none}
#sg .info.on{display:block}
#sg .info h3{margin:0 0 6px;font:600 17px "Barlow Condensed",Arial;color:#fff}
#sg .info .x{position:absolute;right:8px;top:6px;background:none;border:0;color:#9DB2C1;font-size:18px;cursor:pointer}
#sg .nud{display:grid;grid-template-columns:repeat(3,34px);gap:4px;justify-content:start}
#sg .nud button{width:34px;height:30px;padding:0;min-height:0}
#sg .note{position:absolute;right:14px;bottom:10px;font-size:11.5px;color:#9DB2C1;text-shadow:0 1px 2px #000}
#sg .wait{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:600 16px Barlow,Arial;color:#9DB2C1}
.sgbtn{display:inline-flex;align-items:center;gap:6px;margin-left:8px;font:600 12.5px Barlow,Arial,sans-serif;padding:5px 11px;border-radius:16px;border:1px solid #2F6B52;background:#0E2A20;color:#BFF7D9;cursor:pointer}
.sgbtn:hover{border-color:#3BF08C}
@media(max-width:760px){#sg .go{top:auto;bottom:44px;right:10px;width:170px;max-height:34vh}#sg .sum{width:190px;padding:8px 10px}#sg .sum b.big{font-size:24px}#sg .info{width:auto;right:190px}}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const ICON='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>';

/* buttons: next to the alignment map controls, and inside the 3D view header */
function addButtons(){
  document.querySelectorAll('.mapctl').forEach(c=>{if(c.querySelector('.sgbtn'))return;const b=document.createElement('button');b.type='button';b.className='sgbtn';b.innerHTML=ICON+'Earth view';b.title='Open the drives on a 3D globe with live progress';b.onclick=open;c.appendChild(b)});
  const h=document.querySelector('#s3 header');
  if(h&&!h.querySelector('.sgbtn')){const b=document.createElement('button');b.type='button';b.className='sgbtn';b.innerHTML=ICON+'Earth view';b.onclick=()=>{const x=document.querySelector('#s3 [data-a=close]');if(x)x.click();setTimeout(open,60)};const x=h.querySelector('[data-a=close]');h.insertBefore(b,x||null)}
}
addButtons();setInterval(addButtons,1500);

/* ---------- loader ---------- */
let lib=null;
function loadLib(){
  if(window.maplibregl)return Promise.resolve();
  if(lib)return lib;
  lib=new Promise((res,rej)=>{
    const l=document.createElement('link');l.rel='stylesheet';l.href=ML+'maplibre-gl.css';document.head.appendChild(l);
    const s=document.createElement('script');s.src=ML+'maplibre-gl.js';s.onload=()=>window.maplibregl?res():rej(new Error('Map library did not start'));s.onerror=()=>rej(new Error('Could not load the map library — check the internet connection'));document.head.appendChild(s);
  });
  return lib;
}

/* ---------- view ---------- */
let M=null,root=null,lastGeo=null,timer=null,marks=[],ready=false;
async function open(){
  if(root)return;
  root=document.createElement('div');root.id='sg';
  root.innerHTML='<div class="gv"></div><div class="wait">Loading Earth view…</div>'+
    '<header><h1>Earth view — micro-tunnelling progress<small class="asat"></small></h1><div style="display:flex;gap:8px"><button class="btn" data-a="tilt">Plan view</button><button class="btn" data-a="close">✕ Close</button></div></header>'+
    '<div class="pan sum"></div><div class="pan go"></div>'+
    '<div class="pan info"><button class="x" data-a="ix" aria-label="Close">×</button><h3></h3><div class="kv"></div></div>';
  document.body.appendChild(root);document.body.style.overflow='hidden';
  root.addEventListener('click',onClick);document.addEventListener('keydown',onKey);
  try{await loadLib()}catch(e){root.querySelector('.wait').textContent=e.message;return}
  const x=extent(null);
  M=new maplibregl.Map({container:root.querySelector('.gv'),
    style:{version:8,sources:{esri:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:19,
      attribution:'Imagery © Esri, Maxar, Earthstar Geographics · drives live from the register · shafts from the TS-01/TS-02 general plan'}},
      layers:[{id:'bg',type:'background',paint:{'background-color':'#05090D'}},{id:'esri',type:'raster',source:'esri'}]},
    bounds:[[x.w,x.s],[x.e,x.n]],fitBoundsOptions:{padding:{top:90,bottom:60,left:40,right:40}},pitch:55,maxPitch:80,attributionControl:{compact:false}});
  M.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'bottom-right');
  let setupDone=false;const setup=()=>{if(setupDone||!M||!(M.style&&M.style._loaded))return;setupDone=true;
    root.querySelector('.wait')&&root.querySelector('.wait').remove();
    M.addSource('dr',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    M.addSource('bd',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    M.addLayer({id:'dr-glow',type:'line',source:'dr',filter:['==',['get','k'],'lit'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','col'],'line-width':['*',['get','w'],2.6],'line-blur':6,'line-opacity':.55}});
    M.addLayer({id:'dr-case',type:'line',source:'dr',filter:['!=',['get','k'],'rem'],layout:{'line-cap':'round'},paint:{'line-color':'#04080C','line-width':['+',['get','w'],3],'line-opacity':.8}});
    M.addLayer({id:'dr-rem',type:'line',source:'dr',filter:['==',['get','k'],'rem'],paint:{'line-color':'#FF5B4F','line-width':['max',3,['-',['get','w'],1]],'line-dasharray':[1.2,1.6],'line-opacity':.9}});
    M.addLayer({id:'dr-main',type:'line',source:'dr',filter:['==',['get','k'],'lit'],layout:{'line-cap':'round'},paint:{'line-color':['get','col'],'line-width':['get','w']}});
    M.addLayer({id:'dr-hit',type:'line',source:'dr',paint:{'line-color':'#000','line-opacity':0,'line-width':18}});
    M.addLayer({id:'bd',type:'line',source:'bd',paint:{'line-color':'#FF3B30','line-width':2.5,'line-dasharray':[4,3],'line-opacity':.9}});
    M.on('click','dr-hit',e=>{const f=e.features&&e.features[0];if(f&&root._segs)info(root._segs[f.properties.i])});
    M.on('mouseenter','dr-hit',()=>M.getCanvas().style.cursor='pointer');M.on('mouseleave','dr-hit',()=>M.getCanvas().style.cursor='');
    M.on('zoom',()=>root&&root.classList.toggle('far',M.getZoom()<14.3));
    root.classList.toggle('far',M.getZoom()<14.3);
    ready=true;draw();
  };
  M.on('styledata',setup);M.on('load',setup);const sp=setInterval(()=>{if(!M||setupDone){clearInterval(sp);return}setup()},250);
  timer=setInterval(()=>{if(ready&&window.MAPGEO!==lastGeo)draw()},4000);
}
function close(){
  close_hooks.forEach(f=>{try{f()}catch(x){}});
  if(timer)clearInterval(timer);timer=null;ready=false;
  marks.forEach(m=>m.remove());marks=[];
  if(M){try{M.remove()}catch(e){}M=null}
  if(root)root.remove();root=null;document.body.style.overflow='';
  document.removeEventListener('keydown',onKey);
}
function onKey(e){if(e.key==='Escape')close()}

function draw(){
  const G=window.MAPGEO;lastGeo=G;if(!M||!ready)return;
  marks.forEach(m=>m.remove());marks=[];
  if(!G||!G.segs){root.querySelector('.sum').innerHTML='<h4>Waiting for the alignment map to draw…</h4>';return}
  const W=dn=>({1200:4,1400:5,1600:6,1800:7})[+dn]||5;
  const F=[],used={},st={done:0,bored:0,run:0,stop:0,mob:0,idle:0},live=[],miss=[],byPr={},segs=[];let L=0,P=0;
  G.segs.forEach(o=>{
    const d=o.d||{},c=o.c||{},a=nk(d.f),b=nk(d.t),A=pos(a),B=pos(b),s=status(o);
    st[s]=(st[s]||0)+1;L+=+c.len||0;P+=+c.p||0;
    const pr=d.pr||'';byPr[pr]=byPr[pr]||{l:0,p:0};byPr[pr].l+=+c.len||0;byPr[pr].p+=+c.p||0;
    if(!A||!B){miss.push(a+' → '+b);return}
    if((+c.p||0)>0){used[a]=1;used[b]=1}
    const i=segs.length;segs.push({kind:'drive',d,c,a,b,s});
    const pct=Math.max(0,Math.min(1,+c.pct||0)),w=W(d.dn);
    const ln=(p1,p2,k,col)=>F.push({type:'Feature',properties:{i,k,col:col||'#fff',w},geometry:{type:'LineString',coordinates:[p1,p2]}});
    if(s==='run'||s==='stop'){const Fp=[A[0]+(B[0]-A[0])*pct,A[1]+(B[1]-A[1])*pct];ln(Fp,B,'rem');ln(A,Fp,'lit',SC[s]);live.push({m:segs[i],at:Fp})}
    else if(s==='idle'||s==='mob'){ln(A,B,'rem');if(s==='mob')live.push({m:segs[i],at:A})}
    else ln(A,B,'lit',s==='bored'?'#9BF5C2':SC.done);
  });
  root._segs=segs;
  M.getSource('dr').setData({type:'FeatureCollection',features:F});
  const b0=GEO.b[0],b1=GEO.b[1],dl=nudge.n/110850,dg=nudge.e/(111320*Math.cos(b0[1]*Math.PI/180));
  M.getSource('bd').setData({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[[b0[0]+dg,b0[1]+dl],[b1[0]+dg,b1[1]+dl]]}}]});
  /* shafts */
  Object.keys(GEO.s).forEach(k=>{
    const p=pos(k),t=GEO.s[k][2],ty=TYPE[t]||TYPE.A1,el=document.createElement('div');
    el.className='mk'+(used[k]?' live':'');el.style.background=ty[1];el.title=k+' — '+ty[0];
    const lb=document.createElement('div');lb.className='ml';lb.textContent=k;el.appendChild(lb);
    el.addEventListener('click',ev=>{ev.stopPropagation();info({kind:'shaft',k,t})});
    marks.push(new maplibregl.Marker({element:el}).setLngLat(p).addTo(M));
  });
  /* live machines */
  live.forEach(x=>{
    const s=x.m.s,c=SC[s],el=document.createElement('div');el.className='mt';el.style.setProperty('--c',c);
    el.innerHTML='<div class="tag">'+(s==='mob'?'⚙ Mobilising ':s==='stop'?'■ Stopped ':'MTBM ')+esc(x.m.a)+' → '+esc(x.m.b)+(s==='mob'?'':' <b>'+nf((x.m.c.pct||0)*100)+'%</b>')+'</div><div class="p"></div>';
    el.addEventListener('click',ev=>{ev.stopPropagation();machineView(x.m)});
    marks.push(new maplibregl.Marker({element:el,anchor:'bottom',offset:[0,8]}).setLngLat(x.at).addTo(M));
  });
  const lim=document.createElement('div');lim.className='ml';lim.style.cssText='position:static;transform:none;font:700 14px "Barlow Condensed",Arial;color:#FFD7D3';lim.textContent='SIBS-1  |  SIBS-2';
  marks.push(new maplibregl.Marker({element:lim,anchor:'bottom'}).setLngLat([b0[0]+dg,b0[1]+dl]).addTo(M));
  /* panels */
  const pc=pr=>byPr[pr]&&byPr[pr].l?nf(byPr[pr].p/byPr[pr].l*100)+'%':'—';
  root.querySelector('.asat').textContent=(G.title&&G.title.t?G.title.t.replace(/^.*as at /i,'Live register · as at '):'Live register');
  root.querySelector('.sum').innerHTML='<h4>Progress</h4><b class="big">'+(L?nf(P/L*100,1):'0')+'%</b><div style="color:#9DB2C1;margin:2px 0 8px">'+nf(P)+' of '+nf(L)+' m bored</div>'+
    '<div class="row"><span><i class="dot" style="background:#3BF08C"></i>Holed through</span><b>'+(st.done+st.bored)+'</b></div>'+
    '<div class="row"><span><i class="dot" style="background:#FFC83D"></i>Boring now</span><b>'+st.run+'</b></div>'+
    (st.stop?'<div class="row"><span><i class="dot" style="background:#FF3B30"></i>Machine stopped</span><b>'+st.stop+'</b></div>':'')+
    '<div class="row"><span><i class="dot" style="background:#22D3EE"></i>Mobilising</span><b>'+st.mob+'</b></div>'+
    '<div class="row"><span><i class="dot" style="background:#FF5B4F"></i>To launch</span><b>'+st.idle+'</b></div>'+
    '<div class="row"><span>SIBS-1 · SIBS-2</span><b>'+pc('SIBS1')+' · '+pc('SIBS2')+'</b></div>'+
    (miss.length?'<div style="color:#FFB3AD;font-size:12px;margin-top:6px">Not placed: '+esc(miss.join(', '))+'</div>':'');
  root._live=live;
  root.querySelector('.go').innerHTML='<h4>Fly to</h4><button class="btn" data-go="all">Whole line</button><button class="btn" data-go="SIBS1">SIBS-1</button><button class="btn" data-go="SIBS2">SIBS-2</button>'+
    (live.length?'<h4 style="margin-top:6px">Live machines</h4>'+live.map((x,i)=>'<button class="btn" data-live="'+i+'">'+(x.m.s==='mob'?'⚙ ':x.m.s==='stop'?'■ ':'▶ ')+esc(x.m.a)+' → '+esc(x.m.b)+'</button>').join(''):'')+
    '<h4 style="margin-top:6px">Fine adjust</h4><div class="nud"><span></span><button class="btn" data-n="0,5" aria-label="North 5 m">▲</button><span></span><button class="btn" data-n="-5,0" aria-label="West 5 m">◀</button><button class="btn" data-n="reset" aria-label="Reset" style="font-size:11px">0</button><button class="btn" data-n="5,0" aria-label="East 5 m">▶</button><span></span><button class="btn" data-n="0,-5" aria-label="South 5 m">▼</button><span></span></div>'+
    '<div style="font-size:11.5px;color:#9DB2C1">Shift '+(nudge.e>=0?'E':'W')+' '+Math.abs(nudge.e)+' m, '+(nudge.n>=0?'N':'S')+' '+Math.abs(nudge.n)+' m · saved on this device</div>';
  root_hooks.forEach(f=>{try{f()}catch(e){console.warn(e)}});
}
function extent(pr){
  const G=window.MAPGEO,ks=new Set();(G&&G.segs||[]).forEach(o=>{if(!pr||(o.d&&o.d.pr)===pr){ks.add(nk(o.d.f));ks.add(nk(o.d.t))}});
  if(!ks.size)Object.keys(GEO.s).forEach(k=>ks.add(k));
  let w=1e9,s=1e9,e=-1e9,n=-1e9;ks.forEach(k=>{const p=pos(k);if(!p)return;w=Math.min(w,p[0]);e=Math.max(e,p[0]);s=Math.min(s,p[1]);n=Math.max(n,p[1])});
  return{w,s,e,n};
}
function flyTo(pr){const x=extent(pr);M.fitBounds([[x.w,x.s],[x.e,x.n]],{padding:{top:90,bottom:60,left:40,right:40},pitch:M.getPitch(),bearing:M.getBearing(),duration:1600})}
function onClick(e){
  const t=e.target.closest('button');if(!t||!root)return;
  for(const h of click_hooks)if(h(t))return;
  if(t.dataset.a==='close')return close();
  if(t.dataset.a==='ix')return hideInfo();
  if(!M)return;
  if(t.dataset.a==='tilt'){const flat=M.getPitch()<5;M.easeTo({pitch:flat?55:0,bearing:flat?M.getBearing():0,duration:900});t.textContent=flat?'Plan view':'Tilt 3D';return}
  if(t.dataset.go)return flyTo(t.dataset.go==='all'?null:t.dataset.go);
  if(t.dataset.live!=null){const x=root._live[+t.dataset.live];if(x){M.flyTo({center:x.at,zoom:17.3,pitch:60,duration:1800});machineView(x.m)}return}
  if(t.dataset.n){if(t.dataset.n==='reset')nudge={e:0,n:0};else{const [de,dn]=t.dataset.n.split(',').map(Number);nudge.e+=de;nudge.n+=dn}
    try{localStorage.setItem(NUDGE_KEY,JSON.stringify(nudge))}catch(x){}draw()}
}
function info(m){
  const el=root.querySelector('.info'),kv=root.querySelector('.info .kv'),h=root.querySelector('.info h3');
  const r=(a,b)=>'<div class="row"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>';
  if(m.kind==='drive'){const d=m.d,c=m.c;
    h.textContent=(d.sn?d.sn+'. ':'')+m.a+' → '+m.b;
    kv.innerHTML=r('Contract',d.pr==='SIBS1'?'SIBS-1 (TS-01)':'SIBS-2 (TS-02)')+r('Pipe size','DN'+d.dn)+r('Drive length',nf(c.len,1)+' m')+r('Bored',nf(c.p,1)+' m · '+nf((c.pct||0)*100,1)+'%')+
      r('Status',c.label||m.s)+r('Plan',fmt(d.ps)+' → '+fmt(d.pf))+(d.as?r('Launched',fmt(d.as)):'')+(d.af&&(c.pct||0)>=1?r('Holed through',fmt(d.af)):'')+(c.rate?r('Rate',nf(c.rate,1)+' m/day'):'')+(m.s==='mob'&&d.mob?r('Mobilising since',fmt(d.mob)):'');
  }else{const k=m.k,G=window.MAPGEO;h.textContent=k;
    let s=r('Type',(TYPE[m.t]||TYPE.A1)[0])+(NOTE[k]?r('Note',NOTE[k]):'');
    (G&&G.segs||[]).forEach(o=>{const a=nk(o.d.f),b=nk(o.d.t);if(a===k||b===k)s+=r(a===k?'Launch → '+b:'Receive ← '+a,nf((o.c.pct||0)*100)+'%')});kv.innerHTML=s}
  el.classList.add('on');
}
function hideInfo(){if(root)root.querySelector('.info').classList.remove('on')}
/* ---------- 3D (see-through ground) and machine view ---------- */
const THREE_URL='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
let three=null,on3d=false,L3=null,EX=3,groundOp=0.5;
function loadThree(){
  if(window.THREE)return Promise.resolve();
  if(three)return three;
  three=new Promise((res,rej)=>{const s=document.createElement('script');s.src=THREE_URL;s.onload=()=>window.THREE?res():rej(new Error('3D library did not start'));s.onerror=()=>rej(new Error('Could not load the 3D library'));document.head.appendChild(s)});
  return three;
}
const css3=`
#sg .d3{left:50%;transform:translateX(-50%);top:62px;display:none;align-items:center;gap:10px;padding:7px 12px;font-size:12.5px;color:#9DB2C1}
#sg .d3.on{display:flex}
#sg .d3 input{width:110px;accent-color:#5CB8FF}
#sg .mv{left:50%;transform:translateX(-50%);bottom:14px;width:min(620px,calc(100vw - 28px));display:none}
#sg .mv.on{display:block}
#sg .mv h3{margin:0 0 2px;font:600 18px "Barlow Condensed",Arial;color:#fff}
#sg .mv .sub{color:#9DB2C1;font-size:12.5px}
#sg .mv svg{display:block;width:100%;height:auto;margin:8px 0 6px;background:#0A1620;border-radius:7px}
#sg .mv .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:6px}
#sg .mv .grid div{background:#0E2230;border-radius:6px;padding:6px 8px}
#sg .mv .grid span{display:block;font-size:11.5px;color:#9DB2C1}
#sg .mv .grid b{font:600 18px "Barlow Condensed",Arial;color:#F3F8FB;font-variant-numeric:tabular-nums}
#sg .mv .x{position:absolute;right:8px;top:6px;background:none;border:0;color:#9DB2C1;font-size:18px;cursor:pointer}
#sg .mv .acts{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
#sg .sgspin{animation:sgspin 1.2s linear infinite;transform-box:fill-box;transform-origin:center}
@keyframes sgspin{to{transform:rotate(360deg)}}
#sg .sgflow{animation:sgflow 1.1s linear infinite}@keyframes sgflow{to{stroke-dashoffset:-24}}
#sg .sgchip{animation:sgchip 1s linear infinite}@keyframes sgchip{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(-46px,0);opacity:0}}
#sg .sghook{animation:sghook 4s ease-in-out infinite}@keyframes sghook{0%,100%{transform:translateY(0)}50%{transform:translateY(34px)}}
@media(prefers-reduced-motion:reduce){#sg .sgspin,#sg .sgflow,#sg .sgchip,#sg .sghook{animation:none}}
@media(max-width:760px){#sg .mv{bottom:8px}#sg .d3{top:auto;bottom:8px}}
`;
{const s=document.createElement('style');s.textContent=css3;document.head.appendChild(s)}

function ensureUI(){
  if(!root||root.querySelector('.d3'))return;
  const h=root.querySelector('header [data-a=tilt]');
  if(h){const b=document.createElement('button');b.className='btn';b.dataset.a='3d';b.textContent='3D underground';h.parentNode.insertBefore(b,h)}
  const d=document.createElement('div');d.className='pan d3';
  d.innerHTML='Ground<input type="range" min="15" max="100" value="'+Math.round(groundOp*100)+'" data-r="op" aria-label="Ground visibility">Depth ×<input type="range" min="1" max="6" value="'+EX+'" data-r="ex" aria-label="Depth exaggeration" style="width:80px"><span>depths illustrative</span>';
  root.appendChild(d);
  d.addEventListener('input',e=>{const r=e.target.dataset.r;if(r==='op'){groundOp=+e.target.value/100;if(M)M.setPaintProperty('esri','raster-opacity',groundOp)}if(r==='ex'){EX=+e.target.value;build3d()}});
  const mv=document.createElement('div');mv.className='pan mv';root.appendChild(mv);
}

/* geometry helpers */
let ORG=null,S=1;
function local(ll,z){const m=maplibregl.MercatorCoordinate.fromLngLat(ll,0);return new THREE.Vector3((m.x-ORG.x)/S,-(m.y-ORG.y)/S,z||0)}
function depthOf(k,xmin,xmax){const p=pos(k);return 8+(p?(p[0]-xmin)/Math.max(1e-9,xmax-xmin):0.5)*8}
let scene=null,cam=null,ren=null,cutters=[],hooks=[],glows=[],t0=performance.now();

function build3d(){
  if(!on3d||!M||!window.THREE||!scene)return;
  while(scene.children.length)scene.remove(scene.children[0]);
  cutters=[];hooks=[];glows=[];
  scene.add(new THREE.AmbientLight(0xffffff,.75));const dl=new THREE.DirectionalLight(0xffffff,.7);dl.position.set(300,-400,800);scene.add(dl);
  const G=window.MAPGEO;if(!G||!G.segs)return;
  const xs=Object.keys(GEO.s).map(k=>pos(k)[0]),xmin=Math.min(...xs),xmax=Math.max(...xs);
  const dep=k=>depthOf(k,xmin,xmax)*EX;
  const used={};G.segs.forEach(o=>{if((+o.c.p||0)>0){used[nk(o.d.f)]=1;used[nk(o.d.t)]=1}});
  const mat=(hex,op,em)=>new THREE.MeshPhongMaterial({color:hex,transparent:op<1,opacity:op,emissive:em?hex:0x000000,emissiveIntensity:em?0.45:0,depthWrite:op>=1});
  /* shafts */
  Object.keys(GEO.s).forEach(k=>{
    const p=pos(k),d=dep(k),ty=(TYPE[GEO.s[k][2]]||TYPE.A1)[1];
    const g=new THREE.CylinderGeometry(6,6,d,24,1,true);g.rotateX(Math.PI/2);
    const m=new THREE.Mesh(g,mat(new THREE.Color(ty).getHex(),.55,false));const c=local(p,-d/2);m.position.copy(c);scene.add(m);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(6.5,1.1,8,32),mat(used[k]?0x3BF08C:0x8899aa,1,used[k]));ring.position.copy(local(p,.5));scene.add(ring);
    const base=new THREE.Mesh(new THREE.CircleGeometry(6,24),mat(new THREE.Color(ty).getHex(),.9,false));base.position.copy(local(p,-d));scene.add(base);
  });
  /* drives as pipes */
  const pipe=(A,B,r,hex,op,em)=>{const dir=new THREE.Vector3().subVectors(B,A),len=dir.length();if(len<.5)return;
    const g=new THREE.CylinderGeometry(r,r,len,16,1,false);const m=new THREE.Mesh(g,mat(hex,op,em));
    m.position.copy(A).add(dir.clone().multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());scene.add(m);return m};
  G.segs.forEach(o=>{
    const d=o.d||{},c=o.c||{},a=nk(d.f),b=nk(d.t),pa=pos(a),pb=pos(b);if(!pa||!pb)return;
    const s=status(o),A=local(pa,-dep(a)+2),B=local(pb,-dep(b)+2),r=(+d.dn||1400)/1000*2.2,pct=Math.max(0,Math.min(1,+c.pct||0));
    const col=h=>new THREE.Color(h).getHex();
    if(s==='run'||s==='stop'){
      const F=A.clone().lerp(B,pct);pipe(A,F,r,col(SC[s]),1,true);pipe(F,B,r*.92,col(SC.idle),.28,false);
      const ax=new THREE.Vector3().subVectors(B,A).normalize();
      const grp=new THREE.Group();grp.position.copy(F);grp.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),ax);
      const body=new THREE.Mesh(new THREE.CylinderGeometry(r*1.15,r*1.15,r*5,20),mat(col(s==='stop'?'#7a1d18':'#6b4e0c'),1,false));body.position.y=-r*2.5;grp.add(body);
      const head=new THREE.Group();const disc=new THREE.Mesh(new THREE.CylinderGeometry(r*1.3,r*1.3,r*.5,24),mat(col(SC[s]),1,true));head.add(disc);
      for(let i=0;i<4;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(r*2.5,r*.62,r*.25),mat(0x3a2a05,1,false));sp.rotation.y=i*Math.PI/4;sp.position.y=r*.3;head.add(sp)}
      grp.add(head);scene.add(grp);if(s==='run')cutters.push(head);
      const gl=new THREE.Mesh(new THREE.SphereGeometry(r*2.6,20,14),new THREE.MeshBasicMaterial({color:col(SC[s]),transparent:true,opacity:.18,depthWrite:false}));gl.position.copy(F);scene.add(gl);glows.push(gl);
    }else if(s==='idle'||s==='mob'){
      pipe(A,B,r*.92,col(SC.idle),.28,false);
      if(s==='mob'){const top=local(pa,0),mast=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.4,46),mat(0x22D3EE,1,true));mast.position.copy(top).add(new THREE.Vector3(-14,0,23));scene.add(mast);
        const jib=new THREE.Mesh(new THREE.BoxGeometry(18,1.8,1.8),mat(0x22D3EE,1,true));jib.position.copy(top).add(new THREE.Vector3(-5,0,45));scene.add(jib);
        const hook=new THREE.Mesh(new THREE.CylinderGeometry(r,r,r*4,14),mat(0x0E6A80,1,false));hook.position.copy(top).add(new THREE.Vector3(4,0,30));hook.rotation.x=Math.PI/2;scene.add(hook);hooks.push({m:hook,z0:top.z+30,zl:-dep(a)+r*2})}
    }else{pipe(A,B,r,col(s==='bored'?'#9BF5C2':SC.done),1,true)}
  });
}
function add3dLayer(){
  if(!M||M.getLayer('sg3d'))return;
  const c=M.getCenter();ORG=maplibregl.MercatorCoordinate.fromLngLat([c.lng,c.lat],0);S=ORG.meterInMercatorCoordinateUnits();
  M.addLayer({id:'sg3d',type:'custom',renderingMode:'3d',
    onAdd(map,gl){scene=new THREE.Scene();cam=new THREE.Camera();ren=new THREE.WebGLRenderer({canvas:map.getCanvas(),context:gl,antialias:true});ren.autoClear=false;build3d()},
    render(gl,matrix){if(!ren)return;const t=(performance.now()-t0)/1000;
      cutters.forEach(h=>h.rotation.y=t*2.6);glows.forEach(g=>{const s=1+.18*Math.sin(t*4);g.scale.set(s,s,s)});
      hooks.forEach(h=>{const k=(Math.sin(t*0.8)+1)/2;h.m.position.z=h.z0+(h.zl-h.z0)*k});
      const mm=new THREE.Matrix4().fromArray(matrix),l=new THREE.Matrix4().makeTranslation(ORG.x,ORG.y,ORG.z).scale(new THREE.Vector3(S,-S,S));
      cam.projectionMatrix=mm.multiply(l);ren.resetState();ren.render(scene,cam);M.triggerRepaint()},
    onRemove(){try{ren&&ren.dispose()}catch(e){}ren=null;scene=null;cam=null}});
}
async function toggle3d(btn){
  if(!M)return;
  if(!on3d){btn.textContent='Loading 3D…';try{await loadThree()}catch(e){btn.textContent='3D underground';alertNote(e.message);return}
    on3d=true;btn.classList.add('on');btn.textContent='3D on';add3dLayer();M.setPaintProperty('esri','raster-opacity',groundOp);
    root.querySelector('.d3').classList.add('on');M.easeTo({pitch:68,duration:1200});}
  else{on3d=false;btn.classList.remove('on');btn.textContent='3D underground';if(M.getLayer('sg3d'))M.removeLayer('sg3d');M.setPaintProperty('esri','raster-opacity',1);root.querySelector('.d3').classList.remove('on')}
}
function alertNote(t){const s=root&&root.querySelector('.sum');if(s)s.insertAdjacentHTML('beforeend','<div style="color:#FFB3AD;font-size:12px;margin-top:6px">'+esc(t)+'</div>')}

/* machine view */
const asAt=()=>{try{return typeof AS!=='undefined'&&AS?AS:new Date().toISOString().slice(0,10)}catch(e){return new Date().toISOString().slice(0,10)}};
function last24(d){const day=asAt();const e=Array.isArray(d.lg)?d.lg.find(x=>x[0]===day):null;return e?+e[1]||0:null}
function machineSVG(m){
  const s=m.s,c=m.c||{},col=SC[s]||SC.run,pct=Math.max(0,Math.min(1,+c.pct||0)),W=600,H=170,y=104,x0=40,x1=W-40,sh=22;
  const fx=x0+sh+Math.max(46,Math.min(x1-x0-2*sh-30,(x1-x0-2*sh)*pct));const run=s==='run';
  let g='<rect x="0" y="0" width="'+W+'" height="'+(y-26)+'" fill="#0E2230"/><rect x="0" y="'+(y-26)+'" width="'+W+'" height="'+(H-y+26)+'" fill="#3b2f20"/>';
  for(let i=0;i<60;i++)g+='<circle cx="'+((i*97)%W)+'" cy="'+(y-18+((i*53)%(H-y+10)))+'" r="'+(1+(i%3)*.5)+'" fill="#5a4630"/>';
  g+='<line x1="0" x2="'+W+'" y1="'+(y-26)+'" y2="'+(y-26)+'" stroke="#8a7a62" stroke-width="2"/>';
  g+='<rect x="'+x0+'" y="'+(y-62)+'" width="'+sh+'" height="'+(62+24)+'" fill="#152A3C" stroke="#6D8597"/><rect x="'+(x1-sh)+'" y="'+(y-62)+'" width="'+sh+'" height="'+(62+24)+'" fill="#152A3C" stroke="#6D8597"/>';
  g+='<text x="'+(x0+sh/2)+'" y="'+(y-68)+'" fill="#C9D7E1" font-size="12" text-anchor="middle" font-family="Barlow,Arial">'+esc(m.a)+'</text><text x="'+(x1-sh/2)+'" y="'+(y-68)+'" fill="#C9D7E1" font-size="12" text-anchor="middle" font-family="Barlow,Arial">'+esc(m.b)+'</text>';
  g+='<line x1="'+(fx+14)+'" x2="'+(x1-sh-2)+'" y1="'+y+'" y2="'+y+'" stroke="#FF5B4F" stroke-opacity=".6" stroke-width="16" stroke-dasharray="2 8"/>';
  if(s==='mob'){
    g+='<g><rect x="'+(x0-6)+'" y="'+(y-120)+'" width="5" height="96" fill="#22D3EE"/><rect x="'+(x0-6)+'" y="'+(y-122)+'" width="'+(sh+40)+'" height="5" fill="#22D3EE"/>'+
      '<g class="sghook"><line x1="'+(x0+sh/2)+'" x2="'+(x0+sh/2)+'" y1="'+(y-117)+'" y2="'+(y-80)+'" stroke="#E0FBFF"/><rect x="'+(x0+sh/2-9)+'" y="'+(y-80)+'" width="18" height="30" rx="3" fill="#0E6A80" stroke="#22D3EE"/></g></g>';
  }else{
    for(let px=x0+sh+2;px<fx-46;px+=24)g+='<rect x="'+px+'" y="'+(y-11)+'" width="22" height="22" rx="3" fill="#4B5A63" stroke="#8FA0A9"/>';
    g+='<line x1="'+(x0+sh)+'" x2="'+(fx-46)+'" y1="'+y+'" y2="'+y+'" stroke="#FFF6D6" stroke-width="2" stroke-dasharray="4 20" '+(run?'class="sgflow"':'')+' opacity=".7"/>';
    g+='<rect x="'+(fx-46)+'" y="'+(y-14)+'" width="40" height="28" rx="4" fill="'+(s==='stop'?'#7a1d18':'#6b4e0c')+'" stroke="'+col+'" stroke-width="2"/>';
    g+='<rect x="'+(fx-6)+'" y="'+(y-17)+'" width="8" height="34" rx="2" fill="'+col+'"/>';
    g+='<g transform="translate('+(fx+20)+' '+(y-52)+')"><circle r="17" fill="#0A1620" stroke="'+col+'" stroke-width="2"/><g '+(run?'class="sgspin"':'')+'><circle r="13" fill="'+col+'"/>'+[0,45,90,135].map(a=>'<rect x="-13" y="-2" width="26" height="4" fill="#3A2A05" transform="rotate('+a+')"/>').join('')+'<circle r="3" fill="#FFF6D6"/></g></g>';
    g+='<line x1="'+(fx+6)+'" y1="'+(y-17)+'" x2="'+(fx+12)+'" y2="'+(y-36)+'" stroke="'+col+'" stroke-opacity=".6"/>';
    if(run)for(let i=0;i<6;i++)g+='<rect class="sgchip" style="animation-delay:'+(i*.17).toFixed(2)+'s" x="'+(fx+4)+'" y="'+(y-10+i*3.5)+'" width="3" height="3" fill="#c49a62"/>';
    if(s==='stop')g+='<text x="'+(fx-26)+'" y="'+(y-24)+'" fill="#FF3B30" font-size="13" font-weight="700" text-anchor="middle" font-family="Barlow,Arial">■ STOPPED</text>';
    g+='<path d="M'+(fx-40)+' '+(y-26)+' h22 l-5 -4 m5 4 l-5 4" stroke="'+col+'" stroke-width="2" fill="none"/>';
  }
  g+='<rect x="'+x0+'" y="'+(H-14)+'" width="'+(x1-x0)+'" height="6" rx="3" fill="#1B3144"/><rect x="'+x0+'" y="'+(H-14)+'" width="'+((x1-x0)*pct).toFixed(1)+'" height="6" rx="3" fill="'+col+'"/>';
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Machine running view">'+g+'</svg>';
}
let mvCur=null;
function machineView(m){
  ensureUI();const el=root.querySelector('.mv');if(!el)return;mvCur=m;
  const d=m.d||{},c=m.c||{},len=+c.len||0,p=+c.p||0,rem=Math.max(0,len-p),rate=+c.rate||0,h=last24(d);
  let eta='—';if(m.s==='run'&&rate>0){const t=new Date(asAt()+'T00:00:00');t.setDate(t.getDate()+Math.ceil(rem/rate));eta=t.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'2-digit'})}
  const lab=m.s==='mob'?'Mobilising — crane lowering the MTBM into '+m.a:m.s==='stop'?'Machine stopped at the face':m.s==='run'?'Boring now':(c.label||'');
  el.innerHTML='<button class="x" data-a="mvx" aria-label="Close">×</button><h3>'+esc((d.sn?d.sn+'. ':'')+m.a+' → '+m.b)+' · DN'+esc(d.dn)+'</h3><div class="sub">'+esc(lab)+' · '+(d.pr==='SIBS1'?'SIBS-1 (TS-01)':'SIBS-2 (TS-02)')+'</div>'+
    machineSVG(m)+
    '<div class="grid"><div><span>Bored</span><b>'+nf(p,1)+' m</b></div><div><span>Left</span><b>'+nf(rem,1)+' m</b></div><div><span>Complete</span><b>'+nf((+c.pct||0)*100,1)+'%</b></div>'+
    '<div><span>Rate</span><b>'+(rate?nf(rate,1)+' m/day':'—')+'</b></div><div><span>Last 24 h</span><b>'+(h==null?'—':(h>=0?'+':'')+nf(h,1)+' m')+'</b></div><div><span>Est. breakthrough</span><b>'+eta+'</b></div></div>'+
    '<div class="acts"><button class="btn" data-a="mvfly">Fly to in 3D</button><button class="btn" data-a="mvx">Close</button></div>';
  el.classList.add('on');
}
async function flyMachine(){
  if(!mvCur||!M)return;const x=(root._live||[]).find(v=>v.m===mvCur);const at=x?x.at:pos(mvCur.a);
  const b=root.querySelector('[data-a=3d]');if(!on3d&&b)await toggle3d(b);
  const pa=pos(mvCur.a),pb=pos(mvCur.b),br=pa&&pb?(Math.atan2(pb[0]-pa[0],pb[1]-pa[1])*180/Math.PI+90):M.getBearing();
  M.flyTo({center:at,zoom:18.2,pitch:72,bearing:br,duration:2200});
}
root_hooks.push(()=>{ensureUI();if(on3d){if(!M.getLayer('sg3d'))add3dLayer();else build3d()}if(mvCur){const f=(root._live||[]).find(v=>v.m.a===mvCur.a&&v.m.b===mvCur.b);if(f)machineView(f.m)}});
click_hooks.push(t=>{
  if(t.dataset.a==='3d'){toggle3d(t);return true}
  if(t.dataset.a==='mvx'){root.querySelector('.mv').classList.remove('on');mvCur=null;return true}
  if(t.dataset.a==='mvfly'){flyMachine();return true}
  return false});
close_hooks.push(()=>{on3d=false;mvCur=null;scene=null;ren=null});

window.SIBSGlobe={open,close};
})();
