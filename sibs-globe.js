/* © 2026 Gaurav Tyagi. SIBS Trunk Sewer Progress. All rights reserved. Not for copying or reuse. */
/* Globe view: live drives on a 3D globe (Esri World Imagery, CesiumJS). Reads window.MAPGEO from the page, redraws when it changes. */
(function(){
'use strict';
if(window.__sibsGlobe)return;window.__sibsGlobe=true;
const GEO={"s":{"MHB-11.1":[50.4745166,26.1742862,"BS"],"MHB-11":[50.475004,26.1742052,"A1"],"MHB-10":[50.4780172,26.1737895,"A1"],"MHB-9.1":[50.4814658,26.175445,"BS"],"MHB-9":[50.4816717,26.1751782,"A2"],"MHB-8":[50.4833594,26.1755133,"A1"],"MHB-8.1":[50.4843615,26.1733856,"BS"],"MHB-7":[50.4867384,26.1769732,"A1"],"MHB-6":[50.4891088,26.1783063,"A1"],"MHB-5":[50.4915358,26.1795949,"A1"],"MHB-4":[50.4949802,26.1806918,"A1"],"MHB-3":[50.4977359,26.1832807,"A2"],"MHB-3.1":[50.4978967,26.1836273,"BS"],"MHB-2":[50.4994772,26.1843248,"A1"],"MHA-20.1":[50.5004345,26.18716,"BS"],"MHB-1":[50.5005412,26.1864089,"A1"],"MHA-20":[50.501241,26.187271,"A1"],"MHA-19A":[50.5022646,26.1872618,"A1"],"MHA-19":[50.503214,26.1886407,"A1"],"MHA-18":[50.5047248,26.1885843,"A1"],"MHA-17":[50.5062425,26.1879888,"A1"],"MHA-16.1":[50.5077147,26.1870365,"BS"],"MHA-16":[50.5078036,26.187733,"A1"],"MHA-14":[50.5124592,26.1901731,"A1"],"MHA-13":[50.5156142,26.1919394,"A1"],"MHA-12.1":[50.5160797,26.1931637,"A1"],"MHA-12":[50.5175595,26.1926443,"A2"],"MHA-11.1":[50.5190847,26.1925369,"BS"],"MHA-11":[50.5198814,26.1933399,"A2"],"MHA-10.1":[50.52492,26.1954603,"BF"],"MHA-10":[50.5250365,26.1945861,"A2"],"MHA-9":[50.5269909,26.1948048,"A1"],"MHA-7":[50.5321409,26.1949979,"A1"],"MHA-6":[50.5357824,26.195258,"A1"],"MHA-5.1":[50.5379817,26.1966471,"BS"],"MHA-5":[50.5381135,26.1954417,"A1"],"MHA-2":[50.5457873,26.1965297,"END"]},"b":[[50.5012308,26.1985092],[50.5013429,26.1721866]]};
const VER='1.112.0',BASE='https://cdn.jsdelivr.net/npm/cesium@'+VER+'/Build/Cesium/';
const NUDGE_KEY='sibs:globe:nudge';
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
#sg .cesium-viewer-bottom{display:none!important}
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
  document.querySelectorAll('.mapctl').forEach(c=>{if(c.querySelector('.sgbtn'))return;const b=document.createElement('button');b.type='button';b.className='sgbtn';b.innerHTML=ICON+'Globe view';b.title='Open the drives on a 3D globe with live progress';b.onclick=open;c.appendChild(b)});
  const h=document.querySelector('#s3 header');
  if(h&&!h.querySelector('.sgbtn')){const b=document.createElement('button');b.type='button';b.className='sgbtn';b.innerHTML=ICON+'Globe view';b.onclick=()=>{const x=document.querySelector('#s3 [data-a=close]');if(x)x.click();setTimeout(open,60)};const x=h.querySelector('[data-a=close]');h.insertBefore(b,x||null)}
}
addButtons();setInterval(addButtons,1500);

/* ---------- loader ---------- */
let lib=null;
function loadLib(){
  if(window.Cesium)return Promise.resolve();
  if(lib)return lib;
  window.CESIUM_BASE_URL=BASE;
  lib=new Promise((res,rej)=>{
    const l=document.createElement('link');l.rel='stylesheet';l.href=BASE+'Widgets/widgets.css';document.head.appendChild(l);
    const s=document.createElement('script');s.src=BASE+'Cesium.js';s.onload=()=>window.Cesium?res():rej(new Error('Globe library did not start'));s.onerror=()=>rej(new Error('Could not load the globe library — check the internet connection'));document.head.appendChild(s);
  });
  return lib;
}

/* ---------- view ---------- */
let V=null,root=null,lastGeo=null,timer=null,ents=[];
async function open(){
  if(root)return;
  root=document.createElement('div');root.id='sg';
  root.innerHTML='<div class="gv"></div><div class="wait">Loading globe…</div>'+
    '<header><h1>Globe view — micro-tunnelling progress<small class="asat"></small></h1><div style="display:flex;gap:8px"><button class="btn" data-a="tilt">Tilt 3D</button><button class="btn" data-a="close">✕ Close globe</button></div></header>'+
    '<div class="pan sum"></div><div class="pan go"></div>'+
    '<div class="pan info"><button class="x" data-a="ix" aria-label="Close">×</button><h3></h3><div class="kv"></div></div>'+
    '<div class="note">Imagery © Esri, Maxar, Earthstar Geographics · drives live from the register · shaft positions from the TS-01/TS-02 general plan</div>';
  document.body.appendChild(root);document.body.style.overflow='hidden';
  root.addEventListener('click',onClick);
  document.addEventListener('keydown',onKey);
  try{await loadLib()}catch(e){root.querySelector('.wait').textContent=e.message;return}
  const C=window.Cesium;
  try{C.Ion.defaultAccessToken=''}catch(e){}
  V=new C.Viewer(root.querySelector('.gv'),{
    baseLayer:new C.ImageryLayer(new C.UrlTemplateImageryProvider({url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',maximumLevel:19,credit:'Esri, Maxar, Earthstar Geographics'})),
    terrainProvider:new C.EllipsoidTerrainProvider(),baseLayerPicker:false,geocoder:false,homeButton:false,sceneModePicker:false,navigationHelpButton:false,
    animation:false,timeline:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,requestRenderMode:false});
  V.scene.globe.enableLighting=false;V.scene.globe.depthTestAgainstTerrain=false;V.scene.fog.enabled=false;
  V.scene.skyAtmosphere.show=true;
  root.querySelector('.wait').remove();
  draw(true);
  timer=setInterval(()=>{if(window.MAPGEO!==lastGeo)draw(false)},4000);
  const h=new C.ScreenSpaceEventHandler(V.scene.canvas);
  h.setInputAction(e=>{const p=V.scene.pick(e.position);if(p&&p.id&&p.id._sg)info(p.id._sg);else hideInfo()},C.ScreenSpaceEventType.LEFT_CLICK);
}
function close(){
  if(timer)clearInterval(timer);timer=null;
  if(V){try{V.destroy()}catch(e){}V=null}
  if(root)root.remove();root=null;document.body.style.overflow='';
  document.removeEventListener('keydown',onKey);
}
function onKey(e){if(e.key==='Escape')close()}

const tick=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
function draw(fly){
  const C=window.Cesium,G=window.MAPGEO;lastGeo=G;
  if(!V)return;
  ents.forEach(e=>V.entities.remove(e));ents=[];
  if(!G||!G.segs){root.querySelector('.sum').innerHTML='<h4>Waiting for the alignment map to draw…</h4>';return}
  const add=o=>{const e=V.entities.add(o);ents.push(e);return e};
  const col=(h,a)=>C.Color.fromCssColorString(h).withAlpha(a==null?1:a);
  const W=dn=>({1200:5,1400:6,1600:7,1800:8})[+dn]||6;
  const used={},st={done:0,bored:0,run:0,stop:0,mob:0,idle:0};let L=0,P=0;const live=[];const miss=[];
  const byPr={};
  G.segs.forEach(o=>{
    const d=o.d||{},c=o.c||{},a=nk(d.f),b=nk(d.t),A=pos(a),B=pos(b),s=status(o);
    st[s]=(st[s]||0)+1;L+=+c.len||0;P+=+c.p||0;
    const pr=d.pr||'';byPr[pr]=byPr[pr]||{l:0,p:0};byPr[pr].l+=+c.len||0;byPr[pr].p+=+c.p||0;
    if(!A||!B){miss.push(a+' → '+b);return}
    if((+c.p||0)>0){used[a]=1;used[b]=1}
    const pct=Math.max(0,Math.min(1,+c.pct||0)),w=W(d.dn);
    const meta={kind:'drive',d,c,a,b,s};
    const line=(p1,p2,color,width,glow,dash)=>add({_sg:meta,polyline:{positions:C.Cartesian3.fromDegreesArray([p1[0],p1[1],p2[0],p2[1]]),width:width,clampToGround:true,
      material:dash?new C.PolylineDashMaterialProperty({color:color,dashLength:14}):glow?new C.PolylineGlowMaterialProperty({color:color,glowPower:.22,taperPower:1}):color}});
    if(s==='run'||s==='stop'){
      const F=[A[0]+(B[0]-A[0])*pct,A[1]+(B[1]-A[1])*pct];
      line(F,B,col(SC.idle,.85),Math.max(3,w-2),false,true);
      line(A,F,col(SC[s]),w+4,true);
      live.push({meta,F});
      const bb=add({_sg:meta,position:C.Cartesian3.fromDegrees(F[0],F[1],2),
        point:{pixelSize:tick()?16:new C.CallbackProperty(t=>14+5*Math.abs(Math.sin(Date.now()/320)),false),color:col(SC[s]),outlineColor:col('#FFF6D6'),outlineWidth:2,disableDepthTestDistance:Number.POSITIVE_INFINITY},
        label:{text:(s==='stop'?'■ STOPPED ':'MTBM ')+a+' → '+b+'  '+nf(pct*100)+'%',font:'600 14px Barlow, Arial, sans-serif',fillColor:col(s==='stop'?'#FFD7D3':'#FFF1C2'),showBackground:true,backgroundColor:col('#0A1620',.86),
          backgroundPadding:new C.Cartesian2(8,5),pixelOffset:new C.Cartesian2(0,-26),disableDepthTestDistance:Number.POSITIVE_INFINITY,distanceDisplayCondition:new C.DistanceDisplayCondition(0,26000)}});
    }else if(s==='idle'||s==='mob'){
      line(A,B,col(SC.idle,.85),Math.max(3,w-2),false,true);
      if(s==='mob'){live.push({meta,F:A});add({_sg:meta,position:C.Cartesian3.fromDegrees(A[0],A[1],2),
        point:{pixelSize:tick()?15:new C.CallbackProperty(()=>13+5*Math.abs(Math.sin(Date.now()/380)),false),color:col(SC.mob),outlineColor:col('#E0FBFF'),outlineWidth:2,disableDepthTestDistance:Number.POSITIVE_INFINITY},
        label:{text:'Mobilising '+a+' → '+b,font:'600 14px Barlow, Arial, sans-serif',fillColor:col('#CFF7FD'),showBackground:true,backgroundColor:col('#0A1620',.86),backgroundPadding:new C.Cartesian2(8,5),
          pixelOffset:new C.Cartesian2(0,-26),disableDepthTestDistance:Number.POSITIVE_INFINITY,distanceDisplayCondition:new C.DistanceDisplayCondition(0,26000)}})}
    }else{
      line(A,B,col(SC[s],s==='bored'?.75:1),w+3,true);
    }
  });
  Object.keys(GEO.s).forEach(k=>{
    const p=pos(k),t=GEO.s[k][2],ty=TYPE[t]||TYPE.A1;
    add({_sg:{kind:'shaft',k,t},position:C.Cartesian3.fromDegrees(p[0],p[1],1),
      point:{pixelSize:used[k]?11:9,color:col(ty[1]),outlineColor:col(used[k]?'#3BF08C':'#0A0F14'),outlineWidth:used[k]?3:2,disableDepthTestDistance:Number.POSITIVE_INFINITY},
      label:{text:k,font:'600 12.5px Barlow, Arial, sans-serif',fillColor:col(used[k]?'#E6FFF1':'#E4EDF3'),outlineColor:col('#000'),outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset:new C.Cartesian2(0,16),disableDepthTestDistance:Number.POSITIVE_INFINITY,distanceDisplayCondition:new C.DistanceDisplayCondition(0,5200)}});
  });
  /* contract limit at MHA-20 */
  const b0=GEO.b[0],b1=GEO.b[1],dl=nudge.n/110850,dg=nudge.e/(111320*Math.cos(b0[1]*Math.PI/180));
  add({polyline:{positions:C.Cartesian3.fromDegreesArray([b0[0]+dg,b0[1]+dl,b1[0]+dg,b1[1]+dl]),width:3,clampToGround:true,material:new C.PolylineDashMaterialProperty({color:col('#FF3B30',.9),dashLength:24})}});
  add({position:C.Cartesian3.fromDegrees(b0[0]+dg,b0[1]+dl,3),label:{text:'SIBS-1  |  SIBS-2',font:'700 15px "Barlow Condensed", Arial',fillColor:col('#FFD7D3'),outlineColor:col('#000'),outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,disableDepthTestDistance:Number.POSITIVE_INFINITY}});
  /* summary */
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
  const go=root.querySelector('.go');
  go.innerHTML='<h4>Fly to</h4><button class="btn" data-go="all">Whole line</button><button class="btn" data-go="SIBS1">SIBS-1</button><button class="btn" data-go="SIBS2">SIBS-2</button>'+
    (live.length?'<h4 style="margin-top:6px">Live machines</h4>'+live.map((x,i)=>'<button class="btn" data-live="'+i+'">'+(x.meta.s==='mob'?'⚙ ':x.meta.s==='stop'?'■ ':'▶ ')+esc(x.meta.a)+' → '+esc(x.meta.b)+'</button>').join(''):'')+
    '<h4 style="margin-top:6px">Line up with the photo</h4><div class="nud"><span></span><button class="btn" data-n="0,5" aria-label="North 5 m">▲</button><span></span><button class="btn" data-n="-5,0" aria-label="West 5 m">◀</button><button class="btn" data-n="reset" aria-label="Reset" style="font-size:11px">0</button><button class="btn" data-n="5,0" aria-label="East 5 m">▶</button><span></span><button class="btn" data-n="0,-5" aria-label="South 5 m">▼</button><span></span></div>'+
    '<div style="font-size:11.5px;color:#9DB2C1">Shift '+(nudge.e>=0?'E':'W')+' '+Math.abs(nudge.e)+' m, '+(nudge.n>=0?'N':'S')+' '+Math.abs(nudge.n)+' m · saved on this device</div>';
  root._live=live;
  if(fly)flyTo(null,true);
}
function extent(pr){
  const G=window.MAPGEO,ks=new Set();(G&&G.segs||[]).forEach(o=>{if(!pr||(o.d&&o.d.pr)===pr){ks.add(nk(o.d.f));ks.add(nk(o.d.t))}});
  if(!ks.size)Object.keys(GEO.s).forEach(k=>ks.add(k));
  let w=1e9,s=1e9,e=-1e9,n=-1e9;ks.forEach(k=>{const p=pos(k);if(!p)return;w=Math.min(w,p[0]);e=Math.max(e,p[0]);s=Math.min(s,p[1]);n=Math.max(n,p[1])});
  return{w,s,e,n};
}
function flyTo(pr,instant){
  const C=window.Cesium,x=extent(pr),cx=(x.w+x.e)/2,cy=(x.s+x.n)/2;
  const span=Math.max((x.e-x.w)*100000,(x.n-x.s)*111000,600);
  const dest=C.Cartesian3.fromDegrees(cx,cy-span*0.55/111000,span*0.75);
  V.camera.flyTo({destination:dest,orientation:{heading:0,pitch:C.Math.toRadians(-48),roll:0},duration:instant?0:1.6});
}
function flyPoint(F){const C=window.Cesium;V.camera.flyTo({destination:C.Cartesian3.fromDegrees(F[0],F[1]-0.0028,320),orientation:{heading:0,pitch:C.Math.toRadians(-42),roll:0},duration:1.6})}
function onClick(e){
  const t=e.target.closest('button');if(!t||!root)return;
  if(t.dataset.a==='close')return close();
  if(t.dataset.a==='ix')return hideInfo();
  if(t.dataset.a==='tilt'&&V){const C=window.Cesium,c=V.camera,top=C.Math.toDegrees(c.pitch)<-80;
    const ctr=V.scene.pickPosition?null:null;const carto=c.positionCartographic;
    c.flyTo({destination:C.Cartesian3.fromRadians(carto.longitude,carto.latitude-(top?carto.height*0.75/6371000:0),carto.height),orientation:{heading:c.heading,pitch:C.Math.toRadians(top?-45:-89.9),roll:0},duration:1});
    t.textContent=top?'Plan view':'Tilt 3D';return}
  if(t.dataset.go)return flyTo(t.dataset.go==='all'?null:t.dataset.go);
  if(t.dataset.live!=null){const x=root._live[+t.dataset.live];if(x){flyPoint(x.F);info(x.meta)}return}
  if(t.dataset.n){if(t.dataset.n==='reset')nudge={e:0,n:0};else{const [de,dn]=t.dataset.n.split(',').map(Number);nudge.e+=de;nudge.n+=dn}
    try{localStorage.setItem(NUDGE_KEY,JSON.stringify(nudge))}catch(x){}draw(false)}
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
window.SIBSGlobe={open,close};
})();
