// Active workout dialog: session UI over FormActive transitions, rest timer, finish summary, minimize/resume.
(function (root) {
  'use strict';
  const num = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const typeLabel = {warmup: 'W', failure: 'F', dropset: 'D', drop: 'D', amrap: 'A'};

  function clock(ms) {
    const sec = Math.floor(Math.max(0, ms) / 1000), h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(sec % 60).padStart(2, '0');
  }

  // Most recent recorded performance of the same exercise (identity first, title fallback for custom exercises).
  function previousFor(workouts, exercise) {
    return [...workouts].sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time)).flatMap(w => w.exercises)
      .find(x => exercise.exercise_template_id ? x.exercise_template_id === exercise.exercise_template_id : x.title === exercise.title);
  }

  // Values used when a set is ticked with empty fields: previous performance, then planned target.
  function suggestion(set, previous) {
    return {
      weight: num(set.weight_kg) ? set.weight_kg : num(previous?.weight_kg) ? previous.weight_kg : null,
      reps: num(set.reps) ? set.reps : num(previous?.reps) ? previous.reps : num(set.rep_range?.start) ? set.rep_range.start : null
    };
  }

  const pure = {clock, previousFor, suggestion};
  if (typeof module === 'object' && module.exports) { module.exports = pure; return; }

  function connect({shell, getData, perform}) {
    const node = (tag, text, cls) => {
      const n = document.createElement(tag);
      if (text !== undefined) n.textContent = text;
      if (cls) n.className = cls;
      return n;
    };
    const button = (label, fn, variant, size) => {
      const b = node('button', label);
      b.type = 'button';
      if (variant) { b.dataset.surface = 'button'; b.dataset.variant = variant; }
      if (size) b.dataset.size = size;
      b.onclick = fn;
      return b;
    };
    // Small anchored action menu (shared by exercise and set options). Escape or outside press closes it.
    let openMenu = null;
    function closeMenu(restore) {
      if (!openMenu) return;
      const {el, anchor} = openMenu;
      openMenu = null;
      el.remove();
      anchor.setAttribute('aria-expanded', 'false');
      if (restore) anchor.focus({preventScroll: true});
    }
    function menu(anchor, label, items) {
      closeMenu();
      const el = node('div', undefined, 'active-menu');
      el.setAttribute('role', 'menu');
      el.setAttribute('aria-label', label);
      for (const [text, fn, destructive, disabled] of items) {
        const b = node('button', text);
        b.type = 'button';
        b.setAttribute('role', 'menuitem');
        if (destructive) b.dataset.destructive = 'true';
        b.disabled = Boolean(disabled);
        b.onclick = () => { closeMenu(false); fn(); };
        el.append(b);
      }
      const box = anchor.getBoundingClientRect(), host = dialog.getBoundingClientRect();
      dialog.append(el);
      const width = el.offsetWidth, height = el.offsetHeight;
      const left = Math.min(Math.max(8, box.left - host.left), host.width - width - 8);
      const below = box.bottom - host.top + 4, top = below + height > host.height - 8 ? box.top - host.top - height - 4 : below;
      el.style.left = left + 'px';
      el.style.top = Math.max(8, top) + 'px';
      anchor.setAttribute('aria-expanded', 'true');
      openMenu = {el, anchor};
      el.querySelector('button:not(:disabled)')?.focus({preventScroll: true});
    }
    const dialog = node('dialog');
    dialog.id = 'active-paper';
    dialog.setAttribute('aria-label', 'Active workout');
    dialog.dataset.surface = 'card';
    const header = node('header', undefined, 'active-header'),
      body = node('div', undefined, 'active-body'),
      footer = node('footer', undefined, 'active-footer'),
      status = node('div', undefined, 'active-status');
    status.setAttribute('role', 'status');
    dialog.append(header, body, footer, status);

    const summary = node('dialog');
    summary.id = 'workout-summary';
    summary.setAttribute('aria-label', 'Workout summary');
    summary.dataset.surface = 'card';
    shell.append(dialog, summary);

    const collapsed = new Set();
    let queue = Promise.resolve(), minimized = false, alerted = 0, audio;

    const fit = () => {
      Layout.fitModal(shell, dialog, 'headline');
      Layout.fitModal(shell, summary, 'headline');
    };

    function act(action, refresh = true) {
      queue = queue.then(async () => {
        status.textContent = '';
        try {
          await perform(action);
          if (refresh) render();
          return true;
        } catch (e) {
          status.textContent = e.message || 'Unable to save workout';
          if (!dialog.open) {
            const target = document.getElementById('routine-management-status');
            if (target) target.textContent = status.textContent;
          }
          return false;
        }
      });
      return queue;
    }

    function start(routine) {
      const s = getData()?.formSession;
      if (s) {
        if (routine && s.routine_id !== routine.id &&
            !confirm('“' + FormMuscles.cleanTitle(s.title) + '” is still in progress. Resume it instead?')) return;
        minimized = false;
        render();
        return;
      }
      collapsed.clear();
      minimized = false;
      return act({type: 'start', routineId: routine?.id ?? null, id: crypto.randomUUID()});
    }

    // Keep the display on during a workout where the Screen Wake Lock API exists (Safari 16.4+).
    let wake = null;
    async function holdScreen(on) {
      try {
        if (on && FormPrefs.get().keepAwake && !document.hidden && !wake && navigator.wakeLock) {
          wake = await navigator.wakeLock.request('screen');
          wake.addEventListener('release', () => { wake = null; });
        } else if (!on && wake) { await wake.release(); wake = null; }
      } catch { wake = null; }
    }
    dialog.addEventListener('close', () => holdScreen(false));
    document.addEventListener('visibilitychange', () => { if (!document.hidden && dialog.open) holdScreen(true); });

    function repeat(workout) {
      const s = getData()?.formSession;
      if (s) {
        if (confirm('“' + FormMuscles.cleanTitle(s.title) + '” is still in progress. Resume it instead?')) { minimized = false; render(); }
        return;
      }
      collapsed.clear();
      minimized = false;
      return act({type: 'start', fromWorkout: workout.id, id: crypto.randomUUID()});
    }

    function minimize() {
      minimized = true;
      if (dialog.open) dialog.close();
      delete shell.dataset.activeWorkout;
      syncResume();
      document.getElementById('workout-empty')?.focus({preventScroll: true});
    }

    function syncResume() {
      const s = getData()?.formSession, empty = document.getElementById('workout-empty');
      if (!empty) return;
      const label = empty.lastChild;
      if (label?.nodeType === 3) label.textContent = s ? 'Resume workout' : 'Start empty workout';
      empty.setAttribute('aria-label', s ? 'Resume workout: ' + FormMuscles.cleanTitle(s.title) : 'Start empty workout');
    }

    // Short two-tone chime via Web Audio when rest ends; vibration where supported. No assets or services.
    function chime() {
      if (!FormPrefs.get().restAlert) return;
      try {
        navigator.vibrate?.([200, 100, 200]);
        if (!audio) return;
        const t = audio.currentTime;
        for (const [offset, freq] of [[0, 880], [0.22, 1175]]) {
          const osc = audio.createOscillator(), gain = audio.createGain();
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.0001, t + offset);
          gain.gain.exponentialRampToValueAtTime(0.25, t + offset + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.18);
          osc.connect(gain).connect(audio.destination);
          osc.start(t + offset);
          osc.stop(t + offset + 0.2);
        }
      } catch {}
    }
    function unlockAudio() {
      try {
        audio ||= new (root.AudioContext || root.webkitAudioContext)();
        if (audio.state === 'suspended') audio.resume();
      } catch {}
    }
    dialog.addEventListener('pointerdown', e => {
      unlockAudio();
      if (openMenu && !openMenu.el.contains(e.target) && e.target !== openMenu.anchor) closeMenu(false);
    });
    dialog.addEventListener('keydown', e => {
      if (e.key === 'Escape' && openMenu) { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
    });

    function tick() {
      const s = getData()?.formSession;
      if (!s) return;
      const now = Date.now();
      if (s.pausedAt === null && s.restUntil && s.restUntil <= now && alerted !== s.restUntil) {
        alerted = s.restUntil;
        chime();
        if (dialog.open) status.textContent = 'Rest complete';
      }
      if (!dialog.open) return;
      const elapsed = (s.pausedAt ?? now) - Date.parse(s.start_time) - s.pausedMs;
      header.querySelector('output').textContent = clock(elapsed);
      const remaining = s.pausedAt === null ? s.restUntil - now : s.restRemaining;
      const resting = remaining > 0;
      const timer = footer.querySelector('.active-timer');
      const state = s.pausedAt !== null ? 'paused' : resting ? 'resting' : 'ready';
      timer.dataset.resting = String(resting);
      if (timer.dataset.state !== state) { timer.dataset.state = state; requestAnimationFrame(() => dispatchEvent(new Event('labgeometry'))); }
      timer.querySelector('output').textContent = resting ? clock(remaining) : state === 'paused' ? 'Paused' : 'Ready';
      const label = timer.querySelector('.active-timer-label');
      label.textContent = state === 'resting' ? ['Rest', label.dataset.next].filter(Boolean).join(' · ') :
        state === 'paused' ? 'Paused · workout clock stopped' : 'Rest ' + label.dataset.rest + ' starts when you complete a set';
      const total = (s.restSeconds || 0) * 1000;
      timer.style.setProperty('--rest-progress', resting && total ? String(Math.min(1, remaining / total)) : '0');
    }

    function render() {
      const data = getData(), s = data?.formSession;
      syncResume();
      if (!s) {
        if (dialog.open) dialog.close();
        delete shell.dataset.activeWorkout;
        return;
      }
      if (minimized) return;
      const scroll = body.scrollTop, focus = document.activeElement?.dataset.activeFocus;
      header.replaceChildren();
      body.replaceChildren();
      footer.replaceChildren();
      const paused = s.pausedAt !== null;
      const send = (type, fields = {}) => act({type, id: s.id, ...fields});
      const all = s.exercises.flatMap(e => e.sets), done = all.filter(t => t.completed).length;

      const hide = button('', minimize);
      hide.className = 'active-minimize';
      hide.setAttribute('aria-label', 'Minimize workout');
      hide.dataset.activeFocus = 'minimize';
      hide.append(FormIcons.create('chevron-down'));
      const title = node('div'), h = node('h2', FormMuscles.cleanTitle(s.title));
      h.dataset.type = 'page-headline';
      const meta = node('small');
      meta.append(node('output'), document.createTextNode(' · ' + done + ' / ' + all.length + ' sets'));
      title.append(h, meta);
      const finish = button('Finish', () => {
        const open = all.length - done;
        if (done && open && !confirm('Finish workout? ' + open + (open === 1 ? ' incomplete set' : ' incomplete sets') + ' will not be saved.')) return;
        const id = s.id;
        act({type: 'finish', id}).then(ok => { if (ok) showSummary(id); });
      }, 'primary', 'compact');
      finish.dataset.activeFocus = 'finish';
      header.append(hide, title, finish);

      for (const [i, e] of s.exercises.entries()) {
        const card = node('article');
        card.dataset.surface = 'card';
        card.dataset.padding = 'compact';
        card.dataset.contentStack = '';
        const bar = node('div', undefined, 'active-exercise-bar'), name = node('h3', FormMuscles.cleanTitle(e.title));
        name.dataset.type = 'card-title';
        name.classList.add('exercise-media-heading');
        name.prepend(FormExerciseCatalog.thumbnail(e));
        const remove = button('', () => menu(remove, 'Options for ' + e.title, [
          ['Move up', () => send('moveExercise', {exercise: i, to: i - 1}), false, i === 0],
          ['Move down', () => send('moveExercise', {exercise: i, to: i + 1}), false, i === s.exercises.length - 1],
          ['Replace exercise', () => FormExercisePicker.open(selection => {
            if (dialog.open && getData()?.formSession?.id === s.id) send('replaceExercise', {exercise: i, ...selection});
          }), false, e.sets.some(x => x.completed)],
          ['Remove exercise', () => {
            if (confirm('Remove ' + FormMuscles.cleanTitle(e.title) + ' from this workout?')) send('removeExercise', {exercise: i});
          }, true]
        ]));
        remove.className = 'active-options';
        remove.disabled = paused;
        remove.setAttribute('aria-label', 'Exercise options: ' + e.title);
        remove.setAttribute('aria-haspopup', 'menu');
        remove.setAttribute('aria-expanded', 'false');
        remove.dataset.activeFocus = i + '-options';
        remove.append(FormIcons.create('ellipsis'));
        const toggle = button('', () => { collapsed.has(i) ? collapsed.delete(i) : collapsed.add(i); render(); });
        toggle.dataset.activeFocus = i + '-toggle';
        toggle.setAttribute('aria-expanded', String(!collapsed.has(i)));
        toggle.setAttribute('aria-label', (collapsed.has(i) ? 'Expand ' : 'Collapse ') + e.title);
        toggle.append(FormIcons.create(collapsed.has(i) ? 'chevron-down' : 'chevron-up'));
        bar.append(name, remove, toggle);
        const completed = e.sets.filter(t => t.completed).length;
        const info = node('small', (num(e.rest_seconds) && e.rest_seconds ? 'Rest ' + clock(e.rest_seconds * 1000) : 'No rest timer') +
          ' · ' + completed + '/' + e.sets.length + ' sets');
        card.append(bar, info);
        if (e.notes && String(e.notes).trim()) {
          const note = node('small', String(e.notes).trim(), 'active-note');
          card.append(note);
        }
        if (!collapsed.has(i)) {
          const table = node('div', undefined, 'active-table');
          const unit = FormPrefs.unitFor(e), show = kg => FormPrefs.toUnit(kg, unit);
          const previous = previousFor(data.workouts, e);
          const pool = [...e.sets, ...(previous?.sets || [])];
          const mode = pool.some(x => num(x?.duration_seconds) && !num(x?.reps)) ? 'duration'
            : pool.some(x => num(x?.distance_meters) && !num(x?.reps)) ? 'distance' : 'reps';
          const metric = {reps: ['Reps', 'reps'], duration: ['Time (s)', 'duration_seconds'], distance: ['Distance (m)', 'distance_meters']}[mode];
          for (const x of ['Set', 'Previous', unit, metric[0], '']) table.append(node('small', x));
          for (const [j, t] of e.sets.entries()) {
            const prev = previous?.sets[j];
            const hint = suggestion(t, prev);
            const setButton = button(typeLabel[t.type] || String(j + 1), () => menu(setButton, 'Set ' + (j + 1) + ' options', [
              ...[['normal', 'Normal set'], ['warmup', 'Warm-up'], ['dropset', 'Drop set'], ['failure', 'Failure']]
                .map(([type, label]) => [label + ((t.type || 'normal') === type || (type === 'dropset' && t.type === 'drop') ? ' ✓' : ''), () => send('setType', {exercise: i, set: j, setType: type})]),
              ['Remove set', () => send('removeSet', {exercise: i, set: j}), true]
            ]));
            setButton.setAttribute('aria-haspopup', 'menu');
            setButton.setAttribute('aria-expanded', 'false');
            setButton.className = 'active-set';
            if (typeLabel[t.type]) setButton.dataset.setType = t.type === 'drop' ? 'dropset' : t.type;
            setButton.disabled = paused;
            setButton.dataset.activeFocus = i + '-' + j + '-set';
            setButton.setAttribute('aria-label', 'Set ' + (j + 1) + (typeLabel[t.type] ? ', ' + t.type : '') + ' options');
            const prevMetric = prev ? (num(prev[metric[1]]) ? prev[metric[1]] + (mode === 'duration' ? ' s' : mode === 'distance' ? ' m' : '') : '—') : null;
            table.append(setButton, node('small', prev ? (num(prev.weight_kg) ? show(prev.weight_kg) : '—') + ' × ' + prevMetric : '—'));
            const fields = [];
            for (const [label, val, place] of [
              ['Weight', num(t.weight_kg) ? show(t.weight_kg) : null, num(prev?.weight_kg) ? String(show(prev.weight_kg)) : ''],
              mode === 'reps' ? ['Reps', t.reps, num(prev?.reps) ? String(prev.reps) :
                t.rep_range && num(t.rep_range.start) ? t.rep_range.start + (num(t.rep_range.end) && t.rep_range.end !== t.rep_range.start ? '–' + t.rep_range.end : '') : '']
                : [mode === 'duration' ? 'Seconds' : 'Meters', t[metric[1]], num(prev?.[metric[1]]) ? String(prev[metric[1]]) : '']
            ]) {
              const wrap = node('label', undefined, 'active-field');
              wrap.dataset.surface = 'input';
              const input = node('input');
              input.type = 'text';
              input.inputMode = label === 'Reps' || label === 'Seconds' ? 'numeric' : 'decimal';
              input.autocomplete = 'off';
              input.value = val ?? '';
              input.placeholder = place;
              input.disabled = paused;
              input.setAttribute('aria-label', e.title + ' set ' + (j + 1) + ' ' + label);
              input.dataset.activeFocus = i + '-' + j + '-' + label;
              input.dataset.numerals = 'tabular';
              wrap.append(input);
              table.append(wrap);
              fields.push(input);
            }
            const parse = (input, integer) => {
              const raw = input.value.trim().replace(',', '.');
              if (raw === '') return null;
              const n = Number(raw);
              return integer ? (Number.isSafeInteger(n) ? n : NaN) : n;
            };
            const values = fill => {
              const entered = parse(fields[0]);
              const weight = entered === null || Number.isNaN(entered) ? entered : FormPrefs.fromUnit(entered, unit);
              const base = {exercise: i, set: j, weight: weight === null && fill ? hint.weight : weight};
              if (mode === 'reps') {
                const reps = parse(fields[1], true);
                return {...base, reps: reps === null && fill ? hint.reps : reps};
              }
              const key = mode === 'duration' ? 'duration' : 'distance', field = metric[1];
              let v = parse(fields[1], mode === 'duration');
              if (v === null && fill) v = num(t[field]) ? t[field] : num(prev?.[field]) ? prev[field] : null;
              return {...base, reps: num(t.reps) ? t.reps : null, [key]: v};
            };
            for (const input of fields) input.addEventListener('change', () => act({type: 'edit', id: s.id, ...values(false)}, false));
            const check = button('', () => { unlockAudio(); send('complete', values(!t.completed)); });
            check.dataset.surface = 'circle';
            check.dataset.variant = 'selection';
            check.className = 'active-check';
            check.setAttribute('aria-pressed', String(t.completed));
            check.setAttribute('aria-label', (t.completed ? 'Undo' : 'Complete') + ' set ' + (j + 1) + ' of ' + e.title);
            check.disabled = paused;
            check.dataset.activeFocus = i + '-' + j + '-check';
            check.append(FormIcons.create('check'));
            table.append(check);
            if (t.completed) for (const f of fields) f.parentElement.dataset.done = 'true';
          }
          card.append(table);
          const add = button('Add set', () => send('addSet', {exercise: i}));
          add.className = 'active-add-set';
          add.disabled = paused;
          add.dataset.activeFocus = i + '-add';
          card.append(add);
        }
        body.append(card);
      }
      if (!s.exercises.length) {
        const empty = node('small', 'Add an exercise to begin.', 'active-empty');
        body.append(empty);
      }
      const add = button('Add exercise', () => FormExercisePicker.open(selection => {
        if (dialog.open && getData()?.formSession?.id === s.id) send('addExercise', {...selection, rest_seconds: FormPrefs.get().restSeconds});
      }), 'secondary');
      add.disabled = paused;
      add.dataset.activeFocus = 'add-exercise';
      body.append(add, FormExerciseCatalog.attribution());

      // Build 239 rest timer bar: countdown + draining bar + −15s/+15s/Skip while resting; one line when ready; Resume when paused.
      const timer = node('div', undefined, 'active-timer');
      timer.dataset.surface = 'card';
      timer.dataset.padding = 'compact';
      timer.setAttribute('role', 'group');
      timer.setAttribute('aria-label', 'Rest timer');
      const next = s.exercises.flatMap(e => e.sets.map((t, j) => ({e, t, j}))).find(x => !x.t.completed);
      const top = node('div', undefined, 'active-timer-top');
      const info = node('div', undefined, 'active-timer-info');
      const label = node('small', undefined, 'active-timer-label');
      label.dataset.next = next ? 'next: ' + FormMuscles.cleanTitle(next.e.title) + ' set ' + (next.j + 1) : '';
      label.dataset.rest = FormWorkoutHistory.duration((s.restSeconds || FormPrefs.get().restSeconds || 0) * 1000);
      info.append(label, node('output'));
      info.querySelector('output').setAttribute('aria-live', 'off');
      const pause = button(paused ? 'Resume' : '', () => send(paused ? 'resume' : 'pause'), paused ? 'primary' : undefined);
      if (!paused) { pause.dataset.surface = 'circle'; pause.dataset.variant = 'secondary'; }
      pause.prepend(FormIcons.create(paused ? 'play' : 'pause'));
      pause.className = 'active-timer-pause';
      pause.setAttribute('aria-label', paused ? 'Resume workout' : 'Pause workout');
      top.append(info, pause);
      const bar = node('div', undefined, 'active-timer-bar');
      bar.setAttribute('aria-hidden', 'true');
      bar.append(node('span'));
      const controls = node('div', undefined, 'active-timer-controls');
      const less = button('−15s', () => send('restAdjust', {seconds: -15}), 'secondary');
      less.setAttribute('aria-label', 'Shorten rest by 15 seconds');
      const more = button('+15s', () => send('restAdjust', {seconds: 15}), 'secondary');
      more.setAttribute('aria-label', 'Extend rest by 15 seconds');
      const skip = button('Skip', () => send('skip'), 'primary');
      skip.setAttribute('aria-label', 'Skip rest');
      controls.append(less, more, skip);
      for (const [b, id] of [[less, 'less'], [more, 'more'], [skip, 'skip'], [pause, 'pause']]) b.dataset.activeFocus = 'timer-' + id;
      timer.dataset.state = paused ? 'paused' : 'ready';
      timer.append(top, bar, controls);
      const discard = button('Discard workout', () => {
        if (confirm('Discard this workout? Logged sets will be lost.')) send('cancel');
      });
      discard.className = 'active-discard';
      discard.dataset.activeFocus = 'discard';
      footer.append(timer, discard);

      fit();
      shell.dataset.activeWorkout = 'true';
      if (!dialog.open) dialog.showModal();
      holdScreen(true);
      body.scrollTop = scroll;
      if (focus) [...dialog.querySelectorAll('[data-active-focus]')].find(n => n.dataset.activeFocus === focus)?.focus({preventScroll: true});
      tick();
    }

    function showSummary(id) {
      const data = getData(), w = data?.workouts.find(x => x.id === id);
      if (!w) return;
      const s = FormWorkoutHistory.summarize(w, data.workouts);
      summary.replaceChildren();
      const head = node('header', undefined, 'summary-header');
      const t = node('h2', 'Workout complete');
      t.dataset.type = 'page-headline';
      const sub = node('small', FormMuscles.cleanTitle(w.title) + ' · ' +
        new Date(Date.parse(w.start_time)).toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'}));
      sub.dataset.type = 'caption';
      head.append(t, sub);
      const stats = node('div', undefined, 'summary-stats');
      for (const [label, value] of [['Duration', FormWorkoutHistory.duration(s.duration)], ['Volume', FormPrefs.vol(s.volume)],
        ['Sets', String(s.sets)], ['Reps', String(s.reps)]]) {
        const cell = node('div');
        cell.dataset.surface = 'card';
        cell.dataset.padding = 'compact';
        const v = node('strong', value);
        v.dataset.numerals = 'tabular';
        cell.append(node('small', label), v);
        stats.append(cell);
      }
      const list = node('div', undefined, 'summary-list');
      list.dataset.relatedStack = '';
      if (s.records.length) {
        const h3 = node('h3', s.records.length === 1 ? 'New personal record' : s.records.length + ' new personal records');
        h3.dataset.type = 'card-title';
        list.append(h3);
        for (const r of s.records) {
          const row = node('small', FormMuscles.cleanTitle(r.name) + ' · ' + FormPrefs.w(r.value) + ' e1RM (+' + FormPrefs.w(r.value - r.previous) + ')', 'summary-record');
          list.append(row);
        }
      }
      const h3 = node('h3', 'Exercises');
      h3.dataset.type = 'card-title';
      list.append(h3);
      for (const e of w.exercises) {
        const best = e.sets.reduce((a, x) => (num(x.weight_kg) && num(x.reps) && x.weight_kg * x.reps > (a ? a.weight_kg * a.reps : -1)) ? x : a, null);
        list.append(node('small', FormMuscles.cleanTitle(e.title) + ' · ' + e.sets.length + (e.sets.length === 1 ? ' set' : ' sets') +
          (best ? ' · best ' + FormPrefs.w(best.weight_kg) + ' × ' + best.reps : '')));
      }
      const done = button('Done', () => summary.close(), 'primary');
      done.dataset.summaryDone = '';
      summary.append(head, stats, list, done);
      summary.showModal();
      fit();
      done.focus({preventScroll: true});
    }
    summary.addEventListener('close', () => document.getElementById('workout-empty')?.focus({preventScroll: true}));

    dialog.addEventListener('cancel', e => { e.preventDefault(); minimize(); });
    addEventListener('labgeometry', fit);
    setInterval(tick, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
    return {start, repeat, render, minimize};
  }
  root.FormActiveUI = {connect, ...pure};
})(globalThis);
