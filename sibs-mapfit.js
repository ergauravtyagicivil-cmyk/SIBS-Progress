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
  /* ---- compact machine close-ups: replace the large ones, place every machine clear of the drawing ---- */
  let cards='',band='',BH=0;
  const machines=[];
  if(chk('mapCo')){
    G.segs.forEach(o=>{const s=o.c&&o.c.status;
      if(s==='run')machines.push({o,kind:o.c.stop?'stop':'run',x:o.fx,y:o.fy});
      else if(s==='mob'&&chk('mapMob')){const sh=(G.shafts||[]).find(q=>q.k===nk(o.d.f));machines.push({o,kind:'mob',x:sh?sh.x:o.ax,y:sh?sh.y:o.ay})}});
  }
  if(machines.length){
    /* take out the large close-ups the drawing placed */
    const boxes=[].concat(G.calls||[],G.mcalls||[]);
    const inBox=(bb,q)=>bb.x>=q.X-1.5&&bb.y>=q.Y-1.5&&bb.x+bb.width<=q.X+q.BW+1.5&&bb.y+bb.height<=q.Y+q.BH+1.5;
    [...svg.children].forEach(el=>{
      if(el.tagName==='g'&&el.getAttribute('filter'))return;
      let bb=null;try{bb=el.getBBox();const tl=el.transform&&el.transform.baseVal&&el.transform.baseVal.consolidate();
        if(tl){const M=tl.matrix,pt=(x,y)=>[M.a*x+M.c*y+M.e,M.b*x+M.d*y+M.f],P=[pt(bb.x,bb.y),pt(bb.x+bb.width,bb.y),pt(bb.x,bb.y+bb.height),pt(bb.x+bb.width,bb.y+bb.height)],xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);
          bb={x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)}}}catch(e){}
      if(bb&&bb.width>0&&boxes.some(q=>inBox(bb,q))){el.remove();return}
      if(el.tagName==='line'){const x1=+el.getAttribute('x1'),y1=+el.getAttribute('y1'),x2=+el.getAttribute('x2'),y2=+el.getAttribute('y2');
        if(boxes.some(q=>Math.abs(x1-q.fx)<.3&&Math.abs(y1-q.fy)<.3&&Math.abs(x2-q.lx)<.3&&Math.abs(y2-q.ly)<.3))el.remove();}
      else if(el.tagName==='circle'&&+el.getAttribute('r')===2.2){const cx=+el.getAttribute('cx'),cy=+el.getAttribute('cy');if(boxes.some(q=>Math.abs(cx-q.lx)<.3&&Math.abs(cy-q.ly)<.3))el.remove()}
    });
    G.calls=[];G.mcalls=[];
    /* obstacles: everything else on the sheet */
    const ob=[];const add=(x,y,w,h)=>ob.push([x,y,w,h]);
    if(G.title)add(G.title.x,G.title.y,G.title.w,G.title.h);
    if(G.legend)add(G.legend.x-4,G.legend.y-4,G.legend.w+8,G.legend.h+8);
    if(G.notes)add(G.notes.x,G.notes.y-4,G.notes.w,G.notes.h+8);
    if(G.scale)add(G.scale.x-6,G.scale.y-14,G.scale.len+70,24);
    if(G.boundary)add(G.boundary.x-94,G.boundary.ly-14,188,18);
    (G.tags||[]).forEach(t=>add(t.x-2,t.y-2,t.w+4,t.h+4));
    (G.shafts||[]).forEach(q=>add(q.x-10,q.y-10,20,20));
    (G.dn||[]).forEach(l=>{const w=String(l.t).length*5.6+6;add(l.x-w/2,l.y-8,w,14)});
    (G.cranes||[]).forEach(q=>add(Math.min(q.x,q.bx)-16,q.tipY-6,Math.abs(q.bx-q.x)+32,q.y-q.tipY+20));
    G.segs.forEach(o=>{const L=Math.hypot(o.bx-o.ax,o.by-o.ay),n=Math.max(2,Math.ceil(L/8));for(let i=0;i<=n;i++){const x=o.ax+(o.bx-o.ax)*i/n,y=o.ay+(o.by-o.ay)*i/n;add(x-7,y-7,14,14)}});
    const CBm=G.notes?G.notes.y:G.H;
    const clash=r=>r[0]<14||r[1]<44||r[0]+r[2]>W-14||r[1]+r[3]>CBm-6||ob.some(t=>!(r[0]+r[2]<t[0]||t[0]+t[2]<r[0]||r[1]+r[3]<t[1]||t[1]+t[3]<r[1]));
    const CW=192,CH=58;
    const card=(m,X,Y,w)=>{const d=m.o.d,c=m.o.c,MC=m.kind==='stop'?C.stop:m.kind==='mob'?C.mob:C.run,pct=Math.max(0,Math.min(1,+c.pct||0)),len=+c.len||0,p=+c.p||0;
      let h='<rect x="'+X.toFixed(1)+'" y="'+Y.toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+CH+'" rx="4" fill="'+(C.callout||C.panel)+'" stroke="'+MC+'" stroke-width="1.1"/>'+
        '<rect x="'+X.toFixed(1)+'" y="'+Y.toFixed(1)+'" width="3.5" height="'+CH+'" rx="1.75" fill="'+MC+'"/>'+
        '<text x="'+(X+9).toFixed(1)+'" y="'+(Y+14).toFixed(1)+'" font-size="9.8" font-weight="700" fill="'+C.ink+'">'+esc(d.sn)+'. '+esc(d.f)+' → '+esc(d.t)+'</text>'+
        '<text x="'+(X+w-6).toFixed(1)+'" y="'+(Y+14).toFixed(1)+'" font-size="8.8" font-weight="700" fill="'+MC+'" text-anchor="end">'+(m.kind==='stop'?'■ ':m.kind==='mob'?'⚙ ':'▶ ')+'DN'+esc(d.dn)+'</text>';
      const sx=X+9,sw=w-18,sy=Y+21;
      if(m.kind==='mob'){
        /* crane over the launch shaft, MTBM held level on slings */
        h+='<rect x="'+sx.toFixed(1)+'" y="'+(sy+12)+'" width="'+sw.toFixed(1)+'" height="1.4" fill="'+C.dim+'"/>'+
          '<rect x="'+(sx+30).toFixed(1)+'" y="'+(sy+13.4)+'" width="16" height="5" fill="'+(C.house||'#20364A')+'" stroke="'+C.dim+'" stroke-width=".6"/>'+
          '<line x1="'+(sx+6).toFixed(1)+'" y1="'+(sy+11)+'" x2="'+(sx+38).toFixed(1)+'" y2="'+(sy-1)+'" stroke="'+MC+'" stroke-width="1.6"/>'+
          '<rect x="'+(sx).toFixed(1)+'" y="'+(sy+7)+'" width="14" height="5" rx="1.5" fill="'+MC+'"/>'+
          '<line x1="'+(sx+38).toFixed(1)+'" y1="'+(sy-1)+'" x2="'+(sx+38).toFixed(1)+'" y2="'+(sy+3)+'" stroke="'+C.ink+'" stroke-width=".7"/>'+
          '<rect x="'+(sx+31).toFixed(1)+'" y="'+(sy+3)+'" width="14" height="5" rx="1.5" fill="'+(C.coreM||MC)+'" stroke="'+MC+'" stroke-width=".8"/>'+
          '<text x="'+(sx+54).toFixed(1)+'" y="'+(sy+10)+'" font-size="8.8" fill="'+C.ink+'">Lowering MTBM into '+esc(d.f)+'</text>'+
          '<text x="'+sx.toFixed(1)+'" y="'+(Y+CH-6).toFixed(1)+'" font-size="8.8" font-weight="600" fill="'+C.ink+'">'+nf(len,1)+' m drive'+(c.mobDay?' · day '+c.mobDay+' of 15':'')+'</text>';
      }else{
        /* pipe string, machine and the ground still to bore */
        const fx=sx+Math.max(22,Math.min(sw-8,sw*pct));
        h+='<rect x="'+sx.toFixed(1)+'" y="'+sy+'" width="'+sw.toFixed(1)+'" height="10" rx="2" fill="'+(C.soil||'#8C6A40')+'" opacity=".55"/>';
        for(let px=sx+1;px<fx-15;px+=8)h+='<rect x="'+px.toFixed(1)+'" y="'+(sy+1.5)+'" width="'+Math.min(7,fx-15-px).toFixed(1)+'" height="7" rx="1" fill="'+(m.kind==='stop'?C.coreR||'#6B1612':C.coreY||'#6B4E0C')+'" stroke="'+MC+'" stroke-width=".6"/>';
        h+='<rect x="'+(fx-15).toFixed(1)+'" y="'+(sy+.5)+'" width="12" height="9" rx="1.5" fill="'+MC+'"/>'+
          '<g'+(m.kind==='run'?' class="spin"':'')+'><circle cx="'+(fx-1).toFixed(1)+'" cy="'+(sy+5)+'" r="4.6" fill="'+(C.callout||C.panel)+'" stroke="'+MC+'" stroke-width="1.2"/><line x1="'+(fx-5.4).toFixed(1)+'" y1="'+(sy+5)+'" x2="'+(fx+3.4).toFixed(1)+'" y2="'+(sy+5)+'" stroke="'+MC+'" stroke-width="1"/><line x1="'+(fx-1).toFixed(1)+'" y1="'+(sy+.6)+'" x2="'+(fx-1).toFixed(1)+'" y2="'+(sy+9.4)+'" stroke="'+MC+'" stroke-width="1"/></g>'+
          '<text x="'+sx.toFixed(1)+'" y="'+(Y+CH-6).toFixed(1)+'" font-size="8.8" font-weight="600" fill="'+C.ink+'">'+nf(p,1)+' / '+nf(len,1)+' m · '+nf(pct*100,1)+'%</text>'+
          '<text x="'+(X+w-6).toFixed(1)+'" y="'+(Y+CH-6).toFixed(1)+'" font-size="8.6" fill="'+(m.kind==='stop'?MC:C.noteTxt)+'" text-anchor="end">'+(m.kind==='stop'?'STOPPED':(c.rate?nf(c.rate,1)+' m/day':nf(Math.max(0,len-p),0)+' m left'))+'</text>';
      }
      return{h,MC}};
    const leader=(m,X,Y,w,hh,MC)=>{const ex=Math.max(X,Math.min(X+w,m.x)),ey=Math.max(Y,Math.min(Y+hh,m.y));
      return '<line x1="'+m.x.toFixed(1)+'" y1="'+m.y.toFixed(1)+'" x2="'+ex.toFixed(1)+'" y2="'+ey.toFixed(1)+'" stroke="'+MC+'" stroke-width=".9" stroke-dasharray="3 3"/><circle cx="'+ex.toFixed(1)+'" cy="'+ey.toFixed(1)+'" r="2" fill="'+MC+'"/>'};
    const left=[];
    machines.slice().sort((a,b)=>a.x-b.x).forEach(m=>{
      let best=null;
      for(const dist of [44,58,74,92,112,136,164,196,232,272])for(let k=0;k<24&&!best;k++){
        const t=k*Math.PI/12,cx=m.x+Math.cos(t)*dist,cy=m.y+Math.sin(t)*dist*.75,r=[cx-CW/2,cy-CH/2,CW,CH];if(!clash(r))best=r;
        if(best)break}
      if(!best){left.push(m);return}
      ob.push([best[0]-4,best[1]-4,CW+8,CH+8]);
      const cd=card(m,best[0],best[1],CW);cards+=leader(m,best[0],best[1],CW,CH,cd.MC)+cd.h;
      (m.kind==='mob'?G.mcalls:G.calls).push({d:m.o.d,c:m.o.c,X:best[0],Y:best[1],BW:CW,BH:CH,fx:m.x,fy:m.y,lx:best[0]+CW/2,ly:best[1],compact:true});
    });
    if(left.length){
      const gap=10,pad=14,per=Math.max(1,Math.min(left.length,Math.floor((W-2*pad+gap)/(CW+gap)))),cw=(W-2*pad-gap*(per-1))/per,rows=Math.ceil(left.length/per);
      BH=24+rows*(CH+gap)+4;const Y0=H0;
      band+='<rect x="5" y="'+Y0+'" width="'+(W-10)+'" height="'+BH+'" fill="'+C.bg+'"/><line x1="5" x2="'+(W-5)+'" y1="'+Y0+'" y2="'+Y0+'" stroke="'+C.frame+'" stroke-width=".8"/>'+
        '<text x="'+pad+'" y="'+(Y0+16)+'" font-size="10.5" font-weight="700" fill="'+C.ink+'">MORE MACHINES AT WORK</text>';
      left.forEach((m,i)=>{const r=Math.floor(i/per),k=i%per,X=pad+k*(cw+gap),Y=Y0+24+r*(CH+gap),cd=card(m,X,Y,cw);
        band+='<line x1="'+m.x.toFixed(1)+'" y1="'+m.y.toFixed(1)+'" x2="'+(X+cw/2).toFixed(1)+'" y2="'+Y.toFixed(1)+'" stroke="'+cd.MC+'" stroke-width=".8" stroke-dasharray="3 3" opacity=".7"/>'+cd.h;
        (m.kind==='mob'?G.mcalls:G.calls).push({d:m.o.d,c:m.o.c,X,Y,BW:cw,BH:CH,fx:m.x,fy:m.y,lx:X+cw/2,ly:Y,compact:true,band:true})});
      G.H=H0+BH;
    }
  }
  band=cards+band;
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
