(()=>{const mode=FormDemo.resolve(localStorage),keys=FormDemo.storageKeys(mode),key=keys.data,el=id=>document.getElementById(id);let data;const localDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');const dayOf=w=>localDate(new Date(w.start_time));const valid=(d)=>d&&Array.isArray(d.workouts)&&Array.isArray(d.routines)&&[...d.workouts,...d.routines].every(w=>w&&typeof w.id==='string'&&typeof w.title==='string'&&Array.isArray(w.exercises)&&w.exercises.every(e=>e&&typeof e.title==='string'&&Array.isArray(e.sets)))&&d.workouts.every(w=>Number.isFinite(Date.parse(w.start_time))&&Number.isFinite(Date.parse(w.end_time)));const fallback=()=>mode==='demo'?FormDemo.fresh():null;
function readStoredTraining(){
  try {
    const raw=localStorage.getItem(key);
    const stored=raw===null?fallback():JSON.parse(raw);
    return valid(stored)?stored:null;
  } catch {return null;}
}
data=readStoredTraining()||fallback();

const grid=el('routine-grid');
const routineShell=el('shell');
document.addEventListener('pointerdown',()=>{routineShell.dataset.routineInput='pointer';},true);
document.addEventListener('keydown',event=>{if(event.key==='Tab'||event.key.startsWith('Arrow')||event.key==='Enter'||event.key===' ')routineShell.dataset.routineInput='keyboard';},true);
const empty=el('routine-empty');
const routineStatus=el('routine-management-status');
let managing=false;const expandedRoutines=new Set();
async function manage(routine,action,menuButton){
  if(managing)return false;
  if(action==='delete'&&!window.confirm('Delete this routine? Workout history will be kept.'))return false;
  managing=true;menuButton.disabled=true;routineStatus.textContent='';
  try{
    const commit=()=>FormRoutineEditor.manageRoutine({storage:localStorage,key,valid,fallback,original:routine,action,newId:action==='duplicate'?crypto.randomUUID():undefined});
    const result=navigator.locks?await navigator.locks.request(key,commit):commit();
    data=result.data;
    const focus=renderRoutines(result.focusId);
    (focus||el('workouts-dashboard')).focus({preventScroll:true});
    routineStatus.textContent=action==='delete'?'Routine deleted.':action==='duplicate'?'Routine duplicated.':action==='archive'?'Routine archived. Find it under Archived routines.':action==='unarchive'?'Routine restored.':'Routine moved.';
    return true;
  }catch(error){routineStatus.textContent=error.message||'Could not update routine.';menuButton.disabled=false;menuButton.focus();return false;}
  finally{managing=false;if(menuButton.isConnected)menuButton.disabled=false;}
}
const openRoutine=FormRoutineEditor.connect({
  storage:localStorage,key,valid,fallback,
  onManage(routine,action){return manage(routine,action,grid.querySelector('.routine-open')||el('workouts-dashboard'));},
  onSave(updated,id){
    data=updated;
    expandedRoutines.add(id);
    return renderRoutines(id);
  }
});

function showRoutine(routine, trigger, editing=false){
  const latest=readStoredTraining();
  if(!latest || JSON.stringify(latest.routines)===JSON.stringify(data.routines)){
    openRoutine(routine,trigger,editing);
    return;
  }
  data=latest;
  const replacement=renderRoutines(routine.id);
  const current=data.routines.find(item=>item.id===routine.id);
  if(replacement && current)openRoutine(current,replacement,editing);
}

function routinePerformance(routine){return FormRoutinePerformance.mount({routine,getWorkouts:()=>data?.workouts||[],valueFor});}
let showArchived=false;
function renderRoutines(focusId){
  let replacement;
  if(!data?.routines.length){
    grid.replaceChildren(empty);
    return;
  }
  const active=data.routines.filter(r=>!r.archived),archived=data.routines.filter(r=>r.archived);const cards=[...active,...(showArchived?archived:[])].map(routine=>{
    const info=FormMuscles.summarize(routine);
    const card=node('article');
    card.dataset.surface='card';card.dataset.padding='compact';
    card.className='routine-card';

    const header=node('div');
    header.className='routine-card-header';
    const names=node('button');
    names.type='button';names.className='routine-open';
    names.setAttribute('aria-label','Open routine: '+info.title);names.setAttribute('aria-expanded','false');
    names.addEventListener('click',()=>toggle());

    const title=node('h3',info.title);
    title.dataset.type='card-title';
    const groups=info.groups.join(', ');
    const muscles=node('small',groups+(info.unknown?(groups?' · ':'')+'Unclassified':''));
    muscles.dataset.type='caption';muscles.className='routine-muscles';
    names.append(title);
    const icon=FormIcons.create;
    const controls=node('div');controls.className='routine-header-controls';
    for(const [label,symbol,editing] of [['Expand routine: ','chevron-down',false]]){
      const control=node('button');control.type='button';control.className='routine-header-control';
      control.setAttribute('aria-label',label+info.title);control.append(icon(symbol));
      control.addEventListener('click',()=>toggle());controls.append(control);
    }
    header.append(names,controls);
    card.addEventListener('click',event=>{if(!event.target.closest('button,.routine-management,.routine-preview'))toggle();});

    const actions=node('div');
    actions.className='routine-actions';
    const counts=node('div');
    counts.className='routine-counts';
    for(const [count,singular,plural] of [[info.exercises,'exercise','exercises'],[info.sets,'set','sets']]){
      const detail=node('small',count+' '+(count===1?singular:plural));
      detail.dataset.type='caption';
      if(counts.childNodes.length)counts.append(document.createTextNode(' · '));
      counts.append(detail);
    }
    const start=node('button');
    start.type='button';
    start.className='routine-start';start.dataset.surface='button';
    start.dataset.variant='primary';
    start.addEventListener('click',()=>activeUI.start(routine));
    const resuming=data.formSession?.routine_id===routine.id;start.append(icon('play'),document.createTextNode(resuming?'Resume':'Start'));if(resuming)start.setAttribute('aria-label','Resume workout: '+info.title);
    actions.append(counts);
    const preview=node('div');preview.className='routine-preview';preview.hidden=true;
    const previewId='routine-preview-'+data.routines.indexOf(routine);preview.id=previewId;
    const control=controls.firstElementChild;
    for(const trigger of [names,control]){trigger.setAttribute('aria-controls',previewId);trigger.setAttribute('aria-expanded','false');}
    const performance=routinePerformance(routine);
    const exerciseHeading=node('h4','Exercises');exerciseHeading.className='routine-preview-heading';exerciseHeading.dataset.type='secondary';
    const exerciseList=node('div');exerciseList.className='routine-preview-exercises';
    preview.append(performance.panel,exerciseHeading,exerciseList,FormExerciseCatalog.attribution());
    for(const exercise of routine.exercises){
      const group=node('section');group.className='routine-preview-exercise';group.dataset.surface='mini-card';
      const title=node('h5',FormMuscles.cleanTitle(exercise.title));title.className='routine-preview-name';title.dataset.type='secondary';title.prepend(FormExerciseCatalog.thumbnail(exercise));group.append(title);
      const rest=node('span');rest.className='routine-preview-rest';rest.dataset.type='caption';rest.append(icon('timer'));
      const seconds=exercise.rest_seconds;const hasRest=typeof seconds==='number'&&Number.isFinite(seconds)&&seconds>=0;
      rest.append(node('span',hasRest?Math.floor(seconds/60)+':'+String(Math.round(seconds)%60).padStart(2,'0'):'—'));rest.setAttribute('aria-label',hasRest?'Rest '+seconds+' seconds':'Rest not specified');group.append(rest);
      for(const label of ['Set',FormPrefs.unitFor(exercise),'Reps']){const cell=node('span',label);cell.className='routine-preview-column';cell.dataset.type='micro';group.append(cell);}
      exercise.sets.forEach((set,index)=>{
        const range=exercise.rep_mode==='range'||(exercise.rep_mode!=='single'&&set.rep_range?.start!=null);
        const lo=set.rep_range?.start,hi=set.rep_range?.end;const reps=range?(lo!=null&&hi!=null?lo+'–'+hi:lo!=null?lo+'+':hi!=null?'≤'+hi:'—'):(set.reps??'—');
        const types={warmup:'W',failure:'F',dropset:'D',drop:'D',amrap:'A'};
        const setLabel=types[set.type]||String(index+1);
        for(const [i,v] of [setLabel,set.weight_kg==null?'—':String(FormPrefs.toUnit(set.weight_kg,FormPrefs.unitFor(exercise))),String(reps)].entries()){const cell=node('span',v);cell.className='routine-preview-value';cell.dataset.type='caption';cell.dataset.numerals='tabular';if(i===0){cell.classList.add('routine-preview-set');cell.setAttribute('aria-label','Set '+(index+1)+(types[set.type]?', '+set.type:''));}group.append(cell);}
      });
      exerciseList.append(group);
    }
    const editPreview=node('button');editPreview.type='button';editPreview.className='routine-header-control routine-preview-edit';editPreview.setAttribute('aria-label','Edit routine: '+info.title);editPreview.append(icon('pencil'));editPreview.addEventListener('click',()=>showRoutine(routine,editPreview,true));controls.prepend(editPreview);
    let opened=expandedRoutines.has(routine.id);
    function syncPreview(){
      for(const trigger of [names,control])trigger.setAttribute('aria-expanded',String(opened));
      control.replaceChildren(icon(opened?'chevron-up':'chevron-down'));
      control.setAttribute('aria-label',(opened?'Collapse routine: ':'Expand routine: ')+info.title);
      editPreview.hidden=!opened;
    }
    syncPreview();preview.hidden=!opened;if(opened)performance.paint();
    if(routine.id===focusId)replacement=opened?editPreview:names;
    function toggle(){
      opened=!opened;
      if(opened)expandedRoutines.add(routine.id);else expandedRoutines.delete(routine.id);
      syncPreview();
      FormMotion.cancel(preview);
      if(opened){preview.hidden=false;performance.paint(true,'extended');const height=preview.getBoundingClientRect().height;FormMotion.play(preview,[{height:'0px',opacity:0},{height:height+'px',opacity:1}],'extended','standard');}
      else{const height=preview.getBoundingClientRect().height;const motion=FormMotion.play(preview,[{height:height+'px',opacity:1},{height:'0px',opacity:0}],'paperExit','standard');if(motion)motion.finished.then(()=>{if(!opened)preview.hidden=true;},()=>{if(!opened)preview.hidden=true;});else preview.hidden=true;}
    }
    if(routine.archived){const tag=node('small','Archived');tag.dataset.type='caption';tag.className='routine-archived-tag';counts.prepend(tag,document.createTextNode(' · '));}card.append(header,muscles,actions,start,preview);
    return card;
  });
  if(archived.length){const toggle=node('button');toggle.type='button';toggle.className='routine-archive-toggle';toggle.setAttribute('aria-expanded',String(showArchived));toggle.append(node('span',(showArchived?'Hide':'Show')+' archived routines ('+archived.length+')'),FormIcons.create(showArchived?'chevron-up':'chevron-down'));toggle.onclick=()=>{showArchived=!showArchived;renderRoutines();grid.querySelector('.routine-archive-toggle')?.focus({preventScroll:true});};cards.splice(active.length,0,toggle);}
  for(const c of cards.slice(active.length+1))c.dataset.archived='true';
  grid.replaceChildren(...cards);
  return replacement;
}
const activeUI=FormActiveUI.connect({shell:routineShell,getData:()=>data,perform:async action=>{const run=()=>FormActive.commit({storage:localStorage,key,valid,fallback,action});data=navigator.locks?await navigator.locks.request(key,run):run();renderRoutines();renderStreak();renderHistory();}});el('workout-empty').disabled=false;el('workout-empty').onclick=()=>activeUI.start(null);const historyPage=FormWorkoutHistory.mount({host:el('history-host'),getData:()=>data,onRepeat:w=>activeUI.repeat(w),transact:async op=>{const run=()=>op({storage:localStorage,key,valid,fallback});const result=navigator.locks?await navigator.locks.request(key,run):run();data=result.data||result;renderRoutines();renderStreak();renderHistory();return result;}});function renderHistory(){const n=data?.workouts?.length||0;el('history-count').textContent=n?String(n):'';if(!el('history-page').closest('[data-page]').hidden)historyPage.render();}window.FormHistoryPage=historyPage;const todayCard=FormToday.mount({host:el('today-card'),getData:()=>data,onStart:r=>activeUI.start(r),onResume:()=>activeUI.start(null),onHistory:()=>{window.formGo('History');historyPage.render();},onCreate:()=>{window.formGo('Workouts');el('routine-add').click();}});addEventListener('formprefs',()=>{renderRoutines();renderStreak();renderHistory();activeUI.render();});window.FormBackupPage=FormBackup.mount({host:el('data-host'),getData:()=>data,mode,key,valid,lock:fn=>navigator.locks?navigator.locks.request(key,fn):Promise.resolve().then(fn),onRestored:next=>{data=next;renderRoutines();renderStreak();renderHistory();activeUI.render();}});FormExercisePicker.setLocalSource(()=>{const seen=new Map();const add=(e,when)=>{const title=FormMuscles.cleanTitle(e.title);if(!title)return;const k=e.exercise_template_id||title.toLowerCase();const x=seen.get(k)||{title,exercise_template_id:e.exercise_template_id,count:0,last:0};if(when){x.count++;x.last=Math.max(x.last,when);}seen.set(k,x);};for(const w of data?.workouts||[])for(const e of w.exercises)add(e,Date.parse(w.start_time)||0);for(const r of data?.routines||[])for(const e of r.exercises)add(e,0);return [...seen.values()].sort((a,b)=>b.count-a.count||a.title.localeCompare(b.title)).map(x=>({...x,detail:x.count?x.count+(x.count===1?' session':' sessions')+' · last '+new Date(x.last).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'In your routines'}));});el('routine-add').onclick=()=>openRoutine({id:crypto.randomUUID(),title:'',folder_id:null,exercises:[]},el('routine-add'),true,{create:true});
function node(tag,text){
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  return n;
}
for(const trigger of document.querySelectorAll('.progress-card-trigger')){const panel=el(trigger.getAttribute('aria-controls'));trigger.addEventListener('click',()=>FormMotion.expand(panel,trigger,trigger.getAttribute('aria-expanded')!=='true'));}
const metricNames=['Workouts','Time','Volume','Sets','Reps','Exercises'];let metric='Workouts',period='1W',offset=0;try{const saved=localStorage.getItem('form.training.metric');if(metricNames.includes(saved))metric=saved;}catch{}const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
function valueFor(w,m){if(m==='Workouts')return 1;if(m==='Time'){const elapsed=(Date.parse(w.end_time)-Date.parse(w.start_time))/3600000;return Number.isFinite(elapsed)&&elapsed>=0?elapsed:0;}if(m==='Exercises')return w.exercises.filter(e=>e.sets.some(Boolean)).length;let total=0;for(const e of w.exercises)for(const s of e.sets){if(!s)continue;if(m==='Sets'){total++;continue;}const reps=num(s.reps),weight=num(s.weight_kg);if(reps!==null&&(m==='Reps'||weight!==null))total+=m==='Reps'?reps:reps*weight;}return m==='Volume'&&FormPrefs.unit()==='lb'?total/FormPrefs.LB:total;}
function boundary(now,p,o){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate());if(p==='1W'){d.setDate(d.getDate()-((d.getDay()+6)%7)+7*o);return d;}return p==='1M'?new Date(d.getFullYear(),d.getMonth()+o,1):new Date(d.getFullYear()+o,0,1);}
function stats(now,m,p){const start=boundary(now,p,offset),end=boundary(now,p,offset+1),prev=boundary(now,p,offset-1);const cutoff=offset===0?new Date(Math.min(+end,+now)):end;const priorEnd=offset===0?new Date(Math.min(+start,+prev+(+cutoff-+start))):start;const dates=[start];let d=new Date(start);while(true){if(p==='1Y')d.setMonth(d.getMonth()+1);else d.setDate(d.getDate()+(p==='1W'?1:7));if(+d>=+cutoff)break;dates.push(new Date(d));}dates.push(cutoff);const workouts=data?.workouts||[],sum=(a,b)=>workouts.filter(w=>Date.parse(w.start_time)>=+a&&Date.parse(w.start_time)<+b).reduce((n,w)=>n+valueFor(w,m),0);const vals=dates.slice(0,-1).map((d,i)=>sum(d,dates[i+1]));return{vals,total:sum(start,cutoff),prior:sum(prev,priorEnd),dates,start,end};}
const fmt=(v,m)=>v.toLocaleString('en-US',{maximumFractionDigits:m==='Time'?1:0});
const ns='http://www.w3.org/2000/svg';
function add(tag,attrs,t,parent){const a=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,v);if(t!==undefined)a.textContent=t;parent.append(a);return a;}
function renderExtra(st){const result=FormProgress.summarize(data?.workouts||[],st.dates[0],st.dates.at(-1),FormMuscles.catalog);
 function card(id,value,detail,rows){const c=el('progress-'+id);c.querySelector('.progress-summary-value').textContent=data?value:'—';c.querySelector('.progress-summary-detail').textContent=data?detail:'No training history connected';const box=c.querySelector('.progress-extra-detail');box.replaceChildren(...rows.map(s=>node('small',s)));const trigger=c.querySelector('.progress-card-trigger'),panel=c.querySelector('[data-motion-expand]');trigger.hidden=!rows.length;if(!rows.length)FormMotion.expand(panel,trigger,false);}
 const series=result.strength,last=series.at(-1),first=series[0],change=series.length>1?(last.value/first.value-1)*100:null;card('strength',change===null?(last?FormPrefs.w(last.value):'—'):(change>0?'+':'')+change.toFixed(1)+'%',last?FormMuscles.cleanTitle(last.name)+' · '+FormPrefs.w(last.value)+' estimated 1RM':'No qualifying weighted sets',series.map(p=>new Date(p.time).toLocaleDateString()+' · '+FormPrefs.w(p.value)));
 card('muscles',String(result.muscles.reduce((a,b)=>a+b[1],0))+' sets','Working sets by muscle group',result.muscles.map(([name,count])=>name+' · '+count));
 card('records',String(result.records.length),'Estimated 1RM improvements',result.records.slice().reverse().map(p=>FormMuscles.cleanTitle(p.name)+' · '+FormPrefs.w(p.value)));
 const minutes=Math.round(result.hours*60);card('time',Math.floor(minutes/60)+'h '+minutes%60+'m',result.count?Math.round(result.average)+' min average workout':'No workouts in period',result.count?(data?.workouts||[]).filter(w=>Date.parse(w.start_time)>=+st.dates[0]&&Date.parse(w.start_time)<+st.dates.at(-1)).map(w=>localDate(new Date(w.start_time))+' · '+Math.round(valueFor(w,'Time')*60)+' min'):[]);
 function graphStrength(){const host=el('progress-strength').querySelector('.progress-visual');host.replaceChildren();host.hidden=!data||!series.length;if(host.hidden)return;const values=series.map(p=>p.value),min=Math.min(...values),span=Math.max(1,Math.max(...values)-min);const svg=add('svg',{viewBox:'0 0 300 100',role:'img','aria-label':series.map(p=>new Date(p.time).toLocaleDateString()+': '+FormPrefs.w(p.value)).join('; ')},undefined,host);const pts=values.map((v,i)=>[12+i*276/Math.max(1,values.length-1),86-72*(v-min)/span]);if(pts.length>1)add('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:'var(--analytics-strength)','stroke-width':2.5,'stroke-linecap':'round','stroke-linejoin':'round'},undefined,svg);for(const [x,y] of pts)add('circle',{cx:x,cy:y,r:3,fill:'var(--analytics-strength)'},undefined,svg);}
 graphStrength();
 const muscleHost=el('progress-muscles').querySelector('.progress-visual');muscleHost.replaceChildren();muscleHost.hidden=!data||!result.muscles.length;const maxSets=Math.max(1,...result.muscles.map(p=>p[1]));for(const [name,count] of result.muscles.slice(0,5)){const row=node('div');row.className='progress-muscle-row';row.append(node('span',name));const svg=add('svg',{viewBox:'0 0 100 12',preserveAspectRatio:'none','aria-hidden':'true'},undefined,row);add('rect',{x:0,y:3,width:100,height:6,rx:3,fill:'var(--selected)'},undefined,svg);add('rect',{x:0,y:3,width:100*count/maxSets,height:6,rx:3,fill:'var(--analytics-muscles)'},undefined,svg);row.append(node('span',String(count)));muscleHost.append(row);}

 const latest=result.records.at(-1),recordHost=el('progress-records').querySelector('.progress-visual');recordHost.replaceChildren();recordHost.hidden=!latest;if(latest){recordHost.append(node('small','Latest record'),node('strong',FormMuscles.cleanTitle(latest.name)),node('span',FormPrefs.w(latest.value)+' · +'+FormPrefs.w(latest.value-latest.previous)));}const timeHost=el('progress-time').querySelector('.progress-visual');timeHost.replaceChildren();timeHost.hidden=!data;if(data){const vals=stats(new Date(),'Time',period).vals,max=Math.max(1,...vals),svg=add('svg',{viewBox:'0 0 300 80',role:'img','aria-label':vals.map(v=>fmt(v,'Time')+' hours').join(', ')},undefined,timeHost);vals.forEach((v,i)=>{const slot=300/vals.length,height=Math.max(2,70*v/max);add('rect',{x:i*slot+slot*.2,y:76-height,width:slot*.6,height,rx:Math.min(5,slot*.3),fill:'var(--analytics-time)',opacity:v?1:.2},undefined,svg);});timeHost.append(node('small',result.count+' sessions'));}
}
const trainingCard=FormTrainingCard.mount({host:el('training-content'),metricNames,fmt,stats,getState:()=>({metric,period,offset,data}),onMetric:name=>{metric=name;try{localStorage.setItem('form.training.metric',name)}catch{}},onPeriod:id=>{period=id;offset=0;},onOffset:delta=>{offset=Math.min(0,offset+delta);},onRender:renderExtra});
const refreshTraining=trainingCard.refresh;
function renderStreak(){const now=new Date(),today=localDate(now),monday=new Date(now);monday.setDate(now.getDate()-((now.getDay()+6)%7));const dates=new Set((data?.workouts||[]).map(dayOf));const sunday=new Date(monday);sunday.setDate(monday.getDate()+6);const weekly=(data?.workouts||[]).filter(w=>dayOf(w)>=localDate(monday)&&dayOf(w)<=localDate(sunday)),active=new Set(weekly.map(dayOf)).size;el('streak-value').replaceChildren(node('strong',data?String(weekly.length):'—'),node('small',data?(weekly.length===1?'workout this week':'workouts this week'):'No history'));const week=el('week-days');week.replaceChildren();for(let i=0;i<7;i++){const day=new Date(monday);day.setDate(monday.getDate()+i);const date=localDate(day),trained=dates.has(date),b=node('span','');b.className='day '+(trained?'trained ':'')+(date===today?'today':'');b.setAttribute('aria-label',date+(trained?', training recorded':', no training recorded'));const dot=node('span',trained?'✓':'·');dot.className='day-dot';b.append(node('span','MTWTFSS'[i]),dot);week.append(b);}el('week-summary').textContent=data?active+' of 7 active days':'No training history connected.';el('week-summary').hidden=false;refreshTraining();todayCard.render();}renderRoutines();renderStreak();renderHistory();activeUI.render();setInterval(()=>{data=readStoredTraining()||fallback();renderStreak();},60000);addEventListener('storage',event=>{if(event.key===key){data=readStoredTraining()||fallback();renderRoutines();renderStreak();activeUI.render();renderHistory();}});})();