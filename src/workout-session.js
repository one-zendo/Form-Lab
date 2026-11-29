(function(root){
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x));
function transition(data,action,now=Date.now()){
 if(!data||!Array.isArray(data.routines)||!Array.isArray(data.workouts))throw Error('Training data unavailable');
 const next=copy(data), s=next.activeSession;
 if(action.type==='start'){
  if(s)throw Error('Resume the existing workout first');
  const r=action.routineId===null?{id:null,title:'Empty workout',exercises:[]}:next.routines.find(r=>r.id===action.routineId);
  if(!r||!action.id||next.workouts.some(w=>w.id===action.id))throw Error('Invalid workout');
  next.activeSession={id:action.id,routine_id:r.id,title:r.title,start_time:new Date(now).toISOString(),pausedAt:null,pausedMs:0,restUntil:null,exercises:copy(r.exercises).map(e=>({...e,sets:e.sets.map(t=>({...t,completed:false}))}))};
  return next;
 }
 if(!s||s.id!==action.id)throw Error('Workout changed elsewhere');
 switch(action.type){
 case 'pause': if(s.pausedAt===null){s.pausedAt=now;s.restRemaining=Math.max(0,(s.restUntil||now)-now);s.restUntil=null;}break;
 case 'resume': if(s.pausedAt!==null){s.pausedMs+=Math.max(0,now-s.pausedAt);s.pausedAt=null;s.restUntil=s.restRemaining?now+s.restRemaining:null;delete s.restRemaining;}break;
 case 'skipRest':s.restUntil=null;s.restRemaining=0;break;
 case 'addExercise':{if(s.pausedAt!==null||typeof action.title!=='string'||!action.title.trim())throw Error('Invalid exercise');s.exercises.push({index:s.exercises.length,title:action.title.trim(),sets:[{index:0,type:'normal',completed:false}]});break;}
 case 'addSet':{const e=s.exercises[action.exercise];if(!e||s.pausedAt!==null)throw Error('Invalid exercise');e.sets.push({index:e.sets.length,type:'normal',completed:false});break;}
 case 'log':{
 if(s.pausedAt!==null)throw Error('Resume before logging');
 const e=s.exercises[action.exercise],t=e?.sets[action.set];
 if(!t||!Number.isInteger(action.reps)||action.reps<0||!Number.isFinite(action.weight))throw Error('Invalid set');
 t.reps=action.reps;t.weight_kg=action.weight;t.completed=true;
 const rest=Number(e.rest_seconds);s.restUntil=Number.isFinite(rest)&&rest>0?now+rest*1000:null;break;}
 case 'cancel':delete next.activeSession;break;
 case 'finish':{
 const exercises=s.exercises.map(e=>({...e,sets:e.sets.filter(t=>t.completed).map(({completed,...t},index)=>({...t,index}))})).filter(e=>e.sets.length).map((e,index)=>({...e,index}));
 if(!exercises.length)throw Error('Complete at least one set');
 if(next.workouts.some(w=>w.id===s.id))throw Error('Workout already saved');
 next.workouts.push({id:s.id,routine_id:s.routine_id,title:s.title,start_time:s.start_time,end_time:new Date(now).toISOString(),exercises});
 delete next.activeSession;break;}
 default:throw Error('Unknown workout action');
 }
 return next;
}
function commit({storage,key,fallback,valid,action,now}){
 const raw=storage.getItem(key),data=raw===null?fallback():JSON.parse(raw);
 if(!valid(data))throw Error('Training data unavailable');
 const next=transition(data,action,now);
 if(!valid(next))throw Error('Invalid workout data');
 storage.setItem(key,JSON.stringify(next));return next;
}
const api={transition,commit};if(typeof module==='object'&&module.exports)module.exports=api;else root.FormWorkoutSession=api;
})(globalThis);
