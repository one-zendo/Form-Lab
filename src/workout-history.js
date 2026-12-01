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

  const api = {estimate, summarize, groupByMonth, deleteWorkout, saveAsRoutine, duration, kg};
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

    function detail(w) {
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
      actions.append(again, save, del);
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
      const when = node('small', date.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'}) +
        ' · ' + date.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'}));
      when.dataset.type = 'caption';
      heading.append(title, when);
      toggle.append(heading, FormIcons.create(open.has(w.id) ? 'chevron-up' : 'chevron-down'));
      toggle.setAttribute('aria-label', (open.has(w.id) ? 'Collapse ' : 'Expand ') + (FormMuscles.cleanTitle(w.title) || 'workout') + ', ' + when.textContent);
      toggle.onclick = () => { open.has(w.id) ? open.delete(w.id) : open.add(w.id); render(w.id); };
      const stats = node('div', undefined, 'history-stats');
      for (const [label, value] of [['Duration', duration(s.duration)], ['Volume', FormPrefs.vol(s.volume)], ['Sets', String(s.sets)]]) {
        const cell = node('div');
        const v = node('strong', value);
        v.dataset.numerals = 'tabular';
        cell.append(node('small', label), v);
        stats.append(cell);
      }
      article.append(toggle, stats);
      if (s.records.length) {
        const pr = node('small', s.records.length + (s.records.length === 1 ? ' personal record' : ' personal records'), 'history-records');
        pr.dataset.type = 'caption';
        article.append(pr);
      }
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
      const children = [];
      for (const group of groupByMonth(workouts)) {
        const h = node('h2', group.label + ' · ' + group.workouts.length, 'history-month');
        h.dataset.type = 'secondary';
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
