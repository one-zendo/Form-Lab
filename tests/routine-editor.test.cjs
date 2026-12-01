const {test} = require('node:test');
const assert = require('node:assert/strict');
const {saveRoutine, renumber, numberValue} = require('../src/routine-editor.js');
const {fresh, storageKeys} = require('../src/demo-data.js');

function setup() {
  const data = fresh();
  const original = structuredClone(data.routines[0]);
  const draft = structuredClone(original);
  const key = storageKeys('demo').data;
  const values = new Map([[key, JSON.stringify(data)], [storageKeys('personal').data, 'existing personal data']]);
  const storage = {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)};
  const save = () => saveRoutine({storage, key, fallback: fresh, valid: data => Array.isArray(data?.routines), original, draft});
  return {data, draft, original, key, values, storage, save};
}

test('replaces only the edited routine and preserves concurrent unrelated data', () => {
  const {data, draft, key, values, save} = setup();
  data.routines[1].title = 'Edited in another tab';
  data.extra = {source: 'existing'};
  values.set(key, JSON.stringify(data));
  draft.title = 'My edited routine';
  draft.exercises[0].sets[0].weight_kg = 22.5;
  assert.deepEqual(save(), {...data, routines: [draft, ...data.routines.slice(1)]});
  assert.deepEqual(JSON.parse(values.get(key)).routines[0], draft);
  assert.equal(values.get(storageKeys('personal').data), 'existing personal data');
});

test('refuses corrupt storage, stale drafts and duplicate IDs without overwriting data', () => {
  const {data, draft, key, values, save} = setup();
  draft.title = 'My draft';
  data.routines[0].title = 'Concurrent edit';
  for (const raw of ['{', 'null', JSON.stringify(data), JSON.stringify({...data, routines: [draft, draft]})]) {
    values.set(key, raw);
    assert.throws(save);
    assert.equal(values.get(key), raw);
  }
});

test('no-op leaves demo unseeded and a failed storage write leaves the draft available', () => {
  const {draft, key, values, storage, save} = setup();
  values.delete(key);
  save();
  assert.equal(values.has(key), false);
  draft.title = 'Retry this';
  storage.setItem = () => { throw new Error('quota'); };
  assert.throws(save, /quota/);
  assert.equal(draft.title, 'Retry this');
  assert.equal(values.has(key), false);
});

test('preserves zero and decimal values and repairs indices after a removal', () => {
  const sets = [{index: 0, reps: 0}, {index: 3, weight_kg: -12.5}];
  renumber(sets);
  assert.deepEqual(sets, [{index: 0, reps: 0}, {index: 1, weight_kg: -12.5}]);
  assert.deepEqual(['', '0', '-12.5'].map(numberValue), [null, 0, -12.5]);
});

test('routine management duplicates, reorders and deletes only routines, rejects stale state',()=>{const {data,original,key,values,storage}=setup();const manageRoutine=require('../src/routine-editor.js').manageRoutine;const run=(original,action,newId)=>manageRoutine({storage,key,fallback:fresh,valid:d=>Array.isArray(d?.routines),original,action,newId});const duplicate=run(original,'duplicate','unique-copy');assert.equal(duplicate.data.routines[1].id,'unique-copy');assert.deepEqual(duplicate.data.workouts,data.workouts);const copy=duplicate.data.routines[1];const moved=run(copy,'up');assert.equal(moved.data.routines[0].id,'unique-copy');const deleted=run(copy,'delete');assert.deepEqual(deleted.data.routines,data.routines);assert.deepEqual(deleted.data.workouts,data.workouts);assert.throws(()=>run({...original,title:'stale'},'delete'));assert.deepEqual(JSON.parse(values.get(key)),deleted.data);});

test('create appends a new routine once and never overwrites existing identities',()=>{
 const {saveRoutine}=require('../src/routine-editor.js');
 const store=new Map([['k',JSON.stringify({routines:[{id:'a',title:'A',exercises:[]}],workouts:[]})]]);
 const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const valid=d=>d&&Array.isArray(d.routines)&&Array.isArray(d.workouts);
 const draft={id:'n',title:'New',exercises:[]};
 const out=saveRoutine({storage,key:'k',fallback:()=>null,valid,original:{...draft,title:''},draft,create:true});
 assert.deepEqual(out.routines.map(r=>r.id),['a','n']);
 assert.ok(out.routines[1].created_at);
 assert.throws(()=>saveRoutine({storage,key:'k',fallback:()=>null,valid,original:{id:'a'},draft:{id:'a',title:'X',exercises:[]},create:true}),/allocate/);
 assert.equal(JSON.parse(store.get('k')).routines.length,2);
});
