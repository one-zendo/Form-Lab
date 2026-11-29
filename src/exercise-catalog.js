(function(root){
'use strict';
const source='https://oss.exercisedb.dev/docs';
// Verified in GitHub Actions 46291459637; media decoded in Chromium and WebKit.
const mappings=Object.freeze({
'12017185':Object.freeze({id:'yz9nUhF',name:'dumbbell fly'}),
'3601968B':Object.freeze({id:'SpYC0Kp',name:'dumbbell bench press'}),
'6A6C31A5':Object.freeze({id:'RVwzP10',name:'cable pulldown'})
});
function resolve(id){if(!Object.hasOwn(mappings,id))return null;const m=mappings[id];return Object.freeze({...m,gifUrl:'https://static.exercisedb.dev/media/'+m.id+'.gif'});}
const api={source,mappings,resolve};if(typeof module==='object'&&module.exports){module.exports=api;return;}
const visible=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){visible.unobserve(entry.target);entry.target.formLoad();}}):null;
function thumbnail(exercise){
 const host=document.createElement('span');host.className='exercise-media';host.dataset.mediaState='placeholder';host.setAttribute('aria-label','Exercise illustration unavailable');host.append(FormIcons.create('dumbbell'));
 const id=exercise?.exercise_template_id;if(!Object.hasOwn(mappings,id)){host.dataset.mediaState='unmatched';host.title='No verified exercise illustration';return host;}
 let started=false;host.formLoad=async()=>{if(started||!host.isConnected)return;started=true;try{const match=resolve(id);if(!host.isConnected)return;if(!match){host.dataset.mediaState='unmatched';host.title='No exact ExerciseDB match';return;}const img=document.createElement('img');img.alt='';img.loading='eager';img.decoding='async';img.referrerPolicy='no-referrer';img.onerror=()=>{img.remove();host.dataset.mediaState='media-error';host.title='Exercise image unavailable';};host.dataset.mediaState='loading';img.hidden=true;host.append(img);img.onload=()=>{if(!host.isConnected)return;img.hidden=false;host.replaceChildren(img);host.dataset.mediaState='loaded';host.setAttribute('aria-label',match.name+' demonstration');};img.src=match.gifUrl;}catch{host.dataset.mediaState='network-error';host.title='ExerciseDB request unavailable';}};
 // Animation is optional: honor reduced motion and keep workout logging independent of the provider.
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(()=>{if(host.isConnected){if(visible)visible.observe(host);else host.formLoad();}});
 return host;
}
function attribution(){const a=document.createElement('a');a.className='exercise-media-credit';a.href=source;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Exercise media: ExerciseDB · AscendAPI';return a;}
root.FormExerciseCatalog=Object.freeze({...api,thumbnail,attribution});
})(globalThis);
