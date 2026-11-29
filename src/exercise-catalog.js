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
'37FCC2BB':['dumbbell curl','dumbbell'],
"D57C2EC7":["barbell hip thrust","barbell"],
"B5D3A742":["dumbbell bulgarian split squat","dumbbell"],
"F4B4C6EE":["lever hip abduction","leverage machine"],
"4E5257DE":["cable close grip pulldown","cable"],
"0393F233":["cable seated row with v bar","cable"],
"B123DD01":["lever pullover","leverage machine"],
"D8281C62":["lever reverse fly","leverage machine"],
"2DBCA395":["cable behind the back curl","cable"],
"D5D0354D":["lever lateral raise","leverage machine"],
"93A552C6":null,
"EB43ADD4":["lever crunch","leverage machine"],
"2B4B7310":["barbell romanian deadlift","barbell"],
"C7973E0E":["lever leg press","leverage machine"],
"CBA02382":["lever glute kickback","leverage machine"],
"E05C2C38":["lever standing calf raise","leverage machine"],
"FBB62888":null,
"B9380898":["dead hang","body weight"],
"31B8DA0F":["weighted lying neck flexion","weighted"],
"5013b059-a457-42fb-bd7f-99b5665c1278":["weighted side lying neck lateral flexion","weighted"],
"9DCE2D64":["lever pec deck fly","leverage machine"],
"99D5F10E":["wheel roll out","wheel roller"],
"3092FADD":["lever triceps extension","leverage machine"],
"6A8D3193":null,
"B5EFBF9C":["cable overhead triceps extension","cable"],
"F8356514":["hanging leg raise","body weight"],
"22FEDCA4":["lying neck flexion","body weight"],
"0910BD28":["lying neck extension","body weight"],
"1006DF48":null,
"CC35A01F":null,
"BC10A922":["decline crunch","body weight"],
"D6A73CF2":["weighted lying neck extension","weighted"]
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
  const task=tail.then(async()=>{const response=await fetcher(base+'/exercises/search?search='+encodeURIComponent(candidate[0])+'&limit=10',{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(10000):undefined});if(!response.ok)throw Error('ExerciseDB unavailable');const payload=await response.json();const rows=Array.isArray(payload)?payload:Array.isArray(payload.data)?payload.data:Array.isArray(payload.exercises)?payload.exercises:null;if(!rows)throw Error('Unexpected ExerciseDB response');return exactMatch(rows,candidate);});
  tail=task.catch(()=>null);pending.set(id,task);task.catch(()=>{pending.delete(id);});return task;
 }
 return {resolve};
}
const api={base,source,candidates,exactMatch,createCatalog};if(typeof module==='object'&&module.exports){module.exports=api;return;}
const catalog=createCatalog((...args)=>fetch(...args));
const visible=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){visible.unobserve(entry.target);entry.target.formLoad();}}):null;
function thumbnail(exercise){
 const host=document.createElement('span');host.className='exercise-media';host.dataset.mediaState='placeholder';host.setAttribute('aria-label','Exercise illustration unavailable');host.append(FormIcons.create('dumbbell'));
 const id=exercise?.exercise_template_id;if(!Object.hasOwn(candidates,id)||!candidates[id]){host.dataset.mediaState='unmatched';host.title='No verified exercise illustration';return host;}
 let started=false;host.formLoad=async()=>{if(started||!host.isConnected)return;started=true;try{const match=await catalog.resolve(id);if(!host.isConnected)return;if(!match){host.dataset.mediaState='unmatched';host.title='No exact ExerciseDB match';return;}const img=document.createElement('img');img.alt='';img.loading='eager';img.decoding='async';img.referrerPolicy='no-referrer';img.onerror=()=>{img.remove();host.dataset.mediaState='media-error';host.title='Exercise image unavailable';};host.dataset.mediaState='loading';img.hidden=true;host.append(img);img.onload=()=>{if(!host.isConnected)return;img.hidden=false;host.replaceChildren(img);host.dataset.mediaState='loaded';host.setAttribute('aria-label',match.name+' demonstration');};img.src=match.gifUrl;}catch{host.dataset.mediaState='network-error';host.title='ExerciseDB request unavailable';}};
 // Animation is optional: honor reduced motion and keep workout logging independent of the provider.
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(()=>{if(host.isConnected){if(visible)visible.observe(host);else host.formLoad();}});
 return host;
}
function attribution(){const a=document.createElement('a');a.className='exercise-media-credit';a.href=source;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Exercise media: ExerciseDB · AscendAPI';return a;}
root.FormExerciseCatalog=Object.freeze({...api,thumbnail,attribution});
})(globalThis);
