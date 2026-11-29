const {test}=require('node:test'),assert=require('node:assert/strict'),{resolve,mappings,list}=require('../src/exercise-catalog.js');
test('verified provider IDs and URLs are independent of local IDs',()=>{assert.equal(resolve('12017185').gifUrl,'https://static.exercisedb.dev/media/yz9nUhF.gif');assert.equal(resolve('3601968B').id,'SpYC0Kp');assert.equal(resolve('6A6C31A5').id,'RVwzP10');assert.equal(Object.keys(mappings).length,22);});
test('unknown and ambiguous IDs remain unmapped',()=>{for(const id of ['FBB62888','unknown','toString',null])assert.equal(resolve(id),null);});

test('shared catalog metadata is immutable and provider IDs are unique',()=>{const records=list();assert.equal(new Set(records.map(x=>x.id)).size,records.length);for(const x of records){assert.ok(x.equipment.length);assert.ok(Object.isFrozen(x.equipment));assert.equal(resolve(x.localId).id,x.id);assert.equal(new URL(x.gifUrl).origin,'https://static.exercisedb.dev');}});

test('provider identity resolves without rewriting legacy IDs',()=>{assert.equal(resolve('exercisedb:SpYC0Kp').id,'SpYC0Kp');assert.equal(resolve('exercisedb:../bad'),null);});
