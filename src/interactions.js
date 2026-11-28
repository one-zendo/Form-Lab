(function(){
'use strict';
const blockedSelector=':disabled,[aria-disabled=true],[aria-busy=true]';
function blocked(el){return !!el?.closest?.(blockedSelector);}
if(typeof module==='object'&&module.exports){module.exports={blocked};return;}
const actions='button,input,summary,[data-action]',active=new WeakMap(),ns='http://www.w3.org/2000/svg';
function stop(e){e.preventDefault();e.stopImmediatePropagation();}
document.addEventListener('click',e=>{const action=e.target.closest?.(actions);if(blocked(action))stop(e);},true);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&blocked(e.target.closest?.(actions)))stop(e);},true);
document.addEventListener('submit',e=>{if(blocked(e.submitter)||e.target.querySelector('button[type=submit][aria-busy=true],button:not([type])[aria-busy=true],input[type=submit][aria-busy=true]'))stop(e);},true);
function announce(message){let live=document.getElementById('form-interaction-status');if(!live){live=document.createElement('div');live.id='form-interaction-status';live.className='form-live-status';live.setAttribute('role','status');document.body.append(live);}live.textContent=message;}
function begin(button,label,{iconOnly=false}={}){
 if(!(button instanceof HTMLButtonElement)||blocked(button)||active.has(button)||typeof label!=='string'||!label.trim())return false;
 const old={busy:button.getAttribute('aria-busy'),disabled:button.getAttribute('aria-disabled'),label:button.getAttribute('aria-label')};
 const original=document.createElement('span');original.className='form-loading-original';
 for(const n of [...button.childNodes])if(!(n.nodeType===1&&n.classList.contains('form-surface')))original.append(n);
 const content=document.createElement('span');content.className='form-loading-content';content.setAttribute('aria-hidden','true');
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 20 20');svg.setAttribute('focusable','false');
 for(let i=0;i<12;i++){const path=document.createElementNS(ns,'path');for(const [k,v] of Object.entries({d:'M10 1V4',stroke:'currentColor','stroke-width':'2','stroke-linecap':'round',opacity:String((i+1)/12),transform:'rotate('+i*30+' 10 10)'}))path.setAttribute(k,v);svg.append(path);}
 content.append(svg);if(!iconOnly){const text=document.createElement('span');text.textContent=label;content.append(text);}
 button.append(original,content);button.setAttribute('data-form-busy','');button.setAttribute('aria-busy','true');button.setAttribute('aria-disabled','true');button.setAttribute('aria-label',label);active.set(button,{old,original,content});announce(label);return true;
}
function end(button,message){
 const state=active.get(button);if(!state)return false;
 state.original.replaceWith(...state.original.childNodes);state.content.remove();button.removeAttribute('data-form-busy');
 for(const [attr,value] of [['aria-busy',state.old.busy],['aria-disabled',state.old.disabled],['aria-label',state.old.label]])if(value===null)button.removeAttribute(attr);else button.setAttribute(attr,value);
 active.delete(button);if(message)announce(message);return true;
}
window.FormInteraction=Object.freeze({begin,end,blocked,announce});
})();
