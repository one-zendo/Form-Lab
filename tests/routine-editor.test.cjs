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
