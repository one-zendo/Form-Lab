const {test}=require('node:test'),assert=require('node:assert/strict'),{resolve,mappings}=require('../src/exercise-catalog.js');
test('verified provider IDs and URLs are independent of local IDs',()=>{assert.equal(resolve('12017185').gifUrl,'https://static.exercisedb.dev/media/yz9nUhF.gif');assert.equal(resolve('3601968B').id,'SpYC0Kp');assert.equal(resolve('6A6C31A5').id,'RVwzP10');assert.equal(Object.keys(mappings).length,3);});
test('unknown and ambiguous IDs remain unmapped',()=>{for(const id of ['FBB62888','878CD1D0','unknown','toString',null])assert.equal(resolve(id),null);});
