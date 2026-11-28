(function(){
'use strict';
function curve(w,h,r,i,control,multiplier){
if(![w,h,r,i,control,multiplier].every(Number.isFinite)||i<0||control<=0||control>=1||multiplier<=0)return '';
w-=2*i;h-=2*i;
if(!(w>0&&h>0&&r>i))return '';
r=Math.min((r-i)*multiplier,w/2,h/2);
const k=r*control,p=(x,y)=>[+(x+i).toFixed(3),+(y+i).toFixed(3)].join(' ');
return 'M '+p(r,0)+' L '+p(w-r,0)+' C '+p(w-k,0)+' '+p(w,k)+' '+p(w,r)+' L '+p(w,h-r)+' C '+p(w,h-k)+' '+p(w-k,h)+' '+p(w-r,h)+' L '+p(r,h)+' C '+p(k,h)+' '+p(0,h-k)+' '+p(0,h-r)+' L '+p(0,r)+' C '+p(0,k)+' '+p(k,0)+' '+p(r,0)+' Z';
}
function capsule(w,h,i=0){w-=2*i;h-=2*i;if(!(w>0&&h>0))return '';const r=Math.min(w,h)/2,p=(x,y)=>[+(x+i).toFixed(3),+(y+i).toFixed(3)].join(' '),a=' A '+r+' '+r+' 0 0 1 ';return 'M '+p(r,0)+' L '+p(w-r,0)+a+p(w,r)+' L '+p(w,h-r)+a+p(w-r,h)+' L '+p(r,h)+a+p(0,h-r)+' L '+p(0,r)+a+p(r,0)+' Z';}
if(typeof module==='object'&&module.exports){module.exports={curve,capsule};return;}
const ns='http://www.w3.org/2000/svg';function render(el){const s=getComputedStyle(el),w=el.offsetWidth,h=el.offsetHeight;if(!w||!h)return;const sw=parseFloat(s.getPropertyValue('--outline-width')),r=parseFloat(s.getPropertyValue(el.dataset.surface==='button'?'--button-radius':'--card-radius')),ratio=parseFloat(s.getPropertyValue('--curve-ratio')),multiplier=parseFloat(s.getPropertyValue('--curve-multiplier'));let svg=el.querySelector(':scope > .form-surface');if(!svg){svg=document.createElementNS(ns,'svg');svg.classList.add('form-surface');svg.setAttribute('aria-hidden','true');svg.append(document.createElementNS(ns,'path'));el.prepend(svg);}svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.firstChild.setAttribute('d',el.dataset.surface==='capsule'?capsule(w,h,sw/2):curve(w,h,r,sw/2,ratio,multiplier));}const els=[...document.querySelectorAll('[data-surface]')];const refresh=()=>els.forEach(render);if(window.ResizeObserver){const observer=new ResizeObserver(es=>es.forEach(e=>render(e.target)));els.forEach(e=>observer.observe(e));}addEventListener('labgeometry',refresh);addEventListener('resize',refresh);refresh();})();