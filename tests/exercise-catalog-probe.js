(function(root){
'use strict';
const base='https://oss.exercisedb.dev/api/v1',source='https://oss.exercisedb.dev/docs';
const candidates=Object.freeze({
'D04AC939':['barbell squat','barbell'],
'11A123F3':['lever seated leg curl','leverage machine'],
'7E3BC8B6':['dumbbell hammer curl','dumbbell'],
'07B38369':['dumbbell incline bench press','dumbbell'],
'3601968B':['dumbbell bench press','dumbbell'],
'75A4F6C4':['lever leg extension','leverage machine'],
'6A6C31A5':['cable pulldown','cable'],
'878CD1D0':['dumbbell shoulder press','dumbbell'],
'12017185':['dumbbell fly','dumbbell'],
'37FCC2BB':['dumbbell curl','dumbbell'],
"D57C2EC7":["barbell hip thrust","barbell"],
"B5D3A742":["dumbbell bulgarian split squat","dumbbell"],
"F4B4C6EE":["lever hip abduction","leverage machine"],
"4E5257DE":["cable close grip pulldown","cable"],
"0393F233":["cable seated row with v bar","cable"],
"B123DD01":["lever pullover","leverage machine"],
"D8281C62":["lever reverse fly","leverage machine"],
"2DBCA395":["cable behind the back curl","cable"],
"D5D0354D":["lever lateral raise","leverage machine"],
"93A552C6":null,
"EB43ADD4":["lever crunch","leverage machine"],
"2B4B7310":["barbell romanian deadlift","barbell"],
"C7973E0E":["lever leg press","leverage machine"],
"CBA02382":["lever glute kickback","leverage machine"],
"E05C2C38":["lever standing calf raise","leverage machine"],
"FBB62888":null,
"B9380898":["dead hang","body weight"],
"31B8DA0F":["weighted lying neck flexion","weighted"],
"5013b059-a457-42fb-bd7f-99b5665c1278":["weighted side lying neck lateral flexion","weighted"],
"9DCE2D64":["lever pec deck fly","leverage machine"],
"99D5F10E":["wheel roll out","wheel roller"],
"3092FADD":["lever triceps extension","leverage machine"],
"6A8D3193":null,
"B5EFBF9C":["cable overhead triceps extension","cable"],
"F8356514":["hanging leg raise","body weight"],
"22FEDCA4":["lying neck flexion","body weight"],
"0910BD28":["lying neck extension","body weight"],
"1006DF48":null,
"CC35A01F":null,
"BC10A922":["decline crunch","body weight"],
"D6A73CF2":["weighted lying neck extension","weighted"]
});
const normalize=s=>String(s??'').trim().toLowerCase().replace(/\s+/g,' ');
function exactMatch(rows,candidate){
 if(!candidate||!Array.isArray(rows))return null;
 const hits=rows.filter(x=>x&&normalize(x.name)===candidate[0]&&Array.isArray(x.equipments)&&x.equipments.some(e=>normalize(e)===candidate[1])&&typeof x.exerciseId==='string'&&/^[A-Za-z0-9_-]+$/.test(x.exerciseId));
 if(hits.length!==1)return null;
 const x=hits[0];let url;try{url=new URL(x.gifUrl);}catch{return null;}
 if(url.origin!=='https://static.exercisedb.dev'||url.pathname!=='/media/'+x.exerciseId+'.gif'||url.search||url.hash)return null;
 return Object.freeze({id:x.exerciseId,name:x.name,gifUrl:url.href});
}
async function retrieveCatalog(fetcher,{pause=ms=>new Promise(r=>setTimeout(r,ms)),maxPages=160}={}){
 const rows=new Map(),seen=new Set();let cursor=null,total=null;
 for(let page=0;page<maxPages;page++){
  const url=new URL(base+'/exercises');url.searchParams.set('limit','100');if(cursor)url.searchParams.set('after',cursor);
  if(page)await pause(1100);
  let response=await fetcher(url.href,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(15000):undefined});
  if(response.status===429){const retry=Number(response.headers?.get('Retry-After'));if(!Number.isFinite(retry)||retry>60)throw Error('ExerciseDB rate limit; retry later');await pause(Math.max(5,retry)*1000);response=await fetcher(url.href,{mode:'cors',credentials:'omit'});}
  if(!response.ok)throw Error('ExerciseDB HTTP '+response.status);
  const p=await response.json();if(p.success!==true||!Array.isArray(p.data)||typeof p.meta?.hasNextPage!=='boolean')throw Error('Unexpected catalog response');
  if(Number.isInteger(p.meta.total)){if(total!==null&&total!==p.meta.total)throw Error('Catalog changed during retrieval');total=p.meta.total;}
  for(const row of p.data){if(typeof row.exerciseId!=='string')throw Error('Invalid exercise ID');if(rows.has(row.exerciseId))throw Error('Repeated exercise ID '+row.exerciseId+' on page '+(page+1)+' after '+cursor);rows.set(row.exerciseId,row);}
  if(!p.meta.hasNextPage){if(total!==null&&rows.size!==total)throw Error('Incomplete catalog: '+rows.size+'/'+total);return [...rows.values()];}
  const next=p.meta.nextCursor;if(typeof next!=='string'||!next||seen.has(next))throw Error('Catalog pagination cursor invalid or repeated');seen.add(next);cursor=next;
 }
 throw Error('Catalog pagination limit exceeded');
}
function createCatalog(fetcher,options){
 let pending;const matches=new Map();
 function load(){if(!pending){pending=retrieveCatalog(fetcher,options);pending.catch(()=>{pending=null;});}return pending;}
 function resolve(id){
  const candidate=Object.hasOwn(candidates,id)?candidates[id]:null;if(!candidate)return Promise.resolve(null);
  if(matches.has(id))return matches.get(id);
  const task=load().then(rows=>exactMatch(rows,candidate));matches.set(id,task);task.catch(()=>matches.delete(id));return task;
 }
 return {resolve,load};
}
const api={base,source,candidates,exactMatch,createCatalog,retrieveCatalog};if(typeof module==='object'&&module.exports){module.exports=api;return;}
root.FormExerciseCatalog=Object.freeze(api);
})(globalThis);
