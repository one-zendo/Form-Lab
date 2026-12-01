const {test}=require('node:test');const assert=require('node:assert/strict');const T=require('../src/today.js');
const r=(id,title)=>({id,title,exercises:[]});
test('weekday-named routine is scheduled; otherwise least recently performed',()=>{
 const data={routines:[r('a','Monday Push'),r('b','Friday Legs'),r('c','Pull')],workouts:[{routine_id:'a',start_time:'2026-11-23T10:00:00Z'},{routine_id:'c',start_time:'2026-11-20T10:00:00Z'}]};
 const fri=new Date(2026,10,27,12),tue=new Date(2026,11,1,12);
 assert.equal(T.suggest(data,fri).routine.id,'b');assert.equal(T.suggest(data,fri).reason,'scheduled');
 const s=T.suggest(data,tue);assert.equal(s.routine.id,'b');assert.equal(s.reason,'rotation');assert.equal(s.last,0);
 data.workouts.push({routine_id:'b',start_time:'2026-11-28T10:00:00Z'});assert.equal(T.suggest(data,tue).routine.id,'c');
 assert.equal(T.suggest({routines:[],workouts:[]}),null);assert.equal(T.suggest(null),null);
 assert.equal(T.suggest({routines:[r('x','Sundayish')],workouts:[]},new Date(2026,10,29)).reason,'rotation','whole words only');
});
test('latest workout and relative day labels',()=>{
 const now=new Date(2026,11,1,12);
 assert.equal(T.relativeDay(new Date(2026,11,1,8).getTime(),now),'Today');assert.equal(T.relativeDay(new Date(2026,10,30,23).getTime(),now),'Yesterday');
 assert.equal(T.relativeDay(new Date(2026,10,27).getTime(),now),'4 days ago');assert.equal(T.relativeDay(new Date(2026,10,1).getTime(),now),'Nov 1');
 assert.equal(T.latest({workouts:[{id:1,start_time:'2026-11-01T00:00:00Z'},{id:2,start_time:'2026-11-03T00:00:00Z'}]}).id,2);assert.equal(T.latest({workouts:[]}),null);
});
