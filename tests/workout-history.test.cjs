const {test} = require('node:test');
const assert = require('node:assert/strict');
const H = require('../src/workout-history.js');
const {fresh} = require('../src/demo-data.js');

const memory = data => {
  const store = new Map([['k', JSON.stringify(data)]]);
  return {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, v), read: () => JSON.parse(store.get('k'))};
};
const valid = d => d && Array.isArray(d.workouts) && Array.isArray(d.routines);
const w = (id, day, sets, title = 'Bench') => ({id, title: 'W' + id, start_time: `2026-11-${day}T10:00:00Z`, end_time: `2026-11-${day}T11:15:00Z`,
  exercises: [{title, exercise_template_id: 'B1', sets}]});

test('session summary counts duration, volume, sets, reps and records over prior sessions only', () => {
  const a = w('a', '01', [{type: 'normal', weight_kg: 100, reps: 5}]);
  const b = w('b', '08', [{type: 'warmup', weight_kg: 60, reps: 10}, {type: 'normal', weight_kg: 105, reps: 5}]);
  const s = H.summarize(b, [a, b]);
  assert.equal(s.duration, 75 * 60000);
  assert.equal(s.volume, 600 + 525);
  assert.equal(s.sets, 2);
  assert.equal(s.reps, 15);
  assert.equal(s.records.length, 1);
  assert.ok(Math.abs(s.records[0].value - 122.5) < 1e-9);
  assert.equal(H.summarize(a, [a, b]).records.length, 0, 'first observation is not a record');
  assert.equal(H.estimate({type: 'warmup', weight_kg: 100, reps: 5}), null);
  assert.equal(H.estimate({weight_kg: 100, reps: 1}), 100);
});

test('history groups newest first by month', () => {
  const groups = H.groupByMonth([w('a', '01', []), {...w('c', '01', []), start_time: '2026-10-05T10:00:00Z'}, w('b', '20', [])]);
  assert.deepEqual(groups.map(g => g.workouts.map(x => x.id)), [['b', 'a'], ['c']]);
});

test('delete removes exactly one unchanged workout and preserves everything else', () => {
  const data = fresh(), storage = memory(data), original = data.workouts[3];
  const updated = H.deleteWorkout({storage, key: 'k', valid, fallback: () => null, original});
  assert.equal(updated.workouts.length, data.workouts.length - 1);
  assert.ok(!updated.workouts.some(x => x.id === original.id));
  assert.deepEqual(updated.routines, data.routines);
  assert.deepEqual(storage.read(), updated);
  assert.throws(() => H.deleteWorkout({storage, key: 'k', valid, fallback: () => null, original}), /changed elsewhere/);
  const changed = {...updated.workouts[0], title: 'stale'};
  assert.throws(() => H.deleteWorkout({storage, key: 'k', valid, fallback: () => null, original: changed}), /changed elsewhere/);
});

test('save as routine copies planned values with a fresh identity', () => {
  const data = fresh(), storage = memory(data), original = data.workouts[0];
  const {data: updated, routine} = H.saveAsRoutine({storage, key: 'k', valid, fallback: () => null, original, newId: 'r-new', now: 0});
  assert.equal(updated.routines.length, data.routines.length + 1);
  assert.equal(routine.id, 'r-new');
  assert.equal(routine.title, original.title);
  assert.equal(routine.exercises.length, original.exercises.length);
  assert.equal(routine.exercises[0].sets[0].weight_kg, original.exercises[0].sets[0].weight_kg);
  assert.ok(!('completed' in routine.exercises[0].sets[0]));
  assert.deepEqual(updated.workouts, data.workouts);
  assert.throws(() => H.saveAsRoutine({storage, key: 'k', valid, fallback: () => null, original, newId: 'r-new'}), /allocate/);
});

test('duration and weight formatting', () => {
  assert.equal(H.duration(91 * 60000), '1h 31m');
  assert.equal(H.duration(5 * 60000), '5 min');
  assert.equal(H.kg(20880.4), '20,880 kg');
});

test('corrections replace one unchanged workout, validate values and keep identity',()=>{
 const data=fresh(),storage=memory(data),original=data.workouts[0];
 const draft=JSON.parse(JSON.stringify(original));draft.title='Corrected';draft.exercises[0].sets[0].weight_kg=200;draft.exercises[1].sets=[];
 const updated=H.updateWorkout({storage,key:'k',valid,fallback:()=>null,original,draft});
 const w=updated.workouts.find(x=>x.id===original.id);
 assert.equal(w.title,'Corrected');assert.equal(w.exercises[0].sets[0].weight_kg,200);assert.equal(w.exercises.length,original.exercises.length-1);
 assert.deepEqual(w.exercises.map(e=>e.index),w.exercises.map((_,i)=>i));assert.deepEqual(updated.routines,data.routines);
 assert.equal(updated.workouts.length,data.workouts.length);
 assert.throws(()=>H.updateWorkout({storage,key:'k',valid,fallback:()=>null,original,draft}),/changed elsewhere/);
 const bad=(f)=>{const d=JSON.parse(JSON.stringify(w));f(d);return H.validCorrection(w,d);};
 assert.match(bad(d=>d.title='  '),/name/);assert.match(bad(d=>d.end_time='invalid'),/duration/);
 assert.match(bad(d=>d.exercises[0].sets[0].reps=-1),/non-negative/);assert.match(bad(d=>d.exercises[0].sets[0].weight_kg=NaN),/non-negative/);
 assert.match(bad(d=>d.id='x'),/identity/);assert.match(bad(d=>d.exercises.forEach(e=>e.sets=[])),/Delete the workout/);
 assert.equal(bad(()=>{}),'');
});
