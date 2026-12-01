(function(root){
'use strict';
const interval=2000;
function newer(current,release){return release?.series==='form-diagnostic'&&Number.isSafeInteger(release.build)&&release.build>Number(current);}
if(typeof module==='object'&&module.exports){module.exports={interval,newer};return;}
const current=document.querySelector('meta[name="form-build"]')?.content;
let pending=false,reloading=false;
function editing(){if(document.querySelector('#active-paper[open],#routine-paper[open],#exercise-picker[open],#workout-summary[open]'))return true;const input=document.getElementById('display-name');return document.activeElement===input||!!(input&&document.getElementById('shell')?.dataset.page==='Username'&&input.value!==input.defaultValue);}
async function check(){
 if(pending||reloading||document.hidden||!current||editing())return;
 pending=true;
 try{
 const response=await fetch(new URL('version.json?check='+Date.now(),document.baseURI),{cache:'no-store'});
 if(!response.ok)return;
 const release=await response.json();
 if(!newer(current,release)||document.hidden||editing())return;
 const url=new URL(location.href);url.searchParams.set('v',String(release.build));
 reloading=true;location.replace(url.href);
 }catch{}finally{pending=false;}
}
const input=document.getElementById('display-name');
if(input){input.defaultValue=input.value;document.getElementById('name-form')?.addEventListener('submit',()=>{if(document.getElementById('name-status')?.textContent==='Name saved on this device')input.defaultValue=input.value;});}
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='127.0.0.1'||location.hostname==='localhost'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));setInterval(check,interval);document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});check();
})(globalThis);
