/* © 2026 Gaurav Tyagi. SIBS Trunk Sewer Progress. All rights reserved. Not for copying or reuse. */
/* Alignment map fit: after the map draws, every running / stopped / mobilising machine gets a close-up
   (extra ones go in a strip under the drawing, with a leader to the machine), and with DN labels on,
   every drive gets a DN label even where the drawing had no room. */
(function(){
'use strict';
if(window.__sibsMapFit)return;window.__sibsMapFit=true;
const NS='http://www.w3.org/2000/svg';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(v,d)=>Number(v||0).toLocaleString('en-GB',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
const nk=s=>{const v=String(s||'').trim().toUpperCase().replace(/\s+/g,'').replace(/^MHSA-/,'MHA-');const m=v.match(/^(MH[AB])-0*(\d+(?:\.\d+)?[A-Z]?)$/);return m?m[1]+'-'+m[2]:v};
const segDist=(px,py,ax,ay,bx,by)=>{const vx=bx-ax,vy=by-ay,L=vx*vx+vy*vy||1,t=Math.max(0,Math.min(1,((px-ax)*vx+(py-ay)*vy)/L));return Math.hypot(px-(ax+vx*t),py-(ay+vy*t))};
const chk=id=>{const e=document.getElementById(id);return e?e.checked:true};

function fit(svg){
  const G=window.MAPGEO;if(!G||!G.segs||!G.C||svg.dataset.fit)return;svg.dataset.fit='1';
  const C=G.C,W=G.W,H0=G.H;
  /* ---- DN labels the drawing had no room for ---- */
  let dnAdd='';
  if(chk('mapDn')){
    G.segs.forEach(o=>{
      const d=o.d||{},t='DN'+d.dn;
      const has=(G.dn||[]).some(l=>String(l.t).indexOf(t)>=0&&segDist(l.x,l.y,o.ax,o.ay,o.bx,o.by)<34);
      if(has)return;
      const mx=(o.ax+o.bx)/2,my=(o.ay+o.by)/2,L=Math.hypot(o.bx-o.ax,o.by-o.ay)||1,nx=-(o.by-o.ay)/L,ny=(o.bx-o.ax)/L,off=(o.w||6)/2+6;
      let ang=Math.atan2(o.by-o.ay,o.bx-o.ax)*180/Math.PI;if(ang>90)ang-=180;if(ang<-90)ang+=180;if(L<40)ang=0;
      const x=mx+nx*off,y=my+ny*off;
      dnAdd+='<text x="'+x.toFixed(1)+'" y="'+(y+2.6).toFixed(1)+'" font-size="7.4" font-weight="700" fill="'+C.dnTxt+'" text-anchor="middle" style="paint-order:stroke;stroke:'+C.bg+';stroke-width:2.6;stroke-linejoin:round" transform="rotate('+ang.toFixed(1)+' '+x.toFixed(1)+' '+y.toFixed(1)+')">'+esc(t)+'</text>';
      (G.dn=G.dn||[]).push({x,y,t,a:ang,small:true});
    });
  }
  /* ---- machines without a close-up ---- */
  const miss=[];
  if(chk('mapCo')){
    const inCalls=new Set((G.calls||[]).map(q=>q.d)),inM=new Set((G.mcalls||[]).map(q=>q.d));
    G.segs.forEach(o=>{
      const s=o.c&&o.c.status;
      if(s==='run'&&!inCalls.has(o.d))miss.push({o,kind:o.c.stop?'stop':'run',x:o.fx,y:o.fy});
      else if(s==='mob'&&chk('mapMob')&&!inM.has(o.d)){const sh=(G.shafts||[]).find(q=>q.k===nk(o.d.f));miss.push({o,kind:'mob',x:sh?sh.x:o.ax,y:sh?sh.y:o.ay})}
    });
  }
  let band='',BH=0;
  if(miss.length){
    miss.sort((a,b)=>a.x-b.x);
    const gap=10,pad=14,minW=228,per=Math.max(1,Math.min(miss.length,Math.floor((W-2*pad+gap)/(minW+gap)))),cw=(W-2*pad-gap*(per-1))/per,ch=72,rows=Math.ceil(miss.length/per);
    BH=26+rows*(ch+gap)+6;
    const Y0=H0;
    band+='<rect x="5" y="'+Y0+'" width="'+(W-10)+'" height="'+BH+'" fill="'+C.bg+'"/><line x1="5" x2="'+(W-5)+'" y1="'+Y0+'" y2="'+Y0+'" stroke="'+C.frame+'" stroke-width=".8"/>'+
      '<text x="'+pad+'" y="'+(Y0+17)+'" font-size="10.5" font-weight="700" fill="'+C.ink+'">MORE MACHINES AT WORK</text>';
    miss.forEach((m,i)=>{
      const r=Math.floor(i/per),k=i%per,X=pad+k*(cw+gap),Y=Y0+26+r*(ch+gap),d=m.o.d,c=m.o.c;
      const MC=m.kind==='stop'?C.stop:m.kind==='mob'?C.mob:C.run;
      const pct=Math.max(0,Math.min(1,+c.pct||0)),len=+c.len||0,p=+c.p||0;
      band+='<line x1="'+m.x.toFixed(1)+'" y1="'+m.y.toFixed(1)+'" x2="'+(X+cw/2).toFixed(1)+'" y2="'+Y.toFixed(1)+'" stroke="'+MC+'" stroke-width=".9" stroke-dasharray="3 3" opacity=".75"/>'+
        '<circle cx="'+m.x.toFixed(1)+'" cy="'+m.y.toFixed(1)+'" r="3" fill="'+MC+'"/>'+
        '<rect x="'+X.toFixed(1)+'" y="'+Y.toFixed(1)+'" width="'+cw.toFixed(1)+'" height="'+ch+'" rx="5" fill="'+(C.callout||C.panel)+'" stroke="'+MC+'" stroke-width="1.2"/>'+
        '<rect x="'+X.toFixed(1)+'" y="'+Y.toFixed(1)+'" width="4" height="'+ch+'" rx="2" fill="'+MC+'"/>'+
        '<text x="'+(X+12).toFixed(1)+'" y="'+(Y+16).toFixed(1)+'" font-size="10.2" font-weight="700" fill="'+C.ink+'">'+esc(d.sn)+'. '+esc(d.f)+' → '+esc(d.t)+'</text>'+
        '<text x="'+(X+cw-8).toFixed(1)+'" y="'+(Y+16).toFixed(1)+'" font-size="9.2" font-weight="700" fill="'+MC+'" text-anchor="end">'+(m.kind==='stop'?'■ STOPPED':m.kind==='mob'?'⚙ MOBILISING':'▶ RUNNING')+' · DN'+esc(d.dn)+'</text>';
      if(m.kind==='mob'){
        band+='<text x="'+(X+12).toFixed(1)+'" y="'+(Y+40).toFixed(1)+'" font-size="9.4" fill="'+C.noteTxt+'">Crane lowering the MTBM into '+esc(d.f)+(d.mob?' · since '+esc(d.mob):'')+'</text>'+
          '<text x="'+(X+12).toFixed(1)+'" y="'+(Y+58).toFixed(1)+'" font-size="9.4" font-weight="600" fill="'+C.ink+'">'+nf(len,1)+' m drive to '+esc(d.t)+'</text>';
      }else{
        const bx=X+12,bw=cw-24;
        band+='<rect x="'+bx.toFixed(1)+'" y="'+(Y+27)+'" width="'+bw.toFixed(1)+'" height="9" rx="3" fill="'+(C.house||'#20364A')+'" stroke="'+C.dim+'" stroke-width=".5"/>'+
          '<rect x="'+bx.toFixed(1)+'" y="'+(Y+27)+'" width="'+Math.max(2,bw*pct).toFixed(1)+'" height="9" rx="3" fill="'+MC+'"/>'+
          '<text x="'+bx.toFixed(1)+'" y="'+(Y+52).toFixed(1)+'" font-size="9.6" font-weight="600" fill="'+C.ink+'">'+nf(p,1)+' / '+nf(len,1)+' m · '+nf(pct*100,1)+'%</text>'+
          '<text x="'+(X+cw-8).toFixed(1)+'" y="'+(Y+52).toFixed(1)+'" font-size="9.2" fill="'+C.noteTxt+'" text-anchor="end">'+nf(Math.max(0,len-p),1)+' m left'+(c.rate?' · '+nf(c.rate,1)+' m/day':'')+'</text>'+
          (m.kind==='stop'?'<text x="'+bx.toFixed(1)+'" y="'+(Y+66).toFixed(1)+'" font-size="9" font-weight="700" fill="'+MC+'">'+esc((d.msr?d.msr:'Machine stopped').slice(0,60))+'</text>':'');
      }
      (G.calls=G.calls||[]).push({d,c,X,Y,BW:cw,BH:ch,fx:m.x,fy:m.y,lx:X+cw/2,ly:Y,band:true});
    });
    G.H=H0+BH;
  }
  if(!dnAdd&&!band)return;
  /* add to the drawing; the frame grows to take the strip */
  const vb=(svg.getAttribute('viewBox')||'').split(/\s+/).map(Number);
  if(BH&&vb.length===4){svg.setAttribute('viewBox',vb[0]+' '+vb[1]+' '+vb[2]+' '+(vb[3]+BH));
    svg.querySelectorAll('rect').forEach(r=>{const h=+r.getAttribute('height'),y=+r.getAttribute('y')||0;if(Math.abs(h-H0)<.5&&y===0)r.setAttribute('height',H0+BH);else if(Math.abs(y+h-(H0-5))<.6&&(+r.getAttribute('x')||0)<=5.5)r.setAttribute('height',h+BH);else if(Math.abs(y+h-(H0-9))<.6&&(+r.getAttribute('x')||0)<=9.5)r.setAttribute('height',h+BH)})}
  const g=document.createElementNS(NS,'g');g.setAttribute('class','mapfit');g.innerHTML=dnAdd+band;svg.appendChild(g);
}
function scan(){const host=document.getElementById('mapSvg');if(!host)return;const svg=host.querySelector('svg');if(svg&&!svg.dataset.fit)fit(svg)}
function hook(){
  const host=document.getElementById('mapSvg');
  if(!host){setTimeout(hook,800);return}
  new MutationObserver(scan).observe(host,{childList:true});
  scan();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hook);else hook();
setInterval(scan,2000);
})();
