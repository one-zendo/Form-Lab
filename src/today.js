// Today overview on the Progress (home) page: resume, suggested routine, last workout and first-use guidance.
(function (root) {
  'use strict';
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

  // Routine suggestion from actual data: a routine whose title names today's weekday ("Friday Legs"),
  // otherwise the routine performed least recently (never-performed first, in saved order).
  function suggest(data, now = new Date()) {
    const routines = (data?.routines || []).filter(r => !r.archived);
    if (!routines.length) return null;
    const last = new Map();
    for (const w of data.workouts || []) {
      const t = Date.parse(w.start_time);
      if (w.routine_id && Number.isFinite(t)) last.set(w.routine_id, Math.max(last.get(w.routine_id) || 0, t));
    }
    const today = days[now.getDay()];
    const named = routines.find(r => new RegExp('\\b' + today + '\\b', 'i').test(r.title));
    if (named) return {routine: named, reason: 'scheduled', last: last.get(named.id) || 0};
    const pick = [...routines].sort((a, b) => (last.get(a.id) || 0) - (last.get(b.id) || 0))[0];
    return {routine: pick, reason: 'rotation', last: last.get(pick.id) || 0};
  }

  function latest(data) {
    return [...(data?.workouts || [])].filter(w => Number.isFinite(Date.parse(w.start_time)))
      .sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time))[0] || null;
  }

  function relativeDay(t, now = new Date()) {
    const start = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diff = Math.round((start(now) - start(new Date(t))) / 86400000);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    if (diff < 7) return diff + ' days ago';
    return new Date(t).toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
  }

  const pure = {suggest, latest, relativeDay};
  if (typeof module === 'object' && module.exports) { module.exports = pure; return; }

  function mount({host, getData, onStart, onResume, onHistory, onCreate}) {
    const node = (tag, text, cls) => {
      const n = document.createElement(tag);
      if (text !== undefined) n.textContent = text;
      if (cls) n.className = cls;
      return n;
    };
    const button = (label, fn, variant, icon) => {
      const b = node('button', undefined);
      b.type = 'button';
      b.dataset.surface = 'button';
      b.dataset.variant = variant;
      if (icon) b.append(FormIcons.create(icon));
      b.append(document.createTextNode(label));
      b.onclick = fn;
      return b;
    };

    // Rolling seven days (Build 236): count, day strip and volume/sets/time against the seven days before.
    function week(data, now) {
      const r = FormProgress.rolling(data.workouts || [], now);
      const short = d => d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
      const section = node('section', undefined, 'today-week');
      section.setAttribute('aria-label', 'Last 7 days');
      const head = node('div', undefined, 'today-week-head');
      const h = node('h3', 'Last 7 days');
      h.dataset.type = 'card-title';
      const range = node('small', short(r.days[0].date) + ' – ' + short(r.days[6].date));
      range.dataset.type = 'caption';
      head.append(h, range);
      const count = node('p', undefined, 'today-week-count');
      const n = node('strong', String(r.current.count));
      n.dataset.type = 'display-metric';
      n.dataset.numerals = 'tabular';
      const unit = node('span', r.current.count === 1 ? 'workout' : 'workouts');
      unit.dataset.type = 'secondary';
      const before = node('small', r.prior.count + ' the 7 days before');
      before.dataset.type = 'caption';
      count.append(n, unit, before);
      const strip = node('ol', undefined, 'today-week-days');
      strip.setAttribute('aria-label', 'Training days');
      for (const d of r.days) {
        const li = node('li', undefined, 'today-week-day' + (d.trained ? ' trained' : '') + (d.today ? ' today' : ''));
        const label = d.today ? 'Today' : d.date.toLocaleDateString('en-US', {weekday: 'short'});
        li.setAttribute('aria-label', d.date.toLocaleDateString('en-US', {weekday: 'long', month: 'short', day: 'numeric'}) + (d.trained ? ', trained' : ', no training'));
        const mark = node('span', undefined, 'today-week-mark');
        mark.setAttribute('aria-hidden', 'true');
        const text = node('span', label);
        text.setAttribute('aria-hidden', 'true');
        li.append(mark, text);
        strip.append(li);
      }
      const time = m => FormWorkoutHistory.duration(m * 60000);
      const tiles = node('div', undefined, 'today-week-tiles');
      for (const [name, value, prior] of [
        ['Volume', FormPrefs.vol(r.current.volume), FormPrefs.vol(r.prior.volume)],
        ['Sets', String(r.current.sets), String(r.prior.sets)],
        ['Time', time(r.current.minutes), time(r.prior.minutes)]
      ]) {
        const tile = node('div', undefined, 'today-week-tile');
        const a = node('span', name); a.dataset.type = 'caption';
        const b = node('strong', value); b.dataset.type = 'card-title'; b.dataset.numerals = 'tabular';
        const c = node('small', prior + ' before'); c.dataset.type = 'micro'; c.dataset.numerals = 'tabular';
        tile.append(a, b, c);
        tile.setAttribute('aria-label', name + ' ' + value + ', ' + prior + ' the 7 days before');
        tiles.append(tile);
      }
      section.append(head, count, strip, tiles);
      return section;
    }

    function render() {
      const data = getData(), now = new Date();
      const label = node('h2', undefined, 'progress-card-label');
      label.append(node('span', 'Today'), node('small', now.toLocaleDateString('en-US', {weekday: 'long'}), 'today-day'));
      const parts = [label];
      const session = data?.formSession;
      if (session) {
        const title = node('p', FormMuscles.cleanTitle(session.title), 'today-title');
        title.dataset.type = 'card-title';
        const done = session.exercises.flatMap(e => e.sets).filter(s => s.completed).length;
        const total = session.exercises.flatMap(e => e.sets).length;
        const meta = node('small', 'In progress · ' + done + ' of ' + total + ' sets · started ' +
          new Date(Date.parse(session.start_time)).toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'}), 'today-meta');
        meta.dataset.type = 'caption';
        parts.push(title, meta, button('Resume workout', onResume, 'primary', 'play'));
      } else {
        const s = suggest(data, now);
        if (s) {
          const info = FormMuscles.summarize(s.routine);
          const title = node('p', info.title, 'today-title');
          title.dataset.type = 'card-title';
          const meta = node('small', (s.reason === 'scheduled' ? 'Scheduled today' : 'Up next') + ' · ' +
            info.exercises + (info.exercises === 1 ? ' exercise' : ' exercises') +
            (s.last ? ' · last done ' + (/^(Today|Yesterday)$/.test(relativeDay(s.last, now)) ? relativeDay(s.last, now).toLowerCase() : relativeDay(s.last, now)) : ' · not done yet'), 'today-meta');
          meta.dataset.type = 'caption';
          const start = button('Start ' + info.title, () => onStart(s.routine), 'primary', 'play');
          start.classList.add('today-start');
          start.setAttribute('aria-label', 'Start ' + info.title);
          parts.push(title, meta, start);
        } else {
          const title = node('p', 'Welcome to FORM', 'today-title');
          title.dataset.type = 'card-title';
          const meta = node('small', 'Create a routine or start an empty workout. Your progress builds from the workouts you finish.', 'today-meta');
          meta.dataset.type = 'caption';
          parts.push(title, meta, button('Create a routine', onCreate, 'primary', 'plus'));
        }
      }
      if (data) parts.push(week(data, now));
      const last = latest(data);
      if (last) {
        const summary = FormWorkoutHistory.summarize(last, data.workouts);
        const row = node('button', undefined, 'today-last');
        row.type = 'button';
        const text = node('span');
        const t = node('span', 'Last workout · ' + relativeDay(Date.parse(last.start_time), now));
        t.dataset.type = 'caption';
        const v = node('span', FormMuscles.cleanTitle(last.title) + ' · ' + FormWorkoutHistory.duration(summary.duration) + ' · ' + FormPrefs.vol(summary.volume));
        v.dataset.type = 'secondary';
        text.append(t, v);
        row.append(text, FormIcons.create('chevron-right'));
        row.setAttribute('aria-label', 'Open workout history. Last workout ' + v.textContent);
        row.onclick = onHistory;
        parts.push(row);
      }
      host.replaceChildren(...parts);
    }
    return {render};
  }
  root.FormToday = {...pure, mount};
})(globalThis);
