// Workout history: pure session summaries and transactions (Node-testable) plus the History page UI.
(function (root) {
  'use strict';
  const num = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const time = w => Date.parse(w.start_time);
  const copy = v => JSON.parse(JSON.stringify(v));

  // Same Epley convention as FormProgress: warmups excluded, 1–12 reps, single rep uses actual weight.
  function estimate(s) {
    return s?.type !== 'warmup' && num(s?.weight_kg) && s.weight_kg > 0 && num(s?.reps) && s.reps >= 1 && s.reps <= 12
      ? s.weight_kg * (s.reps === 1 ? 1 : 1 + s.reps / 30)
      : null;
  }

  // Summary of one completed session; records compare against all earlier recorded sessions.
  function summarize(workout, workouts = []) {
    const start = time(workout), end = Date.parse(workout.end_time);
    let volume = 0, sets = 0, reps = 0;
    const best = new Map();
    for (const e of workout.exercises) {
      const id = e.exercise_template_id || e.title;
      for (const s of e.sets) {
        if (!s) continue;
        sets++;
        if (num(s.reps)) reps += s.reps;
        if (num(s.reps) && num(s.weight_kg)) volume += s.reps * s.weight_kg;
        const n = estimate(s);
        if (n !== null && (!best.has(id) || best.get(id).value < n)) best.set(id, {name: e.title, value: n});
      }
    }
    const prior = new Map();
    for (const w of workouts) {
      if (w.id === workout.id || !(time(w) < start)) continue;
      for (const e of w.exercises) {
        const id = e.exercise_template_id || e.title;
        for (const s of e.sets) {
          const n = estimate(s);
          if (n !== null) prior.set(id, Math.max(prior.get(id) ?? 0, n));
        }
      }
    }
    const records = [...best].filter(([id, b]) => prior.has(id) && b.value > prior.get(id))
      .map(([id, b]) => ({id, name: b.name, value: b.value, previous: prior.get(id)}));
    return {
      duration: Number.isFinite(end - start) && end >= start ? end - start : 0,
      volume, sets, reps,
      exercises: workout.exercises.filter(e => e.sets.length).length,
      records
    };
  }

  // Newest first, grouped by local calendar month.
  function groupByMonth(workouts) {
    const groups = [];
    for (const w of workouts.filter(w => Number.isFinite(time(w))).sort((a, b) => time(b) - time(a))) {
      const d = new Date(time(w)), label = d.toLocaleDateString('en-US', {month: 'long', year: 'numeric'});
      if (groups.at(-1)?.label !== label) groups.push({label, workouts: []});
      groups.at(-1).workouts.push(w);
    }
    return groups;
  }

  // Build 237: Monday-first weeks, newest first, with workout count and total minutes.
  function groupByWeek(workouts, now = new Date()) {
    const monday = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
    const current = monday(now).getTime(), short = d => d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
    const groups = [];
    for (const w of workouts.filter(w => Number.isFinite(time(w))).sort((a, b) => time(b) - time(a))) {
      const start = monday(time(w)), key = start.getTime();
      if (groups.at(-1)?.key !== key) {
        const end = new Date(start); end.setDate(end.getDate() + 6);
        const label = key === current ? 'This week' : key === current - 7 * 86400000 ? 'Last week' :
          short(start) + ' – ' + (end.getMonth() === start.getMonth() ? end.getDate() : short(end)) + (start.getFullYear() !== new Date(now).getFullYear() ? ', ' + start.getFullYear() : '');
        groups.push({key, label, workouts: [], minutes: 0});
      }
      const g = groups.at(-1), m = (Date.parse(w.end_time) - time(w)) / 60000;
      g.workouts.push(w);
      if (Number.isFinite(m) && m > 0) g.minutes += m;
    }
    return groups;
  }

  // Storage transaction: delete exactly one recorded workout; routines and other records are preserved.
  function deleteWorkout({storage, key, fallback, valid, original}) {
    const raw = storage.getItem(key), data = raw === null ? fallback() : JSON.parse(raw);
    if (!valid(data)) throw Error('Training data is unavailable.');
    const matches = data.workouts.filter(w => w.id === original.id);
    if (matches.length !== 1 || JSON.stringify(matches[0]) !== JSON.stringify(original))
      throw Error('This workout changed elsewhere. Reopen History.');
    const updated = {...data, workouts: data.workouts.filter(w => w !== matches[0])};
    if (!valid(updated)) throw Error('Could not delete this workout.');
    storage.setItem(key, JSON.stringify(updated));
    return updated;
  }

  // Validate a corrected workout: identity/routine link unchanged, sane times, non-negative values, at least one set.
  function validCorrection(original, draft) {
    const start = Date.parse(draft.start_time), end = Date.parse(draft.end_time);
    if (draft.id !== original.id || draft.routine_id !== original.routine_id) return 'Workout identity cannot change.';
    if (typeof draft.title !== 'string' || !draft.title.trim()) return 'Enter a workout name.';
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || end - start > 24 * 3600000) return 'Enter a start time and a duration under 24 hours.';
    const sets = draft.exercises.flatMap(e => e.sets);
    if (!sets.length) return 'A workout needs at least one set. Delete the workout instead.';
    for (const x of sets) for (const k of ['weight_kg', 'reps', 'duration_seconds', 'distance_meters'])
      if (x[k] != null && !(Number.isFinite(x[k]) && x[k] >= 0)) return 'Enter non-negative numbers.';
    return '';
  }

  // Storage transaction: replace one unchanged recorded workout with its corrected version.
  function updateWorkout({storage, key, fallback, valid, original, draft}) {
    const problem = validCorrection(original, draft);
    if (problem) throw Error(problem);
    const raw = storage.getItem(key), data = raw === null ? fallback() : JSON.parse(raw);
    if (!valid(data)) throw Error('Training data is unavailable.');
    const matches = data.workouts.filter(w => w.id === original.id);
    if (matches.length !== 1 || JSON.stringify(matches[0]) !== JSON.stringify(original))
      throw Error('This workout changed elsewhere. Reopen History.');
    const clean = {...draft, title: draft.title.trim().slice(0, 120), updated_at: new Date().toISOString(),
      exercises: draft.exercises.filter(e => e.sets.length).map((e, index) => ({...e, index, sets: e.sets.map((x, i) => ({...x, index: i}))}))};
    const updated = {...data, workouts: data.workouts.map(w => w === matches[0] ? clean : w)};
    if (!valid(updated)) throw Error('Could not save these corrections.');
    storage.setItem(key, JSON.stringify(updated));
    return updated;
  }

  // Storage transaction: save a recorded workout as a new routine (planned values copied, completion data dropped).
  function saveAsRoutine({storage, key, fallback, valid, original, newId, now = Date.now()}) {
    const raw = storage.getItem(key), data = raw === null ? fallback() : JSON.parse(raw);
    if (!valid(data)) throw Error('Training data is unavailable.');
    if (!data.workouts.some(w => w.id === original.id)) throw Error('This workout no longer exists.');
    if (typeof newId !== 'string' || !newId || data.routines.some(r => r.id === newId) || data.workouts.some(w => w.id === newId))
      throw Error('Could not allocate a routine ID.');
    const routine = {
      id: newId,
      title: original.title,
      folder_id: null,
      updated_at: new Date(now).toISOString(),
      created_at: new Date(now).toISOString(),
      exercises: copy(original.exercises).map((e, index) => ({
        index,
        title: e.title,
        notes: e.notes ?? null,
        ...(e.exercise_template_id ? {exercise_template_id: e.exercise_template_id} : {}),
        superset_id: e.superset_id ?? null,
        rest_seconds: num(e.rest_seconds) ? e.rest_seconds : 90,
        sets: e.sets.map((s, i) => ({index: i, type: s.type || 'normal', weight_kg: num(s.weight_kg) ? s.weight_kg : null, reps: num(s.reps) ? s.reps : null}))
      }))
    };
    const updated = {...data, routines: [...data.routines, routine]};
    if (!valid(updated)) throw Error('Could not create the routine.');
    storage.setItem(key, JSON.stringify(updated));
    return {data: updated, routine};
  }

  function duration(ms) {
    const minutes = Math.round(ms / 60000);
    return minutes >= 60 ? Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm' : minutes + ' min';
  }
  const kg = v => Math.round(v).toLocaleString('en-US') + ' kg';

  const api = {estimate, summarize, groupByMonth, groupByWeek, deleteWorkout, updateWorkout, validCorrection, saveAsRoutine, duration, kg};
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }

  // ---------- History page UI ----------
  function mount({host, getData, transact, onChanged, onRepeat}) {
    const node = (tag, text, cls) => {
      const n = document.createElement(tag);
      if (text !== undefined) n.textContent = text;
      if (cls) n.className = cls;
      return n;
    };
    const status = node('small', '', 'history-status');
    status.setAttribute('role', 'status');
    status.dataset.type = 'caption';
    const list = node('div', undefined, 'history-list');
    host.replaceChildren(status, list);
    const open = new Set();
    let busy = false;
    const typeLabel = {warmup: 'W', failure: 'F', dropset: 'D', drop: 'D', amrap: 'A'};

    const editing = new Map();
    const pad = n => String(n).padStart(2, '0');
    const localInput = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
    function input(label, value, onInput, mode = 'decimal', type = 'text') {
      const wrap = node('label', undefined, 'history-field');
      wrap.dataset.surface = 'input';
      const field = node('input');
      field.type = type;
      if (type === 'text') { field.inputMode = mode; field.autocomplete = 'off'; field.dataset.numerals = 'tabular'; }
      field.value = value ?? '';
      field.setAttribute('aria-label', label);
      field.addEventListener('input', () => onInput(field.value));
      wrap.append(field);
      return wrap;
    }
    const numberOrNull = (v, integer) => {
      const raw = String(v).trim().replace(',', '.');
      if (raw === '') return null;
      const n = Number(raw);
      return integer && !Number.isSafeInteger(n) ? NaN : n;
    };

    function editor(w) {
      const draft = editing.get(w.id);
      const box = node('div', undefined, 'history-detail history-edit');
      box.dataset.relatedStack = '';
      const meta = node('div', undefined, 'history-edit-meta');
      const minutes = Math.round((Date.parse(draft.end_time) - Date.parse(draft.start_time)) / 60000);
      meta.append(
        input('Workout name', draft.title, v => { draft.title = v; }, 'text'),
        input('Start time', localInput(Date.parse(draft.start_time)), v => {
          const t = new Date(v).getTime(), length = Date.parse(draft.end_time) - Date.parse(draft.start_time);
          if (Number.isFinite(t)) { draft.start_time = new Date(t).toISOString(); draft.end_time = new Date(t + length).toISOString(); }
        }, 'text', 'datetime-local'),
        input('Duration in minutes', String(minutes), v => {
          const m = numberOrNull(v, true);
          draft.end_time = Number.isSafeInteger(m) && m >= 0 ? new Date(Date.parse(draft.start_time) + m * 60000).toISOString() : 'invalid';
        }, 'numeric'));
      for (const [k, label] of [[0, 'Name'], [1, 'Start'], [2, 'Minutes']]) {
        const field = meta.children[k], wrap = node('div', undefined, 'history-edit-field');
        const caption = node('small', label);
        caption.dataset.type = 'caption';
        meta.replaceChild(wrap, field);
        wrap.append(caption, field);
      }
      box.append(meta);
      draft.exercises.forEach((e, ei) => {
        if (!e.sets.length) return;
        const unit = FormPrefs.unitFor(e);
        const section = node('section', undefined, 'history-exercise');
        const name = node('h4', FormMuscles.cleanTitle(e.title), 'history-exercise-name');
        name.dataset.type = 'secondary';
        section.append(name);
        const timed = e.sets.some(x => num(x.duration_seconds) && !num(x.reps));
        e.sets.forEach((x, i) => {
          const row = node('div', undefined, 'history-set history-set-edit');
          const label = node('span', typeLabel[x.type] || String(i + 1), 'history-set-label');
          if (typeLabel[x.type]) label.dataset.setType = x.type === 'drop' ? 'dropset' : x.type;
          const weight = input(e.title + ' set ' + (i + 1) + ' weight (' + unit + ')', num(x.weight_kg) ? FormPrefs.toUnit(x.weight_kg, unit) : '', v => {
            const n = numberOrNull(v); x.weight_kg = n === null ? null : Number.isNaN(n) ? NaN : FormPrefs.fromUnit(n, unit);
          });
          const metricKey = timed ? 'duration_seconds' : 'reps';
          const reps = input(e.title + ' set ' + (i + 1) + (timed ? ' seconds' : ' reps'), x[metricKey] ?? '', v => { x[metricKey] = numberOrNull(v, true); }, 'numeric');
          const remove = node('button', undefined, 'history-remove-set');
          remove.type = 'button';
          remove.setAttribute('aria-label', 'Remove set ' + (i + 1) + ' of ' + e.title);
          remove.append(FormIcons.create('x'));
          remove.onclick = () => { e.sets.splice(i, 1); render(w.id); };
          row.append(label, weight, reps, remove);
          section.append(row);
        });
        const units = node('small', unit + ' · ' + (timed ? 'seconds' : 'reps'), 'history-edit-units');
        section.insertBefore(units, section.children[1]);
        box.append(section);
      });
      const actions = node('div', undefined, 'history-actions');
      const cancel = node('button', 'Cancel');
      cancel.type = 'button';
      cancel.dataset.surface = 'button';
      cancel.dataset.variant = 'secondary';
      cancel.dataset.size = 'compact';
      cancel.onclick = () => { editing.delete(w.id); status.textContent = ''; render(w.id); };
      const save = node('button', 'Save changes');
      save.type = 'button';
      save.dataset.surface = 'button';
      save.dataset.variant = 'primary';
      save.dataset.size = 'compact';
      save.onclick = () => run(save, async () => {
        await transact(ctx => updateWorkout({...ctx, original: w, draft}));
        editing.delete(w.id);
      }, 'Workout updated. Progress and records recalculated.');
      actions.append(cancel, save);
      box.append(actions);
      return box;
    }

    function detail(w) {
      if (editing.has(w.id)) return editor(w);
      const box = node('div', undefined, 'history-detail');
      box.dataset.relatedStack = '';
      for (const e of w.exercises) {
        const section = node('section', undefined, 'history-exercise');
        const name = node('h4', FormMuscles.cleanTitle(e.title), 'history-exercise-name');
        name.dataset.type = 'secondary';
        name.prepend(FormExerciseCatalog.thumbnail(e));
        section.append(name);
        e.sets.forEach((s, i) => {
          const row = node('div', undefined, 'history-set');
          const label = node('span', typeLabel[s.type] || String(i + 1), 'history-set-label');
          if (typeLabel[s.type]) label.dataset.setType = s.type === 'drop' ? 'dropset' : s.type;
          label.setAttribute('aria-label', 'Set ' + (i + 1) + (typeLabel[s.type] ? ', ' + s.type : ''));
          const value = num(s.weight_kg) || num(s.reps)
            ? (num(s.weight_kg) ? FormPrefs.toUnit(s.weight_kg, FormPrefs.unitFor(e)) + ' ' + FormPrefs.unitFor(e) + ' × ' : '') + (num(s.reps) ? s.reps + ' reps' : '—')
            : num(s.duration_seconds) ? Math.round(s.duration_seconds) + ' s'
            : num(s.distance_meters) ? s.distance_meters + ' m' : '—';
          const v = node('span', value);
          v.dataset.numerals = 'tabular';
          const e1 = estimate(s);
          row.append(label, v, node('small', e1 ? 'e1RM ' + FormPrefs.w(e1) : ''));
          row.dataset.type = 'caption';
          section.append(row);
        });
        box.append(section);
      }
      const actions = node('div', undefined, 'history-actions');
      const save = node('button', 'Save as routine');
      save.type = 'button';
      save.dataset.surface = 'button';
      save.dataset.variant = 'secondary';
      save.dataset.size = 'compact';
      save.onclick = () => run(save, () => transact(ctx => saveAsRoutine({...ctx, original: w, newId: crypto.randomUUID()})),
        'Saved as routine in Workouts.');
      const del = node('button', 'Delete');
      del.type = 'button';
      del.dataset.surface = 'button';
      del.dataset.variant = 'destructive';
      del.dataset.size = 'compact';
      del.onclick = () => {
        if (!confirm('Delete this workout from history? This cannot be undone.')) return;
        run(del, () => transact(ctx => deleteWorkout({...ctx, original: w})), 'Workout deleted.');
      };
      const again = node('button', 'Repeat');
      again.type = 'button';
      again.dataset.surface = 'button';
      again.dataset.variant = 'primary';
      again.dataset.size = 'compact';
      again.setAttribute('aria-label', 'Repeat ' + (FormMuscles.cleanTitle(w.title) || 'workout'));
      again.onclick = () => onRepeat?.(w);
      const fix = node('button', 'Edit');
      fix.type = 'button';
      fix.dataset.surface = 'button';
      fix.dataset.variant = 'secondary';
      fix.dataset.size = 'compact';
      fix.setAttribute('aria-label', 'Edit ' + (FormMuscles.cleanTitle(w.title) || 'workout'));
      fix.onclick = () => { editing.set(w.id, JSON.parse(JSON.stringify(w))); status.textContent = ''; render(w.id); };
      actions.append(again, fix, save, del);
      box.append(actions);
      return box;
    }

    async function run(button, operation, message) {
      if (busy) return;
      busy = true;
      button.disabled = true;
      status.textContent = '';
      try {
        await operation();
        onChanged?.();
        status.textContent = message;
      } catch (error) {
        status.textContent = error?.message || 'Could not update history.';
      } finally {
        busy = false;
        if (button.isConnected) button.disabled = false;
        render();
      }
    }

    function card(w, all) {
      const s = summarize(w, all);
      const article = node('article', undefined, 'history-card');
      article.dataset.surface = 'card';
      article.dataset.padding = 'compact';
      const toggle = node('button', undefined, 'history-toggle');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', String(open.has(w.id)));
      const date = new Date(time(w));
      const heading = node('span', undefined, 'history-heading');
      const title = node('h3', FormMuscles.cleanTitle(w.title) || 'Workout');
      title.dataset.type = 'card-title';
      const when = node('small', date.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'}), 'history-when');
      when.title = date.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'});
      when.dataset.type = 'caption';
      heading.append(title, when);
      toggle.append(heading, FormIcons.create(open.has(w.id) ? 'chevron-up' : 'chevron-down'));
      toggle.setAttribute('aria-label', (open.has(w.id) ? 'Collapse ' : 'Expand ') + (FormMuscles.cleanTitle(w.title) || 'workout') + ', ' + when.textContent + ' ' + when.title);
      toggle.onclick = () => { open.has(w.id) ? open.delete(w.id) : open.add(w.id); render(w.id); };
      const line = node('p', undefined, 'history-line');
      line.dataset.type = 'caption';
      line.dataset.numerals = 'tabular';
      line.append(document.createTextNode([duration(s.duration), FormPrefs.vol(s.volume), s.sets + (s.sets === 1 ? ' set' : ' sets')].join(' · ')));
      if (s.records.length) {
        const pr = node('span', s.records.length + (s.records.length === 1 ? ' record' : ' records'), 'history-records');
        line.append(document.createTextNode(' · '), pr);
      }
      article.append(toggle, line);
      if (open.has(w.id)) article.append(detail(w));
      return article;
    }

    function render(focusId) {
      const data = getData();
      const workouts = data?.workouts || [];
      if (!workouts.length) {
        const empty = node('article', undefined, 'history-empty');
        empty.dataset.surface = 'card';
        empty.dataset.contentStack = '';
        const t = node('span', 'No workouts yet');
        t.dataset.type = 'card-title';
        const d = node('small', 'Finished workouts will appear here.');
        d.dataset.type = 'caption';
        empty.append(t, d);
        list.replaceChildren(empty);
        return;
      }
      const children = [], now = new Date(), first = Math.min(...workouts.map(time).filter(Number.isFinite));
      const recent = workouts.filter(w => time(w) >= +now - 28 * 86400000 && time(w) <= +now).length;
      const summary = node('div', undefined, 'history-summary');
      for (const [label, value] of [['Workouts', String(workouts.length)], ['Since', new Date(first).toLocaleDateString('en-US', {month: 'short', day: 'numeric', ...(new Date(first).getFullYear() !== now.getFullYear() ? {year: 'numeric'} : {})})], ['Last 28 days', String(recent)]]) {
        const tile = node('div', undefined, 'history-summary-tile');
        tile.dataset.surface = 'card';
        const a = node('small', label); a.dataset.type = 'caption';
        const b = node('strong', value); b.dataset.type = 'large-title'; b.dataset.numerals = 'tabular';
        tile.append(a, b);
        summary.append(tile);
      }
      children.push(summary);
      for (const group of groupByWeek(workouts, now)) {
        const n = group.workouts.length;
        const h = node('h2', group.label + ' · ' + n + (n === 1 ? ' workout' : ' workouts') + (group.minutes ? ' · ' + duration(group.minutes * 60000) : ''), 'history-month');
        h.dataset.type = 'caption';
        children.push(h, ...group.workouts.map(w => {
          const c = card(w, workouts);
          c.dataset.workoutId = w.id;
          return c;
        }));
      }
      list.replaceChildren(...children);
      if (focusId) list.querySelector('[data-workout-id="' + CSS.escape(focusId) + '"] .history-toggle')?.focus({preventScroll: true});
    }
    return {render};
  }

  root.FormWorkoutHistory = {...api, mount};
})(globalThis);
