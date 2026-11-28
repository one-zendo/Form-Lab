(function(){
'use strict';
function nearest(positions,value){return positions.reduce((best,p,i)=>Math.abs(p-value)<Math.abs(positions[best]-value)?i:best,0);}
function clamp(value,min,max){return Math.max(min,Math.min(max,value));}
if(typeof module==='object'&&module.exports){module.exports={nearest,clamp};return;}
const nav=document.querySelector('nav'),shell=document.getElementById('shell'),indicator=document.getElementById('nav-indicator'),buttons=[...nav.querySelectorAll('[data-nav]')],reduce=matchMedia('(prefers-reduced-motion: reduce)');
let drag=null,key='',suppress=false;
const active=()=>buttons.find(b=>b.getAttribute('aria-current')==='page')||buttons[0];
const vertical=()=>shell.dataset.rail==='true';
const axis=e=>vertical()?e.clientY:e.clientX;
const pos=b=>vertical()?b.offsetTop:b.offsetLeft;
function paint(x,y,lift=false){indicator.style.transform='translate('+x+'px,'+y+'px)'+(lift&&!reduce.matches?' scale(1.05)':'');}
function sync(immediate=false){const b=active();const next=[shell.dataset.profile,shell.dataset.env,shell.dataset.rail,nav.clientWidth,nav.clientHeight].join(':');if(next!==key){immediate=true;key=next;cancel();}if(drag)return;if(immediate)nav.dataset.settle='true';indicator.style.width=b.offsetWidth+'px';indicator.style.height=b.offsetHeight+'px';paint(b.offsetLeft,b.offsetTop);nav.dataset.ready='true';if(immediate){indicator.getBoundingClientRect();delete nav.dataset.settle;}}
function cancel(){if(!drag)return;const id=drag.id;drag=null;delete nav.dataset.drag;if(nav.hasPointerCapture(id))nav.releasePointerCapture(id);}
nav.addEventListener('pointerdown',e=>{if(e.button!==0||drag||!e.isPrimary)return;const b=e.target.closest('[data-nav]');if(!b)return;suppress=false;const a=active();drag={id:e.pointerId,start:axis(e),origin:pos(a),button:b,moved:false};if(b===a){nav.dataset.drag='true';paint(a.offsetLeft,a.offsetTop,true);} });
nav.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const delta=axis(e)-drag.start;if(Math.abs(delta)>4&&!drag.moved){drag.moved=true;nav.setPointerCapture(e.pointerId);}if(!drag.moved)return;nav.dataset.drag='true';const a=active(),positions=buttons.map(pos),p=clamp(drag.origin+delta,positions[0],positions[positions.length-1]);paint(vertical()?a.offsetLeft:p,vertical()?p:a.offsetTop,true);});
nav.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;const b=d.moved?buttons[nearest(buttons.map(pos),d.origin+axis(e)-d.start)]:d.button;cancel();if(d.moved){suppress=true;b.click();}else sync();});
nav.addEventListener('click',e=>{if(suppress&&e.isTrusted){e.preventDefault();e.stopImmediatePropagation();suppress=false;}},true);
for(const type of ['pointercancel','lostpointercapture','pointerleave'])nav.addEventListener(type,e=>{if(drag&&e.pointerId===drag.id&&(type!=='pointerleave'||!drag.moved)){cancel();sync();}});
addEventListener('labgeometry',()=>sync());new ResizeObserver(()=>sync(true)).observe(nav);reduce.addEventListener?.('change',()=>{cancel();sync(true);});sync(true);
})();
