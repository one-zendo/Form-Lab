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

// Build 236 Progress: rolling windows by local calendar day, so a new week never reads as empty.
const DAY=86400000;
function dayStart(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate());}
function shift(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x;}
function totals(list){let volume=0,sets=0,minutes=0;for(const w of list){const m=(Date.parse(w.end_time)-Date.parse(w.start_time))/60000;if(valid(m))minutes+=m;for(const e of w.exercises||[])for(const s of e.sets||[]){if(!s)continue;sets++;if(valid(s.reps)&&valid(s.weight_kg))volume+=s.reps*s.weight_kg;}}return {count:list.length,volume,sets,minutes};}
function between(workouts,a,b){return workouts.filter(w=>{const t=Date.parse(w.start_time);return Number.isFinite(t)&&t>=+a&&t<+b;});}
// Last `days` local days including today, against the same number of days before them.
function rolling(workouts,now=new Date(),days=7){const end=shift(dayStart(now),1),start=shift(end,-days),priorStart=shift(start,-days);const current=between(workouts,start,end);const trained=new Set(current.map(w=>dayStart(new Date(w.start_time)).getTime()));return {start,end,days:Array.from({length:days},(_,i)=>{const date=shift(start,i);return {date,trained:trained.has(date.getTime()),today:i===days-1};}),current:totals(current),prior:totals(between(workouts,priorStart,start))};}
// Exercises with the most sessions in the window, comparing first and latest session-best estimated 1RM.
function movers(workouts,now=new Date(),days=42,limit=4){const end=shift(dayStart(now),1),start=shift(end,-days),by=new Map();for(const w of between(workouts,start,end).sort((a,b)=>Date.parse(a.start_time)-Date.parse(b.start_time))){const session=new Map();for(const e of w.exercises||[]){const id=e.exercise_template_id||e.title;for(const s of e.sets||[]){const n=estimate(s);if(n!==null&&(!session.has(id)||session.get(id).value<n))session.set(id,{name:e.title,value:n});}}for(const [id,item] of session){if(!by.has(id))by.set(id,{id,name:item.name,points:[]});by.get(id).points.push({time:Date.parse(w.start_time),value:item.value});}}return [...by.values()].filter(x=>x.points.length>1).sort((a,b)=>b.points.length-a.points.length||b.points.at(-1).time-a.points.at(-1).time).slice(0,limit).map(x=>{const first=x.points[0].value,last=x.points.at(-1).value;return {...x,first,last,change:(last/first-1)*100};});}
// Monday-first weeks ending with the current week; future days are marked so they render as empty slots.
function calendar(workouts,now=new Date(),weeks=5){const today=dayStart(now),monday=shift(today,-((today.getDay()+6)%7)),start=shift(monday,-7*(weeks-1)),trained=new Set(workouts.map(w=>Date.parse(w.start_time)).filter(Number.isFinite).map(t=>dayStart(new Date(t)).getTime()));const cells=Array.from({length:weeks*7},(_,i)=>{const date=shift(start,i);return {date,trained:trained.has(date.getTime()),today:date.getTime()===today.getTime(),future:date>today};});const recent=cells.filter(c=>!c.future&&c.date>shift(today,-28));return {start,cells,active:recent.filter(c=>c.trained).length,span:recent.length};}

const api={estimate,summarize,routineSeries,axisScale,rolling,movers,calendar,DAY};if(typeof module!=='undefined')module.exports=api;else root.FormProgress=api;
})(globalThis);
