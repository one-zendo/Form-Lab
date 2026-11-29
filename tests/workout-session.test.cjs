const {test}=require('node:test');
const assert=require('node:assert/strict');
const {transition,commit}=require('../src/workout-session.js');
const base={routines:[{id:'r',title:'Routine',exercises:[{title:'Lift',rest_seconds:60,sets:[{reps:10,weight_kg:20},{reps:8,weight_kg:30}]}]}],workouts:[]};
test('session lifecycle persists completed sets only',()=>{
 let d=transition(base,{type:'start',routineId:'r',id:'s'},1000);
 d=transition(d,{type:'log',id:'s',exercise:0,set:0,reps:9,weight:22},2000);
 assert.equal(d.activeSession.restUntil,62000);
 d=transition(d,{type:'pause',id:'s'},12000);
 d=transition(d,{type:'resume',id:'s'},22000);
 assert.equal(d.activeSession.restUntil,72000);
 d=transition(JSON.parse(JSON.stringify(d)),{type:'finish',id:'s'},30000);
 assert.equal(d.activeSession,undefined);assert.equal(d.workouts.length,1);
 assert.equal(d.workouts[0].exercises[0].sets.length,1);
 assert.equal(d.workouts[0].exercises[0].sets[0].reps,9);
 assert.equal(base.routines[0].exercises[0].sets[0].reps,10);
});
test('failed writes preserve prior storage and cancellation preserves history',()=>{
 let raw=JSON.stringify(base);const storage={getItem:()=>raw,setItem:()=>{throw Error('quota')}};
 assert.throws(()=>commit({storage,key:'k',valid:()=>true,action:{type:'start',routineId:'r',id:'s'},now:1000}),/quota/);
 assert.deepEqual(JSON.parse(raw),base);
 const d=transition(base,{type:'start',routineId:'r',id:'s'},1000);
 assert.throws(()=>transition(d,{type:'finish',id:'s'},2000));
 assert.deepEqual(transition(d,{type:'cancel',id:'s'},2000),base);
});
