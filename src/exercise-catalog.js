(function(root){
'use strict';
const base='https://oss.exercisedb.dev/api/v1',source='https://oss.exercisedb.dev/docs';
const candidates=Object.freeze({
'D04AC939':['barbell squat','barbell'],
'11A123F3':['lever seated leg curl','leverage machine'],
'7E3BC8B6':['dumbbell hammer curl','dumbbell'],
'07B38369':['dumbbell incline bench press','dumbbell'],
'3601968B':['dumbbell bench press','dumbbell'],
'75A4F6C4':['lever leg extension','leverage machine'],
'6A6C31A5':['cable pulldown','cable'],
'878CD1D0':['dumbbell shoulder press','dumbbell'],
'12017185':['dumbbell fly','dumbbell'],
'37FCC2BB':['dumbbell curl','dumbbell']
});
const normalize=s=>String(s??'').trim().toLowerCase().replace(/\s+/g,' ');
function exactMatch(rows,candidate){
 if(!candidate||!Array.isArray(rows))return null;
 const hits=rows.filter(x=>x&&normalize(x.name)===candidate[0]&&Array.isArray(x.equipments)&&x.equipments.some(e=>normalize(e)===candidate[1])&&typeof x.exerciseId==='string'&&/^[A-Za-z0-9_-]+$/.test(x.exerciseId));
 if(hits.length!==1)return null;
 const x=hits[0];let url;try{url=new URL(x.gifUrl);}catch{return null;}
 if(url.origin!=='https://static.exercisedb.dev'||url.pathname!=='/media/'+x.exerciseId+'.gif'||url.search||url.hash)return null;
 return Object.freeze({id:x.exerciseId,name:x.name,gifUrl:url.href});
}
function createCatalog(fetcher){
 const pending=new Map();let tail=Promise.resolve();
 function resolve(id){
  const candidate=Object.hasOwn(candidates,id)?candidates[id]:null;if(!candidate)return Promise.resolve(null);
  if(pending.has(id))return pending.get(id);
  const task=tail.then(async()=>{const response=await fetcher(base+'/exercises/search?q='+encodeURIComponent(candidate[0])+'&limit=10',{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('ExerciseDB unavailable');const payload=await response.json();return exactMatch(payload.data,candidate);});
  tail=task.catch(()=>null);pending.set(id,task);task.catch(()=>{pending.delete(id);});return task;
 }
 return {resolve};
}
const api={base,source,candidates,exactMatch,createCatalog};if(typeof module==='object'&&module.exports){module.exports=api;return;}
const catalog=createCatalog((...args)=>fetch(...args));
const visible=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){visible.unobserve(entry.target);entry.target.formLoad();}}):null;
function thumbnail(exercise){
 const host=document.createElement('span');host.className='exercise-media';host.dataset.mediaState='placeholder';host.setAttribute('aria-label','Exercise illustration unavailable');host.append(FormIcons.create('dumbbell'));
 const id=exercise?.exercise_template_id;if(!Object.hasOwn(candidates,id))return host;
 let started=false;host.formLoad=async()=>{if(started||!host.isConnected)return;started=true;try{const match=await catalog.resolve(id);if(!match||!host.isConnected)return;const img=document.createElement('img');img.alt='';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.onload=()=>{if(!host.isConnected)return;host.replaceChildren(img);host.dataset.mediaState='loaded';host.setAttribute('aria-label',match.name+' demonstration');};img.onerror=()=>{host.dataset.mediaState='placeholder';};img.src=match.gifUrl;}catch{host.dataset.mediaState='placeholder';}};
 // Animation is optional: honor reduced motion and keep workout logging independent of the provider.
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(()=>{if(host.isConnected){if(visible)visible.observe(host);else host.formLoad();}});
 return host;
}
function attribution(){const a=document.createElement('a');a.className='exercise-media-credit';a.href=source;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Exercise media: ExerciseDB · AscendAPI';return a;}
root.FormExerciseCatalog=Object.freeze({...api,thumbnail,attribution});
})(globalThis);
