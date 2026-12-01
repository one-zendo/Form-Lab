(function (root) {
'use strict';

const snapshot = value => JSON.stringify(value);
const copy = value => JSON.parse(snapshot(value));

function saveRoutine({storage, key, fallback, valid, original, draft, create = false}) {
  const raw = storage.getItem(key);
  const data = raw === null ? fallback() : JSON.parse(raw);
  if (!valid(data)) throw new Error('Training data is unavailable. Your draft is still open.');
  if (create) {
    if (draft.id !== original.id || data.routines.some(r => r.id === draft.id) || data.workouts.some(w => w.id === draft.id))
      throw new Error('Could not allocate a routine ID. Your draft is still open.');
    const stamp = new Date().toISOString();
    const updated = {...data, routines: [...data.routines, {...draft, created_at: stamp, updated_at: stamp}]};
    if (!valid(updated)) throw new Error('Review the routine fields before saving.');
    storage.setItem(key, snapshot(updated));
    return updated;
  }
  const matches = data.routines.filter(routine => routine.id === original.id);
  if (matches.length !== 1 || snapshot(matches[0]) !== snapshot(original)) {
    throw new Error('This routine changed elsewhere. Close and reopen it before editing again.');
  }
  if (snapshot(draft) === snapshot(original)) return data;
  const routines = data.routines.map(routine => routine === matches[0] ? draft : routine);
  const updated = {...data, routines};
  if (!valid(updated)) throw new Error('Review the routine fields before saving.');
  storage.setItem(key, snapshot(updated));
  return updated;
}

function manageRoutine({storage,key,fallback,valid,original,action,newId}) {
  const raw=storage.getItem(key);
  const data=raw===null?fallback():JSON.parse(raw);
  if(!valid(data)) throw Error('Training data is unavailable.');
  const matches=data.routines.filter(r=>r.id===original.id);
  if(matches.length!==1 || snapshot(matches[0])!==snapshot(original)) throw Error('Routine changed elsewhere. Reopen Workouts.');
  const routines=data.routines.slice(), i=routines.indexOf(matches[0]);
  let focusId=original.id;
  if(action==='duplicate'){
    if(typeof newId!=='string'||!newId||routines.some(r=>r.id===newId)||data.workouts?.some(w=>w.id===newId)) throw Error('Could not allocate a routine ID.');
    routines.splice(i+1,0,{...copy(original),id:newId,title:original.title+' (copy)'});
    focusId=newId;
  }else if(action==='archive'||action==='unarchive'){
    const next={...routines[i]};if(action==='archive')next.archived=true;else delete next.archived;routines[i]=next;
  }else if(action==='delete'){
    routines.splice(i,1);focusId=routines[Math.min(i,routines.length-1)]?.id;
  }else if(action==='up'||action==='down'){
    const j=i+(action==='up'?-1:1);
    if(j<0||j>=routines.length)return {data,focusId};
    [routines[i],routines[j]]=[routines[j],routines[i]];
  }else throw Error('Unknown routine action.');
  const updated={...data,routines};
  if(!valid(updated))throw Error('Invalid routine changes.');
  storage.setItem(key,snapshot(updated));
  return {data:updated,focusId};
}

function renumber(items) {
  items.forEach((item, index) => {
    if (item && typeof item === 'object' && !Array.isArray(item)) item.index = index;
  });
}

function numberValue(value) {
  return value === '' ? null : Number(value);
}

if (typeof module === 'object' && module.exports) {
  module.exports = {saveRoutine, manageRoutine, renumber, numberValue};
  return;
}

function connect({storage, key, fallback, valid, onSave, onManage}) {
  const dialog = document.getElementById('routine-paper');
  const form = dialog.querySelector('form');
  const body = dialog.querySelector('.routine-paper-content');
  const heading = dialog.querySelector('h2');
  const titleToggle=dialog.querySelector('[data-paper-title-toggle]');
  const undo=dialog.querySelector('[data-paper-undo]');
  let lastRemoval=null, popup=null, pendingRow=false;
  const openNotes=new Set();
  const editedRanges=new WeakSet();
  function invalidRange(range,edited){return !!range&&((edited&&((range.start==null)!==(range.end==null)))||(range.start!=null&&range.end!=null&&Number(range.start)>Number(range.end)));}
  function validateRangeRow(row,set){const bad=invalidRange(set.rep_range,editedRanges.has(set));for(const input of row.querySelectorAll('.paper-range input')){input.setCustomValidity(bad?'Enter both rep limits in increasing order, or leave both blank.':'');if(bad)input.setAttribute('aria-invalid','true');else input.removeAttribute('aria-invalid');}return !bad;}
  const muscles = dialog.querySelector('[data-paper-muscles]');
  const bottom = dialog.querySelector('[data-paper-bottom]');
  const edit = dialog.querySelector('[data-paper-edit]');
  const close = dialog.querySelector('[data-paper-close]');
  const save = dialog.querySelector('[data-paper-save]');
  const cancel = dialog.querySelector('[data-paper-cancel]');
  const status = dialog.querySelector('[role=status]');
  let creating = false, revealOpener = false, original, draft, opener, editing = false, saving = false, closing = false, sourceCard = null, directEdit=false, returnScroll=0;
  const shell=document.getElementById('shell');
  const grid=document.getElementById('routine-grid');
  function fitPaper(){Layout.fitModal(shell,dialog,'paper');}
  function reserve(open){if(!sourceCard?.isConnected)return;if(open){sourceCard.style.setProperty('--paper-reserved-height',dialog.getBoundingClientRect().height+'px');sourceCard.dataset.paperExpanded='true';}else{delete sourceCard.dataset.paperExpanded;sourceCard.style.removeProperty('--paper-reserved-height');}}
  function stopEntry(){for(const el of [dialog,body,bottom])FormMotion.cancel(el);}
  function enterPaper(from,startFrom){
    if(!from?.width||!from.height||!FormMotion.duration('extended'))return;
    const to=dialog.getBoundingClientRect(),startTo=bottom.getBoundingClientRect();
    const bounds=r=>({left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
    FormMotion.play(dialog,[bounds(from),bounds(to)],'extended','standard');
    FormMotion.play(body,[{opacity:0,offset:0},{opacity:0,offset:.35},{opacity:1,offset:1}],'extended','standard');
    if(startFrom?.width&&startTo.width){
      const x=startFrom.left-startTo.left-(from.left-to.left),y=startFrom.top-startTo.top-(from.top-to.top);
      FormMotion.play(bottom,[{transformOrigin:'top left',transform:'translate('+x+'px,'+y+'px) scale('+startFrom.width/startTo.width+','+startFrom.height/startTo.height+')'},{transformOrigin:'top left',transform:'none'}],'extended','standard');
    }
  }
  function collapse(){
    if(closing||saving||!dialog.open)return;
    closing=true;dismissMenu();
    const from=dialog.getBoundingClientRect(),startFrom=bottom.getBoundingClientRect(),opacity=getComputedStyle(body).opacity;
    stopEntry();reserve(false);
    const target=sourceCard?.isConnected?sourceCard.getBoundingClientRect():null;
    const startTo=sourceCard?.querySelector('.routine-start')?.getBoundingClientRect();
    const finish=()=>{stopEntry();for(const el of shell.querySelectorAll(':scope > :is(#scroll,header,nav)'))FormMotion.cancel(el);if(sourceCard)delete sourceCard.dataset.paperReturning;if(dialog.open)dialog.close();};
    if(!target?.width||!target.height||!FormMotion.duration('paperExit')){shell.removeAttribute('data-paper-open');finish();return;}
    sourceCard.dataset.paperReturning='true';
    const background=[...shell.querySelectorAll(':scope > :is(#scroll,header,nav)')];
    const filters=background.map(el=>getComputedStyle(el).filter);
    shell.removeAttribute('data-paper-open');
    background.forEach((el,i)=>FormMotion.play(el,[{filter:filters[i]},{filter:'blur(0px)'}],'paperExit','standard'));
    const bounds=r=>({left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
    FormMotion.play(body,[{opacity,offset:0},{opacity:0,offset:.3},{opacity:0,offset:1}],'paperExit','standard');
    if(startTo?.width&&startFrom.width){
      const x=startTo.left-startFrom.left-(target.left-from.left),y=startTo.top-startFrom.top-(target.top-from.top);
      FormMotion.play(bottom,[{transformOrigin:'top left',transform:'none'},{transformOrigin:'top left',transform:'translate('+x+'px,'+y+'px) scale('+startTo.width/startFrom.width+','+startTo.height/startFrom.height+')'}],'paperExit','standard');
    }
    const motion=FormMotion.play(dialog,[bounds(from),bounds(target)],'paperExit','standard');
    if(motion)motion.finished.then(finish,finish);else finish();
  }
  addEventListener('labgeometry',()=>{if(dialog.open&&closing){FormMotion.cancel(dialog);return;}if(dialog.open&&!closing){stopEntry();fitPaper();if(sourceCard?.isConnected)reserve(true);}});
  function element(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function action(text, handler, destructive = false) {
    const button = element('button', text);
    button.type = 'button';
    button.dataset.paperControl = '';
    button.dataset.surface = 'button';
    button.dataset.size = 'compact';
    button.dataset.variant = destructive ? 'destructive' : 'secondary';
    button.addEventListener('click', handler);
    return button;
  }

  function dismissMenu(restore=false){if(!popup)return;const {panel,anchor}=popup;popup=null;panel.inert=true;panel.style.pointerEvents='none';anchor.setAttribute('aria-expanded','false');panel.remove();if(restore&&anchor.isConnected)anchor.focus({preventScroll:true});}
  function miniButton(label,icon,handler){const b=element('button');b.type='button';b.className='paper-mini-trigger';b.append(element('span',label));if(icon)b.append(FormIcons.create(icon));b.addEventListener('click',handler);return b;}
  function showMenu(anchor,width,build){if(!editing||saving||closing||pendingRow)return;if(popup?.anchor===anchor){dismissMenu(true);return;}dismissMenu();const panel=element('div');panel.className='paper-mini-menu';panel.style.width=width+'px';panel.setAttribute('role','group');panel.setAttribute('aria-label',anchor.getAttribute('aria-label')||anchor.textContent);popup={panel,anchor};anchor.setAttribute('aria-expanded','true');build(panel);dialog.append(panel);const d=dialog.getBoundingClientRect(),a=anchor.getBoundingClientRect(),p=panel.getBoundingClientRect(),inset=8;const x=Math.max(inset,Math.min(a.left-d.left,d.width-p.width-inset));const below=a.bottom-d.top+4,above=a.top-d.top-p.height-4;const y=below+p.height<=d.height-inset?below:above>=inset?above:Math.max(inset,Math.min(below,d.height-p.height-inset));panel.style.left=x+'px';panel.style.top=y+'px';panel.querySelector('button,select,[tabindex]')?.focus({preventScroll:true});}
  function choose(panel,label,selected,handler,symbol,color){const b=element('button');b.type='button';b.className='paper-mini-option';if(symbol){const mark=element('span',symbol);mark.className='paper-type-mark';mark.dataset.setType=color;b.append(mark);}b.append(element('span',label));if(selected)b.append(FormIcons.create('check'));b.addEventListener('click',()=>{dismissMenu();handler();});panel.append(b);}
  dialog.addEventListener('pointerdown',e=>{if(popup&&!popup.panel.contains(e.target)&&!popup.anchor.contains(e.target))dismissMenu();},true);
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'&&popup){e.preventDefault();e.stopPropagation();dismissMenu(true);}},true);
  body.addEventListener('scroll',()=>dismissMenu(),{passive:true});
  addEventListener('labgeometry',()=>dismissMenu());
  function timerMenu(anchor,exercise){showMenu(anchor,224,panel=>{panel.classList.add('paper-timer-menu');const heading=element('div','Rest timer');heading.className='paper-mini-heading';panel.append(heading);const wheels=element('div');wheels.className='paper-wheels';const current=Math.max(0,Math.min(645,Math.round((exercise.rest_seconds??0)/15)*15));const controls=[];for(const [label,values,selected] of [['min',Array.from({length:11},(_,i)=>i),Math.floor(current/60)],['sec',[0,15,30,45],current%60]]){const wrap=element('div');wrap.className='paper-wheel-wrap';const wheel=element('div');wheel.className='paper-wheel';wheel.tabIndex=0;wheel.setAttribute('role','spinbutton');wheel.setAttribute('aria-label',label==='min'?'Minutes':'Seconds');wheel.setAttribute('aria-valuemin',String(values[0]));wheel.setAttribute('aria-valuemax',String(values.at(-1)));const select=i=>{wheel.scrollTop=Math.max(0,Math.min(values.length-1,i))*40;};const sync=()=>{const i=Math.max(0,Math.min(values.length-1,Math.round(wheel.scrollTop/40)));wheel.setAttribute('aria-valuenow',String(values[i]));[...wheel.children].forEach((n,k)=>n.dataset.selected=String(k===i));};values.forEach((v,i)=>{const item=element('div',label==='sec'?String(v).padStart(2,'0'):String(v));item.addEventListener('click',()=>select(i));wheel.append(item);});wheel.addEventListener('scroll',sync,{passive:true});wheel.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();select(Math.round(wheel.scrollTop/40)+(e.key==='ArrowDown'?1:-1));sync();}});wrap.append(wheel,element('span',label));wheels.append(wrap);controls.push({wheel,values,selected,sync});}panel.append(wheels);const actions=element('div');actions.className='paper-timer-actions';const finish=value=>{exercise.rest_seconds=value;dismissMenu();anchor.querySelector('span').textContent=formatRest(value);anchor.focus({preventScroll:true});};const off=miniButton('Off',null,()=>finish(0)),done=miniButton('Done','check',()=>finish(controls.reduce((n,c,i)=>n+c.values[Math.max(0,Math.min(c.values.length-1,Math.round(c.wheel.scrollTop/40)))]*(i===0?60:1),0)));actions.append(off,done);panel.append(actions);requestAnimationFrame(()=>{if(!panel.isConnected)return;for(const x of controls){x.wheel.scrollTop=x.values.indexOf(x.selected)*40;x.sync();}});});}
  function formatRest(value){return value==null?'Rest':value===0?'Off':Math.floor(value/60)+':'+String(value%60).padStart(2,'0');}
  function rangeMode(exercise){return exercise.rep_mode==='range'||(exercise.rep_mode!=='single'&&exercise.sets.some(s=>s?.rep_range?.start!=null||s?.rep_range?.end!=null));}
  function weightField(set,unit){const wrap=field('Weight ('+unit+')',set,'weight_kg',{step:'any',compact:true});if(unit==='lb'){const input=wrap.querySelector('input');input.value=set.weight_kg==null?'':String(Number((set.weight_kg/0.45359237).toFixed(4)));input.addEventListener('input',()=>{set.weight_kg=input.value===''?null:Number(input.value)*0.45359237;});}return wrap;}

  function removeControl(label,icon,handler){const b=element('button');b.type='button';b.dataset.paperControl='';b.className='paper-remove';b.setAttribute('aria-label',label);b.append(FormIcons.create(icon));b.addEventListener('click',handler);return b;}
  function removeItem(items,index,label){if(!editing||saving||closing||pendingRow)return;const [item]=items.splice(index,1);renumber(items);lastRemoval={items,index,item};status.textContent=label+' removed.';render();undo.focus({preventScroll:true});}
  undo.addEventListener('click',()=>{if(!editing||!lastRemoval||pendingRow)return;const {items,index,item}=lastRemoval;items.splice(index,0,item);renumber(items);lastRemoval=null;status.textContent='Removal undone.';render();const restored=body.querySelectorAll('.paper-set-rows')[draft.exercises.findIndex(e=>e.sets===items)];dialog.focus({preventScroll:true});});
  function field(label, object, key, {step, integer, required, multiline, values, compact} = {}) {
    const wrapper = element('label');
    const caption = element('span', label);
    caption.dataset.type = 'caption';
    const input = element(values ? 'select' : multiline ? 'textarea' : 'input');
    if (values) {
      for (const value of new Set([...values, object[key] ?? ''])) {
        const option = element('option', value || '—');
        option.value = value;
        input.append(option);
      }
    } else if (step || integer) {
      input.type = 'number';
      input.step = integer ? '1' : step;
      if (integer || key !== 'weight_kg') input.min = '0';
      input.dataset.numerals = 'tabular';
    }
    input.required = Boolean(required);
    if (required) input.placeholder = label;
    input.value = key==='title' ? FormMuscles.cleanTitle(object[key]) : (object[key] ?? '');
    input.addEventListener('input', () => {
      object[key] = input.type === 'number' ? numberValue(input.value) : input.value;
      if (required) validateTitle(input);
    });
    if(compact){wrapper.className='paper-cell';input.setAttribute('aria-label',label);} 
    wrapper.append(caption, input);
    return wrapper;
  }

  function validateTitle(input) {
    input.setCustomValidity(FormMuscles.cleanTitle(input.value) ? '' : 'Enter a name.');
  }

  function render() {
    heading.replaceChildren(field('Routine name',draft,'title',{required:true,compact:true}));
    titleToggle.textContent=FormMuscles.cleanTitle(draft.title);
    const muscleInfo=FormMuscles.summarize(draft),groups=muscleInfo.groups.join(', ');muscles.textContent=groups+(muscleInfo.unknown?(groups?' · ':'')+'Unclassified':'');
    dismissMenu();body.replaceChildren();
    const description=element('details');
    description.className='paper-advanced';
    description.append(element('summary','Routine details'),field('Description',draft,'description',{multiline:true}));
    const management=element('div');management.className='paper-management';
    for(const [kind,label] of [['duplicate','Duplicate routine'],['up','Move up'],['down','Move down'],original.archived?['unarchive','Restore from archive']:['archive','Archive routine'],['delete','Delete routine']]){
      management.append(action(label,async()=>{if(saving||closing)return;if(snapshot(draft)!==snapshot(original)&&!window.confirm('Discard unsaved edits before managing this routine?'))return;
        saving=true;form.inert=true;let success=false;try{success=await onManage(original,kind);}finally{saving=false;form.inert=false;}
        if(success){dialog.close();}else status.textContent='Routine management was not completed.';
      },kind==='delete'));
    }
    if (!creating) description.append(management);
    for (const [exerciseIndex, exercise] of draft.exercises.entries()) {
      const section=element('section');
      section.className='paper-exercise';
      const bar=element('div');bar.className='paper-exercise-bar';
      const name=field('Exercise name',exercise,'title',{required:true,compact:true});
      bar.append(name,removeControl('Remove exercise: '+FormMuscles.cleanTitle(exercise.title),'trash-2',()=>removeItem(draft.exercises,exerciseIndex,'Exercise')));section.append(bar);
      const settings=element('div');settings.className='paper-exercise-settings';
      const rest=miniButton(formatRest(exercise.rest_seconds),null,()=>timerMenu(rest,exercise));rest.prepend(FormIcons.create('timer'));rest.setAttribute('aria-label','Rest timer');rest.setAttribute('aria-haspopup','dialog');rest.disabled=!editing;
      const note=miniButton(exercise.notes?'Note':'Add note',null,()=>{if(openNotes.has(exercise))openNotes.delete(exercise);else openNotes.add(exercise);const open=openNotes.has(exercise);note.setAttribute('aria-expanded',String(open));notes.hidden=!open;notes.inert=!open;});note.prepend(FormIcons.create('notebook-pen'));note.setAttribute('aria-expanded',String(openNotes.has(exercise)));
      const more=miniButton('More',null,()=>showMenu(more,192,panel=>{
        const move=to=>{if(to<0||to>=draft.exercises.length)return;draft.exercises.splice(to,0,...draft.exercises.splice(exerciseIndex,1));renumber(draft.exercises);render();};
        if(exerciseIndex>0)choose(panel,'Move up',false,()=>move(exerciseIndex-1));
        if(exerciseIndex<draft.exercises.length-1)choose(panel,'Move down',false,()=>move(exerciseIndex+1));
        choose(panel,'Replace exercise',false,()=>FormExercisePicker.open(selection=>{if(!dialog.open||!editing)return;exercise.title=selection.title;if(selection.exercise_template_id)exercise.exercise_template_id=selection.exercise_template_id;else delete exercise.exercise_template_id;render();}));
      }));more.prepend(FormIcons.create('ellipsis'));more.setAttribute('aria-label','Exercise options: '+FormMuscles.cleanTitle(exercise.title));more.setAttribute('aria-haspopup','menu');more.disabled=!editing;more.hidden=!editing;
      settings.append(rest,note,more);section.append(settings);
      const notes=field('Exercise note',exercise,'notes',{multiline:true});notes.className='paper-inline-note';notes.hidden=!openNotes.has(exercise);section.append(notes);
      const unit=FormPrefs.unitFor(exercise),range=rangeMode(exercise);
      const labels=element('div');labels.className='paper-table-row paper-table-head';
      const unitButton=miniButton(unit,'chevron-down',()=>showMenu(unitButton,192,panel=>{for(const [v,label] of [['default','Default ('+FormPrefs.unit()+')'],['kg','Kilograms'],['lb','Pounds']])choose(panel,label,(exercise.weight_unit??'default')===v,()=>{exercise.weight_unit=v;render();});}));
      const repButton=miniButton(range?'Range':'Reps','chevron-down',()=>showMenu(repButton,176,panel=>{for(const [v,label] of [['single','Reps'],['range','Rep range']])choose(panel,label,(range?'range':'single')===v,()=>{exercise.rep_mode=v;if(v==='range'){for(const s of exercise.sets)if(!s.rep_range||s.rep_range.start==null||s.rep_range.end==null)s.rep_range={start:s.reps??null,end:s.reps??null};}else{for(const s of exercise.sets)if(s.reps==null&&s.rep_range?.start!=null)s.reps=s.rep_range.start;}render();});}));
      unitButton.disabled=repButton.disabled=!editing;labels.append(element('span','Set'),unitButton,repButton,element('span'));section.append(labels);
      const rows=element('div');rows.className='paper-set-rows';section.append(rows);
      for(const [setIndex,set] of exercise.sets.entries()){
        if(!set||typeof set!=='object'||Array.isArray(set))continue;
        const row=element('div');row.className='paper-table-row';row.dataset.setIndex=String(setIndex);
        const type=set.type??'normal',normalNumber=exercise.sets.slice(0,setIndex+1).filter(s=>(s?.type??'normal')==='normal').length,symbol={warmup:'W',failure:'F',dropset:'D'}[type]??String(normalNumber);
        const toggle=miniButton(symbol,null,()=>showMenu(toggle,206,panel=>{for(const [v,label,mark] of [['warmup','Warm-up','W'],['normal','Normal',String(exercise.sets.slice(0,setIndex).filter(s=>(s?.type??'normal')==='normal').length+1)],['failure','Failure','F'],['dropset','Drop set','D']])choose(panel,label,type===v,()=>{if(v==='normal'||v==='warmup'){for(const following of exercise.sets.slice(setIndex))following.type=v;}else set.type=v;render();},mark,v);}));
        toggle.dataset.setType=type;toggle.classList.add('paper-set-number');toggle.disabled=!editing;toggle.setAttribute('aria-label','Set '+(setIndex+1)+' type');
        row.append(toggle,weightField(set,unit));
        if(range){const rangeFields=element('div');rangeFields.className='paper-range';const values=set.rep_range&&typeof set.rep_range==='object'?set.rep_range:{start:set.reps??null,end:set.reps??null};for(const [label,key] of [['Minimum reps','start'],['Maximum reps','end']]){const wrap=field(label,values,key,{integer:true,compact:true});wrap.addEventListener('input',()=>{set.rep_range=values;editedRanges.add(set);validateRangeRow(row,set);status.textContent='';});if(key==='end')rangeFields.append(element('span','–'));rangeFields.append(wrap);}row.append(rangeFields);}else row.append(field('Reps',set,'reps',{integer:true,compact:true}));
        if(range)validateRangeRow(row,set);
        row.append(removeControl('Remove set '+(setIndex+1),'x',()=>{if(pendingRow||!editing)return;removeItem(exercise.sets,setIndex,'Set');}));rows.append(row);
      }
      const addSet=action('Add set',()=>{if(pendingRow)return;const prev=exercise.sets.at(-1);const next={index:exercise.sets.length,type:prev?.type??'normal',weight_kg:prev?.weight_kg??null,reps:prev?.reps??null};if(range){next.rep_range=prev?.rep_range?copy(prev.rep_range):{start:prev?.reps??null,end:prev?.reps??null};if(prev&&editedRanges.has(prev))editedRanges.add(next);}exercise.sets.push(next);status.textContent='';render();const target=body.querySelectorAll('.paper-exercise')[exerciseIndex];target.querySelector('[data-add-set]').focus({preventScroll:true});});
      addSet.dataset.addSet='';delete addSet.dataset.surface;delete addSet.dataset.size;delete addSet.dataset.variant;addSet.prepend(FormIcons.create('plus'));section.append(addSet);body.append(section);
    }
    body.append(description);
    applyMode();
  }

  function applyMode() {
    dialog.dataset.editing = String(editing);
    titleToggle.hidden=editing;heading.hidden=!editing;titleToggle.setAttribute('aria-label','Collapse routine: '+FormMuscles.cleanTitle(draft.title));undo.hidden=!editing||!lastRemoval;
    for (const input of dialog.querySelectorAll('input, textarea, select')) {
      input.readOnly = !editing;
      if (input.tagName === 'SELECT') input.disabled = !editing;
      input.tabIndex = editing ? 0 : -1;
    }
    for (const button of dialog.querySelectorAll('[data-paper-control]')) button.disabled = !editing;
    for(const button of body.querySelectorAll('.paper-mini-trigger'))if(!button.hasAttribute('aria-expanded')||button.getAttribute('aria-label')==='Rest timer')button.disabled=!editing;
    edit.disabled = editing;
    close.disabled = editing;
    bottom.disabled=!editing;
    bottom.replaceChildren(FormIcons.create(editing?'plus':'play'),document.createTextNode(editing?'Add exercise':'Start'));
    for(const details of body.querySelectorAll('details')){if(!editing)details.open=false;details.querySelector('summary').tabIndex=editing?0:-1;}

  }

  function discard() {
    if(pendingRow)return;dismissMenu();openNotes.clear();
    draft = copy(original);
    lastRemoval=null;
    editing = false;
    status.textContent = '';
    if(directEdit){collapse();return;}
    render();
    dialog.focus({preventScroll:true});
  }

  edit.addEventListener('click', () => {
    stopEntry();editing = true;
    render();
    dialog.focus({preventScroll: true});
    
  });
  bottom.addEventListener('click',()=>{if(!editing||pendingRow)return;FormExercisePicker.open(selection=>{if(!dialog.open||!editing)return;draft.exercises.push({index:draft.exercises.length,...selection,notes:'',rest_seconds:FormPrefs.get().restSeconds,sets:[{index:0,type:'normal',weight_kg:null,reps:null}]});render();body.querySelector('.paper-exercise:last-of-type .paper-exercise-bar input')?.focus();});});
  cancel.addEventListener('click', discard);
  close.addEventListener('click', collapse);
  titleToggle.addEventListener('click',()=>{if(!editing)collapse();});
  dialog.querySelector('.routine-paper-bar').addEventListener('click',event=>{if(!editing&&!event.target.closest('button,input,summary'))collapse();});
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if(saving||closing)return;
    if(editing)discard();else collapse();
  });
  dialog.addEventListener('close', () => {
    dismissMenu();openNotes.clear();


    reserve(false);
    shell.removeAttribute('data-paper-open');


    sourceCard=null;closing=false;
    editing = false;
    if(directEdit){const scroll=document.getElementById('scroll');if(scroll)scroll.scrollTop=returnScroll;}
    opener?.focus({preventScroll: true});directEdit=false;
    if (revealOpener) opener?.closest('.routine-card')?.scrollIntoView({block: 'start'});
    revealOpener = false;
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!editing || saving || pendingRow) return;
    dismissMenu();
    for (const input of dialog.querySelectorAll('input[required]')) validateTitle(input);
    if (!form.reportValidity()) return;
    draft.title=FormMuscles.cleanTitle(draft.title);
    for(const exercise of draft.exercises)exercise.title=FormMuscles.cleanTitle(exercise.title);
    for(const [exerciseIndex,exercise] of draft.exercises.entries()){
      if(!rangeMode(exercise))continue;
      for(const [setIndex,set] of exercise.sets.entries()){
        if(!invalidRange(set?.rep_range,editedRanges.has(set)))continue;
        const row=body.querySelectorAll('.paper-exercise')[exerciseIndex]?.querySelector('[data-set-index="'+setIndex+'"]');
        if(row){validateRangeRow(row,set);const input=row.querySelector('.paper-range input');input?.focus();input?.reportValidity();}
        return;
      }
    }
    saving = true;
    form.inert = true;
    status.textContent = '';
    let updated;
    try {
      const commit = () => saveRoutine({storage, key, fallback, valid, original, draft, create: creating});
      updated = navigator.locks ? await navigator.locks.request(key, commit) : commit();
    } catch (error) {
      status.textContent = error instanceof DOMException || error instanceof SyntaxError
        ? 'Could not save this routine. Your draft is still open.'
        : error.message;
    } finally {
      saving = false;
      form.inert = false;
    }
    if (!updated) {
      save.focus();
      return;
    }
    revealOpener = creating;
    creating = false;
    const refreshedOpener = onSave(updated, original.id);
    opener = refreshedOpener || opener;
    if(sourceCard?.isConnected){delete sourceCard.dataset.paperExpanded;sourceCard.style.removeProperty('--paper-reserved-height');}
    sourceCard=opener?.closest('.routine-card')||null;
    reserve(true);
    collapse();
  });

  return function open(routine, trigger, initialEditing=false, options = {}) {
    if (dialog.open || closing) return;
    creating = Boolean(options.create);
    if (creating) initialEditing = true;
    sourceCard=trigger?.closest('.routine-card')||null;
    const from=sourceCard?.getBoundingClientRect(),startFrom=sourceCard?.querySelector('.routine-start')?.getBoundingClientRect();

    original = routine;
    openNotes.clear();pendingRow=false;
    lastRemoval=null;
    draft = copy(routine);
    opener = trigger;
    directEdit=Boolean(initialEditing);returnScroll=document.getElementById('scroll')?.scrollTop??0;
    editing = Boolean(initialEditing);
    status.textContent = '';
    render();
    fitPaper();
    dialog.showModal();
    body.scrollTop = 0;
    dialog.focus({preventScroll:true});
    if (creating) heading.querySelector('input')?.focus({preventScroll: true});

    reserve(true);
    shell.dataset.paperOpen='true';
    if(!initialEditing)enterPaper(from,startFrom);



  };
}

root.FormRoutineEditor = {connect, manageRoutine};
})(globalThis);
