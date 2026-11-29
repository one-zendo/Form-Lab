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

function capsule(w,h,i){
if(![w,h,i].every(Number.isFinite)||i<0)return '';
w-=2*i;h-=2*i;if(!(w>0&&h>0))return '';
const r=Math.min(w,h)/2,p=(x,y)=>[+(x+i).toFixed(3),+(y+i).toFixed(3)].join(' '),a=' A '+r+' '+r+' 0 0 1 ';
return 'M '+p(r,0)+' L '+p(w-r,0)+a+p(w,r)+' L '+p(w,h-r)+a+p(w-r,h)+' L '+p(r,h)+a+p(0,h-r)+' L '+p(0,r)+a+p(r,0)+' Z';
}
function visibleHeight(family,size,hostHeight,t){
if(size==='compact'&&(family==='button'||family==='capsule'))return hostHeight-Math.max(0,t.target-t.compact);
return hostHeight;
}
function surfacePath(family,w,h,t){
if(!t||!Number.isFinite(t.outline)||t.outline<0)return '';
const i=t.outline/2;
if(family==='circle'||family==='capsule'){
if(family==='circle'&&w!==h)return '';
return capsule(w,h,i);
}
const radius=family==='button'?t.button:family==='mini-card'?t.button:family==='card'||family==='input'||family==='settings'?t.card:null;
return curve(w,h,radius,i,t.ratio,t.multiplier);
}
if(typeof module==='object'&&module.exports){module.exports={curve,capsule,surfacePath,visibleHeight};return;}
const ns='http://www.w3.org/2000/svg',selector='[data-surface]',watched=new Set(),cache=new WeakMap();
function readTokens(){
const s=getComputedStyle(document.documentElement),n=k=>parseFloat(s.getPropertyValue(k));
return {card:n('--card-radius'),button:n('--button-radius'),ratio:n('--curve-ratio'),multiplier:n('--curve-multiplier'),outline:n('--outline-width'),compact:n('--compact'),target:n('--target')};
}
let maskSequence=0;
function appendInteractionLayers(svg){
 const make=(tag,attrs={})=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
 const press=make('g',{class:'form-press-layer'});press.append(make('path',{class:'form-press'}));svg.append(press);
 const id='form-focus-mask-'+(++maskSequence),focus=make('g',{class:'form-focus'}),defs=make('defs'),mask=make('mask',{id,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:'-100%',y:'-100%',width:'300%',height:'300%','mask-type':'luminance'});
 mask.append(make('rect',{x:'-100%',y:'-100%',width:'300%',height:'300%',fill:'white'}),make('path',{class:'form-focus-cut'}));defs.append(mask);focus.append(defs,make('path',{class:'form-focus-ring',mask:'url(#'+id+')'}));svg.append(focus);
}
function render(el,t=readTokens()){
if(!el.isConnected)return;
const {width:w,height:hostHeight}=el.getBoundingClientRect();
if(!(w>0&&hostHeight>0))return;
const h=visibleHeight(el.dataset.surface,el.dataset.size,hostHeight,t);
const style=getComputedStyle(el),custom=parseFloat(style.getPropertyValue("--surface-outline"));const radius=style.getPropertyValue("--surface-button-radius").trim();let button=t.button;if(radius){const probe=document.createElement("span");probe.style.cssText="position:absolute;visibility:hidden;pointer-events:none;width:"+radius;el.append(probe);const measured=parseFloat(getComputedStyle(probe).width);probe.remove();if(Number.isFinite(measured)&&measured>0)button=measured;}const path=surfacePath(el.dataset.surface,w,h,{...t,button,outline:Number.isFinite(custom)&&custom>=0?custom:t.outline});
if(!path){el.querySelector(':scope > .form-surface')?.remove();cache.delete(el);return;}
let svg=el.querySelector(':scope > .form-surface');
const key=[w,h,path].join(':');
if(svg&&cache.get(el)===key)return;
if(!svg){svg=document.createElementNS(ns,'svg');svg.classList.add('form-surface');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.append(document.createElementNS(ns,'path'));appendInteractionLayers(svg);el.prepend(svg);}
svg.setAttribute('viewBox','0 0 '+w+' '+h);for(const layer of svg.querySelectorAll('path'))layer.setAttribute('d',path);cache.set(el,key);
}
const resize=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{const t=readTokens();for(const e of entries)render(e.target,t);}):null;
function refresh(){
const t=readTokens();
for(const el of watched)if(!el.isConnected||!el.matches(selector)){resize?.unobserve(el);watched.delete(el);cache.delete(el);el.querySelector(':scope > .form-surface')?.remove();}
for(const el of document.querySelectorAll(selector)){if(!watched.has(el)){watched.add(el);resize?.observe(el);}render(el,t);}
}
let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh();});}
if(typeof MutationObserver==='function')new MutationObserver(records=>{
if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches(selector)||n.querySelector(selector)))))schedule();
}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['data-surface','data-size','hidden','style','class']});
addEventListener('labgeometry',schedule);addEventListener('resize',schedule);refresh();
})();
