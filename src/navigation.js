(function(){
'use strict';
function nearest(positions,value){return positions.reduce((best,p,i)=>Math.abs(p-value)<Math.abs(positions[best]-value)?i:best,0);}
function clamp(value,min,max){return Math.max(min,Math.min(max,value));}
if(typeof module==='object'&&module.exports){module.exports={nearest,clamp};return;}
const nav=document.querySelector('nav'),shell=document.getElementById('shell'),indicator=document.getElementById('nav-indicator'),buttons=[...nav.querySelectorAll('[data-nav]')],reduce=matchMedia('(prefers-reduced-motion: reduce)');
let gesture=null,key='',ignoreClick=false;
const active=()=>buttons.find(b=>b.getAttribute('aria-current')==='page')||buttons[0];
const vertical=()=>shell.dataset.rail==='true';
const axis=e=>vertical()?e.clientY:e.clientX;
const pos=b=>vertical()?b.offsetTop:b.offsetLeft;
function paint(b,p=pos(b)){indicator.style.width=b.offsetWidth+'px';indicator.style.height=b.offsetHeight+'px';indicator.style.transform='translate('+(vertical()?b.offsetLeft:p)+'px,'+(vertical()?p:b.offsetTop)+'px)';}
function end(){const g=gesture;gesture=null;delete nav.dataset.drag;delete nav.dataset.touch;if(g&&nav.hasPointerCapture(g.id))nav.releasePointerCapture(g.id);return g;}
function sync(){const next=[shell.dataset.profile,shell.dataset.env,shell.dataset.rail,nav.clientWidth,nav.clientHeight].join(':');const changed=next!==key;if(changed){key=next;end();nav.dataset.settle='true';}if(!gesture)paint(active());nav.dataset.ready='true';if(changed){indicator.getBoundingClientRect();delete nav.dataset.settle;}}
function abort(){if(!gesture)return;end();paint(active());}
nav.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary||gesture)return;const b=e.target.closest('[data-nav]');if(!b||!buttons.includes(b))return;ignoreClick=false;gesture={id:e.pointerId,button:b,start:axis(e),origin:pos(b),moved:false};nav.setPointerCapture(e.pointerId);nav.dataset.touch='true';paint(b);});
nav.addEventListener('pointermove',e=>{const g=gesture;if(!g||g.id!==e.pointerId)return;const delta=axis(e)-g.start;if(!g.moved&&Math.abs(delta)<=4)return;g.moved=true;nav.dataset.drag='true';const ps=buttons.map(pos);paint(g.button,clamp(g.origin+delta,ps[0],ps[ps.length-1]));});
nav.addEventListener('pointerup',e=>{const g=gesture;if(!g||g.id!==e.pointerId)return;const delta=axis(e)-g.start,ps=buttons.map(pos);const b=g.moved||Math.abs(delta)>4?buttons[nearest(ps,g.origin+delta)]:g.button;end();ignoreClick=true;paint(b);b.click();});
nav.addEventListener('click',e=>{if(ignoreClick&&e.isTrusted&&e.detail!==0){ignoreClick=false;e.preventDefault();e.stopImmediatePropagation();}},true);
for(const type of ['pointercancel','lostpointercapture'])nav.addEventListener(type,e=>{if(gesture&&gesture.id===e.pointerId)abort();});
addEventListener('blur',abort);addEventListener('labgeometry',sync);new ResizeObserver(sync).observe(nav);reduce.addEventListener?.('change',()=>{abort();sync();});sync();
})();
