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
const ORBIT_URL='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js';
let three=null,on3d=false,EX=3,groundOp=0.5;
const ldS=u=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+u.split('/').pop()));document.head.appendChild(s)});
function loadThree(){
  if(window.THREE&&THREE.OrbitControls)return Promise.resolve();
  if(three)return three;
  three=(window.THREE?Promise.resolve():ldS(THREE_URL)).then(()=>THREE.OrbitControls?null:ldS(ORBIT_URL).catch(()=>null));
  return three;
}
const css3=`
#sg .d3{left:50%;transform:translateX(-50%);top:62px;display:none;align-items:center;gap:10px;padding:7px 12px;font-size:12.5px;color:#9DB2C1}
#sg .d3.on{display:flex}
#sg .d3 input{width:110px;accent-color:#5CB8FF}
#sg .mv{left:50%;transform:translateX(-50%);bottom:14px;width:min(760px,calc(100vw - 28px));display:none;padding:12px 14px}
#sg .mv.on{display:block}
#sg .mv h3{margin:0 0 2px;font:600 18px "Barlow Condensed",Arial;color:#fff;padding-right:28px}
#sg .mv .sub{color:#9DB2C1;font-size:12.5px}
#sg .mv .cv{position:relative;height:min(330px,42vh);margin:8px 0;border-radius:8px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#1b3346,#070d13)}
#sg .mv .cv canvas{display:block;width:100%!important;height:100%!important;cursor:grab}
#sg .mv .cv .tg{position:absolute;font:600 11.5px Barlow,Arial;color:#E4EDF3;background:rgba(10,22,32,.82);border:1px solid #34536B;border-radius:5px;padding:2px 7px;pointer-events:none;white-space:nowrap;transform:translate(-50%,-100%)}
#sg .mv .cv .hint{position:absolute;right:8px;bottom:6px;font-size:11px;color:#9DB2C1}
#sg .mv .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:6px}
#sg .mv .grid div{background:#0E2230;border-radius:6px;padding:6px 8px}
#sg .mv .grid span{display:block;font-size:11.5px;color:#9DB2C1}
#sg .mv .grid b{font:600 18px "Barlow Condensed",Arial;color:#F3F8FB;font-variant-numeric:tabular-nums}
#sg .mv .x{position:absolute;right:8px;top:6px;background:none;border:0;color:#9DB2C1;font-size:18px;cursor:pointer}
#sg .mv .acts{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
@media(max-width:760px){#sg .mv{bottom:8px}#sg .d3{top:auto;bottom:8px}#sg .mv .cv{height:34vh}}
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

/* ---------- shared materials and models ---------- */
const MAT={};
function mats(){
  if(MAT.ok)return MAT;const T=THREE;
  MAT.yellow=new T.MeshStandardMaterial({color:0xE8701F,metalness:.45,roughness:.42});
  MAT.yellowDk=new T.MeshStandardMaterial({color:0xC2591A,metalness:.5,roughness:.45});
  MAT.steel=new T.MeshStandardMaterial({color:0x8E979E,metalness:.9,roughness:.28});
  MAT.steelDk=new T.MeshStandardMaterial({color:0x4A5157,metalness:.85,roughness:.35});
  MAT.carbide=new T.MeshStandardMaterial({color:0x2B2F33,metalness:.7,roughness:.25});
  MAT.hole=new T.MeshStandardMaterial({color:0x0b0d0f,metalness:.2,roughness:.9});
  MAT.concrete=new T.MeshStandardMaterial({color:0x9C9A93,metalness:.05,roughness:.92});
  MAT.concreteDk=new T.MeshStandardMaterial({color:0x6E6C66,metalness:.05,roughness:.95});
  MAT.rubber=new T.MeshStandardMaterial({color:0x1d1f21,metalness:.1,roughness:.8});
  MAT.soil=new T.MeshStandardMaterial({color:0x4E3A27,metalness:0,roughness:1});
  MAT.soil2=new T.MeshStandardMaterial({color:0x6A5136,metalness:0,roughness:1});
  MAT.rock=new T.MeshStandardMaterial({color:0x4C4842,metalness:0,roughness:1});
  MAT.cyan=new T.MeshStandardMaterial({color:0x22D3EE,metalness:.5,roughness:.4,emissive:0x0b5563,emissiveIntensity:.4});
  {const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');x.fillStyle='#EE7424';x.fillRect(0,0,256,256);
    x.strokeStyle='rgba(120,45,0,.35)';x.lineWidth=2;for(let i=-256;i<512;i+=22){x.beginPath();x.moveTo(i,0);x.lineTo(i+256,256);x.stroke();x.beginPath();x.moveTo(i,256);x.lineTo(i+256,0);x.stroke()}
    x.strokeStyle='rgba(255,190,140,.25)';x.lineWidth=1;for(let i=-256;i<512;i+=22){x.beginPath();x.moveTo(i+2,0);x.lineTo(i+258,256);x.stroke()}
    const tx=new T.CanvasTexture(cv);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(3,3);
    MAT.orange=new T.MeshStandardMaterial({color:0xffffff,map:tx,metalness:.25,roughness:.55});}
  MAT.ok=true;return MAT;
}
/* MTBM: axis along +Y, cutter face at y=0, shield trailing to -Y. Returns {g, head}. */
function makeMTBM(r,opt){
  const T=THREE,m=mats(),g=new T.Group(),o=opt||{};
  const L=r*4.2;
  /* front shield + articulation + trailing can */
  const front=new T.Mesh(new T.CylinderGeometry(r,r,L*.45,48,1,false),m.yellow);front.position.y=-L*.225-r*.14;g.add(front);
  const joint=new T.Mesh(new T.CylinderGeometry(r*.965,r*.965,r*.12,48),m.rubber);joint.position.y=-L*.45-r*.2;g.add(joint);
  const rear=new T.Mesh(new T.CylinderGeometry(r*.985,r*.985,L*.5,48),m.yellowDk);rear.position.y=-L*.45-r*.26-L*.25;g.add(rear);
  for(const yy of [-L*.12,-L*.33,-L*.62,-L*.85]){const band=new T.Mesh(new T.CylinderGeometry(r*1.006,r*1.006,r*.05,48),m.steelDk);band.position.y=yy-r*.14;g.add(band)}
  /* steering cylinder covers */
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,cv=new T.Mesh(new T.BoxGeometry(r*.16,r*.5,r*.08),m.steelDk);cv.position.set(Math.cos(a)*r*1.0,-L*.45-r*.2,Math.sin(a)*r*1.0);cv.lookAt(0,cv.position.y,0);g.add(cv)}
  /* status beacon on top */
  const bc=new T.Mesh(new T.SphereGeometry(r*.09,12,8),new T.MeshStandardMaterial({color:o.col||0xFFC83D,emissive:o.col||0xFFC83D,emissiveIntensity:1.2}));bc.position.set(0,-L*.6,r*1.02);g.add(bc);
  /* cutterhead — orange mixed-face head with hardfacing, four openings, twin-disc cutters in pockets, carbide scrapers and gauge cutters */
  const head=new T.Group();head.position.y=-r*.02;
  const OR=m.orange,BK=m.carbide,ST=m.steel;
  const plateT=r*.13;
  const shp=new T.Shape();shp.absarc(0,0,r*.985,0,Math.PI*2,false);
  const OPN=[[18,58],[108,150],[200,240],[292,332]];
  OPN.forEach(([a0,a1],i)=>{const h=new T.Path(),ri=r*(i%2?.3:.22),ro=r*(i%2?.86:.9),A0=a0*Math.PI/180,A1=a1*Math.PI/180;
    h.absarc(0,0,ro,A0,A1,false);h.lineTo(Math.cos(A1)*ri,Math.sin(A1)*ri);h.absarc(0,0,ri,A1,A0,true);h.lineTo(Math.cos(A0)*ro,Math.sin(A0)*ro);shp.holes.push(h)});
  const pg=new T.ExtrudeGeometry(shp,{depth:plateT,bevelEnabled:true,bevelThickness:r*.015,bevelSize:r*.015,bevelSegments:2,curveSegments:48});pg.rotateX(-Math.PI/2);
  const plate=new T.Mesh(pg,OR);plate.position.y=-plateT;head.add(plate);
  const rim=new T.Mesh(new T.CylinderGeometry(r,r*.99,r*.34,64,1,true),OR);rim.position.y=-r*.2;head.add(rim);
  const inner=new T.Mesh(new T.CylinderGeometry(r*.95,r*.95,r*.04,48),m.hole);inner.position.y=-r*.34;head.add(inner);
  /* hardfacing ribs along the opening edges and the rim */
  const onFace=(obj,rho,deg,hgt)=>{const a=deg*Math.PI/180;obj.position.set(Math.cos(a)*rho,hgt,-Math.sin(a)*rho);return obj};
  const radial=(obj,deg)=>{obj.rotation.y=deg*Math.PI/180;return obj};
  OPN.forEach(([a0,a1])=>{[a0-4,a1+4].forEach(dg=>{const rib=new T.Mesh(new T.BoxGeometry(r*.6,r*.05,r*.07),OR);radial(onFace(rib,r*.58,dg,r*.02),dg);head.add(rib)})});
  for(let i=0;i<24;i++){const tooth=new T.Mesh(new T.BoxGeometry(r*.07,r*.3,r*.1),OR);const a=i*15;tooth.position.set(Math.cos(a*Math.PI/180)*r*1.0,-r*.18,-Math.sin(a*Math.PI/180)*r*1.0);tooth.rotation.y=a*Math.PI/180;head.add(tooth)}
  /* twin-ring disc cutter in a raised pocket; axis tangential */
  const disc=(rho,deg,sz)=>{const grp=new T.Group(),k=sz||1;
    const pk=new T.Mesh(new T.BoxGeometry(r*.24*k,r*.07,r*.2*k),OR);pk.position.y=r*.0;grp.add(pk);
    const well=new T.Mesh(new T.BoxGeometry(r*.2*k,r*.02,r*.16*k),m.hole);well.position.y=r*.04;grp.add(well);
    for(const off of [-.045,.045]){const dd=new T.Mesh(new T.CylinderGeometry(r*.085*k,r*.085*k,r*.032*k,28),BK);dd.rotation.z=Math.PI/2;dd.position.set(off*r*k,r*.08,0);grp.add(dd);
      const ed=new T.Mesh(new T.TorusGeometry(r*.085*k,r*.006,6,28),ST);ed.rotation.y=Math.PI/2;ed.position.copy(dd.position);grp.add(ed)}
    const hub=new T.Mesh(new T.CylinderGeometry(r*.03*k,r*.03*k,r*.13*k,12),ST);hub.rotation.z=Math.PI/2;hub.position.y=r*.08;grp.add(hub);
    onFace(grp,rho,deg,0);grp.rotation.y=deg*Math.PI/180;head.add(grp)};
  /* arms between the openings */
  [[85,[.42,.66,.86]],[175,[.36,.6,.84]],[265,[.44,.68,.88]],[355,[.34,.58,.82]]].forEach(([dg,rs])=>rs.forEach(rr=>disc(r*rr,dg,1)));
  disc(r*.12,40,.95);disc(r*.12,220,.95);
  /* carbide scrapers on both edges of each opening */
  const scr=(rho,deg)=>{const sc=new T.Mesh(new T.BoxGeometry(r*.11,r*.08,r*.06),BK);radial(onFace(sc,rho,deg,r*.05),deg+90);head.add(sc);
    const cap=new T.Mesh(new T.CylinderGeometry(r*.018,r*.018,r*.01,8),ST);onFace(cap,rho,deg,r*.095);head.add(cap)};
  OPN.forEach(([a0,a1])=>{[.4,.55,.7].forEach(rr=>{scr(r*rr,a0-8);scr(r*rr,a1+8)})});
  /* gauge cutters and wear pads around the rim */
  [30,120,212,300].forEach(dg=>{const gc=new T.Mesh(new T.CylinderGeometry(r*.1,r*.1,r*.05,28),BK),a=dg*Math.PI/180;gc.position.set(Math.cos(a)*r*.93,r*.04,-Math.sin(a)*r*.93);gc.rotation.set(0,a,Math.PI/2.4);head.add(gc)});
  [70,160,250,340].forEach(dg=>{const wp=new T.Mesh(new T.BoxGeometry(r*.22,r*.12,r*.1),BK),a=dg*Math.PI/180;wp.position.set(Math.cos(a)*r*1.0,r*.0,-Math.sin(a)*r*1.0);wp.rotation.y=a;head.add(wp)});
  /* centre */
  const ctr=new T.Mesh(new T.CylinderGeometry(r*.2,r*.22,r*.08,32),OR);ctr.position.y=r*.0;head.add(ctr);
  for(let i=0;i<3;i++){const b=new T.Mesh(new T.CylinderGeometry(r*.02,r*.02,r*.02,10),ST);onFace(b,r*.12,i*120+70,r*.05);head.add(b)}
  g.add(head);
  return{g,head,beacon:bc,len:L};
}
function makeCrane(h){
  const T=THREE,m=mats(),g=new T.Group(),Y=m.cyan;
  const base=new T.Mesh(new T.BoxGeometry(h*.42,h*.18,h*.06),m.steelDk);base.position.z=h*.03;g.add(base);
  for(const s of [-1,1]){const tr=new T.Mesh(new T.BoxGeometry(h*.46,h*.07,h*.07),m.rubber);tr.position.set(0,s*h*.1,h*.035);g.add(tr)}
  const cab=new T.Mesh(new T.BoxGeometry(h*.16,h*.12,h*.1),Y);cab.position.set(-h*.08,0,h*.11);g.add(cab);
  /* lattice boom */
  const boom=new T.Group();boom.position.set(0,0,h*.14);boom.rotation.y=-Math.PI/2+.38;g.add(boom);
  const bl=h*1.05,w=h*.05;
  for(const sx of [-1,1])for(const sz of [-1,1]){const c=new T.Mesh(new T.BoxGeometry(w*.18,w*.18,bl),Y);c.position.set(sx*w/2,sz*w/2,bl/2);boom.add(c)}
  for(let i=0;i<14;i++){const br=new T.Mesh(new T.BoxGeometry(w*.1,w*1.2,w*.1),Y);br.position.set(i%2?w/2:-w/2,0,bl*(i+.5)/14);br.rotation.x=.7*(i%2?1:-1);boom.add(br)}
  return{g,tipLocal:new T.Vector3(0,0,h*.14).add(new T.Vector3(Math.sin(-Math.PI/2+.38)*bl,0,Math.cos(-Math.PI/2+.38)*bl))};
}

/* ---------- 3D underground on the map ---------- */
function setCyl(c,A,B){const d=new THREE.Vector3().subVectors(B,A),L=d.length()||.01;c.position.copy(A).add(d.multiplyScalar(.5));c.rotation.set(0,0,0);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3().subVectors(B,A).normalize());c.scale.set(1,L,1)}
let ORG=null,S=1;
function local(ll,z){const m=maplibregl.MercatorCoordinate.fromLngLat(ll,0);return new THREE.Vector3((m.x-ORG.x)/S,-(m.y-ORG.y)/S,z||0)}
function depthOf(k,xmin,xmax){const p=pos(k);return 8+(p?(p[0]-xmin)/Math.max(1e-9,xmax-xmin):0.5)*8}
let scene=null,cam=null,ren=null,cutters=[],hooks=[],beacons=[],t0=performance.now();
function build3d(){
  if(!on3d||!M||!window.THREE||!scene)return;
  const T=THREE,m=mats();
  while(scene.children.length)scene.remove(scene.children[0]);
  cutters=[];hooks=[];beacons=[];
  scene.add(new T.HemisphereLight(0xdfefff,0x3a2c1c,.85));
  const dl=new T.DirectionalLight(0xffffff,.9);dl.position.set(400,-600,900);scene.add(dl);
  const G=window.MAPGEO;if(!G||!G.segs)return;
  const xs=Object.keys(GEO.s).map(k=>pos(k)[0]),xmin=Math.min(...xs),xmax=Math.max(...xs);
  const dep=k=>depthOf(k,xmin,xmax)*EX;
  const used={};G.segs.forEach(o=>{if((+o.c.p||0)>0){used[nk(o.d.f)]=1;used[nk(o.d.t)]=1}});
  const tint=(hex,em)=>new T.MeshStandardMaterial({color:hex,metalness:.35,roughness:.45,emissive:hex,emissiveIntensity:em==null?.35:em});
  const ghost=hex=>new T.MeshStandardMaterial({color:hex,transparent:true,opacity:.26,roughness:.8,depthWrite:false});
  /* shafts: concrete wall, coping ring, base slab, status ring */
  Object.keys(GEO.s).forEach(k=>{
    const p=pos(k),d=dep(k),R=7,ty=new T.Color((TYPE[GEO.s[k][2]]||TYPE.A1)[1]).getHex();
    const wall=new T.Mesh(new T.CylinderGeometry(R,R,d,32,1,true),new T.MeshStandardMaterial({color:0xA9A79F,roughness:.9,side:T.DoubleSide,transparent:true,opacity:.72}));
    wall.rotation.x=Math.PI/2;wall.position.copy(local(p,-d/2));scene.add(wall);
    const cop=new T.Mesh(new T.TorusGeometry(R+.6,1.1,10,40),m.concrete);cop.position.copy(local(p,.4));scene.add(cop);
    const stat=new T.Mesh(new T.TorusGeometry(R+2.2,.7,8,40),tint(used[k]?0x3BF08C:ty,used[k]?.6:.25));stat.position.copy(local(p,.5));scene.add(stat);
    const slab=new T.Mesh(new T.CylinderGeometry(R,R,1.2,32),m.concreteDk);slab.rotation.x=Math.PI/2;slab.position.copy(local(p,-d));scene.add(slab);
    const cap=new T.Mesh(new T.CircleGeometry(R*.55,24),tint(ty,.4));cap.position.copy(local(p,.6));scene.add(cap);
  });
  const orient=(mesh,A,B)=>{const dir=new T.Vector3().subVectors(B,A);mesh.position.copy(A).add(dir.clone().multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());return dir.length()};
  const pipe=(A,B,r,mat)=>{const len=A.distanceTo(B);if(len<.5)return;const mm=new T.Mesh(new T.CylinderGeometry(r,r,len,24,1,false),mat);orient(mm,A,B);scene.add(mm);
    /* pipe joints every ~18 m */
    const n=Math.floor(len/18);if(n>0&&mat.opacity!==.26){const im=new T.InstancedMesh(new T.TorusGeometry(r*1.02,r*.09,6,24),m.steelDk,n),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3().subVectors(B,A).normalize()),mx=new T.Matrix4();
      for(let i=0;i<n;i++){const p=A.clone().lerp(B,(i+.5)/n);mx.compose(p,q,new T.Vector3(1,1,1));im.setMatrixAt(i,mx)}scene.add(im)}};
  G.segs.forEach(o=>{
    const d=o.d||{},c=o.c||{},a=nk(d.f),b=nk(d.t),pa=pos(a),pb=pos(b);if(!pa||!pb)return;
    const s=status(o),r=(+d.dn||1400)/1000*2.2,A=local(pa,-dep(a)+r+.6),B=local(pb,-dep(b)+r+.6),pct=Math.max(0,Math.min(1,+c.pct||0));
    const col=h=>new T.Color(h).getHex();
    if(s==='run'||s==='stop'){
      const F=A.clone().lerp(B,pct);pipe(A,F,r,tint(col(SC[s]),.3));pipe(F,B,r*.95,ghost(col(SC.idle)));
      const mt=makeMTBM(r*1.12,{col:col(SC[s])}),ax=new T.Vector3().subVectors(B,A).normalize();
      mt.g.position.copy(F);mt.g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),ax);scene.add(mt.g);
      if(s==='run')cutters.push(mt.head);beacons.push(mt.beacon);
      const pl=new T.PointLight(col(SC[s]),1.4,r*14);pl.position.copy(F);scene.add(pl);
    }else if(s==='idle'||s==='mob'){
      pipe(A,B,r*.95,ghost(col(SC.idle)));
      if(s==='mob'){const top=local(pa,0),cr=makeCrane(42);cr.g.position.copy(top).add(new T.Vector3(-22,0,0));scene.add(cr.g);
        const tip=cr.g.position.clone().add(cr.tipLocal);
        const mt=makeMTBM(r,{col:0x22D3EE});const hd=new T.Vector3(B.x-A.x,B.y-A.y,0).normalize();
        const hold=new T.Group();mt.g.position.set(0,mt.len*.5,0);hold.add(mt.g);hold.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),hd);scene.add(hold);
        const rope=new T.Mesh(new T.CylinderGeometry(.15,.15,1,6),m.steelDk);rope.rotation.x=Math.PI/2;scene.add(rope);
        const sl=[0,1].map(()=>{const c=new T.Mesh(new T.CylinderGeometry(.12,.12,1,6),new T.MeshStandardMaterial({color:0x8a6b3a,roughness:.9}));scene.add(c);return c});
        hooks.push({m:hold,rope,sl,hd,len:mt.len,r,x:top.x,y:top.y,ztop:tip.z-r*3,zlow:-dep(a)+r+.6,tip})}
    }else{pipe(A,B,r,tint(col(s==='bored'?'#9BF5C2':SC.done),.28))}
  });
  scene.traverse(o=>{o.frustumCulled=false});
}
function add3dLayer(){
  if(!M||M.getLayer('sg3d'))return;
  const c=M.getCenter();ORG=maplibregl.MercatorCoordinate.fromLngLat([c.lng,c.lat],0);S=ORG.meterInMercatorCoordinateUnits();
  M.addLayer({id:'sg3d',type:'custom',renderingMode:'3d',
    onAdd(map,gl){scene=new THREE.Scene();cam=new THREE.Camera();ren=new THREE.WebGLRenderer({canvas:map.getCanvas(),context:gl,antialias:true});ren.autoClear=false;build3d()},
    render(gl,matrix){if(!ren)return;const t=(performance.now()-t0)/1000;
      cutters.forEach(h=>h.rotation.y=t*1.8);beacons.forEach(b=>b.material.emissiveIntensity=.6+.6*Math.abs(Math.sin(t*3)));
      hooks.forEach(h=>{const k=(Math.sin(t*.6)+1)/2,z=h.ztop+(h.zlow-h.ztop)*k;h.m.position.set(h.x,h.y,z);
        const hk=new THREE.Vector3(h.x,h.y,z+h.r*2.6);setCyl(h.rope,hk,new THREE.Vector3(h.x,h.y,h.tip.z));
        [-.32,.32].forEach((f,i)=>setCyl(h.sl[i],hk,new THREE.Vector3(h.x+h.hd.x*h.len*f,h.y+h.hd.y*h.len*f,z+h.r)))});
      const mm=new THREE.Matrix4().fromArray(matrix),l=new THREE.Matrix4().makeTranslation(ORG.x,ORG.y,ORG.z).scale(new THREE.Vector3(S,-S,S));
      cam.projectionMatrix=mm.multiply(l);ren.resetState();ren.clearDepth();ren.render(scene,cam);M.triggerRepaint()},
    onRemove(){try{ren&&ren.dispose()}catch(e){}ren=null;scene=null;cam=null}});
}
async function toggle3d(btn){
  if(!M)return;
  if(!on3d){btn.textContent='Loading 3D…';try{await loadThree()}catch(e){btn.textContent='3D underground';alertNote(e.message);return}
    on3d=true;btn.classList.add('on');btn.textContent='3D on';add3dLayer();['dr-glow','dr-case','dr-rem','dr-main'].forEach(l=>M.getLayer(l)&&M.setLayoutProperty(l,'visibility','none'));M.setPaintProperty('esri','raster-opacity',groundOp);
    root.querySelector('.d3').classList.add('on');M.easeTo({pitch:68,duration:1200});}
  else{on3d=false;btn.classList.remove('on');btn.textContent='3D underground';if(M.getLayer('sg3d'))M.removeLayer('sg3d');M.setPaintProperty('esri','raster-opacity',1);['dr-glow','dr-case','dr-rem','dr-main'].forEach(l=>M.getLayer(l)&&M.setLayoutProperty(l,'visibility','visible'));root.querySelector('.d3').classList.remove('on')}
}
function alertNote(t){const s=root&&root.querySelector('.sum');if(s)s.insertAdjacentHTML('beforeend','<div style="color:#FFB3AD;font-size:12px;margin-top:6px">'+esc(t)+'</div>')}

/* ---------- machine view: a 3D cutaway scene of one drive ---------- */
const asAt=()=>{try{return typeof AS!=='undefined'&&AS?AS:new Date().toISOString().slice(0,10)}catch(e){return new Date().toISOString().slice(0,10)}};
function last24(d){const day=asAt();const e=Array.isArray(d.lg)?d.lg.find(x=>x[0]===day):null;return e?+e[1]||0:null}
let mvCur=null,MV=null;
function mvStop(){if(!MV)return;cancelAnimationFrame(MV.raf);try{MV.ctl&&MV.ctl.dispose();MV.ren.dispose()}catch(e){}MV=null}
function mvScene(host,m){
  mvStop();const T=THREE,mt=mats(),W=host.clientWidth||700,H=host.clientHeight||320;
  const ren=new T.WebGLRenderer({antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.setSize(W,H);ren.shadowMap.enabled=true;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.05;
  host.prepend(ren.domElement);
  const sc=new T.Scene();sc.fog=new T.Fog(0x070d13,60,140);
  const cam=new T.PerspectiveCamera(38,W/H,.1,500);
  sc.add(new T.HemisphereLight(0xbcd4ea,0x2a1e12,.55));
  const key=new T.DirectionalLight(0xfff3e0,.85);key.position.set(30,26,14);
  const rim=new T.DirectionalLight(0x8fb8ff,.45);rim.position.set(-20,6,-10);sc.add(rim);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-40,right:40,top:30,bottom:-30});sc.add(key);
  const s=m.s,c=m.c||{},d=m.d||{},pct=Math.max(0,Math.min(1,+c.pct||0)),col=new T.Color(SC[s]||SC.run).getHex();
  const r=1.6,depth=9,X0=-26,X1=26,Lr=X1-X0,shW=9;
  /* ground: back half of a soil block with strata, cut along the tunnel axis */
  const blk=(y0,h,mat)=>{const b=new T.Mesh(new T.BoxGeometry(Lr+16,h,9),mat);b.position.set(0,y0-h/2,-4.5);b.receiveShadow=true;sc.add(b)};
  blk(0,2.2,mt.soil2);blk(-2.2,3.6,mt.soil);blk(-5.8,8,mt.rock);
  const surf=new T.Mesh(new T.BoxGeometry(Lr+16,.3,18),new T.MeshStandardMaterial({color:0x5b6b4a,roughness:1}));surf.position.set(0,.15,0);surf.receiveShadow=true;sc.add(surf);
  const road=new T.Mesh(new T.BoxGeometry(Lr+16,.05,6),new T.MeshStandardMaterial({color:0x2c3136,roughness:.9}));road.position.set(0,.33,3);sc.add(road);
  for(let i=-6;i<=6;i++){const mk=new T.Mesh(new T.BoxGeometry(2,.02,.18),new T.MeshStandardMaterial({color:0xf2f2f2}));mk.position.set(i*5,.37,3);sc.add(mk)}
  /* bore channel in the cut face */
  const bore=new T.Mesh(new T.CylinderGeometry(r*1.04,r*1.04,Lr,40,1,true,0,Math.PI),new T.MeshStandardMaterial({color:0x3a2c1d,roughness:1,side:T.BackSide}));bore.rotation.z=Math.PI/2;bore.rotation.y=Math.PI;bore.position.set(0,-depth,0);sc.add(bore);
  /* shafts */
  const shaft=(x,name)=>{const g=new T.Group();g.position.set(x,0,0);
    const wallM=new T.MeshStandardMaterial({color:0xA8A69E,roughness:.9,side:T.DoubleSide});
    const w=new T.Mesh(new T.CylinderGeometry(shW/2,shW/2,depth+2.2,40,1,true,Math.PI,Math.PI),wallM);w.position.y=-(depth+2.2)/2+.3;g.add(w);
    const sl=new T.Mesh(new T.CylinderGeometry(shW/2,shW/2,.6,40,1,false,Math.PI,Math.PI),mt.concreteDk);sl.position.y=-depth-r-.3;g.add(sl);
    const cp=new T.Mesh(new T.TorusGeometry(shW/2+.25,.35,8,40,Math.PI),mt.concrete);cp.rotation.x=-Math.PI/2;cp.rotation.z=Math.PI;cp.position.y=.4;g.add(cp);
    sc.add(g);return g};
  shaft(X0,m.a);shaft(X1,m.b);
  const fx=X0+shW/2+(Lr-shW)*Math.max(.04,Math.min(.96,pct));
  /* jacking frame + thrust ring in launch shaft */
  if(s!=='mob'&&s!=='idle'){const jf=new T.Mesh(new T.BoxGeometry(.8,r*2.6,r*2.6),mt.steelDk);jf.position.set(X0-.4,-depth,0);sc.add(jf);
    for(const zz of [-1,1])for(const yy of [-1,1]){const ram=new T.Mesh(new T.CylinderGeometry(.18,.18,1.6,12),mt.steel);ram.rotation.z=Math.PI/2;ram.position.set(X0+.5,-depth+yy*r*.8,zz*r*.8);sc.add(ram)}}
  /* jacked pipe string */
  const pipes=new T.Group();sc.add(pipes);const PL=2.5;
  const mtbm=makeMTBM(r,{col});const mlen=mtbm.len+r*.4;
  if(s==='mob'){
    const hold=new T.Group();mtbm.g.rotation.z=-Math.PI/2;mtbm.g.position.x=mlen*.45;hold.add(mtbm.g);sc.add(hold);
    const cr=makeCrane(14);cr.g.rotation.x=-Math.PI/2;cr.g.position.set(X0-12,.3,-3);sc.add(cr.g);
    const rope=new T.Mesh(new T.CylinderGeometry(.05,.05,1,6),mt.steelDk);sc.add(rope);
    const sl=[0,1].map(()=>{const c=new T.Mesh(new T.CylinderGeometry(.06,.06,1,6),new T.MeshStandardMaterial({color:0x8a6b3a,roughness:.9}));sc.add(c);return c});
    MV={hook:{m:hold,rope,sl,x:X0,ytop:6,ylow:-depth,len:mlen,r}};
  }else{
    for(let x=X0+shW/2;x<fx-mlen-PL*.5;x+=PL){const p=new T.Mesh(new T.CylinderGeometry(r*.98,r*.98,PL-.08,36),mt.concrete);p.rotation.z=Math.PI/2;p.position.set(x+PL/2,-depth,0);p.castShadow=true;pipes.add(p);
      const jr=new T.Mesh(new T.TorusGeometry(r*.985,.05,6,36),mt.steelDk);jr.rotation.y=Math.PI/2;jr.position.set(x+PL-.04,-depth,0);pipes.add(jr)}
    mtbm.g.rotation.z=-Math.PI/2;mtbm.g.position.set(fx,-depth,0);mtbm.g.traverse(o=>{if(o.isMesh)o.castShadow=true});sc.add(mtbm.g);
    /* ground still to bore: dashed ghost */
    const gh=new T.Mesh(new T.CylinderGeometry(r,r,Math.max(.1,X1-shW/2-fx-r*.3),32,1,true),new T.MeshStandardMaterial({color:0xFF5B4F,transparent:true,opacity:.14,depthWrite:false}));
    gh.rotation.z=Math.PI/2;gh.position.set((fx+r*.3+X1-shW/2)/2,-depth,0);sc.add(gh);
    const fl=new T.PointLight(col,s==='stop'?.9:.5,5);fl.position.set(fx+1.2,-depth,2.2);sc.add(fl);const fill=new T.SpotLight(0xffffff,.9,30,.5,.6);fill.position.set(fx+10,-depth+2,4);fill.target.position.set(fx,-depth,0);sc.add(fill);sc.add(fill.target);
    MV={};
  }
  /* slurry spoil particles flowing back from the face */
  const NP=s==='run'?120:0,pg=new T.BufferGeometry(),pp=new Float32Array(NP*3),ps=[];
  for(let i=0;i<NP;i++){ps.push({t:Math.random(),a:Math.random()*6.28,rr:Math.random()*r*.6});}
  pg.setAttribute('position',new T.BufferAttribute(pp,3));
  const pts=new T.Points(pg,new T.PointsMaterial({color:0xC49A62,size:.14}));if(NP)sc.add(pts);
  const ctl=T.OrbitControls?new T.OrbitControls(cam,ren.domElement):null;
  const focus=new T.Vector3(s==='mob'?X0+2:fx-1.2,s==='mob'?-3:-depth+.3,0);
  if(s==='mob')cam.position.set(focus.x+12,focus.y+7,18);else cam.position.set(fx+7.2,-depth+1.3,3.1);cam.lookAt(focus);
  if(ctl){ctl.target.copy(focus);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.minDistance=4;ctl.maxDistance=60;ctl.maxPolarAngle=Math.PI*.62;ctl.autoRotate=false;ctl.autoRotateSpeed=.35;ctl.update();
    ren.domElement.addEventListener('pointerdown',()=>{ctl.autoRotate=false},{once:true})}
  /* labels */
  const tags=[[m.a+' · launch',new T.Vector3(X0,1.6,0)],[m.b+' · reception',new T.Vector3(X1,1.6,0)]];
  if(s!=='mob')tags.push([(s==='stop'?'■ Stopped · ':'MTBM · ')+nf(pct*100,1)+'%',new T.Vector3(fx,-depth+r*1.9,0)]);
  const tEls=tags.map(t=>{const e=document.createElement('div');e.className='tg';e.textContent=t[0];host.appendChild(e);return[e,t[1]]});
  const hint=document.createElement('div');hint.className='hint';hint.textContent='Drag to orbit · scroll to zoom';host.appendChild(hint);
  const t0=performance.now();
  MV=Object.assign(MV,{ren,ctl,raf:0});
  const loop=()=>{if(!MV||!host.isConnected)return mvStop();
    const t=(performance.now()-t0)/1000;
    if(s==='run'){mtbm.head.rotation.y=t*2.2;
      for(let i=0;i<NP;i++){const q=ps[i];q.t=(q.t+.006)%1;pp[i*3]=fx-q.t*(fx-X0-shW/2);pp[i*3+1]=-depth+Math.sin(q.a+t)*q.rr;pp[i*3+2]=Math.cos(q.a+t)*q.rr}
      pg.attributes.position.needsUpdate=true}
    mtbm.beacon.material.emissiveIntensity=.6+.7*Math.abs(Math.sin(t*3));
    if(MV.hook){const h=MV.hook,k=(Math.sin(t*.55)+1)/2,y=h.ytop+(h.ylow-h.ytop)*k;h.m.position.set(h.x,y,0);const hk=new T.Vector3(h.x,y+h.r*2.8,0);setCyl(h.rope,hk,new T.Vector3(h.x,12,0));[.08,.82].forEach((f,i)=>setCyl(h.sl[i],hk,new T.Vector3(h.x+(f-.45)*h.len+h.len*.45-h.len*.45,y+h.r,0)))}
    if(ctl)ctl.update();ren.render(sc,cam);
    const w=host.clientWidth,hh=host.clientHeight;tEls.forEach(([e,v])=>{const p=v.clone().project(cam);e.style.left=((p.x+1)/2*w)+'px';e.style.top=((1-p.y)/2*hh)+'px';e.style.display=p.z<1?'block':'none'});
    MV.raf=requestAnimationFrame(loop)};
  loop();
  new ResizeObserver(()=>{if(!MV)return;const w=host.clientWidth,hh=host.clientHeight;ren.setSize(w,hh);cam.aspect=w/hh;cam.updateProjectionMatrix()}).observe(host);
}
async function machineView(m){
  ensureUI();const el=root.querySelector('.mv');if(!el)return;mvCur=m;
  const d=m.d||{},c=m.c||{},len=+c.len||0,p=+c.p||0,rem=Math.max(0,len-p),rate=+c.rate||0,h=last24(d);
  const G=window.MAPGEO,fc=window.SIBSForecast&&window.SIBSForecast.driveForecast(d,c,G&&G.segs,asAt()),old=()=>{const t=new Date(asAt()+'T00:00:00');t.setDate(t.getDate()+Math.ceil(rem/rate));return t.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'2-digit'})},eta=m.s!=='run'?'—':window.SIBSForecast?(fc&&fc.finish?fmt(fc.finish):'—'):rate>0?old():'—';
  const lab=m.s==='mob'?'Mobilising — crane lowering the MTBM into '+m.a:m.s==='stop'?'Machine stopped at the face':m.s==='run'?'Boring now':(c.label||'');
  mvStop();
  el.innerHTML='<button class="x" data-a="mvx" aria-label="Close">×</button><h3>'+esc((d.sn?d.sn+'. ':'')+m.a+' → '+m.b)+' · DN'+esc(d.dn)+'</h3><div class="sub">'+esc(lab)+' · '+(d.pr==='SIBS1'?'SIBS-1 (TS-01)':'SIBS-2 (TS-02)')+'</div>'+
    '<div class="cv"><div class="hint">Loading 3D machine…</div></div>'+
    '<div class="grid"><div><span>Bored</span><b>'+nf(p,1)+' m</b></div><div><span>Left</span><b>'+nf(rem,1)+' m</b></div><div><span>Complete</span><b>'+nf((+c.pct||0)*100,1)+'%</b></div>'+
    '<div><span>Rate</span><b>'+(rate?nf(rate,1)+' m/day':'—')+'</b></div><div><span>Last 24 h</span><b>'+(h==null?'—':(h>=0?'+':'')+nf(h,1)+' m')+'</b></div><div><span>Est. breakthrough</span><b>'+eta+'</b></div></div>'+
    '<div class="acts"><button class="btn" data-a="mvfly">Fly to in 3D on the map</button><button class="btn" data-a="mvx">Close</button></div>';
  el.classList.add('on');
  try{await loadThree();const host=el.querySelector('.cv');host.innerHTML='';mvScene(host,m)}catch(e){el.querySelector('.cv').innerHTML='<div class="hint">'+esc(e.message)+'</div>'}
}
async function flyMachine(){
  if(!mvCur||!M)return;const x=(root._live||[]).find(v=>v.m===mvCur);const at=x?x.at:pos(mvCur.a);
  const b=root.querySelector('[data-a=3d]');if(!on3d&&b)await toggle3d(b);
  const pa=pos(mvCur.a),pb=pos(mvCur.b),br=pa&&pb?(Math.atan2(pb[0]-pa[0],pb[1]-pa[1])*180/Math.PI+90):M.getBearing();
  M.flyTo({center:at,zoom:18.4,pitch:74,bearing:br,duration:2200});
}
root_hooks.push(()=>{ensureUI();if(on3d){if(!M.getLayer('sg3d'))add3dLayer();else build3d()}});
click_hooks.push(t=>{
  if(t.dataset.a==='3d'){toggle3d(t);return true}
  if(t.dataset.a==='mvx'){mvStop();root.querySelector('.mv').classList.remove('on');mvCur=null;return true}
  if(t.dataset.a==='mvfly'){flyMachine();return true}
  return false});
close_hooks.push(()=>{mvStop();on3d=false;mvCur=null;scene=null;ren=null});

window.SIBSGlobe={open,close};
})();
