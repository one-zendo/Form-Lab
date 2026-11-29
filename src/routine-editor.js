(function (root) {
'use strict';

const snapshot = value => JSON.stringify(value);
const copy = value => JSON.parse(snapshot(value));

function saveRoutine({storage, key, fallback, valid, original, draft}) {
  const raw = storage.getItem(key);
  const data = raw === null ? fallback() : JSON.parse(raw);
  if (!valid(data)) throw new Error('Training data is unavailable. Your draft is still open.');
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
  let lastRemoval=null;
  const muscles = dialog.querySelector('[data-paper-muscles]');
  const bottom = dialog.querySelector('[data-paper-bottom]');
  const edit = dialog.querySelector('[data-paper-edit]');
  const close = dialog.querySelector('[data-paper-close]');
  const save = dialog.querySelector('[data-paper-save]');
  const cancel = dialog.querySelector('[data-paper-cancel]');
  const status = dialog.querySelector('[role=status]');
  let original, draft, opener, editing = false, saving = false, closing = false, sourceCard = null;
  const shell=document.getElementById('shell');
  const grid=document.getElementById('routine-grid');
  function fitPaper(){const r=shell.getBoundingClientRect(),s=getComputedStyle(shell),n=k=>parseFloat(s.getPropertyValue(k))||0,m=n('--margin');const l=r.left+n('--safeL')+m,t=r.top+n('--safeT')+m,w=r.width-n('--safeL')-n('--safeR')-2*m,h=r.height-n('--safeT')-n('--safeB')-2*m;for(const [key,value] of Object.entries({left:l,top:t,width:Math.max(1,w),height:Math.max(1,h)}))dialog.style.setProperty('--paper-'+key,value+'px');}
  function cardRects(){return new Map([...grid.querySelectorAll('.routine-card')].map(card=>[card,card.getBoundingClientRect()]));}
  function moveCards(before){for(const [card,old] of before){if(!card.isConnected||card===sourceCard)continue;const next=card.getBoundingClientRect();const x=old.left-next.left,y=old.top-next.top;if(x||y)FormMotion.play(card,[{transform:`translate(${x}px,${y}px)`},{transform:'none'}],'extended','standard');}}
  function reserve(open){if(!sourceCard?.isConnected)return;const before=cardRects();if(open){sourceCard.style.setProperty('--paper-reserved-height',dialog.getBoundingClientRect().height+'px');sourceCard.dataset.paperExpanded='true';}else{delete sourceCard.dataset.paperExpanded;sourceCard.style.removeProperty('--paper-reserved-height');}moveCards(before);}
  function bounds(rect){return {left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',right:'auto',bottom:'auto'};}
  function morph(from,to){if(!from||!to||!from.width||!from.height||!to.width||!to.height)return null;return FormMotion.play(dialog,[bounds(from),bounds(to)],'extended','standard');}
  function collapse(){if(closing||saving||!dialog.open)return;closing=true;const from=dialog.getBoundingClientRect();reserve(false);const target=sourceCard?.isConnected?sourceCard.getBoundingClientRect():null;dialog.dataset.collapsing='true';shell.removeAttribute('data-paper-open');FormMotion.play(edit,[{opacity:1},{opacity:0}],'extended','standard');FormMotion.play(close.querySelector('svg'),[{transform:'rotate(0deg)'},{transform:'rotate(-90deg)'}],'extended','standard');const motion=morph(from,target);const finish=()=>{if(dialog.open)dialog.close();};if(motion)motion.finished.then(finish,finish);else finish();}
  addEventListener('labgeometry',()=>{if(dialog.open&&!closing){fitPaper();if(sourceCard?.isConnected)reserve(true);}});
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

  function removeControl(label,icon,handler){const b=element('button');b.type='button';b.dataset.paperControl='';b.className='paper-remove';b.setAttribute('aria-label',label);b.append(FormIcons.create(icon));b.addEventListener('click',handler);return b;}
  function removeItem(items,index,label){if(!editing||saving||closing)return;const [item]=items.splice(index,1);renumber(items);lastRemoval={items,index,item};status.textContent=label+' removed.';render();undo.focus({preventScroll:true});}
  undo.addEventListener('click',()=>{if(!editing||!lastRemoval)return;const {items,index,item}=lastRemoval;items.splice(index,0,item);renumber(items);lastRemoval=null;status.textContent='Removal undone.';render();dialog.focus({preventScroll:true});});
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
    body.replaceChildren();
    const description=element('details');
    description.className='paper-advanced';
    description.append(element('summary','Routine details'),field('Description',draft,'description',{multiline:true}));
    const management=element('div');management.className='paper-management';
    for(const [kind,label] of [['duplicate','Duplicate routine'],['up','Move up'],['down','Move down'],['delete','Delete routine']]){
      management.append(action(label,async()=>{if(saving||closing)return;if(snapshot(draft)!==snapshot(original)&&!window.confirm('Discard unsaved edits before managing this routine?'))return;
        saving=true;form.inert=true;let success=false;try{success=await onManage(original,kind);}finally{saving=false;form.inert=false;}
        if(success){dialog.close();}else status.textContent='Routine management was not completed.';
      },kind==='delete'));
    }
    description.append(management);
    for (const [exerciseIndex, exercise] of draft.exercises.entries()) {
      const section=element('section');
      section.className='paper-exercise';
      const bar=element('div');bar.className='paper-exercise-bar';
      const name=field('Exercise name',exercise,'title',{required:true,compact:true});
      bar.append(name,removeControl('Remove exercise: '+FormMuscles.cleanTitle(exercise.title),'trash-2',()=>removeItem(draft.exercises,exerciseIndex,'Exercise')));section.append(bar);
      const labels=element('div');labels.className='paper-table-row paper-table-head';
      for(const label of ['Set','kg','Reps','Rest'])labels.append(element('span',label));
      labels.append(element('span'));section.append(labels);
      const rests=[];
      for(const [setIndex,set] of exercise.sets.entries()){
        if(!set||typeof set!=='object'||Array.isArray(set))continue;
        const row=element('div');row.className='paper-table-row';
        const advanced=element('details');advanced.className='paper-set-details';
        const toggle=element('summary',String(setIndex+1));toggle.setAttribute('aria-label','Set '+(setIndex+1)+' options');
        advanced.append(toggle);
        row.append(advanced,
          field('Weight (kg)',set,'weight_kg',{step:'any',compact:true}),
          field('Reps',set,'reps',{integer:true,compact:true}));
        const rest=field('Rest (seconds)',exercise,'rest_seconds',{integer:true,compact:true});
        const restInput=rest.querySelector('input');rests.push(restInput);
        restInput.addEventListener('input',()=>{for(const peer of rests)if(peer!==restInput)peer.value=restInput.value;});
        row.append(rest,removeControl('Remove set '+(setIndex+1),'x',()=>removeItem(exercise.sets,setIndex,'Set')));section.append(row);
        
        const fields=element('div');fields.className='routine-paper-set';
        fields.append(field('Type',set,'type',{values:['normal','warmup','dropset','failure']}));
        if(!set.rep_range||typeof set.rep_range!=='object'){
          const originalRange=set.rep_range,range={start:null,end:null};
          appendRange(fields,range,()=>{if(range.start!==null||range.end!==null)set.rep_range=range;else if(originalRange===undefined)delete set.rep_range;else set.rep_range=originalRange;});
        }else appendRange(fields,set.rep_range);
        fields.append(field('Distance (m)',set,'distance_meters',{step:'any'}),field('Time (seconds)',set,'duration_seconds',{integer:true}));
        const panel=element('div');panel.className='paper-set-panel';panel.append(fields);
        advanced.append(panel);
        advanced.addEventListener('toggle',()=>{if(advanced.open){for(const peer of body.querySelectorAll('.paper-set-details[open]'))if(peer!==advanced)peer.open=false;}});
      }
      const addSet=action('Add set',()=>{exercise.sets.push({index:exercise.sets.length,type:'normal',weight_kg:null,reps:null});render();body.querySelectorAll('[data-add-set]')[exerciseIndex].focus();});
      const notes=element('details');notes.className='paper-notes';notes.append(element('summary','Exercise notes'),field('Notes',exercise,'notes',{multiline:true}));description.append(notes);
      addSet.dataset.addSet='';delete addSet.dataset.surface;delete addSet.dataset.size;delete addSet.dataset.variant;addSet.prepend(FormIcons.create('plus'));section.append(addSet);body.append(section);
    }
    body.append(description);
    applyMode();
  }

  function appendRange(fields, range, change) {
    for (const [label, key] of [['Rep range start', 'start'], ['Rep range end', 'end']]) {
      const control = field(label, range, key, {integer: true});
      if (change) control.addEventListener('input', change);
      fields.append(control);
    }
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
    edit.disabled = editing;
    close.disabled = editing;
    bottom.disabled=!editing;
    bottom.replaceChildren(FormIcons.create(editing?'plus':'play'),document.createTextNode(editing?'Add exercise':'Start'));
    for(const details of body.querySelectorAll('details')){if(!editing)details.open=false;details.querySelector('summary').tabIndex=editing?0:-1;}
    for(const toggle of body.querySelectorAll('.paper-set-details summary'))toggle.setAttribute('aria-disabled',String(!editing));

  }

  function discard() {
    draft = copy(original);
    lastRemoval=null;
    editing = false;
    status.textContent = '';
    render();
    dialog.focus({preventScroll:true});
  }

  edit.addEventListener('click', () => {
    editing = true;
    applyMode();
    dialog.focus({preventScroll: true});
    FormMotion.play(body, [{opacity: 0.9}, {opacity: 1}], 'standard', 'standard');
  });
  bottom.addEventListener('click',()=>{if(!editing)return;draft.exercises.push({index:draft.exercises.length,title:'',notes:'',sets:[]});render();body.querySelector('.paper-exercise:last-of-type .paper-exercise-bar input').focus();});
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
    FormMotion.cancel(dialog);
    FormMotion.cancel(body);
    reserve(false);
    shell.removeAttribute('data-paper-open');
    delete dialog.dataset.collapsing;
    sourceCard=null;closing=false;
    editing = false;
    opener?.focus({preventScroll: true});
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!editing || saving) return;
    for (const input of dialog.querySelectorAll('input[required]')) validateTitle(input);
    if (!form.reportValidity()) return;
    draft.title=FormMuscles.cleanTitle(draft.title);
    for(const exercise of draft.exercises)exercise.title=FormMuscles.cleanTitle(exercise.title);
    for (const exercise of draft.exercises) {
      if (exercise.sets.some(set => {
        const range = set?.rep_range;
        return range && ((range.start == null) !== (range.end == null) || range.start > range.end);
      })) {
        status.textContent = 'Enter both rep range limits in increasing order, or leave both blank.';
        return;
      }
    }
    saving = true;
    form.inert = true;
    status.textContent = '';
    let updated;
    try {
      const commit = () => saveRoutine({storage, key, fallback, valid, original, draft});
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
    const refreshedOpener = onSave(updated, original.id);
    opener = refreshedOpener || opener;
    if(sourceCard?.isConnected){delete sourceCard.dataset.paperExpanded;sourceCard.style.removeProperty('--paper-reserved-height');}
    sourceCard=opener?.closest('.routine-card')||null;
    reserve(true);
    collapse();
  });

  return function open(routine, trigger, initialEditing=false) {
    if (dialog.open || closing) return;
    sourceCard=trigger?.closest('.routine-card')||null;
    const from=sourceCard?.getBoundingClientRect();
    original = routine;
    lastRemoval=null;
    draft = copy(routine);
    opener = trigger;
    editing = Boolean(initialEditing);
    status.textContent = '';
    render();
    fitPaper();
    dialog.showModal();
    body.scrollTop = 0;
    dialog.focus({preventScroll:true});
    const to=dialog.getBoundingClientRect();
    reserve(true);
    shell.dataset.paperOpen='true';
    morph(from,to);
    FormMotion.play(edit,[{opacity:0},{opacity:1}],'extended','standard');
    FormMotion.play(close.querySelector('svg'),[{transform:'rotate(-90deg)'},{transform:'rotate(0deg)'}],'extended','standard');
  };
}

root.FormRoutineEditor = {connect, manageRoutine};
})(globalThis);
