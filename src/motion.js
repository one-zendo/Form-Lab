(function(){
'use strict';
const roles=Object.freeze({instant:'--motion-instant',quick:'--duration-quick',standard:'--duration-standard',extended:'--duration-extended',paperExit:'--duration-paper-exit'});
const easings=Object.freeze({standard:'--ease-standard',entry:'--ease-entry',linear:'--ease-linear'});
function milliseconds(value){const m=String(value).trim().match(/^(\d+(?:\.\d+)?)(ms|s)$/);return m?Number(m[1])*(m[2]==='s'?1000:1):0;}
if(typeof module==='object'&&module.exports){module.exports={milliseconds,roles,easings};return;}
const root=document.documentElement,preference=matchMedia('(prefers-reduced-motion: reduce)'),running=new Map();
function token(key){return getComputedStyle(root).getPropertyValue(key).trim();}
function duration(role){if(!Object.hasOwn(roles,role))throw Error('Unknown motion role');return preference.matches?0:milliseconds(token(roles[role]));}
function ease(role){if(!Object.hasOwn(easings,role))throw Error('Unknown easing role');return token(easings[role]);}
function cancel(el){const prior=running.get(el);if(prior){running.delete(el);prior.cancel();}}
function play(el,frames,role,easing){cancel(el);const ms=duration(role);if(!ms||typeof el.animate!=='function')return null;const a=el.animate(frames,{duration:ms,easing:ease(easing)});running.set(el,a);const clear=()=>{if(running.get(el)===a)running.delete(el);};a.finished.then(clear,clear);return a;}
function expand(panel,controller,open){
 if(!panel.matches('[data-motion-expand]'))throw Error('Expected expansion panel');
 if(!open&&panel.contains(document.activeElement))controller.focus();
 panel.inert=!open;panel.dataset.open=String(open);controller.setAttribute('aria-expanded',String(open));
}
function reveal(el){if(!el.isConnected||el.hidden)return null;const current=running.has(el)?getComputedStyle(el):null;const from=current?{opacity:current.opacity,transform:current.transform}:{opacity:0,transform:'translateY('+token('--motion-reveal')+')'};return play(el,[from,{opacity:1,transform:'none'}],'standard','entry');}
function selection(track,highlight,option){
 if(!track.contains(option)||!track.contains(highlight)||!highlight.matches('[data-motion-highlight]'))throw Error('Invalid selection track');
 const from=getComputedStyle(highlight).transform,oldWidth=highlight.getBoundingClientRect().width,oldHeight=highlight.getBoundingClientRect().height;
 const x=option.offsetLeft,y=option.offsetTop,w=option.offsetWidth,h=option.offsetHeight;
 cancel(highlight);highlight.style.width=w+'px';highlight.style.height=h+'px';highlight.style.transform='translate('+x+'px,'+y+'px)';
 // Translate only. Recalculate the selection surface at its final bounds, never scale its contour.
 const destination=highlight.style.transform;
 if(!oldWidth||!oldHeight||oldWidth!==w||oldHeight!==h)return null;
 return play(highlight,[{transform:from==='none'?'translate(0px,0px)':from},{transform:destination}],'standard','standard');
}
function settle(){
 for(const el of [...running.keys()])cancel(el);
 root.setAttribute('data-motion-settle','');root.getBoundingClientRect();
 root.removeAttribute('data-motion-settle');
}
let layoutKey='';
function onGeometry(){const shell=document.getElementById('shell');if(!shell)return;const key=[shell.dataset.profile,shell.dataset.env,shell.dataset.rail].join(':');if(layoutKey&&key!==layoutKey)settle();layoutKey=key;}
preference.addEventListener?.('change',e=>{if(e.matches)settle();});
addEventListener('labgeometry',onGeometry);onGeometry();
window.FormMotion=Object.freeze({duration,play,cancel,expand,reveal,selection,settle});
})();
