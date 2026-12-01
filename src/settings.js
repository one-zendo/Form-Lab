// Profile settings pages: Units, Rest timer (default, alert, keep awake) and About. Values persist through FormPrefs.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const build = document.querySelector('meta[name="form-build"]').content;
  const restChoices = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
  const restLabel = s => s ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : 'Off';
  const unitLabel = {kg: 'Kilograms (kg)', lb: 'Pounds (lb)'};

  function node(tag, text, cls) {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function group(label, rows) {
    const g = node('article', undefined, 'settings-group');
    g.dataset.surface = 'card';
    g.setAttribute('aria-label', label);
    g.append(...rows);
    return g;
  }
  function choice(label, selected, onPick) {
    const b = node('button', undefined, 'settings-row');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(selected));
    const check = node('span', '✓', 'theme-check');
    check.setAttribute('aria-hidden', 'true');
    check.hidden = !selected;
    b.append(node('span', label, 'settings-label'), check);
    b.onclick = onPick;
    return b;
  }
  function toggle(label, detail, checked, onChange) {
    const row = node('label', undefined, 'settings-row settings-toggle');
    const text = node('span', undefined, 'settings-label settings-label-stack');
    text.append(node('span', label));
    const d = node('small', detail);
    d.dataset.type = 'caption';
    d.className = 'settings-detail';
    text.append(d);
    const input = node('input', undefined, 'form-switch');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');
    input.checked = checked;
    input.onchange = () => onChange(input.checked);
    row.append(text, input);
    return row;
  }
  function status(id) {
    const s = node('small', '', 'settings-status');
    s.id = id;
    s.setAttribute('role', 'status');
    s.dataset.type = 'caption';
    return s;
  }
  function save(patch, out) {
    try { FormPrefs.set(patch); out.textContent = ''; render(); }
    catch { out.textContent = 'Could not save this setting on this device.'; }
  }

  function render() {
    const p = FormPrefs.get();
    $('units-value').textContent = p.unit;
    $('rest-value').textContent = restLabel(p.restSeconds);

    const unitsOut = status('units-status');
    $('units-host').replaceChildren(
      group('Weight unit', ['kg', 'lb'].map(u => choice(unitLabel[u], p.unit === u, () => save({unit: u}, unitsOut)))),
      node('small', 'Workouts are stored in kilograms; this changes how weights are shown and entered everywhere. An exercise set to a specific unit in a routine keeps that unit.', 'settings-note'),
      unitsOut);

    const restOut = status('rest-status');
    $('rest-host').replaceChildren(
      node('h2', 'Default rest for new exercises', 'settings-heading'),
      group('Default rest', restChoices.map(s => choice(restLabel(s), p.restSeconds === s, () => save({restSeconds: s}, restOut)))),
      group('Workout behavior', [
        toggle('Rest alert', 'Sound and vibration when rest ends, where the device allows', p.restAlert, v => save({restAlert: v}, restOut)),
        toggle('Keep screen on', 'During an active workout, where supported', p.keepAwake, v => save({keepAwake: v}, restOut))
      ]),
      restOut);
  }

  function about() {
    const data = (() => { try { return FormDemo.resolve(localStorage); } catch { return 'demo'; } })();
    const rows = [
      ['Version', 'Build ' + build],
      ['Platform', 'Web app · works offline after the first visit'],
      ['Data', 'Stored on this device only (' + (data === 'personal' ? 'personal' : 'default') + ' dataset)'],
      ['Account', 'None · no analytics or tracking'],
      ['Apple Watch', 'Not available · FORM is a web app; watchOS apps require a native build']
    ];
    const card = node('article', undefined, 'settings-group about-list');
    card.dataset.surface = 'card';
    for (const [k, v] of rows) {
      const row = node('div', undefined, 'settings-row about-row');
      row.append(node('span', k, 'settings-label'), node('span', v, 'about-value'));
      card.append(row);
    }
    const privacy = node('article', undefined, 'about-text');
    privacy.dataset.surface = 'card';
    privacy.dataset.contentStack = '';
    const h = node('h2', 'Privacy');
    h.dataset.type = 'card-title';
    const p1 = node('p', 'Your workouts, routines and preferences never leave this device unless you export a backup. Opening the exercise catalog downloads exercise pages from ExerciseDB; no personal data is sent.');
    p1.dataset.type = 'secondary';
    const credits = node('p');
    credits.dataset.type = 'caption';
    const link = node('a', 'ExerciseDB · AscendAPI');
    link.href = 'https://oss.exercisedb.dev/docs';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    credits.append('Exercise media and instructions: ', link, '. Icons: Lucide (ISC) and Feather (MIT).');
    privacy.append(h, p1, credits);
    $('about-host').replaceChildren(card, privacy);
  }

  $('units-open').onclick = () => { window.formGo('Units'); };
  $('rest-open').onclick = () => { window.formGo('Rest timer'); };
  $('about-open').onclick = () => { window.formGo('About'); };
  addEventListener('formprefs', render);
  render();
  about();
})();
