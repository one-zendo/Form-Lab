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
    routineStatus.textContent=action==='delete'?'Routine deleted.':action==='duplicate'?'Routine duplicated.':'Routine moved.';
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

function routinePerformance(routine){
 const panel=node('section');panel.className='routine-performance';panel.style.cssText='display:grid;gap:8px;min-width:0';let metric='Volume',months=3;
 const header=node('div');header.style.cssText='display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px';header.append(node('strong','Performance'));const range=node('select');range.setAttribute('aria-label','Performance date range');for(const n of [1,3,6,12]){const option=node('option','Last '+n+' month'+(n===1?'':'s'));option.value=n;range.append(option);}range.value='3';header.append(range);
 const value=node('strong'),date=node('small'),readout=node('div');readout.append(value,document.createTextNode(' '),date);const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 320 150');svg.setAttribute('width','100%');svg.setAttribute('role','img');const tabs=node('div');tabs.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px';const buttons=[];
 for(const m of ['Volume','Reps','Time']){const b=node('button',m==='Time'?'Duration':m);b.type='button';b.dataset.surface='button';b.dataset.variant='selection';b.style.minHeight='44px';b.onclick=()=>{metric=m;paint(true);};tabs.append(b);buttons.push([m,b]);}
 function paint(animate=false){const now=new Date(),cutoff=new Date(now);cutoff.setMonth(cutoff.getMonth()-months);const rows=(data?.workouts||[]).filter(w=>w.routine_id===routine.id&&Date.parse(w.start_time)>=+cutoff&&Date.parse(w.start_time)<=+now).sort((a,b)=>Date.parse(a.start_time)-Date.parse(b.start_time));const unit=metric==='Volume'?' kg':metric==='Time'?' min':' reps',vals=rows.map(w=>valueFor(w,metric)*(metric==='Time'?60:1));const format=v=>Math.round(v).toLocaleString()+unit;const show=i=>{value.textContent=format(vals[i]);date.textContent=new Date(rows[i].start_time).toLocaleDateString(undefined,{month:'short',day:'numeric'});};for(const [m,b] of buttons)b.setAttribute('aria-pressed',String(m===metric));svg.replaceChildren();svg.setAttribute('aria-label',metric+' for '+routine.title);if(!rows.length){value.textContent='No recorded sessions';date.textContent='';svg.hidden=true;svg.style.display='none';return;}svg.hidden=false;svg.style.display='block';show(rows.length-1);const max=chartMax(vals),color='var(--analytics-volume)',pts=vals.map((v,i)=>[48+(vals.length===1?130:i*260/(vals.length-1)),120-100*v/max]);const add=(tag,attrs,label)=>{const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(label!==undefined)e.textContent=label;svg.append(e);return e;};for(let i=0;i<=3;i++){const y=120-i*100/3;add('line',{x1:48,x2:308,y1:y,y2:y,stroke:'var(--line)'});add('text',{x:0,y:y+3,'font-size':9,fill:'var(--muted)'},Math.round(max*i/3).toLocaleString());}const line=add('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:color,'stroke-width':2.5,'stroke-linejoin':'round','stroke-linecap':'round'});pts.forEach(([x,y],i)=>{add('circle',{cx:x,cy:y,r:3.5,fill:color});const hit=add('circle',{cx:x,cy:y,r:12,fill:'transparent',tabindex:0,role:'button','aria-label':format(vals[i])+' '+rows[i].start_time});hit.addEventListener('click',()=>show(i));hit.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(i);}});if(i===0||i===pts.length-1)add('text',{x,y:140,'text-anchor':i===0?'start':'end','font-size':10,fill:'var(--muted)'},new Date(rows[i].start_time).toLocaleDateString(undefined,{month:'short',day:'numeric'}));});if(animate)FormMotion.play(line,[{opacity:0},{opacity:1}],'standard','standard');}
 range.onchange=()=>{months=Number(range.value);paint(true);};panel.append(header,readout,svg,tabs);return {panel,paint};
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
    start.append(icon('play'),document.createTextNode('Start'));
    actions.append(counts);
    const preview=node('div');preview.className='routine-preview';preview.hidden=true;
    const previewId='routine-preview-'+data.routines.indexOf(routine);preview.id=previewId;
    const control=controls.firstElementChild;
    for(const trigger of [names,control]){trigger.setAttribute('aria-controls',previewId);trigger.setAttribute('aria-expanded','false');}
    const performance=routinePerformance(routine);preview.append(performance.panel,node('strong','Exercises'));for(const exercise of routine.exercises){
      const group=node('section');group.className='routine-preview-exercise';
      const label=node('div');label.className='routine-preview-label';
      label.append(node('strong',FormMuscles.cleanTitle(exercise.title)),node('small',exercise.sets.length+' sets'));
      const chips=node('div');chips.className='routine-preview-chips';
      for(const set of exercise.sets){
        const range=exercise.rep_mode==='range'||(exercise.rep_mode!=='single'&&set.rep_range?.start!=null);
        const reps=range?(set.rep_range?.start??'—')+'–'+(set.rep_range?.end??'—'):(set.reps??'—');
        const chip=node('span',(set.type==='warmup'?'W · ':set.type==='failure'?'F · ':set.type==='dropset'?'D · ':'')+(set.weight_kg??'—')+' × '+reps);chips.append(chip);
      }
      group.append(label,chips);preview.append(group);
    }
    preview.append(node('small','kg × reps'));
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
      if(opened){performance.paint(true);preview.hidden=false;const height=preview.getBoundingClientRect().height;FormMotion.play(preview,[{height:'0px',opacity:0},{height:height+'px',opacity:1}],'standard','standard');}
      else{const height=preview.getBoundingClientRect().height;const motion=FormMotion.play(preview,[{height:height+'px',opacity:1},{height:'0px',opacity:0}],'standard','standard');if(motion)motion.finished.then(()=>{if(!opened)preview.hidden=true;},()=>{if(!opened)preview.hidden=true;});else preview.hidden=true;}
    }
    card.append(header,muscles,actions,start,preview);
    return card;
  });
  grid.replaceChildren(...cards);
  return replacement;
}
const activeUI=FormActiveUI.connect({shell:routineShell,getData:()=>data,perform:async action=>{const run=()=>FormActive.commit({storage:localStorage,key,valid,fallback,action});data=navigator.locks?await navigator.locks.request(key,run):run();renderRoutines();renderStreak();}});el('workout-empty').disabled=false;el('workout-empty').onclick=()=>activeUI.start(null);
function node(tag,text){
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  return n;
}
for(const trigger of document.querySelectorAll('.progress-card-trigger')){const panel=el(trigger.getAttribute('aria-controls'));trigger.addEventListener('click',()=>FormMotion.expand(panel,trigger,trigger.getAttribute('aria-expanded')!=='true'));}
const metricNames=['Workouts','Time','Volume','Sets','Reps','Exercises'];let metric='Workouts',period='1W',offset=0;try{const saved=localStorage.getItem('form.training.metric');if(metricNames.includes(saved))metric=saved;}catch{}const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
function valueFor(w,m){if(m==='Workouts')return 1;if(m==='Time'){const elapsed=(Date.parse(w.end_time)-Date.parse(w.start_time))/3600000;return Number.isFinite(elapsed)&&elapsed>=0?elapsed:0;}if(m==='Exercises')return w.exercises.filter(e=>e.sets.some(Boolean)).length;let total=0;for(const e of w.exercises)for(const s of e.sets){if(!s)continue;if(m==='Sets'){total++;continue;}const reps=num(s.reps),weight=num(s.weight_kg);if(reps!==null&&(m==='Reps'||weight!==null))total+=m==='Reps'?reps:reps*weight;}return total;}
function boundary(now,p,o){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate());if(p==='1W'){d.setDate(d.getDate()-((d.getDay()+6)%7)+7*o);return d;}return p==='1M'?new Date(d.getFullYear(),d.getMonth()+o,1):new Date(d.getFullYear()+o,0,1);}
function stats(now,m,p){const start=boundary(now,p,offset),end=boundary(now,p,offset+1),prev=boundary(now,p,offset-1);const cutoff=offset===0?new Date(Math.min(+end,+now)):end;const priorEnd=offset===0?new Date(Math.min(+start,+prev+(+cutoff-+start))):start;const dates=[start];let d=new Date(start);while(true){if(p==='1Y')d.setMonth(d.getMonth()+1);else d.setDate(d.getDate()+(p==='1W'?1:7));if(+d>=+cutoff)break;dates.push(new Date(d));}dates.push(cutoff);const workouts=data?.workouts||[],sum=(a,b)=>workouts.filter(w=>Date.parse(w.start_time)>=+a&&Date.parse(w.start_time)<+b).reduce((n,w)=>n+valueFor(w,m),0);const vals=dates.slice(0,-1).map((d,i)=>sum(d,dates[i+1]));return{vals,total:sum(start,cutoff),prior:sum(prev,priorEnd),dates,start,end};}
const fmt=(v,m)=>v.toLocaleString('en-US',{maximumFractionDigits:m==='Time'?1:0});
const reduce=matchMedia('(prefers-reduced-motion: reduce)');let current=null,visual=null,frame=0,target=null,selected=null;
const tracks=[];
function syncTracks(animate=false){for(const track of tracks){const b=track.querySelector('button[aria-pressed=true]'),h=track.querySelector('[data-motion-highlight]');if(!b.offsetWidth)continue;if(animate)FormMotion.selection(track,h,b);else{h.style.width=b.offsetWidth+'px';h.style.height=b.offsetHeight+'px';h.style.transform='translate('+b.offsetLeft+'px,'+b.offsetTop+'px)';}track.dataset.trackReady='true';}}
const observer=new ResizeObserver(()=>{FormMotion.settle();syncTracks();});tracks.forEach(t=>observer.observe(t));
const ns='http://www.w3.org/2000/svg',chart=el('performance-chart');
function add(tag,attrs,t,parent=chart){const a=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,v);if(t!==undefined)a.textContent=t;parent.append(a);return a;}
function chartMax(vals){const max=Math.max(1,...vals),step=10**Math.floor(Math.log10(max/3));return Math.ceil(max/(3*step))*3*step;}
function points(vals){const max=chartMax(vals);return vals.map((v,i)=>[(i+.5)*300/vals.length,116-104*v/max]);}
function draw(p){const bars=chart.querySelectorAll('.progress-bar');p.forEach(([x,y],i)=>{const bar=bars[i];if(!bar)return;const height=Math.max(3,116-y);bar.setAttribute('y',116-height);bar.setAttribute('height',height);});}
function setup(st,unit){chart.replaceChildren();const status=el('progress-bar-value');status.textContent='';chart.setAttribute('viewBox','0 0 300 142');chart.setAttribute('aria-label',data?metric+' by period':'No training history');const n=st.vals.length,slot=300/n;
 st.vals.forEach((v,i)=>{const x=(i+.5)*slot,d=st.dates[i],label=period==='1W'?d.toLocaleDateString('en-US',{weekday:'short'}):period==='1M'?d.toLocaleDateString('en-US',{month:'short',day:'numeric'}):d.toLocaleDateString('en-US',{month:'short'});if(data){const g=add('g',{role:'button',tabindex:'0','aria-pressed':'false','aria-label':label+': '+fmt(v,metric)+' '+unit});add('rect',{x:i*slot,y:0,width:slot,height:120,fill:'transparent'},undefined,g);add('rect',{class:'progress-bar',x:x-slot*.3,y:116,width:slot*.6,height:0,rx:Math.min(5,slot*.3)},undefined,g);const select=()=>{finish();const active=g.getAttribute('aria-pressed')!=='true';for(const other of chart.querySelectorAll('[role=button]'))other.setAttribute('aria-pressed',String(active&&other===g));selected=active?{label,value:v}:null;paintTotal();status.textContent=active?label+' · '+fmt(v,metric)+' '+unit:'Total restored';};g.addEventListener('click',select);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select();}});}
 if(n<=7||i%2===0||i===n-1)add('text',{x,y:136,'text-anchor':'middle',fill:'var(--muted)'},period==='1W'?label.slice(0,1):period==='1M'?String(d.getDate()):label.slice(0,1));});}
function renderExtra(st){const result=FormProgress.summarize(data?.workouts||[],st.dates[0],st.dates.at(-1),FormMuscles.catalog);
 function card(id,value,detail,rows){const c=el('progress-'+id);c.querySelector('.progress-summary-value').textContent=data?value:'—';c.querySelector('.progress-summary-detail').textContent=data?detail:'No training history connected';const box=c.querySelector('.progress-extra-detail');box.replaceChildren(...rows.map(s=>node('small',s)));const trigger=c.querySelector('.progress-card-trigger'),panel=c.querySelector('[data-motion-expand]');trigger.hidden=!rows.length;if(!rows.length)FormMotion.expand(panel,trigger,false);}
 const series=result.strength,last=series.at(-1),first=series[0],change=series.length>1?(last.value/first.value-1)*100:null;card('strength',change===null?(last?last.value.toFixed(1)+' kg':'—'):(change>0?'+':'')+change.toFixed(1)+'%',last?FormMuscles.cleanTitle(last.name)+' · '+last.value.toFixed(1)+' kg estimated 1RM':'No qualifying weighted sets',series.map(p=>new Date(p.time).toLocaleDateString()+' · '+p.value.toFixed(1)+' kg'));
 card('muscles',String(result.muscles.reduce((a,b)=>a+b[1],0))+' sets','Working sets by muscle group',result.muscles.map(([name,count])=>name+' · '+count));
 card('records',String(result.records.length),'Estimated 1RM improvements',result.records.slice().reverse().map(p=>FormMuscles.cleanTitle(p.name)+' · '+p.value.toFixed(1)+' kg'));
 const minutes=Math.round(result.hours*60);card('time',Math.floor(minutes/60)+'h '+minutes%60+'m',result.count?Math.round(result.average)+' min average workout':'No workouts in period',result.count?(data?.workouts||[]).filter(w=>Date.parse(w.start_time)>=+st.dates[0]&&Date.parse(w.start_time)<+st.dates.at(-1)).map(w=>localDate(new Date(w.start_time))+' · '+Math.round(valueFor(w,'Time')*60)+' min'):[]);
 function graphStrength(){const host=el('progress-strength').querySelector('.progress-visual');host.replaceChildren();host.hidden=!data||!series.length;if(host.hidden)return;const values=series.map(p=>p.value),min=Math.min(...values),span=Math.max(1,Math.max(...values)-min);const svg=add('svg',{viewBox:'0 0 300 100',role:'img','aria-label':series.map(p=>new Date(p.time).toLocaleDateString()+': '+p.value.toFixed(1)+' kg').join('; ')},undefined,host);const pts=values.map((v,i)=>[12+i*276/Math.max(1,values.length-1),86-72*(v-min)/span]);if(pts.length>1)add('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:'var(--analytics-strength)','stroke-width':2.5,'stroke-linecap':'round','stroke-linejoin':'round'},undefined,svg);for(const [x,y] of pts)add('circle',{cx:x,cy:y,r:3,fill:'var(--analytics-strength)'},undefined,svg);}
 graphStrength();
 const muscleHost=el('progress-muscles').querySelector('.progress-visual');muscleHost.replaceChildren();muscleHost.hidden=!data||!result.muscles.length;const maxSets=Math.max(1,...result.muscles.map(p=>p[1]));for(const [name,count] of result.muscles.slice(0,5)){const row=node('div');row.className='progress-muscle-row';row.append(node('span',name));const svg=add('svg',{viewBox:'0 0 100 12',preserveAspectRatio:'none','aria-hidden':'true'},undefined,row);add('rect',{x:0,y:3,width:100,height:6,rx:3,fill:'var(--selected)'},undefined,svg);add('rect',{x:0,y:3,width:100*count/maxSets,height:6,rx:3,fill:'var(--analytics-muscles)'},undefined,svg);row.append(node('span',String(count)));muscleHost.append(row);}

 const latest=result.records.at(-1),recordHost=el('progress-records').querySelector('.progress-visual');recordHost.replaceChildren();recordHost.hidden=!latest;if(latest){recordHost.append(node('small','Latest record'),node('strong',FormMuscles.cleanTitle(latest.name)),node('span',latest.value.toFixed(1)+' kg · +'+(latest.value-latest.previous).toFixed(1)+' kg'));}const timeHost=el('progress-time').querySelector('.progress-visual');timeHost.replaceChildren();timeHost.hidden=!data;if(data){const vals=stats(new Date(),'Time',period).vals,max=Math.max(1,...vals),svg=add('svg',{viewBox:'0 0 300 80',role:'img','aria-label':vals.map(v=>fmt(v,'Time')+' hours').join(', ')},undefined,timeHost);vals.forEach((v,i)=>{const slot=300/vals.length,height=Math.max(2,70*v/max);add('rect',{x:i*slot+slot*.2,y:76-height,width:slot*.6,height,rx:Math.min(5,slot*.3),fill:'var(--analytics-time)',opacity:v?1:.2},undefined,svg);});timeHost.append(node('small',result.count+' sessions'));}
}
function paintTotal(){if(!target)return;el('performance-total-label').textContent=selected?selected.label:metric==='Time'?'Duration':metric;el('performance-value').querySelector('strong').textContent=data?fmt(selected?selected.value:target.total,target.metric):'—';}
function finish(){cancelAnimationFrame(frame);frame=0;if(!target)return;visual={value:target.total,points:target.points};paintTotal();draw(target.points);}
function renderPerformance(animate=false){const st=stats(new Date(),metric,period),unit=metric==='Volume'?'kg':metric==='Time'?'hrs':'',key=JSON.stringify([metric,period,st.vals,st.prior,st.dates.map(Number)]);renderExtra(st);if(current?.key===key)return;const previous=current;selected=null;current={key,metric,period};cancelAnimationFrame(frame);const val=el('performance-value'),number=val.querySelector('strong'),u=val.querySelector('small');u.textContent=unit;el('performance-total-label').textContent=metric==='Time'?'Duration':metric;const change=el('performance-change');change.classList.remove('positive','negative');if(!data)change.textContent='No training history connected';else if(st.prior>0){const pct=Math.round((st.total/st.prior-1)*100);change.textContent=(pct>0?'+':'')+pct+'% vs previous period';change.classList.toggle('positive',pct>0);change.classList.toggle('negative',pct<0);}else change.textContent='No previous period to compare';setup(st,unit);target={total:st.total,points:points(st.vals),metric};const ms=FormMotion.duration('extended'),quick=FormMotion.duration('quick');if(!animate||!data||!visual||!ms){finish();return;}const from=visual,sameMetric=previous?.metric===metric,sameBuckets=from.points.length===target.points.length;const fade=(e,d)=>{e.getAnimations?.().forEach(a=>a.cancel());if(d&&e.animate)e.animate([{opacity:0},{opacity:1}],{duration:d,easing:getComputedStyle(document.documentElement).getPropertyValue('--ease-standard').trim()});};if(!sameMetric){number.textContent=fmt(st.total,metric);fade(number,quick);fade(u,quick);}if(!sameBuckets){draw(target.points);fade(chart,ms);}const began=performance.now();function step(now){const t=Math.min(1,(now-began)/ms),e=1-Math.pow(1-t,3);visual={value:sameMetric?from.value+(target.total-from.value)*e:target.total,points:sameBuckets?from.points.map((p,i)=>p.map((v,j)=>v+(target.points[i][j]-v)*e)):target.points};number.textContent=fmt(visual.value,metric);draw(visual.points);if(t<1)frame=requestAnimationFrame(step);else finish();}frame=requestAnimationFrame(step);}
const card=el('performance-card'),periodHost=el('period-select'),menu=el('period-menu'),metricHost=el('metric-select');periodHost.hidden=true;menu.hidden=true;const controls=node('div','');controls.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-related)';periodHost.before(controls);const nav=node('div','');nav.style.cssText='display:flex;align-items:center;justify-content:space-between';controls.after(nav);const back=node('button','‹'),forward=node('button','›'),dateLabel=node('small','');back.type=forward.type='button';back.setAttribute('aria-label','Previous period');forward.setAttribute('aria-label','Next period');nav.append(back,dateLabel,forward);const compare=node('div','');compare.style.cssText='display:grid;gap:var(--space-associated)';el('performance-change').after(compare);const detail=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Training history';detail.append(summary,chart,el('progress-bar-value'));metricHost.after(detail);metricHost.replaceChildren();metricHost.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';const palette={Workouts:'var(--analytics-records)',Time:'var(--analytics-time)',Volume:'var(--analytics-strength)',Sets:'var(--analytics-consistency)',Reps:'var(--analytics-muscles)',Exercises:'var(--analytics-volume)'};const symbols={Workouts:'dumbbell',Time:'clock',Volume:'weight',Sets:'layers',Reps:'repeat',Exercises:'list-checks'};const display=(v,m)=>m==='Time'?Math.floor(Math.round(v*60)/60)+'h '+Math.round(v*60)%60+'m':m==='Volume'&&v>=1000?(v/1000).toFixed(1)+' t':fmt(v,m)+(m==='Volume'?' kg':'');const buttons=[];for(const name of metricNames){const btn=node('button','');btn.type='button';btn.dataset.surface='button';btn.dataset.variant='selection';btn.style.cssText='display:flex;flex-direction:column;align-items:flex-start;padding:var(--space-associated);min-width:0;gap:var(--space-related)';const label=node('small',name==='Time'?'Duration':name),value=node('strong','—');const head=node('span'),mark=node('span','✓'),delta=node('small');head.style.cssText='display:flex;align-items:center;gap:6px;width:100%;min-width:0';const symbol=FormIcons.create(symbols[name]);if(symbol){symbol.style.cssText='width:18px;height:18px;color:'+palette[name];head.append(symbol);}mark.style.cssText='margin-inline-start:auto;color:'+palette[name];head.append(label,mark);delta.style.color='var(--muted)';btn.style.cssText+=';padding:12px;gap:8px;text-align:left;min-height:88px;border:1px solid var(--line);border-radius:16px';value.style.cssText='font-size:1.25em;font-variant-numeric:tabular-nums';btn.append(head,value,delta);metricHost.append(btn);buttons.push({name,btn,value,mark,delta});btn.onclick=()=>{metric=name;try{localStorage.setItem('form.training.metric',name)}catch{}refreshTraining(true);};}const periods=[];for(const [id,label] of [['1W','Week'],['1M','Month'],['1Y','Year']]){const btn=node('button',label);btn.type='button';btn.dataset.surface='button';btn.dataset.variant='selection';controls.append(btn);periods.push({id,btn});btn.onclick=()=>{period=id;offset=0;refreshTraining(true);};}back.onclick=()=>{offset--;refreshTraining(true);};forward.onclick=()=>{if(offset<0)offset++;refreshTraining(true);};function refreshTraining(animate=false){renderPerformance(animate);const now=new Date(),st=stats(now,metric,period);dateLabel.textContent=period==='1Y'?String(st.start.getFullYear()):period==='1M'?st.start.toLocaleDateString(undefined,{month:'long',year:'numeric'}):localDate(st.start)+' – '+localDate(new Date(+st.end-1));forward.disabled=offset===0;for(const {id,btn} of periods)btn.setAttribute('aria-pressed',String(id===period));const word=period==='1W'?'week':period==='1M'?'month':'year';for(const {name,btn,value,mark,delta} of buttons){const item=stats(now,name,period),active=name===metric;btn.setAttribute('aria-pressed',String(active));mark.style.visibility=active?'visible':'hidden';btn.style.borderColor=active?palette[name]:'var(--line)';value.textContent=data?display(item.total,name):'—';const pct=item.prior?Math.round((item.total/item.prior-1)*100):null;delta.textContent=!data?'No history':pct===null?'No prior comparison':(pct>0?'+':'')+pct+'% vs previous '+word;}compare.replaceChildren();for(const [label,v,color] of [[offset===0?'This '+word:'Selected '+word,st.total,palette[metric]],[offset===0?'Last '+word:'Previous '+word,st.prior,'var(--muted)']]){const row=node('div',''),caption=node('div'),bar=node('div',''),track=node('div');caption.style.cssText='display:flex;justify-content:space-between;gap:8px';caption.append(node('small',label),node('strong',data?display(v,metric):'—'));track.style.cssText='background:var(--line);border-radius:5px;overflow:hidden';bar.style.cssText='height:8px;background:'+color+';width:'+100*v/Math.max(1,st.total,st.prior)+'%;border-radius:4px';track.append(bar);row.append(caption,track);compare.append(row);if(animate)FormMotion.play(bar,[{opacity:.3,transform:'scaleX(.8)',transformOrigin:'left'},{opacity:1,transform:'none'}],'standard','standard');}el('performance-change').classList.remove('negative','positive');}
addEventListener('labgeometry',()=>{finish();syncTracks();});reduce.addEventListener?.('change',()=>{finish();syncTracks();[chart,...el('performance-value').children].forEach(e=>e.getAnimations?.().forEach(a=>a.cancel()));});syncTracks();
function renderStreak(){const now=new Date(),today=localDate(now),monday=new Date(now);monday.setDate(now.getDate()-((now.getDay()+6)%7));const dates=new Set((data?.workouts||[]).map(dayOf));const sunday=new Date(monday);sunday.setDate(monday.getDate()+6);const weekly=(data?.workouts||[]).filter(w=>dayOf(w)>=localDate(monday)&&dayOf(w)<=localDate(sunday)),active=new Set(weekly.map(dayOf)).size;el('streak-value').replaceChildren(node('strong',data?String(weekly.length):'—'),node('small',data?(weekly.length===1?'workout this week':'workouts this week'):'No history'));const week=el('week-days');week.replaceChildren();for(let i=0;i<7;i++){const day=new Date(monday);day.setDate(monday.getDate()+i);const date=localDate(day),trained=dates.has(date),b=node('span','');b.className='day '+(trained?'trained ':'')+(date===today?'today':'');b.setAttribute('aria-label',date+(trained?', training recorded':', no training recorded'));const dot=node('span',trained?'✓':'·');dot.className='day-dot';b.append(node('span','MTWTFSS'[i]),dot);week.append(b);}el('week-summary').textContent=data?active+' of 7 active days':'No training history connected.';el('week-summary').hidden=false;refreshTraining();}renderRoutines();renderStreak();activeUI.render();setInterval(()=>{data=readStoredTraining()||fallback();renderStreak();},60000);addEventListener('storage',event=>{if(event.key===key){data=readStoredTraining()||fallback();renderRoutines();renderStreak();activeUI.render();}});})();