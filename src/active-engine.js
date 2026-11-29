(function(root){
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x));
function transition(data,a,now=Date.now()){
 if(!data||!Array.isArray(data.routines)||!Array.isArray(data.workouts))throw Error('Training data unavailable');
 const d=copy(data);let s=d.formSession;
 if(a.type==='start'){
  if(s)throw Error('Resume existing workout');
  const r=a.routineId==null?{title:'Empty workout',exercises:[]}:d.routines.find(r=>r.id===a.routineId);
  if(!r||!a.id||d.workouts.some(w=>w.id===a.id))throw Error('Invalid workout');
  d.formSession={id:a.id,routine_id:a.routineId??null,title:r.title,start_time:new Date(now).toISOString(),pausedAt:null,pausedMs:0,restUntil:0,restRemaining:0,exercises:r.exercises.map(e=>({...e,sets:e.sets.map(t=>({...t,completed:false}))}))};return d;
 }
 if(!s||s.id!==a.id)throw Error('Workout changed elsewhere');
 const e=s.exercises[a.exercise],t=e?.sets[a.set];
 switch(a.type){
 case 'pause':if(s.pausedAt===null){s.pausedAt=now;s.restRemaining=Math.max(0,s.restUntil-now);s.restUntil=0;}break;
 case 'resume':if(s.pausedAt!==null){s.pausedMs+=Math.max(0,now-s.pausedAt);s.pausedAt=null;s.restUntil=s.restRemaining?now+s.restRemaining:0;s.restRemaining=0;}break;
 case 'skip':s.restUntil=0;s.restRemaining=0;break;
 case 'complete':case 'edit':{
 if(!t||s.pausedAt!==null)throw Error('Set unavailable');
 if(a.type==='complete'&&t.completed){t.completed=false;s.restUntil=0;break;}
 if(a.weight!==null&&(!Number.isFinite(a.weight)||a.weight<0)||a.reps!==null&&(!Number.isSafeInteger(a.reps)||a.reps<0)||a.type==='complete'&&a.reps===null)throw Error('Enter valid weight and reps');
 t.weight_kg=a.weight;t.reps=a.reps;
 if(a.type==='complete'){t.completed=true;s.restUntil=now+Math.max(0,Number(e.rest_seconds)||0)*1000;}break;}
 case 'addSet':if(!e||s.pausedAt!==null)throw Error('Exercise unavailable');{const p=e.sets.at(-1);e.sets.push({index:e.sets.length,type:p?.type??'normal',weight_kg:p?.weight_kg??null,reps:p?.reps??null,completed:false});}break;
 case 'addExercise':if(s.pausedAt!==null||!a.title?.trim())throw Error('Enter exercise name');if(a.exercise_template_id!==undefined&&(typeof a.exercise_template_id!=='string'||! /^(?:exercisedb:[A-Za-z0-9_-]+|[A-Za-z0-9_-]+)$/.test(a.exercise_template_id)))throw Error('Invalid exercise identity');s.exercises.push({index:s.exercises.length,title:a.title.trim().slice(0,120),...(a.exercise_template_id?{exercise_template_id:a.exercise_template_id}:{}),rest_seconds:90,sets:[{index:0,type:'normal',weight_kg:null,reps:null,completed:false}]});break;
 case 'cancel':delete d.formSession;break;
 case 'finish':{const exercises=s.exercises.map(e=>({...e,sets:e.sets.filter(t=>t.completed).map(({completed,...t},index)=>({...t,index}))})).filter(e=>e.sets.length).map((e,index)=>({...e,index}));if(!exercises.length)throw Error('Complete at least one set');if(d.workouts.some(w=>w.id===s.id))throw Error('Already saved');d.workouts.push({id:s.id,routine_id:s.routine_id,title:s.title,start_time:s.start_time,end_time:new Date(now).toISOString(),exercises});delete d.formSession;break;}
 default:throw Error('Unknown workout action');
 }return d;
}
function commit({storage,key,fallback,valid,action,now}){const raw=storage.getItem(key),d=raw===null?fallback():JSON.parse(raw);if(!valid(d))throw Error('Training data unavailable');const next=transition(d,action,now);if(!valid(next))throw Error('Invalid training data');storage.setItem(key,JSON.stringify(next));return next;}
const api={transition,commit};if(typeof module==='object'&&module.exports)module.exports=api;else root.FormActive=api;
})(globalThis);
