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
const empty=el('routine-empty');
const routineStatus=el('routine-management-status');
let managing=false;
async function manage(routine,action,menuButton){
  if(managing)return;
  if(action==='delete'&&!window.confirm('Delete this routine? Workout history will be kept.'))return;
  managing=true;menuButton.disabled=true;routineStatus.textContent='';
  try{
    const commit=()=>FormRoutineEditor.manageRoutine({storage:localStorage,key,valid,fallback,original:routine,action,newId:action==='duplicate'?crypto.randomUUID():undefined});
    const result=navigator.locks?await navigator.locks.request(key,commit):commit();
    data=result.data;
    const focus=renderRoutines(result.focusId);
    (focus||el('workouts-dashboard')).focus({preventScroll:true});
    routineStatus.textContent=action==='delete'?'Routine deleted.':action==='duplicate'?'Routine duplicated.':'Routine moved.';
  }catch(error){routineStatus.textContent=error.message||'Could not update routine.';menuButton.disabled=false;menuButton.focus();}
  finally{managing=false;}
}
function closeMenus(except){
  for(const menu of grid.querySelectorAll('.routine-menu:not([hidden])'))if(menu!==except){menu.hidden=true;menu.previousElementSibling.setAttribute('aria-expanded','false');}
}
document.addEventListener('click',event=>{if(!event.target.closest('.routine-management'))closeMenus();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){const menu=grid.querySelector('.routine-menu:not([hidden])');if(menu){const button=menu.previousElementSibling;closeMenus();button.focus();event.preventDefault();}}});

const openRoutine=FormRoutineEditor.connect({
  storage:localStorage,key,valid,fallback,onStart:startSession,
  onSave(updated,id){
    data=updated;
    return renderRoutines(id);
  }
});

function showRoutine(routine, trigger){
  const latest=readStoredTraining();
  if(!latest || JSON.stringify(latest.routines)===JSON.stringify(data.routines)){
    openRoutine(routine,trigger);
    return;
  }
  data=latest;
  const replacement=renderRoutines(routine.id);
  const current=data.routines.find(item=>item.id===routine.id);
  if(replacement && current)openRoutine(current,replacement);
}

function renderRoutines(focusId){
  let replacement;
  if(!data?.routines.length){
    grid.replaceChildren(empty);
    return;
  }
  const cards=data.routines.map(routine=>{
    const info=FormMuscles.summarize(routine);
    const card=node('article');
    card.dataset.surface='card';
    card.dataset.contentStack='';
    card.className='routine-card';

    const header=node('div');
    header.className='routine-card-header';
    const names=node('button');
    names.type='button';names.className='routine-open';
    names.setAttribute('aria-label','Open routine: '+info.title);
    names.addEventListener('click',()=>showRoutine(routine,names));
    if(routine.id===focusId)replacement=names;
    names.dataset.relatedStack='';
    const title=node('h3',info.title);
    title.dataset.type='card-title';
    const groups=info.groups.join(', ');
    const muscles=node('small',groups+(info.unknown?(groups?' · ':'')+'Unclassified':''));
    muscles.dataset.type='caption';
    names.append(title,muscles);

    const more=node('button');
    more.type='button';
    more.setAttribute('aria-label','Manage routine: '+info.title);
    more.setAttribute('aria-expanded','false');
    const icon=FormIcons.create;
    more.append(icon('ellipsis'));
    const management=node('div');management.className='routine-management';
    const menu=node('div');menu.className='routine-menu';menu.hidden=true;menu.dataset.surface='card';
    const position=data.routines.indexOf(routine);
    for(const [action,label,disabled] of [['duplicate','Duplicate',false],['up','Move up',position===0],['down','Move down',position===data.routines.length-1],['delete','Delete',false]]){
      const item=node('button',label);item.type='button';item.dataset.surface='button';item.dataset.variant=action==='delete'?'destructive':'secondary';item.dataset.size='compact';item.disabled=disabled;
      item.addEventListener('click',()=>{closeMenus();manage(routine,action,more);});menu.append(item);
    }
    more.addEventListener('click',()=>{const opening=menu.hidden;closeMenus();menu.hidden=!opening;more.setAttribute('aria-expanded',String(opening));if(opening)menu.querySelector('button:not(:disabled)').focus();});
    management.append(more,menu);
    header.append(names,management);
    card.addEventListener('click',event=>{if(!event.target.closest('button,.routine-management'))showRoutine(routine,names);});

    const actions=node('div');
    actions.className='routine-actions';
    const counts=node('div');
    counts.dataset.relatedStack='';
    for(const [count,singular,plural] of [[info.exercises,'exercise','exercises'],[info.sets,'set','sets']]){
      const detail=node('small',count+' '+(count===1?singular:plural));
      detail.dataset.type='caption';
      counts.append(detail);
    }
    const start=node('button');
    start.type='button';
    start.dataset.surface='button';
    start.dataset.variant='primary';
    start.disabled=false;
    start.addEventListener('click',()=>startSession(routine));
    start.append(icon('play'),document.createTextNode('Start'));
    actions.append(counts,start);
    card.append(header,actions);
    return card;
  });
  grid.replaceChildren(...cards);
  return replacement;
}
renderRoutines();
el('workout-empty').disabled=false;el('workout-empty').onclick=()=>startSession({id:null});
const sessionPanel=node('article');sessionPanel.dataset.surface='card';sessionPanel.dataset.contentStack='';grid.before(sessionPanel);
let busy=false;
async function sessionAction(action){
 if(busy)return false;busy=true;
 try{
 const run=()=>FormWorkoutSession.commit({storage:localStorage,key,fallback:()=>fallback()??{routines:[],workouts:[]},valid,action});
 data=navigator.locks?await navigator.locks.request(key,run):run();
 renderSession();renderHistory();if(action.type==='log')sessionPanel.querySelector('[data-log="'+action.exercise+'-'+action.set+'"]')?.focus({preventScroll:true});renderRoutines();current=null;renderStreak();return true;
 }catch(e){routineStatus.textContent=e.message;return false;}finally{busy=false;}
}
function startSession(routine){
 if(data?.activeSession){sessionPanel.scrollIntoView({block:'nearest'});return;}
 return sessionAction({type:'start',routineId:routine.id,id:crypto.randomUUID()});
}
function renderSession(){
 const s=data?.activeSession;sessionPanel.hidden=!s;sessionPanel.replaceChildren();if(!s)return;
 const button=(label,action)=>{const b=node('button',label);b.type='button';b.dataset.surface='button';b.dataset.variant='secondary';b.onclick=()=>sessionAction({id:s.id,...action});return b;};
 sessionPanel.append(node('h2',s.title),node('small',s.pausedAt===null?'Active workout':'Paused'));
 const timer=node('output');timer.dataset.sessionTimer='';sessionPanel.append(timer);
 sessionPanel.append(button(s.pausedAt===null?'Pause':'Resume',{type:s.pausedAt===null?'pause':'resume'}),button('Skip rest',{type:'skipRest'}));
 s.exercises.forEach((e,i)=>{
 const section=node('section');section.dataset.contentStack='';section.append(node('h3',e.title));
 e.sets.forEach((t,j)=>{
 const row=node('div');row.dataset.relatedStack='';
 const field=(label,value,step)=>{const l=node('label',label);const input=node('input');input.type='number';input.step=step;input.value=value??'';l.append(input);row.append(l);return input;};
 const weight=field('kg',t.weight_kg,'any'),reps=field('Reps',t.reps,'1');
 const log=button(t.completed?'Update set '+(j+1):'Complete set '+(j+1),{});
 log.dataset.log=i+'-'+j;log.disabled=s.pausedAt!==null;log.onclick=()=>{if(weight.value===''||reps.value===''){routineStatus.textContent='Enter weight and reps.';return;}sessionAction({type:'log',id:s.id,exercise:i,set:j,weight:Number(weight.value),reps:Number(reps.value)});};
 row.append(log);section.append(row);
 });section.append(button('Add set',{type:'addSet',exercise:i}));sessionPanel.append(section);
 });
 const addExercise=button('Add exercise',{});addExercise.onclick=()=>{const title=prompt('Exercise name');if(title?.trim())sessionAction({type:'addExercise',id:s.id,title});};sessionPanel.append(addExercise);
 const cancel=button('Cancel workout',{type:'cancel'});cancel.onclick=()=>{if(confirm('Discard this workout?'))sessionAction({type:'cancel',id:s.id});};
 sessionPanel.append(button('Finish workout',{type:'finish'}),cancel);
 updateSessionTimer();
}
function renderHistory(){const list=el('workout-history-list');list.replaceChildren();for(const w of [...(data?.workouts||[])].sort((a,b)=>Date.parse(b.start_time)-Date.parse(a.start_time))){const item=node('p',w.title+' · '+dayOf(w));list.append(item);}if(!list.children.length)list.append(node('p','No completed workouts'));}
el('workout-history-open').onclick=()=>{renderHistory();el('workout-history-list').hidden=!el('workout-history-list').hidden;};
function updateSessionTimer(){const t=sessionPanel.querySelector('[data-session-timer]'),s=data?.activeSession;if(t&&s)t.textContent='Rest: '+Math.ceil(Math.max(0,s.pausedAt===null?(s.restUntil||0)-Date.now():s.restRemaining||0)/1000)+' s';}
function node(tag,text){
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  return n;
}
let metric='Volume',period='1W';const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
function valueFor(w,m){if(m==='Time'){const elapsed=(Date.parse(w.end_time)-Date.parse(w.start_time))/3600000;return Number.isFinite(elapsed)&&elapsed>=0?elapsed:0;}let total=0;for(const e of w.exercises)for(const s of e.sets){const reps=num(s?.reps),weight=num(s?.weight_kg);if(reps!==null&&(m==='Reps'||weight!==null))total+=m==='Reps'?reps:reps*weight;}return total;}
function buckets(now,p){const end=new Date(now);end.setHours(0,0,0,0);end.setDate(end.getDate()+1);const starts=[];if(p==='1W'||p==='1M'){const n=p==='1W'?7:28,step=p==='1W'?1:7;for(let i=n;i>=0;i-=step){const d=new Date(end);d.setDate(d.getDate()-i);starts.push(d);}}else{const month=new Date(now.getFullYear(),now.getMonth()+1,1);for(let i=12;i>=0;i--)starts.push(new Date(month.getFullYear(),month.getMonth()-i,1));starts[starts.length-1]=end;}return starts;}
function stats(now,m,p){const dates=buckets(now,p),workouts=data?.workouts||[],vals=dates.slice(0,-1).map((d,i)=>workouts.filter(w=>Date.parse(w.start_time)>=+d&&Date.parse(w.start_time)<+dates[i+1]).reduce((a,w)=>a+valueFor(w,m),0));const start=dates[0],prev=new Date(start);if(p==='1Y')prev.setFullYear(prev.getFullYear()-1);else prev.setDate(prev.getDate()-(p==='1W'?7:28));const prior=workouts.filter(w=>Date.parse(w.start_time)>=+prev&&Date.parse(w.start_time)<+start).reduce((a,w)=>a+valueFor(w,m),0);return{vals,total:vals.reduce((a,b)=>a+b,0),prior,dates};}
const fmt=(v,m)=>v.toLocaleString('en-US',{maximumFractionDigits:m==='Time'?1:0});
const reduce=matchMedia('(prefers-reduced-motion: reduce)');let current=null,visual=null,frame=0,target=null;
const tracks=['metric-select','period-select'].map(id=>el(id));
function syncTracks(animate=false){for(const track of tracks){const b=track.querySelector('button[aria-pressed=true]'),h=track.querySelector('[data-motion-highlight]');if(!b.offsetWidth)continue;if(animate)FormMotion.selection(track,h,b);else{h.style.width=b.offsetWidth+'px';h.style.height=b.offsetHeight+'px';h.style.transform='translate('+b.offsetLeft+'px,'+b.offsetTop+'px)';}track.dataset.trackReady='true';}}
const observer=new ResizeObserver(()=>{FormMotion.settle();syncTracks();});tracks.forEach(t=>observer.observe(t));
const ns='http://www.w3.org/2000/svg',chart=el('performance-chart');
function add(tag,attrs,t,parent=chart){const a=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,v);if(t!==undefined)a.textContent=t;parent.append(a);return a;}
function points(vals){const max=Math.max(1,...vals);return vals.map((v,i)=>[8+i*284/Math.max(1,vals.length-1),116-104*v/max]);}
function draw(p){const line=chart.querySelector('#flow-line'),area=chart.querySelector('#flow-area'),dot=chart.querySelector('#flow-dot');if(!line||!area||!dot||!p.length)return;const d=p.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ');line.setAttribute('d',d);area.setAttribute('d',d+' L'+p.at(-1)[0]+' 116 L'+p[0][0]+' 116 Z');dot.setAttribute('cx',p.at(-1)[0]);dot.setAttribute('cy',p.at(-1)[1]);}
function setup(st,unit){chart.replaceChildren();chart.setAttribute('viewBox','0 0 300 142');chart.setAttribute('aria-label',data?metric+' by period: '+st.vals.map(v=>fmt(v,metric)).join(', ')+' '+unit:'No training history');for(const y of [12,46,81,116])add('path',{d:'M8 '+y+'H292',stroke:'var(--line)','stroke-width':'.7','stroke-dasharray':'3 4'});if(data){const defs=add('defs',{}),g=add('linearGradient',{id:'flow-gradient',x1:'0',y1:'0',x2:'0',y2:'1'},undefined,defs);add('stop',{offset:'0%','stop-color':'var(--progress-blue)','stop-opacity':'.15'},undefined,g);add('stop',{offset:'100%','stop-color':'var(--progress-blue)','stop-opacity':'0'},undefined,g);add('path',{id:'flow-area',fill:'url(#flow-gradient)'});add('path',{id:'flow-line',stroke:'var(--progress-blue)','stroke-width':'2.5','stroke-linecap':'round','stroke-linejoin':'round',fill:'none'});add('circle',{id:'flow-dot',r:'3.5',fill:'var(--progress-blue)'});}st.dates.slice(0,-1).forEach((d,i)=>{const n=st.vals.length;if(n>7&&i%2&&i!==n-1)return;add('text',{x:8+i*284/Math.max(1,n-1),y:136,'text-anchor':i===0?'start':i===n-1?'end':'middle',fill:'var(--muted)'},period==='1W'?d.toLocaleDateString('en-US',{weekday:'narrow'}):period==='1M'?String(d.getDate())+'/'+String(d.getMonth()+1):d.toLocaleDateString('en-US',{month:'narrow'}));});}
function finish(){cancelAnimationFrame(frame);frame=0;if(!target)return;visual={value:target.total,points:target.points};el('performance-value').querySelector('strong').textContent=data?fmt(target.total,target.metric):'—';draw(target.points);}
function renderPerformance(animate=false){const st=stats(new Date(),metric,period),unit=metric==='Volume'?'kg':metric==='Reps'?'reps':'hrs',key=JSON.stringify([metric,period,st.vals,st.prior,st.dates.map(Number)]);if(current?.key===key)return;const previous=current;current={key,metric,period};cancelAnimationFrame(frame);const val=el('performance-value'),number=val.querySelector('strong'),u=val.querySelector('small');u.textContent=unit;const change=el('performance-change');change.classList.remove('positive','negative');if(!data)change.textContent='No training history connected';else if(st.prior>0){const pct=Math.round((st.total/st.prior-1)*100);change.textContent=(pct>0?'+':'')+pct+'% vs previous period';change.classList.toggle('positive',pct>0);change.classList.toggle('negative',pct<0);}else change.textContent='No previous period to compare';setup(st,unit);target={total:st.total,points:points(st.vals),metric};const ms=FormMotion.duration('extended'),quick=FormMotion.duration('quick');if(!animate||!data||!visual||!ms){finish();return;}const from=visual,sameMetric=previous?.metric===metric,sameBuckets=from.points.length===target.points.length;const fade=(e,d)=>{e.getAnimations?.().forEach(a=>a.cancel());if(d&&e.animate)e.animate([{opacity:0},{opacity:1}],{duration:d,easing:getComputedStyle(document.documentElement).getPropertyValue('--ease-standard').trim()});};if(!sameMetric){number.textContent=fmt(st.total,metric);fade(number,quick);fade(u,quick);}if(!sameBuckets){draw(target.points);fade(chart,ms);}const began=performance.now();function step(now){const t=Math.min(1,(now-began)/ms),e=1-Math.pow(1-t,3);visual={value:sameMetric?from.value+(target.total-from.value)*e:target.total,points:sameBuckets?from.points.map((p,i)=>p.map((v,j)=>v+(target.points[i][j]-v)*e)):target.points};number.textContent=fmt(visual.value,metric);draw(visual.points);if(t<1)frame=requestAnimationFrame(step);else finish();}frame=requestAnimationFrame(step);}
for(const [id,set] of [['metric-select',v=>metric=v],['period-select',v=>period=v]])for(const b of el(id).querySelectorAll('button'))b.onclick=()=>{if(b.getAttribute('aria-pressed')==='true')return;set(b.dataset.value);for(const x of el(id).querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));syncTracks(true);renderPerformance(true);};
addEventListener('labgeometry',()=>{finish();syncTracks();});reduce.addEventListener?.('change',()=>{finish();syncTracks();[chart,...el('performance-value').children].forEach(e=>e.getAnimations?.().forEach(a=>a.cancel()));});syncTracks();
function renderStreak(){const now=new Date(),today=localDate(now),monday=new Date(now);monday.setDate(now.getDate()-((now.getDay()+6)%7));const dates=new Set((data?.workouts||[]).map(dayOf));let streak=0,check=new Date(now);if(!dates.has(today))check.setDate(check.getDate()-1);while(dates.has(localDate(check))){streak++;check.setDate(check.getDate()-1);}el('streak-value').replaceChildren(node('strong',data?String(streak):'—'),node('small',data?(streak===1?'day':'days'):'No history'));const week=el('week-days');week.replaceChildren();for(let i=0;i<7;i++){const day=new Date(monday);day.setDate(monday.getDate()+i);const date=localDate(day),trained=dates.has(date),b=node('span','');b.className='day '+(trained?'trained ':'')+(date===today?'today':'');b.setAttribute('aria-label',date+(trained?', training recorded':', no training recorded'));const dot=node('span',trained?'✓':'·');dot.className='day-dot';b.append(node('span','MTWTFSS'[i]),dot);week.append(b);}el('week-summary').textContent=data?'':'No training history connected.';el('week-summary').hidden=Boolean(data);renderPerformance();}renderStreak();renderSession();setInterval(updateSessionTimer,1000);setInterval(renderStreak,60000);})();