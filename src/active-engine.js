// Active workout session engine: immutable transitions over the training dataset and single-write commits.
(function (root) {
  'use strict';
  const copy = x => JSON.parse(JSON.stringify(x));
  const renumber = items => items.forEach((item, index) => { item.index = index; });

  function transition(data, a, now = Date.now()) {
    if (!data || !Array.isArray(data.routines) || !Array.isArray(data.workouts)) throw Error('Training data unavailable');
    const d = copy(data);
    const s = d.formSession;
    if (a.type === 'start') {
      if (s) throw Error('Resume existing workout');
      // Repeat: a recorded workout supplies exercises and performed values; completion data is not copied.
      const source = a.fromWorkout != null ? d.workouts.find(w => w.id === a.fromWorkout) : null;
      if (a.fromWorkout != null && !source) throw Error('This workout no longer exists');
      const r = source ? {title: source.title, exercises: source.exercises.map(({sets, ...e}) => ({...e, sets: sets.map(t => ({...t}))}))}
        : a.routineId == null ? {title: 'Empty workout', exercises: []} : d.routines.find(r => r.id === a.routineId);
      if (!r || !a.id || d.workouts.some(w => w.id === a.id)) throw Error('Invalid workout');
      d.formSession = {
        id: a.id,
        routine_id: source ? source.routine_id ?? null : a.routineId ?? null,
        title: r.title,
        start_time: new Date(now).toISOString(),
        pausedAt: null,
        pausedMs: 0,
        restUntil: 0,
        restRemaining: 0,
        exercises: r.exercises.map(e => ({...e, sets: e.sets.map(t => ({...t, completed: false}))}))
      };
      return d;
    }
    if (!s || s.id !== a.id) throw Error('Workout changed elsewhere');
    const e = s.exercises[a.exercise], t = e?.sets[a.set];
    const editable = () => { if (s.pausedAt !== null) throw Error('Resume the workout to make changes'); };
    switch (a.type) {
      case 'pause':
        if (s.pausedAt === null) {
          s.pausedAt = now;
          s.restRemaining = Math.max(0, s.restUntil - now);
          s.restUntil = 0;
        }
        break;
      case 'resume':
        if (s.pausedAt !== null) {
          s.pausedMs += Math.max(0, now - s.pausedAt);
          s.pausedAt = null;
          s.restUntil = s.restRemaining ? now + s.restRemaining : 0;
          s.restRemaining = 0;
        }
        break;
      case 'skip':
        s.restUntil = 0;
        s.restRemaining = 0;
        break;
      case 'restAdjust': {
        const delta = Number(a.seconds) * 1000;
        if (!Number.isFinite(delta)) throw Error('Invalid rest adjustment');
        if (s.pausedAt !== null) s.restRemaining = Math.max(0, s.restRemaining + delta);
        else if (s.restUntil > now) s.restUntil = Math.max(now, s.restUntil + delta);
        else if (delta > 0) s.restUntil = now + delta;
        break;
      }
      case 'complete':
      case 'edit': {
        if (!t || s.pausedAt !== null) throw Error('Set unavailable');
        if (a.type === 'complete' && t.completed) {
          t.completed = false;
          s.restUntil = 0;
          break;
        }
        const duration = a.duration ?? null, distance = a.distance ?? null;
        if ((a.weight !== null && (!Number.isFinite(a.weight) || a.weight < 0)) ||
            (a.reps !== null && (!Number.isSafeInteger(a.reps) || a.reps < 0)) ||
            (duration !== null && (!Number.isSafeInteger(duration) || duration < 0)) ||
            (distance !== null && (!Number.isFinite(distance) || distance < 0)) ||
            (a.type === 'complete' && a.reps === null && duration === null && distance === null))
          throw Error('Enter valid weight and reps');
        t.weight_kg = a.weight;
        t.reps = a.reps;
        if ('duration' in a) t.duration_seconds = duration;
        if ('distance' in a) t.distance_meters = distance;
        if (a.type === 'complete') {
          t.completed = true;
          const rest = Math.max(0, Number(e.rest_seconds) || 0);
          s.restUntil = rest ? now + rest * 1000 : 0;
          s.restSeconds = rest;
        }
        break;
      }
      case 'addSet':
        if (!e) throw Error('Exercise unavailable');
        editable();
        {
          const p = e.sets.at(-1);
          e.sets.push({
            index: e.sets.length,
            type: p?.type === 'warmup' ? 'normal' : p?.type ?? 'normal',
            weight_kg: p?.weight_kg ?? null,
            reps: p?.reps ?? null,
            ...(p?.rep_range ? {rep_range: {...p.rep_range}} : {}),
            completed: false
          });
        }
        break;
      case 'removeSet':
        if (!t) throw Error('Set unavailable');
        editable();
        e.sets.splice(a.set, 1);
        renumber(e.sets);
        break;
      case 'setType':
        if (!t) throw Error('Set unavailable');
        editable();
        if (!['normal', 'warmup', 'dropset', 'failure'].includes(a.setType)) throw Error('Unknown set type');
        t.type = a.setType;
        break;
      case 'moveExercise': {
        if (!e) throw Error('Exercise unavailable');
        editable();
        const to = a.to;
        if (!Number.isSafeInteger(to) || to < 0 || to >= s.exercises.length) throw Error('Cannot move exercise');
        s.exercises.splice(to, 0, ...s.exercises.splice(a.exercise, 1));
        renumber(s.exercises);
        break;
      }
      case 'replaceExercise':
        if (!e) throw Error('Exercise unavailable');
        editable();
        if (e.sets.some(x => x.completed)) throw Error('Undo completed sets before replacing this exercise');
        if (!a.title?.trim()) throw Error('Enter exercise name');
        if (a.exercise_template_id !== undefined && (typeof a.exercise_template_id !== 'string' ||
            !/^(?:exercisedb:[A-Za-z0-9_-]+|[A-Za-z0-9_-]+)$/.test(a.exercise_template_id)))
          throw Error('Invalid exercise identity');
        e.title = a.title.trim().slice(0, 120);
        if (a.exercise_template_id) e.exercise_template_id = a.exercise_template_id;
        else delete e.exercise_template_id;
        // Planned load belonged to the previous exercise; keep set structure, clear values.
        for (const x of e.sets) if (!x.completed) { x.weight_kg = null; x.reps = null; }
        break;
      case 'removeExercise':
        if (!e) throw Error('Exercise unavailable');
        editable();
        s.exercises.splice(a.exercise, 1);
        renumber(s.exercises);
        break;
      case 'addExercise':
        if (s.pausedAt !== null || !a.title?.trim()) throw Error('Enter exercise name');
        if (a.exercise_template_id !== undefined && (typeof a.exercise_template_id !== 'string' ||
            !/^(?:exercisedb:[A-Za-z0-9_-]+|[A-Za-z0-9_-]+)$/.test(a.exercise_template_id)))
          throw Error('Invalid exercise identity');
        s.exercises.push({
          index: s.exercises.length,
          title: a.title.trim().slice(0, 120),
          ...(a.exercise_template_id ? {exercise_template_id: a.exercise_template_id} : {}),
          rest_seconds: Number.isSafeInteger(a.rest_seconds) && a.rest_seconds >= 0 && a.rest_seconds <= 600 ? a.rest_seconds : 90,
          sets: [{index: 0, type: 'normal', weight_kg: null, reps: null, completed: false}]
        });
        break;
      case 'cancel':
        delete d.formSession;
        break;
      case 'finish': {
        const exercises = s.exercises
          .map(e => ({...e, sets: e.sets.filter(t => t.completed).map(({completed, ...t}, index) => ({...t, index}))}))
          .filter(e => e.sets.length)
          .map((e, index) => ({...e, index}));
        if (!exercises.length) throw Error('Complete at least one set');
        if (d.workouts.some(w => w.id === s.id)) throw Error('Already saved');
        d.workouts.push({
          id: s.id,
          routine_id: s.routine_id,
          title: s.title,
          start_time: s.start_time,
          end_time: new Date(now).toISOString(),
          exercises
        });
        delete d.formSession;
        break;
      }
      default:
        throw Error('Unknown workout action');
    }
    return d;
  }

  function commit({storage, key, fallback, valid, action, now}) {
    const raw = storage.getItem(key), d = raw === null ? fallback() : JSON.parse(raw);
    if (!valid(d)) throw Error('Training data unavailable');
    const next = transition(d, action, now);
    if (!valid(next)) throw Error('Invalid training data');
    storage.setItem(key, JSON.stringify(next));
    return next;
  }

  const api = {transition, commit};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FormActive = api;
})(globalThis);
