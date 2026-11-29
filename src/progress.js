(function(root){
'use strict';
const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
function estimate(s){return s?.type!=='warmup'&&valid(s?.weight_kg)&&s.weight_kg>0&&valid(s?.reps)&&s.reps>=1&&s.reps<=12?s.weight_kg*(s.reps===1?1:1+s.reps/30):null;}
function summarize(workouts,start,end,catalog={}){
 const ordered=workouts.filter(w=>Number.isFinite(Date.parse(w.start_time))&&Date.parse(w.start_time)<+end).slice().sort((a,b)=>Date.parse(a.start_time)-Date.parse(b.start_time));
 const best=new Map(),series=new Map(),muscles=new Map(),records=[];let count=0,hours=0;
 for(const w of ordered){const t=Date.parse(w.start_time),inside=t>=+start; if(inside){count++;const duration=(Date.parse(w.end_time)-t)/3600000;if(valid(duration))hours+=duration;}
 const session=new Map();
 for(const e of w.exercises){const id=e.exercise_template_id||e.title;for(const s of e.sets){if(inside&&s?.type!=='warmup'&&s&&(valid(s.reps)&&s.reps>0||valid(s.duration_seconds)&&s.duration_seconds>0||valid(s.distance_meters)&&s.distance_meters>0)){const group=Object.hasOwn(catalog,e.exercise_template_id)?catalog[e.exercise_template_id]:'Unclassified';muscles.set(group,(muscles.get(group)||0)+1);}
 const n=estimate(s);if(n!==null&&(!session.has(id)||session.get(id).value<n))session.set(id,{name:e.title,value:n});}}
 for(const [id,item] of session){const previous=best.get(id);if(inside){if(!series.has(id))series.set(id,[]);series.get(id).push({...item,time:t});if(previous!==undefined&&item.value>previous)records.push({...item,time:t,previous});}best.set(id,Math.max(previous??0,item.value));}
 }
 const strength=[...series.values()].sort((a,b)=>b.length-a.length||b.at(-1).time-a.at(-1).time)[0]||[];
 return {count,hours,average:count?hours*60/count:0,muscles:[...muscles].sort((a,b)=>b[1]-a[1]),records,strength};
}
function routineSeries(workouts,id,months,metric,valueFor,now=new Date()){
 const cutoff=new Date(now),day=cutoff.getDate();cutoff.setDate(1);cutoff.setMonth(cutoff.getMonth()-months);cutoff.setDate(Math.min(day,new Date(cutoff.getFullYear(),cutoff.getMonth()+1,0).getDate()));
 return workouts.filter(w=>w.routine_id===id&&Date.parse(w.start_time)>=+cutoff&&Date.parse(w.start_time)<=+now&&Date.parse(w.end_time)<=+now&&Date.parse(w.end_time)>=Date.parse(w.start_time)).map(w=>({time:Date.parse(w.start_time),value:valueFor(w,metric)*(metric==='Time'?60:1)})).filter(p=>valid(p.value)).sort((a,b)=>a.time-b.time);
}
function axisScale(values){const max=values.reduce((a,b)=>Math.max(a,b),0),raw=Math.max(1,max/3),power=10**Math.floor(Math.log10(raw)),step=([1,2,2.5,5,10].find(n=>n*power>=raw)||10)*power;return {step,max:step*3};}
const api={estimate,summarize,routineSeries,axisScale};if(typeof module!=='undefined')module.exports=api;else root.FormProgress=api;
})(globalThis);
