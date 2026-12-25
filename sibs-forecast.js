/* © 2026 Gaurav Tyagi. SIBS Trunk Sewer Progress. All rights reserved. Not for copying or reuse. */
/* Finish forecast for each drive. Reads window.MAPGEO from the page; stores nothing. */
(function(){
'use strict';
const DAY=864e5,WINDOW=14;
/* dates as whole UTC day numbers, so no time zone can move them */
const num=s=>{const t=Date.parse(String(s||'')+'T00:00:00Z');return isNaN(t)?null:t/DAY};
const iso=n=>new Date(n*DAY).toISOString().slice(0,10);
const median=a=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
function stateOf(c){if(c.stop)return'stop';const s=c.status||'';if(s==='done'||s==='bored')return'done';if(+c.len>0&&(+c.pct>=1||+c.p>=+c.len))return'done';if(s==='run'||s==='mob'||s==='idle')return s;return +c.p>0?'run':'idle'}

/* typical rate of completed drives: same pipe size, else all sizes */
function typicalRate(dn,segs){
  const all=[],same=[];
  (segs||[]).forEach(o=>{const d=o.d||{},c=o.c||{};if(stateOf(c)!=='done')return;const a=num(d.as),f=num(d.af);if(a==null||f==null||f<a||!(+c.len>0))return;const r=+c.len/(f-a+1);all.push(r);if(String(d.dn)===String(dn))same.push(r)});
  return median(same.length?same:all);
}

function driveForecast(d,c,segs,asAt){
  d=d||{};c=c||{};
  const today=num(asAt),len=+c.len||0,p=+c.p||0,planned=d.pf||null,pf=num(planned);
  let state=stateOf(c);
  if(state==='idle'&&p>0)state='stop';
  const out={state,left:len>0?Math.max(0,len-p):null,rate:null,basis:null,finish:null,planned,diff:null};
  let finish=null;
  if(state==='done'){out.left=0;finish=num(d.af)}
  else if(today!=null&&len>0){
    let start=today;
    if((state==='idle'||state==='mob')&&p<=0){
      out.rate=typicalRate(d.dn,segs);out.basis=out.rate?'typical':null;
      const ps=num(d.ps);if(ps!=null&&ps>today)start=ps;
    }else{
      const as=num(d.as),average=as!=null&&as<=today?p/(today-as+1):null;
      const log=Array.isArray(d.lg)&&d.lg.length?d.lg:null;
      const recent=log&&(as==null||as<=today-WINDOW+1);
      if(recent&&state!=='stop'){
        const m=log.reduce((s,e)=>{const n=num(e[0]);return n!=null&&n>today-WINDOW&&n<=today?s+(+e[1]||0):s},0);
        if(m>0){out.rate=m/WINDOW;out.basis='14d'}
        else{state=out.state='noprogress';out.rate=average;out.basis=average?'launch':null}
      }else{out.rate=average;out.basis=average?'launch':null}
    }
    if(out.rate>0)finish=start+Math.ceil(out.left/out.rate-1e-9);
    else out.rate=out.basis=null;
  }
  if(finish!=null){out.finish=iso(finish);if(pf!=null)out.diff=finish-pf}
  return out;
}

function buildForecast(segs,asAt){
  const rows=(segs||[]).map(o=>Object.assign({from:(o.d||{}).f,to:(o.d||{}).t,dn:(o.d||{}).dn},driveForecast(o.d,o.c,segs,asAt)));
  const rank=r=>r.state==='done'?2:r.diff==null?1:0;
  return rows.sort((a,b)=>rank(a)-rank(b)||(b.diff||0)-(a.diff||0));
}

const api={driveForecast,buildForecast};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
window.SIBSForecast=api;

/* ---------- panel ---------- */
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asAt=()=>{try{if(typeof AS!=='undefined'&&AS)return AS}catch(e){}return new Date().toISOString().slice(0,10)};
const fmt=s=>s?new Date(s+'T00:00:00Z').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'2-digit',timeZone:'UTC'}):'—';
const nf=v=>v==null?'—':v.toLocaleString('en-GB',{minimumFractionDigits:1,maximumFractionDigits:1});
const days=n=>Math.abs(n)+(Math.abs(n)===1?' day ':' days ')+(n>0?'late':'early');
const LABEL={stop:'Stopped',noprogress:'No progress 14 days',idle:'Not launched',mob:'Mobilising',done:'Completed'};
const BASIS={'14d':'last 14 days',launch:'since launch',typical:'typical'};
function status(r){const t=r.diff==null?'':r.diff===0?'On plan':days(r.diff);return[LABEL[r.state],t].filter(Boolean).join(' · ')||'—'}

const css='.sfcbtn{display:inline-flex;align-items:center;margin-left:8px;font:600 12.5px Barlow,Arial,sans-serif;padding:5px 11px;border-radius:16px;border:1px solid #2F6B52;background:#0E2A20;color:#BFF7D9;cursor:pointer}.sfcbtn:hover{border-color:#3BF08C}'+
'#sfc{position:fixed;inset:0;z-index:100000;background:#08131Cf2;color:#E6EEF5;overflow:auto;padding:16px;font:14px/1.45 system-ui,sans-serif;text-align:left}'+
'#sfc header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;max-width:1000px;margin:0 auto 12px}#sfc h2{margin:0;font-size:19px}#sfc small{color:#93A7B8}'+
'#sfc button{background:#132433;color:#E6EEF5;border:1px solid #2C475C;border-radius:8px;padding:7px 14px;cursor:pointer}'+
'#sfc .wrap{max-width:1000px;margin:0 auto;overflow-x:auto}#sfc table{border-collapse:collapse;width:100%;white-space:nowrap;color:inherit;font:inherit}'+
'#sfc th,#sfc td{padding:8px 10px;border-bottom:1px solid #1D3346;text-align:left}#sfc th{color:#93A7B8;font-weight:600}#sfc td small{display:block}'+
'#sfc .late{color:#FF7A70}#sfc .ok{color:#3BF08C}#sfc p{max-width:1000px;margin:12px auto;color:#93A7B8}'+
'@media(max-width:700px){#sfc thead{display:none}#sfc table,#sfc tbody,#sfc tr,#sfc td{display:block;white-space:normal}#sfc tr{border:1px solid #1D3346;border-radius:10px;margin-bottom:10px;padding:6px 0}'+
'#sfc td{display:flex;justify-content:space-between;gap:12px;border:0;padding:3px 12px;text-align:right}#sfc td:before{content:attr(data-h);color:#93A7B8;text-align:left}#sfc td small{display:inline;margin-left:6px}#sfc td:first-child{display:block;text-align:left;font-weight:700}#sfc td:first-child:before{content:none}}';

const cell=(h,v,cls)=>'<td data-h="'+h+'"'+(cls?' class="'+cls+'"':'')+'>'+v+'</td>';

function close(){const e=document.getElementById('sfc');if(e)e.remove();document.removeEventListener('keydown',onKey,true)}
function onKey(e){if(e.key==='Escape'){e.stopPropagation();close()}}
function open(){
  close();
  const G=window.MAPGEO,day=asAt(),rows=buildForecast(G&&G.segs,day);
  const el=document.createElement('div');el.id='sfc';el.setAttribute('role','dialog');el.setAttribute('aria-label','Finish forecast');
  el.innerHTML='<header><div><h2>Finish forecast</h2><small>Progress as at '+esc(fmt(day))+'</small></div><button type="button">Close</button></header>'+
    (rows.length?'<div class="wrap"><table><thead><tr><th>Drive</th><th>Left</th><th>Rate</th><th>Forecast</th><th>Planned</th><th>Status</th></tr></thead><tbody>'+
      rows.map(r=>'<tr><td>'+esc(r.from)+' → '+esc(r.to)+'<small>DN'+esc(r.dn)+'</small></td>'+
        cell('Left',r.left==null?'—':nf(r.left)+' m')+cell('Rate','<span>'+(r.rate==null?'—':nf(r.rate)+' m/day<small>'+BASIS[r.basis]+'</small>')+'</span>')+cell('Forecast',fmt(r.finish))+cell('Planned',fmt(r.planned))+
        cell('Status',esc(status(r)),r.diff>0?'late':r.diff==null?'':'ok')+'</tr>').join('')+
      '</tbody></table></div><p>Each drive is forecast on its own, so drives waiting for the same machine may look optimistic. Holidays and shutdowns are not allowed for. Stopped drives assume work resumes on the progress date.</p>'
    :'<p>No drive data is available yet. Close this and try again once the page has loaded.</p>');
  el.querySelector('button').onclick=close;
  document.body.appendChild(el);document.addEventListener('keydown',onKey,true);
}
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
function addButtons(){
  document.querySelectorAll('.mapctl').forEach(c=>{if(c.querySelector('.sfcbtn'))return;const b=document.createElement('button');b.type='button';b.className='sfcbtn';b.textContent='Finish forecast';b.onclick=open;c.appendChild(b)});
}
addButtons();setInterval(addButtons,1500);
})();
