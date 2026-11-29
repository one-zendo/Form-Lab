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

function connect({storage, key, fallback, valid, onSave}) {
  const dialog = document.getElementById('routine-paper');
  const form = dialog.querySelector('form');
  const body = dialog.querySelector('.routine-paper-content');
  const heading = dialog.querySelector('h2');
  const edit = dialog.querySelector('[data-paper-edit]');
  const close = dialog.querySelector('[data-paper-close]');
  const save = dialog.querySelector('[data-paper-save]');
  const cancel = dialog.querySelector('[data-paper-cancel]');
  const status = dialog.querySelector('[role=status]');
  let original, draft, opener, editing = false, saving = false;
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

  function field(label, object, key, {step, integer, required, multiline, values} = {}) {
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
    input.value = object[key] ?? '';
    input.addEventListener('input', () => {
      object[key] = input.type === 'number' ? numberValue(input.value) : input.value;
      if (required) validateTitle(input);
    });
    wrapper.append(caption, input);
    return wrapper;
  }

  function validateTitle(input) {
    input.setCustomValidity(input.value.trim() ? '' : 'Enter a name.');
  }

  function render() {
    heading.textContent = FormMuscles.title(original.title);
    body.replaceChildren(
      field('Routine name', draft, 'title', {required: true}),
      field('Description', draft, 'description', {multiline: true})
    );
    for (const [exerciseIndex, exercise] of draft.exercises.entries()) {
      const section = element('fieldset');
      section.append(element('legend', 'Exercise ' + (exerciseIndex + 1)),
        field('Exercise name', exercise, 'title', {required: true}),
        field('Notes', exercise, 'notes', {multiline: true}),
        field('Rest (seconds)', exercise, 'rest_seconds', {integer: true}));
      for (const [setIndex, set] of exercise.sets.entries()) {
        if (!set || typeof set !== 'object' || Array.isArray(set)) continue;
        const row = element('fieldset');
        const fields = element('div');
        fields.className = 'routine-paper-set';
        fields.append(
          field('Type', set, 'type', {values: ['normal', 'warmup', 'dropset', 'failure']}),
          field('Weight (kg)', set, 'weight_kg', {step: 'any'}),
          field('Reps', set, 'reps', {integer: true})
        );
        if (!set.rep_range || typeof set.rep_range !== 'object') {
          const originalRange = set.rep_range;
          const range = {start: null, end: null};
          appendRange(fields, range, () => {
            if (range.start !== null || range.end !== null) set.rep_range = range;
            else if (originalRange === undefined) delete set.rep_range;
            else set.rep_range = originalRange;
          });
        } else {
          appendRange(fields, set.rep_range);
        }
        fields.append(field('Distance (m)', set, 'distance_meters', {step: 'any'}),
          field('Time (seconds)', set, 'duration_seconds', {integer: true}));
        row.append(element('legend', 'Set ' + (setIndex + 1)), fields,
          action('Remove set', () => {
            exercise.sets.splice(setIndex, 1);
            renumber(exercise.sets);
            render();
            body.querySelectorAll('[data-add-set]')[exerciseIndex].focus();
          }, true));
        section.append(row);
      }
      const addSet = action('Add set', () => {
        exercise.sets.push({index: exercise.sets.length, type: 'normal', weight_kg: null, reps: null});
        render();
        body.querySelectorAll('[data-add-set]')[exerciseIndex].focus();
      });
      addSet.dataset.addSet = '';
      section.append(addSet, action('Remove exercise', () => {
        draft.exercises.splice(exerciseIndex, 1);
        renumber(draft.exercises);
        render();
        body.querySelector('[data-add-exercise]').focus();
      }, true));
      body.append(section);
    }
    const addExercise = action('Add exercise', () => {
      draft.exercises.push({index: draft.exercises.length, title: '', notes: '', sets: []});
      render();
      body.querySelector('fieldset:last-of-type input').focus();
    });
    addExercise.dataset.addExercise = '';
    body.append(addExercise);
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
    for (const input of body.querySelectorAll('input, textarea, select')) {
      input.readOnly = !editing;
      if (input.tagName === 'SELECT') input.disabled = !editing;
      input.tabIndex = editing ? 0 : -1;
    }
    for (const button of dialog.querySelectorAll('[data-paper-control]')) button.disabled = !editing;
    edit.disabled = editing;
    close.disabled = editing;
  }

  function discard() {
    draft = copy(original);
    editing = false;
    status.textContent = '';
    render();
    edit.focus();
  }

  edit.addEventListener('click', () => {
    editing = true;
    applyMode();
    body.querySelector('input').focus({preventScroll: true});
    FormMotion.play(body, [{opacity: 0.75}, {opacity: 1}], 'quick', 'standard');
  });
  cancel.addEventListener('click', discard);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => {
    if (saving || editing) {
      event.preventDefault();
      if (!saving) discard();
    }
  });
  dialog.addEventListener('close', () => {
    FormMotion.cancel(dialog);
    FormMotion.cancel(body);
    editing = false;
    opener?.focus({preventScroll: true});
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!editing || saving) return;
    for (const input of body.querySelectorAll('input[required]')) validateTitle(input);
    if (!form.reportValidity()) return;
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
    dialog.close();
  });

  return function open(routine, trigger) {
    if (dialog.open) return;
    original = routine;
    draft = copy(routine);
    opener = trigger;
    editing = false;
    status.textContent = '';
    render();
    dialog.showModal();
    body.scrollTop = 0;
    close.focus();
    FormMotion.play(dialog, [
      {opacity: 0, translate: '0 var(--motion-reveal)'}, {opacity: 1, translate: '0 0'}
    ], 'extended', 'entry');
  };
}

root.FormRoutineEditor = {connect, manageRoutine};
})(globalThis);
