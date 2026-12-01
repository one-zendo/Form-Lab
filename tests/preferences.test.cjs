const {test}=require('node:test');const assert=require('node:assert/strict');const P=require('../src/preferences.js');
const mem=init=>{const m=new Map(Object.entries(init));return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))};};
test('defaults, validation and preservation of other fields (username)',()=>{
 const s=mem({'form.preferences.v1':'{"name":"Existing user","unit":"stone"}'});
 assert.deepEqual(P.resolve(P.read(s)),{unit:'kg',restSeconds:90,restAlert:true,keepAwake:true});
 P.write(s,{unit:'lb',restSeconds:120});
 assert.deepEqual(JSON.parse(s.getItem(P.KEY)),{name:'Existing user',unit:'lb',restSeconds:120});
 assert.throws(()=>P.write(s,{unit:'stone'}),/Invalid/);assert.throws(()=>P.write(s,{restSeconds:-1}),/Invalid/);assert.throws(()=>P.write(s,{name:'x'}),/Invalid/);
 assert.deepEqual(P.resolve(P.read(mem({'form.preferences.v1':'not json'}))),P.defaults);
});
test('kilograms stay canonical; pounds round-trip at display precision',()=>{
 assert.equal(P.toUnit(20,'kg'),20);assert.equal(P.toUnit(20,'lb'),44.1);
 assert.equal(P.toUnit(P.fromUnit(100,'lb'),'lb'),100);assert.equal(P.toUnit(P.fromUnit(102.5,'lb'),'lb'),102.5);
 assert.equal(P.weight(100,'kg'),'100 kg');assert.equal(P.weight(100,'lb'),'220.5 lb');assert.equal(P.weight(null,'lb'),'—');
 assert.equal(P.volume(20880,'kg'),'20,880 kg');assert.equal(P.volume(1000,'lb'),'2,205 lb');
});
