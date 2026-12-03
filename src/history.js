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
  const active=data.routines.filter(r=>!r.archived),archived=data.routines.filter(r=>r.archived);const suggested=data.formSession?null:FormToday.suggest(data)?.routine?.id;const lastDone=new Map();for(const w of data.workouts||[]){const t=Date.parse(w.start_time);if(w.routine_id&&Number.isFinite(t))lastDone.set(w.routine_id,Math.max(lastDone.get(w.routine_id)||0,t));}const cards=[...active,...(showArchived?archived:[])].map(routine=>{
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
    const last=lastDone.get(routine.id);if(last){counts.append(document.createTextNode(' · '));const when=node('small','Last done '+new Date(last).toLocaleDateString('en-US',{month:'short',day:'numeric'}));when.dataset.type='caption';counts.append(when);}
    const start=node('button');
    start.type='button';
    const resuming=data.formSession?.routine_id===routine.id,featured=resuming||routine.id===suggested;
    start.className='routine-start';start.dataset.surface=resuming?'button':'circle';
    start.dataset.variant=featured?'primary':'secondary';
    start.addEventListener('click',()=>activeUI.start(routine));
    if(resuming){start.append(icon('play'),document.createTextNode('Resume'));start.setAttribute('aria-label','Resume workout: '+info.title);}
    else{start.append(icon('play'));const label=node('span','Start');label.className='visually-hidden';start.append(label);start.setAttribute('aria-label','Start '+info.title);}
    if(routine.id===suggested){const tag=node('small','Today');tag.className='routine-today-tag';title.append(tag);}
    actions.append(counts,start);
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
    if(routine.archived){const tag=node('small','Archived');tag.dataset.type='caption';tag.className='routine-archived-tag';counts.prepend(tag,document.createTextNode(' · '));}card.append(header,muscles,actions,preview);
    return card;
  });
  if(archived.length){const toggle=node('button');toggle.type='button';toggle.className='routine-archive-toggle';toggle.setAttribute('aria-expanded',String(showArchived));toggle.append(node('span',(showArchived?'Hide':'Show')+' archived routines ('+archived.length+')'),FormIcons.create(showArchived?'chevron-up':'chevron-down'));toggle.onclick=()=>{showArchived=!showArchived;renderRoutines();grid.querySelector('.routine-archive-toggle')?.focus({preventScroll:true});};cards.splice(active.length,0,toggle);}
  for(const c of cards.slice(active.length+1))c.dataset.archived='true';
  grid.replaceChildren(...cards);
  return replacement;
}
const activeUI=FormActiveUI.connect({shell:routineShell,getData:()=>data,perform:async action=>{const run=()=>FormActive.commit({storage:localStorage,key,valid,fallback,action});data=navigator.locks?await navigator.locks.request(key,run):run();renderRoutines();renderProgress();renderHistory();}});el('workout-empty').disabled=false;el('workout-empty').onclick=()=>activeUI.start(null);const historyPage=FormWorkoutHistory.mount({host:el('history-host'),getData:()=>data,onRepeat:w=>activeUI.repeat(w),transact:async op=>{const run=()=>op({storage:localStorage,key,valid,fallback});const result=navigator.locks?await navigator.locks.request(key,run):run();data=result.data||result;renderRoutines();renderProgress();renderHistory();return result;}});function renderHistory(){const n=data?.workouts?.length||0;el('history-count').textContent=n?n+(n===1?' workout':' workouts'):'No workouts yet';const first=Math.min(...(data?.workouts||[]).map(w=>Date.parse(w.start_time)).filter(Number.isFinite));el('profile-summary').textContent=n?n+(n===1?' workout':' workouts')+' since '+new Date(first).toLocaleDateString('en-US',{month:'short',day:'numeric',year:new Date(first).getFullYear()!==new Date().getFullYear()?'numeric':undefined}):'No workouts yet';if(!el('history-page').closest('[data-page]').hidden)historyPage.render();}window.FormHistoryPage=historyPage;const todayCard=FormToday.mount({host:el('today-card'),getData:()=>data,onStart:r=>activeUI.start(r),onResume:()=>activeUI.start(null),onHistory:()=>{window.formGo('History');historyPage.render();},onCreate:()=>{window.formGo('Workouts');el('routine-add').click();}});addEventListener('formprefs',()=>{renderRoutines();renderProgress();renderHistory();activeUI.render();});window.FormBackupPage=FormBackup.mount({host:el('data-host'),getData:()=>data,mode,key,valid,lock:fn=>navigator.locks?navigator.locks.request(key,fn):Promise.resolve().then(fn),onRestored:next=>{data=next;renderRoutines();renderProgress();renderHistory();activeUI.render();}});FormExercisePicker.setLocalSource(()=>{const seen=new Map();const add=(e,when)=>{const title=FormMuscles.cleanTitle(e.title);if(!title)return;const k=e.exercise_template_id||title.toLowerCase();const x=seen.get(k)||{title,exercise_template_id:e.exercise_template_id,count:0,last:0};if(when){x.count++;x.last=Math.max(x.last,when);}seen.set(k,x);};for(const w of data?.workouts||[])for(const e of w.exercises)add(e,Date.parse(w.start_time)||0);for(const r of data?.routines||[])for(const e of r.exercises)add(e,0);return [...seen.values()].sort((a,b)=>b.count-a.count||a.title.localeCompare(b.title)).map(x=>({...x,detail:x.count?x.count+(x.count===1?' session':' sessions')+' · last '+new Date(x.last).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'In your routines'}));});el('routine-add').onclick=()=>openRoutine({id:crypto.randomUUID(),title:'',folder_id:null,exercises:[]},el('routine-add'),true,{create:true});
function node(tag,text){
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  return n;
}
const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
function valueFor(w,m){if(m==='Workouts')return 1;if(m==='Time'){const elapsed=(Date.parse(w.end_time)-Date.parse(w.start_time))/3600000;return Number.isFinite(elapsed)&&elapsed>=0?elapsed:0;}if(m==='Exercises')return w.exercises.filter(e=>e.sets.some(Boolean)).length;let total=0;for(const e of w.exercises)for(const s of e.sets){if(!s)continue;if(m==='Sets'){total++;continue;}const reps=num(s.reps),weight=num(s.weight_kg);if(reps!==null&&(m==='Reps'||weight!==null))total+=m==='Reps'?reps:reps*weight;}return m==='Volume'&&FormPrefs.unit()==='lb'?total/FormPrefs.LB:total;}
const splitColors=['volume','consistency','strength','muscles','time'];
// Build 236 Progress cards below Today: strength movers, consistency calendar and training split, all read-only from recorded workouts.
function renderProgress(){const now=new Date(),workouts=data?.workouts||[],short=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
 const movers=FormProgress.movers(workouts,now),list=el('progress-movers');list.replaceChildren();el('progress-movers-empty').hidden=movers.length>0;const top=Math.max(1,...movers.map(m=>Math.abs(m.change)));
 for(const m of movers){const row=node('li');row.className='progress-mover';const name=node('span',FormMuscles.cleanTitle(m.name));name.dataset.type='secondary';const pct=Math.round(m.change),change=node('strong',(pct>0?'+':pct<0?'−':'')+Math.abs(pct)+'%');change.className='progress-mover-change '+(pct>0?'up':pct<0?'down':'flat');change.dataset.numerals='tabular';const track=node('span');track.className='progress-mover-track';track.setAttribute('aria-hidden','true');const bar=node('span');bar.className='progress-mover-bar '+(pct<0?'down':'up');bar.style.width=(pct?Math.max(4,100*Math.abs(m.change)/top):0)+'%';track.append(bar);const range=node('span',FormPrefs.w(m.first)+' → '+FormPrefs.w(m.last));range.dataset.type='caption';range.dataset.numerals='tabular';row.setAttribute('aria-label',name.textContent+': estimated 1RM '+range.textContent+', '+change.textContent);row.append(name,change,track,range);list.append(row);}
 const cal=FormProgress.calendar(workouts,now),grid=el('calendar-grid');grid.replaceChildren();for(const c of cal.cells){const cell=node('span');cell.className='calendar-day'+(c.trained?' trained':'')+(c.today?' today':'')+(c.future?' future':'');cell.title=short(c.date);grid.append(cell);}
 el('calendar-range').textContent=short(cal.cells[0].date)+' – '+short(cal.cells.at(-1).date);grid.setAttribute('aria-label',data?cal.active+' active days in the last 28; training calendar from '+el('calendar-range').textContent:'No training history');el('calendar-summary').textContent=data?cal.active+' of the last '+cal.span+' days active':'No training history connected';
 const result=FormProgress.summarize(workouts,new Date(+now-28*FormProgress.DAY),now,FormMuscles.catalog),groups=result.muscles.slice(0,4),rest=result.muscles.slice(4).reduce((a,b)=>a+b[1],0);if(rest)groups.push(['Other',rest]);const total=groups.reduce((a,b)=>a+b[1],0),bar=el('split-bar'),legend=el('split-legend');bar.replaceChildren();legend.replaceChildren();el('split-empty').hidden=total>0;bar.hidden=legend.hidden=!total;
 groups.forEach(([name,count],i)=>{const color=name==='Other'?'var(--muted)':'var(--analytics-'+splitColors[i]+')';const seg=node('span');seg.className='split-segment';seg.style.flexGrow=count;seg.style.background=color;bar.append(seg);const item=node('li');const dot=node('span');dot.className='split-dot';dot.style.background=color;dot.setAttribute('aria-hidden','true');const label=node('span',name),value=node('strong',String(count));value.dataset.numerals='tabular';item.append(dot,label,value);legend.append(item);});bar.setAttribute('aria-label',groups.map(([n,c])=>n+' '+c+' sets').join(', '));
 todayCard.render();}
renderRoutines();renderProgress();renderHistory();activeUI.render();setInterval(()=>{data=readStoredTraining()||fallback();renderProgress();},60000);addEventListener('storage',event=>{if(event.key===key){data=readStoredTraining()||fallback();renderRoutines();renderProgress();activeUI.render();renderHistory();}});})();