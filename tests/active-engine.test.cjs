const {test}=require('node:test');const assert=require('node:assert/strict');const {transition,commit}=require('../src/active-engine.js');const base={routines:[{id:'r',title:'Lift',exercises:[{title:'Press',rest_seconds:90,sets:[{weight_kg:20,reps:10}]}]}],workouts:[]};test('fresh session saves only completed sets without altering routine',()=>{let d=transition(base,{type:'start',routineId:'r',id:'s'},0);d=transition(d,{type:'complete',id:'s',exercise:0,set:0,weight:22,reps:8},1000);assert.equal(d.formSession.restUntil,91000);d=transition(d,{type:'addSet',id:'s',exercise:0},2000);d=transition(d,{type:'finish',id:'s'},3000);assert.equal(d.workouts[0].exercises[0].sets.length,1);assert.equal(base.routines[0].exercises[0].sets[0].reps,10);assert.equal(d.formSession,undefined);});test('failed storage write is reported',()=>{assert.throws(()=>commit({storage:{getItem:()=>JSON.stringify(base),setItem:()=>{throw Error('quota')}},key:'k',valid:()=>true,action:{type:'start',id:'s'}}),/quota/);});

test('catalog selection preserves identity through session and history',()=>{let d=transition(base,{type:'start',id:'s'},0);d=transition(d,{type:'addExercise',id:'s',title:'Fly',exercise_template_id:'exercisedb:abc'},1);d=transition(d,{type:'complete',id:'s',exercise:0,set:0,weight:20,reps:10},2);d=transition(d,{type:'finish',id:'s'},3);assert.equal(d.workouts[0].exercises[0].exercise_template_id,'exercisedb:abc');assert.deepEqual(d.routines,base.routines);});

test('set and exercise removal renumber, rest adjustment clamps and respects pause',()=>{
 const two={routines:[{id:'r',title:'Lift',exercises:[{title:'A',rest_seconds:60,sets:[{weight_kg:1,reps:1},{weight_kg:2,reps:2},{weight_kg:3,reps:3}]},{title:'B',rest_seconds:0,sets:[{weight_kg:5,reps:5}]}]}],workouts:[]};
 let d=transition(two,{type:'start',routineId:'r',id:'s'},0);
 d=transition(d,{type:'removeSet',id:'s',exercise:0,set:1},1);
 assert.deepEqual(d.formSession.exercises[0].sets.map(t=>[t.index,t.weight_kg]),[[0,1],[1,3]]);
 d=transition(d,{type:'complete',id:'s',exercise:0,set:0,weight:1,reps:1},1000);
 assert.equal(d.formSession.restUntil,61000);
 d=transition(d,{type:'restAdjust',id:'s',seconds:15},2000);assert.equal(d.formSession.restUntil,76000);
 d=transition(d,{type:'restAdjust',id:'s',seconds:-600},3000);assert.equal(d.formSession.restUntil,3000);
 d=transition(d,{type:'complete',id:'s',exercise:1,set:0,weight:5,reps:5},4000);
 assert.equal(d.formSession.restUntil,0,'zero rest does not start a timer');
 d=transition(d,{type:'restAdjust',id:'s',seconds:30},5000);assert.equal(d.formSession.restUntil,35000);
 d=transition(d,{type:'pause',id:'s'},6000);
 assert.throws(()=>transition(d,{type:'removeSet',id:'s',exercise:0,set:0},6500),/Resume/);
 d=transition(d,{type:'restAdjust',id:'s',seconds:-10},7000);assert.equal(d.formSession.restRemaining,19000);
 d=transition(d,{type:'resume',id:'s'},8000);
 d=transition(d,{type:'removeExercise',id:'s',exercise:0},9000);
 assert.deepEqual(d.formSession.exercises.map(e=>[e.index,e.title]),[[0,'B']]);
 d=transition(d,{type:'finish',id:'s'},10000);
 assert.equal(d.workouts[0].exercises.length,1);assert.equal(d.workouts[0].exercises[0].title,'B');
 assert.deepEqual(d.routines,two.routines);
});

test('added sets follow the previous working set, never duplicating warmup type',()=>{
 const w={routines:[{id:'r',title:'L',exercises:[{title:'A',sets:[{type:'warmup',weight_kg:20,reps:10,rep_range:{start:8,end:12}}]}]}],workouts:[]};
 let d=transition(w,{type:'start',routineId:'r',id:'s'},0);d=transition(d,{type:'addSet',id:'s',exercise:0},1);
 assert.deepEqual(d.formSession.exercises[0].sets[1],{index:1,type:'normal',weight_kg:20,reps:10,rep_range:{start:8,end:12},completed:false});
});
