/* © 2026 Gaurav Tyagi. SIBS Trunk Sewer Progress. All rights reserved. Not for copying or reuse. */
/* Alignment map fit:
   - every running / stopped / mobilising machine gets a detailed close-up; those the drawing has no room for go in a
     band under the title, each above its own machine, and the sheet grows to take the band
   - with DN labels on, every drive gets its DN label
   - a Full screen button opens the map across the whole screen with zoom and pan */
(function(){
'use strict';
if(window.__sibsMapFit)return;window.__sibsMapFit=true;
const NS='http://www.w3.org/2000/svg';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(v,d)=>Number(v||0).toLocaleString('en-GB',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
const nk=s=>{const v=String(s||'').trim().toUpperCase().replace(/\s+/g,'').replace(/^MHSA-/,'MHA-');const m=v.match(/^(MH[AB])-0*(\d+(?:\.\d+)?[A-Z]?)$/);return m?m[1]+'-'+m[2]:v};
const segDist=(px,py,ax,ay,bx,by)=>{const vx=bx-ax,vy=by-ay,L=vx*vx+vy*vy||1,t=Math.max(0,Math.min(1,((px-ax)*vx+(py-ay)*vy)/L));return Math.hypot(px-(ax+vx*t),py-(ay+vy*t))};
const chk=id=>{const e=document.getElementById(id);return e?e.checked:true};
const f1=v=>(+v).toFixed(1);

/* ---------- detailed side views ---------- */
function chips(r,n){let h='<g>';for(let k=0;k<n;k++){const y0=((k/(n-1||1))-.5)*r*1.5,dur=(.9+(k%3)*.25).toFixed(2),beg=(-(k*.37)%1.2).toFixed(2),ex=-(r*1.1+3+(k%2)*3),ey=y0*1.35+(k%2?2:-2);
  h+='<rect x="-.8" y="-.8" width="1.6" height="1.6" fill="#C49A62" opacity="0"><animateTransform attributeName="transform" type="translate" values="'+f1(r*.35)+' '+f1(y0)+';'+f1(ex)+' '+f1(ey)+'" dur="'+dur+'s" begin="'+beg+'s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.7;1" dur="'+dur+'s" begin="'+beg+'s" repeatCount="indefinite"/></rect>'}
  return h+'</g>'}
function sideView(C,x0,y,L,pct,col,stop,flip){
  const K=stop?(C.coreR||'#6B1612'):(C.coreY||'#6B4E0C'),Hh=stop?(C.hotR||'#FFE4E1'):(C.hotY||'#FFF6D6');
  const sh=8,x1=x0+L,fx=x0+sh+Math.max(30,Math.min(L-2*sh-6,(L-2*sh)*pct));let h='';
  h+='<rect x="'+f1(fx+3)+'" y="'+(y-11)+'" width="'+f1(Math.max(0,x1-sh-fx-3))+'" height="22" fill="url(#mSoil)" opacity=".9"/><path d="M'+f1(fx+3)+' '+(y-11)+' q 5 11 0 22" fill="none" stroke="'+(C.soilDk||'#5A4226')+'" stroke-width="1"/>';
  h+='<rect x="'+x0+'" y="'+(y-11)+'" width="'+sh+'" height="22" fill="'+(C.house||'#12263A')+'" stroke="'+C.dim+'" stroke-width=".8"/><rect x="'+(x1-sh)+'" y="'+(y-11)+'" width="'+sh+'" height="22" fill="'+(C.house||'#12263A')+'" stroke="'+C.dim+'" stroke-width=".8"/>';
  h+='<line x1="'+f1(fx+8)+'" x2="'+(x1-sh-3)+'" y1="'+y+'" y2="'+y+'" stroke="'+C.plan+'" stroke-opacity="'+(C.idleOp||.5)+'" stroke-width="3" stroke-dasharray="0 7" stroke-linecap="round"/>';
  const ps=x0+sh+1,pe=fx-22;for(let px=ps;px<pe;px+=13)h+='<rect x="'+f1(px)+'" y="'+(y-5)+'" width="'+f1(Math.min(12,pe-px))+'" height="10" rx="1.5" fill="'+K+'" stroke="'+col+'" stroke-width=".9"/>';
  if(!stop)h+='<line x1="'+ps+'" x2="'+f1(pe)+'" y1="'+y+'" y2="'+y+'" class="chase" stroke="'+(C.chase||'#FFFBEA')+'" stroke-width="2" stroke-dasharray="0 16" stroke-linecap="round"/>';
  h+='<rect x="'+f1(fx-22)+'" y="'+(y-7)+'" width="20" height="14" rx="2" fill="'+col+'" stroke="'+Hh+'" stroke-width="1"/><rect x="'+f1(fx-2)+'" y="'+(y-9)+'" width="4" height="18" rx="1" fill="'+K+'" stroke="'+col+'" stroke-width="1"/>';
  h+='<g>';for(let t=-7;t<=7;t+=3.5)h+='<polygon points="'+f1(fx+2)+','+f1(y+t-1.4)+' '+f1(fx+5.5)+','+f1(y+t)+' '+f1(fx+2)+','+f1(y+t+1.4)+'" fill="'+col+'"/>';
  if(!stop)h+='<animateTransform attributeName="transform" type="translate" values="0 -1.75;0 1.75;0 -1.75" dur=".5s" repeatCount="indefinite"/>';h+='</g>';
  if(!stop)h+='<g transform="translate('+f1(fx+4)+' '+y+')">'+chips(9,7)+'</g><path d="M'+f1(fx-20)+' '+(y-14)+' h14 l-3 -2.6 m3 2.6 l-3 2.6" fill="none" stroke="'+col+'" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>';
  return flip?'<g transform="translate('+f1(2*x0+L)+' 0) scale(-1 1)">'+h+'</g>':h;
}
function mobView(C,X,Y,BW,d){
  const MC=C.mob,gy=Y+54,sx=X+BW*.62,cb=X+BW*.24;let h='';
  h+='<line x1="'+(X+12)+'" x2="'+f1(sx-15)+'" y1="'+gy+'" y2="'+gy+'" stroke="'+C.dim+'" stroke-width="1.2"/><line x1="'+f1(sx+15)+'" x2="'+(X+BW-12)+'" y1="'+gy+'" y2="'+gy+'" stroke="'+C.dim+'" stroke-width="1.2"/>';
  for(let hx=X+16;hx<X+BW-14;hx+=9){if(hx>sx-19&&hx<sx+17)continue;h+='<line x1="'+f1(hx)+'" y1="'+(gy+1)+'" x2="'+f1(hx-4)+'" y2="'+(gy+5)+'" stroke="'+C.dim+'" stroke-width=".6" stroke-opacity=".7"/>'}
  h+='<rect x="'+f1(sx-14)+'" y="'+gy+'" width="28" height="22" fill="'+(C.house||'#12263A')+'"/><polyline points="'+f1(sx-14)+','+gy+' '+f1(sx-14)+','+(gy+22)+' '+f1(sx+14)+','+(gy+22)+' '+f1(sx+14)+','+gy+'" fill="none" stroke="'+C.dim+'" stroke-width="1.4"/>';
  h+='<line x1="'+f1(sx+14)+'" x2="'+(X+BW-16)+'" y1="'+(gy+17)+'" y2="'+(gy+17)+'" stroke="'+C.plan+'" stroke-opacity="'+(C.idleOp||.5)+'" stroke-width="4" stroke-dasharray="0 7" stroke-linecap="round"/>';
  h+='<rect x="'+f1(cb-19)+'" y="'+(gy-7)+'" width="38" height="7" rx="3.5" fill="'+(C.coreM||'#0B4F5C')+'" stroke="'+MC+'" stroke-width="1"/>';
  for(let w=-14;w<=14;w+=7)h+='<circle cx="'+f1(cb+w)+'" cy="'+(gy-3.5)+'" r="1.6" fill="'+MC+'"/>';
  h+='<rect x="'+f1(cb-11)+'" y="'+(gy-18)+'" width="17" height="11" rx="2" fill="'+MC+'"/><rect x="'+f1(cb-8)+'" y="'+(gy-16)+'" width="6" height="5" fill="'+(C.hotM||'#E0FBFF')+'" fill-opacity=".85"/>';
  const ty=Y+24;
  h+='<line x1="'+f1(cb+4)+'" y1="'+(gy-14)+'" x2="'+f1(sx)+'" y2="'+ty+'" stroke="'+MC+'" stroke-width="2.6"/><line x1="'+f1(cb+4)+'" y1="'+(gy-10)+'" x2="'+f1(sx)+'" y2="'+(ty+3)+'" stroke="'+MC+'" stroke-width=".8"/>';
  /* MTBM held level on two slings, lowering into the shaft */
  h+='<line x1="'+f1(sx)+'" y1="'+ty+'" x2="'+f1(sx)+'" y2="'+(Y+31)+'" stroke="'+(C.hotM||'#E0FBFF')+'" stroke-width="1"><animate attributeName="y2" values="'+(Y+31)+';'+(Y+47)+';'+(Y+31)+'" dur="5s" repeatCount="indefinite"/></line>'+
    '<g><animateTransform attributeName="transform" type="translate" values="0 0;0 16;0 0" dur="5s" repeatCount="indefinite"/>'+
    '<line x1="'+f1(sx)+'" y1="'+(Y+31)+'" x2="'+f1(sx-9)+'" y2="'+(Y+37)+'" stroke="#B08A50" stroke-width="1"/><line x1="'+f1(sx)+'" y1="'+(Y+31)+'" x2="'+f1(sx+9)+'" y2="'+(Y+37)+'" stroke="#B08A50" stroke-width="1"/>'+
    '<rect x="'+f1(sx-13)+'" y="'+(Y+37)+'" width="22" height="8" rx="2" fill="'+(C.coreM||'#0B4F5C')+'" stroke="'+MC+'" stroke-width="1"/><rect x="'+f1(sx+9)+'" y="'+(Y+36)+'" width="4" height="10" rx="1" fill="'+MC+'"/></g>';
  h+='<text x="'+(X+BW-12)+'" y="'+(gy+12)+'" font-size="8.4" fill="'+C.noteTxt+'" text-anchor="end">drive to '+esc(d.t)+' →</text>';
  return h;
}

function fit(svg){
  const G=window.MAPGEO;if(!G||!G.segs||!G.C||svg.dataset.fit)return;svg.dataset.fit='1';
  const C=G.C,W=G.W,H0=G.H;
  /* ---- DN labels the drawing had no room for ---- */
  let dnAdd='';
  if(chk('mapDn')){
    G.segs.forEach(o=>{
      const d=o.d||{},t='DN'+d.dn;
      if((G.dn||[]).some(l=>String(l.t).indexOf(t)>=0&&segDist(l.x,l.y,o.ax,o.ay,o.bx,o.by)<34))return;
      const mx=(o.ax+o.bx)/2,my=(o.ay+o.by)/2,L=Math.hypot(o.bx-o.ax,o.by-o.ay)||1,nx=-(o.by-o.ay)/L,ny=(o.bx-o.ax)/L,off=(o.w||6)/2+6;
      let ang=Math.atan2(o.by-o.ay,o.bx-o.ax)*180/Math.PI;if(ang>90)ang-=180;if(ang<-90)ang+=180;if(L<40)ang=0;
      const x=mx+nx*off,y=my+ny*off;
      dnAdd+='<text x="'+f1(x)+'" y="'+f1(y+2.6)+'" font-size="7.4" font-weight="700" fill="'+C.dnTxt+'" text-anchor="middle" style="paint-order:stroke;stroke:'+C.bg+';stroke-width:2.6;stroke-linejoin:round" transform="rotate('+f1(ang)+' '+f1(x)+' '+f1(y)+')">'+esc(t)+'</text>';
      (G.dn=G.dn||[]).push({x,y,t,a:ang,small:true});
    });
  }
  /* ---- machines the drawing had no room for ---- */
  const machines=[];
  if(chk('mapCo'))G.segs.forEach(o=>{const s=o.c&&o.c.status;
    if(s==='run')machines.push({o,kind:o.c.stop?'stop':'run',x:o.fx,y:o.fy,ux:o.ux||1});
    else if(s==='mob'&&chk('mapMob')){const sh=(G.shafts||[]).find(q=>q.k===nk(o.d.f));machines.push({o,kind:'mob',x:sh?sh.x:o.ax,y:sh?sh.y:o.ay,ux:o.ux||1})}});
  const placed=new Set([].concat(G.calls||[],G.mcalls||[]).map(q=>q.d));
  const extra=machines.filter(m=>!placed.has(m.o.d));
  if(!dnAdd&&!extra.length)return;

  const BW=262,BH=86,gap=12,pad=16;
  let T=0,band='';
  if(extra.length){
    extra.sort((a,b)=>a.x-b.x);
    const per=Math.max(1,Math.floor((W-2*pad+gap)/(BW+gap))),rows=Math.ceil(extra.length/per);
    T=rows*(BH+gap)+18;
    for(let r=0;r<rows;r++){
      const row=extra.slice(r*per,(r+1)*per),Y=44+r*(BH+gap);
      const xs=row.map(m=>Math.max(pad,Math.min(W-pad-BW,m.x-BW/2)));
      for(let i=1;i<xs.length;i++)xs[i]=Math.max(xs[i],xs[i-1]+BW+gap);
      if(xs.length&&xs[xs.length-1]>W-pad-BW){xs[xs.length-1]=W-pad-BW;for(let i=xs.length-2;i>=0;i--)xs[i]=Math.min(xs[i],xs[i+1]-BW-gap)}
      row.forEach((m,i)=>{
        const X=xs[i],d=m.o.d,c=m.o.c,MC=m.kind==='stop'?C.stop:m.kind==='mob'?C.mob:C.run,pct=Math.max(0,Math.min(1,+c.pct||0)),len=+c.len||0,p=+c.p||0;
        const tx=m.x,ty=m.y+T,ex=Math.max(X+10,Math.min(X+BW-10,tx));
        band+='<line x1="'+f1(tx)+'" y1="'+f1(ty)+'" x2="'+f1(ex)+'" y2="'+(Y+BH)+'" stroke="'+MC+'" stroke-width="1" stroke-dasharray="3 3"/><circle cx="'+f1(ex)+'" cy="'+(Y+BH)+'" r="2.2" fill="'+MC+'"/>'+
          '<rect x="'+f1(X)+'" y="'+Y+'" width="'+BW+'" height="'+BH+'" rx="5" fill="'+(m.kind==='mob'&&C.classic?'#E8F8FB':(C.callout||C.panel))+'" stroke="'+MC+'" stroke-width="'+(m.kind==='stop'?1.6:1.2)+'"/>'+
          '<rect x="'+f1(X)+'" y="'+Y+'" width="4" height="'+BH+'" rx="2" fill="'+MC+'"/>'+
          '<text x="'+f1(X+12)+'" y="'+(Y+16)+'" font-size="10.5" font-weight="700" fill="'+C.ink+'">'+esc(d.sn)+'. '+esc(d.f)+' → '+esc(d.t)+'</text>'+
          '<text x="'+f1(X+BW-10)+'" y="'+(Y+16)+'" font-size="9.5" font-weight="700" fill="'+MC+'" text-anchor="end">'+(m.kind==='stop'?'■ STOPPED':m.kind==='mob'?'⚙ MOBILISING':'▶ RUNNING')+' · DN'+esc(d.dn)+'</text>';
        if(m.kind==='mob'){
          band+=mobView(C,X,Y,BW,d)+'<text x="'+f1(X+12)+'" y="'+(Y+BH-6)+'" font-size="9.4" font-weight="600" fill="'+((c.mobDay||0)>15?C.stop:C.ink)+'">'+(d.mob?'Since '+esc(d.mob)+' · ':'')+'day '+(c.mobDay||'—')+' / 15</text>'+
            '<text x="'+f1(X+BW-10)+'" y="'+(Y+BH-6)+'" font-size="9.2" fill="'+C.noteTxt+'" text-anchor="end">'+nf(len,1)+' m drive</text>';
        }else{
          band+=sideView(C,X+12,Y+42,BW-24,pct,MC,m.kind==='stop',m.ux<-0.05)+
            '<text x="'+f1(X+12)+'" y="'+(Y+72)+'" font-size="9.6" font-weight="600" fill="'+C.ink+'">'+nf(p,1)+' / '+nf(len,1)+' m · '+nf(pct*100,1)+'%</text>'+
            '<text x="'+f1(X+BW-10)+'" y="'+(Y+72)+'" font-size="9.2" fill="'+C.noteTxt+'" text-anchor="end">'+nf(Math.max(0,len-p),1)+' m left'+(c.rate?' · '+nf(c.rate,1)+' m/day':'')+'</text>'+
            (m.kind==='stop'?'<text x="'+f1(X+12)+'" y="'+(Y+BH-3)+'" font-size="8.8" font-weight="700" fill="'+MC+'">'+esc((d.msr||'Machine stopped').slice(0,60))+'</text>':'');
        }
        (m.kind==='mob'?(G.mcalls=G.mcalls||[]):(G.calls=G.calls||[])).push({d,c,X,Y,BW,BH,fx:tx,fy:ty,lx:ex,ly:Y+BH,band:true});
      });
    }
  }
  /* ---- assemble: the drawing moves down by T, the title and frame stay ---- */
  if(T){
    const vb=(svg.getAttribute('viewBox')||'0 0 '+W+' '+H0).split(/\s+/).map(Number);
    svg.setAttribute('viewBox',vb[0]+' '+vb[1]+' '+vb[2]+' '+(vb[3]+T));
    const grp=document.createElementNS(NS,'g');grp.setAttribute('transform','translate(0 '+T+')');
    const keep=el=>{if(el.tagName==='defs')return true;
      if(el.tagName==='rect'){const x=+el.getAttribute('x')||0,y=+el.getAttribute('y')||0,w=+el.getAttribute('width'),h=+el.getAttribute('height');
        if(y===0&&Math.abs(h-H0)<.5){el.setAttribute('height',H0+T);return true}
        if(x===5&&y===5){el.setAttribute('height',h+T);return true}
        if(x===9&&y===9&&Math.abs(h-(H0-18))<.6){el.setAttribute('height',h+T);return true}
        if(G.title&&Math.abs(x-G.title.x)<.5&&Math.abs(y-G.title.y)<.5&&Math.abs(w-G.title.w)<.5)return true}
      if(el.tagName==='text'&&(el.textContent||'').indexOf('MICRO-TUNNELLING PROGRESS')>=0)return true;
      return false};
    [...svg.childNodes].forEach(el=>{if(el.nodeType===1&&keep(el))return;grp.appendChild(el)});
    svg.appendChild(grp);
    if(dnAdd){const g2=document.createElementNS(NS,'g');g2.innerHTML=dnAdd;grp.appendChild(g2)}
    const g3=document.createElementNS(NS,'g');g3.setAttribute('class','mapfit');g3.innerHTML=band;svg.appendChild(g3);
    shiftGeo(G,T);G.H=H0+T;
  }else if(dnAdd){const g2=document.createElementNS(NS,'g');g2.innerHTML=dnAdd;svg.appendChild(g2)}
}
/* move every recorded y down by T so PowerPoint rebuilds the same sheet */
function shiftGeo(G,T){
  const sy=(o,keys)=>keys.forEach(k=>{if(o&&typeof o[k]==='number')o[k]+=T});
  (G.segs||[]).forEach(o=>sy(o,['ay','by','By','fy']));
  (G.shafts||[]).forEach(o=>sy(o,['y']));
  (G.tags||[]).forEach(o=>{sy(o,['y']);if(o.leader){o.leader[1]+=T;o.leader[3]+=T}});
  (G.calls||[]).forEach(o=>{if(!o.band)sy(o,['Y','fy','ly'])});
  (G.mcalls||[]).forEach(o=>{if(!o.band)sy(o,['Y','fy','ly'])});
  (G.cranes||[]).forEach(o=>sy(o,['y','gy','tipY']));
  (G.bts||[]).forEach(o=>sy(o,['y','Y','ey']));
  (G.dn||[]).forEach(o=>sy(o,['y']));
  if(G.boundary)sy(G.boundary,['y1','y2','ly']);
  ['legend','notes','scale'].forEach(k=>G[k]&&sy(G[k],['y']));
}

/* ---------- full screen ---------- */
function full(){
  const src=document.querySelector('#mapSvg svg');if(!src)return;
  const G=window.MAPGEO||{},bg=(G.C&&G.C.bg)||'#08131C';
  const bs='font:600 13px Barlow,system-ui,sans-serif;height:34px;min-width:36px;padding:0 12px;border-radius:6px;border:1px solid #2D4458;background:#0A1620;color:#E4EDF3;cursor:pointer';
  const ov=document.createElement('div');ov.id='mfFull';
  ov.style.cssText='position:fixed;inset:0;z-index:9998;background:'+bg+';display:flex;flex-direction:column';
  ov.innerHTML='<div style="display:flex;align-items:center;gap:8px;padding:8px 14px;background:rgba(10,22,32,.95);color:#E4EDF3;font:600 14px Barlow,system-ui,sans-serif;border-bottom:1px solid #24394C">'+
    '<span style="flex:1">Alignment map — scroll to zoom, drag to move</span>'+
    '<button type="button" data-z="in" style="'+bs+'">+</button><button type="button" data-z="out" style="'+bs+'">−</button><button type="button" data-z="fit" style="'+bs+'">Fit</button><button type="button" data-z="x" style="'+bs+'">✕ Close</button></div>'+
    '<div class="mfst" style="flex:1;position:relative;overflow:hidden;cursor:grab;touch-action:none"></div>';
  document.body.appendChild(ov);document.body.style.overflow='hidden';
  const st=ov.querySelector('.mfst'),svg=src.cloneNode(true);svg.removeAttribute('style');svg.setAttribute('width','100%');svg.setAttribute('height','100%');svg.setAttribute('preserveAspectRatio','xMidYMid meet');svg.style.display='block';st.appendChild(svg);
  const v0=svg.getAttribute('viewBox').split(/\s+/).map(Number);let vb=v0.slice();
  const ap=()=>svg.setAttribute('viewBox',vb.map(n=>n.toFixed(1)).join(' '));
  const zoom=(f,cx,cy)=>{const r=st.getBoundingClientRect(),s=Math.max(vb[2]/r.width,vb[3]/r.height),ox=(r.width-vb[2]/s)/2,oy=(r.height-vb[3]/s)/2,px=vb[0]+((cx-r.left)-ox)*s,py=vb[1]+((cy-r.top)-oy)*s;
    const nw=Math.max(v0[2]/8,Math.min(v0[2]*1.2,vb[2]*f)),k=nw/vb[2];vb=[px-(px-vb[0])*k,py-(py-vb[1])*k,vb[2]*k,vb[3]*k];ap()};
  st.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.15:1/1.15,e.clientX,e.clientY)},{passive:false});
  let dr=null;st.addEventListener('pointerdown',e=>{dr={x:e.clientX,y:e.clientY,v:vb.slice()};st.setPointerCapture(e.pointerId);st.style.cursor='grabbing'});
  st.addEventListener('pointermove',e=>{if(!dr)return;const r=st.getBoundingClientRect(),s=Math.max(vb[2]/r.width,vb[3]/r.height);vb=[dr.v[0]-(e.clientX-dr.x)*s,dr.v[1]-(e.clientY-dr.y)*s,vb[2],vb[3]];ap()});
  const up=()=>{dr=null;st.style.cursor='grab'};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
  const close=()=>{ov.remove();document.body.style.overflow='';document.removeEventListener('keydown',kd)};
  const kd=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',kd);
  ov.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const r=st.getBoundingClientRect();
    if(b.dataset.z==='x')close();else if(b.dataset.z==='fit'){vb=v0.slice();ap()}else zoom(b.dataset.z==='in'?1/1.4:1.4,r.left+r.width/2,r.top+r.height/2)});
}
function addBtn(){document.querySelectorAll('.mapctl').forEach(c=>{if(c.querySelector('.mfbtn'))return;const b=document.createElement('button');b.type='button';b.className='sgbtn mfbtn';
  b.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>Full screen';b.title='Open the alignment map across the whole screen';b.onclick=full;c.appendChild(b)})}

function scan(){const host=document.getElementById('mapSvg');if(!host)return;const svg=host.querySelector('svg');if(svg&&!svg.dataset.fit)fit(svg);addBtn()}
function hook(){const host=document.getElementById('mapSvg');if(!host){setTimeout(hook,800);return}new MutationObserver(scan).observe(host,{childList:true});scan()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hook);else hook();
setInterval(scan,2000);
})();
