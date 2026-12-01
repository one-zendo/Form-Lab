const {test}=require('node:test');const assert=require('node:assert/strict');
const {clock,previousFor,suggestion}=require('../src/active-ui.js');
test('clock formats minutes and hours',()=>{assert.equal(clock(0),'0:00');assert.equal(clock(61000),'1:01');assert.equal(clock(5491000),'1:31:31');assert.equal(clock(-5),'0:00');});
test('previous performance prefers identity then title, newest first',()=>{
 const ws=[{start_time:'2026-01-01T00:00:00Z',exercises:[{title:'Bench',exercise_template_id:'X',sets:[{weight_kg:50,reps:5}]}]},{start_time:'2026-02-01T00:00:00Z',exercises:[{title:'Bench',exercise_template_id:'X',sets:[{weight_kg:60,reps:5}]},{title:'Custom',sets:[{weight_kg:9,reps:9}]}]}];
 assert.equal(previousFor(ws,{exercise_template_id:'X',title:'Other'}).sets[0].weight_kg,60);
 assert.equal(previousFor(ws,{title:'Custom'}).sets[0].reps,9);
 assert.equal(previousFor(ws,{title:'None'}),undefined);
});
test('suggested values use entered, then previous, then planned range start',()=>{
 assert.deepEqual(suggestion({weight_kg:20,reps:null,rep_range:{start:8,end:12}},{weight_kg:25,reps:10}),{weight:20,reps:10});
 assert.deepEqual(suggestion({weight_kg:null,reps:null,rep_range:{start:8,end:12}},undefined),{weight:null,reps:8});
 assert.deepEqual(suggestion({weight_kg:null,reps:6},{weight_kg:40,reps:10}),{weight:40,reps:6});
});
