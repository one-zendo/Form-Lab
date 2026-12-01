// User preferences: single owner of form.preferences.v1 (existing key; `name` retained) and unit conversion.
// Training records always store kilograms; only display and entry convert.
(function (root) {
  'use strict';
  const KEY = 'form.preferences.v1', LB = 0.45359237;
  const defaults = Object.freeze({unit: 'kg', restSeconds: 90, restAlert: true, keepAwake: true});
  const valid = {
    unit: v => v === 'kg' || v === 'lb',
    restSeconds: v => Number.isSafeInteger(v) && v >= 0 && v <= 600,
    restAlert: v => typeof v === 'boolean',
    keepAwake: v => typeof v === 'boolean'
  };

  function read(storage) {
    try {
      const raw = JSON.parse(storage.getItem(KEY) || '{}');
      return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    } catch { return {}; }
  }
  function resolve(raw) {
    const out = {...defaults};
    for (const k of Object.keys(defaults)) if (valid[k](raw[k])) out[k] = raw[k];
    return out;
  }
  // Writes only known keys and keeps every other stored field (such as name) untouched.
  function write(storage, patch) {
    const raw = read(storage);
    for (const [k, v] of Object.entries(patch)) {
      if (!Object.hasOwn(defaults, k) || !valid[k](v)) throw Error('Invalid preference: ' + k);
      raw[k] = v;
    }
    storage.setItem(KEY, JSON.stringify(raw));
    return resolve(raw);
  }

  const trim = n => String(Number(n.toFixed(1)));
  // Display value (number) for a kilogram amount in the chosen unit, rounded to 0.1.
  const toUnit = (kg, unit) => kg == null || !Number.isFinite(kg) ? null : Number((unit === 'lb' ? kg / LB : kg).toFixed(1));
  // Kilograms for an entered value; lb entries round-trip to the same displayed value.
  const fromUnit = (value, unit) => value == null || !Number.isFinite(value) ? null : unit === 'lb' ? value * LB : value;
  const weight = (kg, unit) => kg == null || !Number.isFinite(kg) ? '—' : trim(unit === 'lb' ? kg / LB : kg) + ' ' + unit;
  const volume = (kg, unit) => Math.round(unit === 'lb' ? kg / LB : kg).toLocaleString('en-US') + ' ' + unit;

  const pure = {KEY, LB, defaults, read, resolve, write, toUnit, fromUnit, weight, volume};
  if (typeof module === 'object' && module.exports) { module.exports = pure; return; }

  let current = resolve(read(localStorage));
  const api = {
    ...pure,
    get: () => current,
    unit: () => current.unit,
    set(patch) {
      current = write(localStorage, patch);
      dispatchEvent(new CustomEvent('formprefs', {detail: current}));
      return current;
    },
    show: kg => toUnit(kg, current.unit),
    parse: value => fromUnit(value, current.unit),
    w: kg => weight(kg, current.unit),
    vol: kg => volume(kg, current.unit),
    // A routine exercise may pin its own unit (Build 173); otherwise the Profile unit applies.
    unitFor: exercise => exercise?.weight_unit === 'lb' || exercise?.weight_unit === 'kg' ? exercise.weight_unit : current.unit
  };
  addEventListener('storage', e => {
    if (e.key === KEY) { current = resolve(read(localStorage)); dispatchEvent(new CustomEvent('formprefs', {detail: current})); }
  });
  root.FormPrefs = api;
})(globalThis);
