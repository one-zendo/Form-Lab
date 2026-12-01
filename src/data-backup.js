// Data backup and restore: versioned JSON export of the active training dataset and preferences,
// validated restore that keeps the replaced dataset on the device for one-step revert.
(function (root) {
  'use strict';
  const FORMAT = 'form-backup', VERSION = 1, PREVIOUS = 'form.backup.previous.v1';

  function build({data, mode, preferences = {}, theme = null, now = Date.now()}) {
    if (!data) throw Error('There is no training data to export yet.');
    return {
      format: FORMAT,
      version: VERSION,
      exported_at: new Date(now).toISOString(),
      mode,
      counts: {workouts: data.workouts.length, routines: data.routines.length},
      training: data,
      preferences,
      theme
    };
  }

  function filename(now = Date.now()) {
    const d = new Date(now), p = n => String(n).padStart(2, '0');
    return 'form-backup-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '.json';
  }

  // Accepts a FORM backup or a bare dataset ({workouts, routines}). Active sessions are never imported.
  function parse(text, valid) {
    let value;
    try { value = JSON.parse(text); } catch { throw Error('This file is not a FORM backup (invalid JSON).'); }
    if (value && value.format === FORMAT) {
      if (!Number.isSafeInteger(value.version) || value.version > VERSION) throw Error('This backup was made by a newer version of FORM.');
      value = {training: value.training, preferences: value.preferences, theme: value.theme, exported_at: value.exported_at};
    } else value = {training: value};
    const training = value.training;
    if (!valid(training)) throw Error('This file does not contain valid FORM training data.');
    const {formSession, ...clean} = training;
    if (!valid(clean)) throw Error('This file does not contain valid FORM training data.');
    const prefs = value.preferences && typeof value.preferences === 'object' && !Array.isArray(value.preferences) ? value.preferences : null;
    return {training: clean, preferences: prefs, theme: typeof value.theme === 'string' ? value.theme : null, exported_at: value.exported_at || null};
  }

  // Replace the active dataset. The current dataset (if any) is copied to PREVIOUS first.
  function restore({storage, key, valid, incoming}) {
    if (!valid(incoming)) throw Error('This file does not contain valid FORM training data.');
    const raw = storage.getItem(key);
    if (raw !== null) {
      let current = null;
      try { current = JSON.parse(raw); } catch {}
      if (current?.formSession) throw Error('Finish or discard the workout in progress before restoring.');
      storage.setItem(PREVIOUS, JSON.stringify({saved_at: new Date().toISOString(), key, raw}));
    }
    storage.setItem(key, JSON.stringify(incoming));
    return incoming;
  }

  // Undo the last restore by putting the kept dataset back.
  function revert({storage, key, valid}) {
    const kept = storage.getItem(PREVIOUS);
    if (!kept) throw Error('There is no earlier data to restore.');
    const {key: keptKey, raw} = JSON.parse(kept);
    if (keptKey !== key) throw Error('The kept data belongs to a different dataset.');
    const current = storage.getItem(key);
    if (current && JSON.parse(current)?.formSession) throw Error('Finish or discard the workout in progress first.');
    const data = JSON.parse(raw);
    if (!valid(data)) throw Error('The kept data is not valid.');
    storage.setItem(key, raw);
    storage.removeItem(PREVIOUS);
    return data;
  }

  const api = {FORMAT, VERSION, PREVIOUS, build, filename, parse, restore, revert};
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }

  // ---------- Profile > Data page ----------
  function mount({host, getData, mode, key, valid, onRestored, lock}) {
    const node = (tag, text, cls) => {
      const n = document.createElement(tag);
      if (text !== undefined) n.textContent = text;
      if (cls) n.className = cls;
      return n;
    };
    const card = node('article', undefined, 'data-card');
    card.dataset.surface = 'card';
    card.dataset.contentStack = '';
    const title = node('h2', 'Training data');
    title.dataset.type = 'card-title';
    const summary = node('p', '', 'data-summary');
    summary.dataset.type = 'secondary';
    const persistence = node('small', '', 'data-persistence');
    persistence.dataset.type = 'caption';
    const exportButton = node('button', 'Export backup');
    exportButton.type = 'button';
    exportButton.dataset.surface = 'button';
    exportButton.dataset.variant = 'primary';
    const restoreButton = node('button', 'Restore from backup');
    restoreButton.type = 'button';
    restoreButton.dataset.surface = 'button';
    restoreButton.dataset.variant = 'secondary';
    const revertButton = node('button', 'Undo last restore');
    revertButton.type = 'button';
    revertButton.dataset.surface = 'button';
    revertButton.dataset.variant = 'secondary';
    const file = node('input');
    file.type = 'file';
    file.accept = 'application/json,.json';
    file.hidden = true;
    file.setAttribute('aria-label', 'Backup file');
    const status = node('small', '', 'data-status');
    status.setAttribute('role', 'status');
    status.dataset.type = 'caption';
    const note = node('small', 'Your workouts are stored only in this browser on this device. Export a backup regularly and before clearing website data or changing devices.', 'data-note');
    note.dataset.type = 'caption';
    card.append(title, summary, persistence, exportButton, restoreButton, revertButton, file, status);
    host.replaceChildren(card, note);

    const locked = fn => (lock ? lock(fn) : Promise.resolve().then(fn));

    async function render() {
      const data = getData();
      if (!data) summary.textContent = 'No training data yet.';
      else {
        let bytes = 0;
        try { bytes = (localStorage.getItem(key) || '').length; } catch {}
        summary.textContent = data.workouts.length + (data.workouts.length === 1 ? ' workout' : ' workouts') + ' · ' +
          data.routines.length + (data.routines.length === 1 ? ' routine' : ' routines') + (bytes ? ' · ' + Math.max(1, Math.round(bytes / 1024)) + ' KB' : '');
      }
      exportButton.disabled = !data;
      let kept = null;
      try { kept = JSON.parse(localStorage.getItem(PREVIOUS) || 'null'); } catch {}
      revertButton.hidden = !(kept && kept.key === key);
      if (!revertButton.hidden) revertButton.textContent = 'Undo last restore (' + new Date(kept.saved_at).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}) + ')';
      try {
        const persisted = await navigator.storage?.persisted?.();
        persistence.textContent = persisted === true ? 'Storage: protected from automatic clearing'
          : persisted === false ? 'Storage: may be cleared by the browser when space is low' : '';
      } catch { persistence.textContent = ''; }
    }

    exportButton.onclick = async () => {
      status.textContent = '';
      try {
        let preferences = {}, theme = null;
        try { preferences = JSON.parse(localStorage.getItem('form.preferences.v1') || '{}') || {}; } catch {}
        try { theme = localStorage.getItem('form.theme.v1'); } catch {}
        const backup = build({data: getData(), mode, preferences, theme});
        const name = filename();
        const blob = new Blob([JSON.stringify(backup, null, 2)], {type: 'application/json'});
        const shareFile = typeof File === 'function' ? new File([blob], name, {type: 'application/json'}) : null;
        if (shareFile && navigator.canShare?.({files: [shareFile]}) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
          try {
            await navigator.share({files: [shareFile], title: 'FORM backup'});
            status.textContent = 'Backup shared.';
            return;
          } catch (e) {
            if (e?.name === 'AbortError') { status.textContent = 'Export cancelled.'; return; }
          }
        }
        const url = URL.createObjectURL(blob), a = node('a');
        a.href = url;
        a.download = name;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        status.textContent = 'Backup saved as ' + name + '.';
      } catch (e) {
        status.textContent = e?.message || 'Could not export backup.';
      }
    };

    restoreButton.onclick = () => { status.textContent = ''; file.value = ''; file.click(); };
    file.onchange = async () => {
      const chosen = file.files?.[0];
      if (!chosen) return;
      try {
        if (chosen.size > 20 * 1024 * 1024) throw Error('This file is too large to be a FORM backup.');
        const parsed = parse(await chosen.text(), valid);
        const n = parsed.training.workouts.length, r = parsed.training.routines.length;
        if (!confirm('Replace the training data on this device with this backup (' + n + ' workouts, ' + r + ' routines' +
          (parsed.exported_at ? ', exported ' + new Date(parsed.exported_at).toLocaleDateString() : '') +
          ')? Your current data is kept on this device and can be restored with Undo.')) { status.textContent = 'Restore cancelled.'; return; }
        const data = await locked(() => restore({storage: localStorage, key, valid, incoming: parsed.training}));
        if (parsed.preferences && typeof parsed.preferences.name === 'string') {
          try {
            const prefs = JSON.parse(localStorage.getItem('form.preferences.v1') || '{}') || {};
            localStorage.setItem('form.preferences.v1', JSON.stringify({...prefs, name: parsed.preferences.name.slice(0, 60)}));
          } catch {}
        }
        onRestored(data);
        status.textContent = 'Backup restored: ' + n + ' workouts, ' + r + ' routines.';
      } catch (e) {
        status.textContent = e?.message || 'Could not restore this backup.';
      }
      render();
    };

    revertButton.onclick = async () => {
      if (!confirm('Put back the training data that was replaced by the last restore?')) return;
      try {
        const data = await locked(() => revert({storage: localStorage, key, valid}));
        onRestored(data);
        status.textContent = 'Earlier data restored.';
      } catch (e) {
        status.textContent = e?.message || 'Could not undo the restore.';
      }
      render();
    };

    // Ask the browser to keep this site's storage (no prompt in Safari/Chromium; granted heuristically).
    try { navigator.storage?.persist?.().then(render, () => {}); } catch {}
    return {render};
  }

  root.FormBackup = {...api, mount};
})(globalThis);
