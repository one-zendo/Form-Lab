(function(root){
'use strict';
const source='https://oss.exercisedb.dev/docs';
// Provider names and equipment from catalog job 141437214847. New GIF decode checks in exercise-media-live.cjs.
const mappings=Object.freeze({
"12017185":Object.freeze({id:"yz9nUhF",name:"dumbbell fly",equipment:Object.freeze(["dumbbell"])}),
"3601968B":Object.freeze({id:"SpYC0Kp",name:"dumbbell bench press",equipment:Object.freeze(["dumbbell"])}),
"6A6C31A5":Object.freeze({id:"RVwzP10",name:"cable pulldown",equipment:Object.freeze(["cable"])}),
"D57C2EC7":Object.freeze({id:"qg2PGl6",name:"Barbell Glute Bridge Two-Leg On Bench",equipment:Object.freeze(["barbell"])}),
"D04AC939":Object.freeze({id:"iYzB0Cz",name:"Barbell Full Squat",equipment:Object.freeze(["barbell"])}),
"11A123F3":Object.freeze({id:"Zg3XY7P",name:"Machine Seated Leg Curl",equipment:Object.freeze(["leverage machine"])}),
"F4B4C6EE":Object.freeze({id:"CHpahtl",name:"Machine Seated Hip Abduction",equipment:Object.freeze(["leverage machine"])}),
"B123DD01":Object.freeze({id:"4U7iLb5",name:"Machine Pullover",equipment:Object.freeze(["leverage machine"])}),
"D8281C62":Object.freeze({id:"myfUsKf",name:"Machine Seated Reverse Fly",equipment:Object.freeze(["leverage machine"])}),
"7E3BC8B6":Object.freeze({id:"2NpxjC1",name:"dumbbell hammer curl",equipment:Object.freeze(["dumbbell"])}),
"07B38369":Object.freeze({id:"B3Rxp6L",name:"Dumbbell Incline Bench Press",equipment:Object.freeze(["dumbbell"])}),
"D5D0354D":Object.freeze({id:"dRTfGZT",name:"Machine Lateral Raise",equipment:Object.freeze(["leverage machine"])}),
"EB43ADD4":Object.freeze({id:"eXFXCY0",name:"Machine Seated Crunch",equipment:Object.freeze(["leverage machine"])}),
"2B4B7310":Object.freeze({id:"wQ2c4XD",name:"barbell romanian deadlift",equipment:Object.freeze(["barbell"])}),
"75A4F6C4":Object.freeze({id:"my33uHU",name:"Machine Leg Extension",equipment:Object.freeze(["leverage machine"])}),
"E05C2C38":Object.freeze({id:"ykUOVze",name:"Machine Standing Calf Raise",equipment:Object.freeze(["leverage machine"])}),
"99D5F10E":Object.freeze({id:"NAgVB3t",name:"wheel rollout",equipment:Object.freeze(["ab wheel"])}),
"3092FADD":Object.freeze({id:"Ser9eQp",name:"Machine Triceps Extension",equipment:Object.freeze(["leverage machine"])}),
"F8356514":Object.freeze({id:"I3tsCnC",name:"hanging leg raise",equipment:Object.freeze(["bodyweight"])}),
"37FCC2BB":Object.freeze({id:"NbVPDMW",name:"dumbbell biceps curl",equipment:Object.freeze(["dumbbell"])}),
"BC10A922":Object.freeze({id:"9Ap7miY",name:"decline crunch",equipment:Object.freeze(["bodyweight"])}),
"878CD1D0":Object.freeze({id:"znQUdHY",name:"dumbbell seated shoulder press",equipment:Object.freeze(["dumbbell"])})
});
function resolve(id){if(typeof id==='string'&&/^exercisedb:[A-Za-z0-9_-]+$/.test(id)){const provider=id.slice(11);return Object.freeze({id:provider,name:'ExerciseDB exercise',gifUrl:'https://static.exercisedb.dev/media/'+provider+'.gif'});}if(!Object.hasOwn(mappings,id))return null;const m=mappings[id];return Object.freeze({...m,gifUrl:'https://static.exercisedb.dev/media/'+m.id+'.gif'});}
function list(){return Object.keys(mappings).map(localId=>Object.freeze({localId,...resolve(localId)}));}
const api={source,mappings,resolve,list};if(typeof module==='object'&&module.exports){module.exports=api;return;}
const visible=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){visible.unobserve(entry.target);entry.target.formLoad();}}):null;
function thumbnail(exercise){
 const host=document.createElement('span');host.className='exercise-media';host.dataset.mediaState='placeholder';host.setAttribute('role','img');host.setAttribute('aria-label','Exercise illustration unavailable');host.append(FormIcons.create('dumbbell'));
 const id=exercise?.exercise_template_id;if(!resolve(id)){host.dataset.mediaState='unmatched';host.title='No verified exercise illustration';return host;}
 let started=false;host.formLoad=async()=>{if(started||!host.isConnected)return;started=true;try{const match=resolve(id);if(!host.isConnected)return;if(!match){host.dataset.mediaState='unmatched';host.title='No exact ExerciseDB match';return;}const img=document.createElement('img');img.alt='';img.loading='eager';img.decoding='async';img.referrerPolicy='no-referrer';img.onerror=()=>{img.remove();host.dataset.mediaState='media-error';host.title='Exercise image unavailable';};host.dataset.mediaState='loading';img.hidden=true;host.append(img);img.onload=()=>{if(!host.isConnected)return;img.hidden=false;host.replaceChildren(img);host.dataset.mediaState='loaded';host.setAttribute('aria-label',(exercise.title||match.name)+' demonstration');};img.src=match.gifUrl;}catch{host.dataset.mediaState='network-error';host.title='ExerciseDB request unavailable';}};
 // Animation is optional: honor reduced motion and keep workout logging independent of the provider.
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(()=>{if(host.isConnected){if(visible)visible.observe(host);else host.formLoad();}});
 return host;
}
function attribution(){const a=document.createElement('a');a.className='exercise-media-credit';a.href=source;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Exercise media: ExerciseDB · AscendAPI';return a;}
root.FormExerciseCatalog=Object.freeze({...api,thumbnail,attribution});
})(globalThis);
