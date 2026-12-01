// Shared exercise picker: the user's own exercises first (offline), then the provider catalog, then custom entry.
(function (root) {
  "use strict";
  // Provider names are lowercase; present them in title case without changing identities.
  const display = (name) =>
    String(name).replace(/(^|[\s(\/-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  const friendly = (message) =>
    /fetch|network|load failed|timed? ?out|abort/i.test(message || "")
      ? "Catalog unavailable right now · your exercises and custom entries still work"
      : message;
  let localSource = () => [];
  const shell = document.getElementById("shell"),
    dialog = document.createElement("dialog");
  dialog.id = "exercise-picker";
  dialog.dataset.surface = "card";
  dialog.setAttribute("aria-label", "Select exercise");
  shell.append(dialog);
  function el(tag, text) {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function btn(text, handler) {
    const b = el("button", text);
    b.type = "button";
    b.dataset.surface = "button";
    b.dataset.variant = "secondary";
    b.onclick = handler;
    return b;
  }
  const header = el("header"),
    title = el("h2", "Add exercise"),
    close = btn("Cancel", () => dismiss()),
    search = el("input"),
    filters = el("div"),
    status = el("small"),
    body = el("div"),
    more = btn("Show more", () => {
      limit += 30;
      render();
    }),
    retry = btn("Retry catalog", () => load()),
    custom = btn("Add custom exercise", () => {
      const title = search.value.trim().slice(0, 120);
      if (title) choose({ title });
    });
  for (const b of [more, retry, custom]) b.dataset.size = "compact";
  title.dataset.type = "card-title";
  header.append(title, close);
  search.type = "search";
  search.placeholder = "Search exercises";
  search.setAttribute("aria-label", "Search exercises to add");
  const wrap = el("div");
  wrap.dataset.surface = "input";
  wrap.className = "input-wrap";
  wrap.append(search);
  filters.className = "library-filters";
  const muscle = el("select"),
    equipment = el("select");
  muscle.setAttribute("aria-label", "Filter muscles");
  equipment.setAttribute("aria-label", "Filter equipment");
  filters.append(muscle, equipment);
  status.setAttribute("role", "status");
  status.dataset.type = "caption";
  body.className = "picker-list";
  const footer = el("footer");
  footer.append(more, retry, custom, FormExerciseCatalog.attribution());
  dialog.append(header, wrap, filters, status, body, footer);
  let records = [],
    limit = 30,
    handler = null,
    opener = null,
    serial = 0,
    loading = false,
    full = false,
    error = "";
  function options(select, values, label) {
    const previous = select.value;
    select.replaceChildren(new Option(label, ""));
    for (const value of [...new Set(values)].sort())
      select.add(new Option(value, value));
    select.value = [...select.options].some((o) => o.value === previous)
      ? previous
      : "";
  }
  function fit() {
    Layout.fitModal(shell, dialog, "headline");
  }
  function dismiss(value) {
    if (!dialog.open) return;
    const cb = handler,
      focus = opener;
    serial++;
    loading = false;
    handler = null;
    opener = null;
    dialog.close();
    if (focus?.isConnected) focus.focus({ preventScroll: true });
    if (value) cb?.(value);
  }
  function choose(value) {
    dismiss(value);
  }
  function section(text) {
    const h = el("h3", text);
    h.className = "picker-section";
    h.dataset.type = "caption";
    return h;
  }
  function localRows() {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    if (muscle.value || equipment.value) return [];
    return localSource().filter((x) =>
      words.every((w) => x.title.toLowerCase().includes(w)),
    );
  }
  function render() {
    const mine = localRows();
    const rows = FormExerciseLibrary.filter(
      records,
      search.value,
      muscle.value,
      equipment.value,
    );
    body.replaceChildren();
    if (mine.length) {
      body.append(section("Your exercises"));
      for (const x of mine.slice(0, limit)) {
        const button = el("button");
        button.type = "button";
        button.className = "library-row";
        const label = el("span"),
          name = el("span", x.title),
          meta = el("small", x.detail);
        name.dataset.type = "secondary";
        meta.dataset.type = "caption";
        label.append(name, meta);
        button.append(FormExerciseCatalog.thumbnail(x), label);
        button.onclick = () =>
          choose(
            x.exercise_template_id
              ? { title: x.title, exercise_template_id: x.exercise_template_id }
              : { title: x.title },
          );
        body.append(button);
      }
      if (rows.length) body.append(section("Catalog"));
    }
    for (const r of rows.slice(0, limit)) {
      const button = el("button");
      button.type = "button";
      button.className = "library-row";
      button.dataset.providerId = r.id;
      const label = el("span"),
        name = el("span", display(r.name)),
        meta = el("small", [...r.muscles, ...r.equipment].join(" · "));
      name.dataset.type = "secondary";
      meta.dataset.type = "caption";
      label.append(name, meta);
      button.append(
        FormExerciseCatalog.thumbnail({
          exercise_template_id: "exercisedb:" + r.id,
          title: r.name,
        }),
        label,
      );
      button.onclick = () => {
        const identity = FormExerciseLibrary.identity(r, FormExerciseCatalog.mappings);
        choose({ ...identity, title: display(identity.title) });
      };
      body.append(button);
    }
    more.hidden = rows.length <= limit;
    retry.hidden = !error || loading;
    custom.disabled = !search.value.trim();
    if (!loading)
      status.textContent =
        friendly(error) ||
        rows.length + mine.length + " exercises" + (full ? "" : " · Offline matches");
  }
  async function load() {
    if (loading) return;
    loading = true;
    error = "";
    const token = serial;
    retry.hidden = true;
    status.textContent = "Loading catalog · local matches available";
    try {
      const rows = await FormExerciseLibrary.loadCatalog((n, total) => {
        if (token === serial && dialog.open)
          status.textContent =
            "Loading " + n + (total ? " / " + total : "") + " exercises";
      });
      if (token !== serial) return;
      records = rows;
      full = true;
      options(
        muscle,
        rows.flatMap((r) => r.muscles),
        "All muscles",
      );
      options(
        equipment,
        rows.flatMap((r) => r.equipment),
        "All equipment",
      );
    } catch (e) {
      if (token === serial) error = e.message;
    } finally {
      if (token === serial) {
        loading = false;
        render();
      }
    }
  }
  function open(cb) {
    if (dialog.open) return;
    serial++;
    loading = false;
    handler = cb;
    opener = document.activeElement;
    search.value = "";
    muscle.value = "";
    equipment.value = "";
    body.scrollTop = 0;
    limit = 30;
    records = FormExerciseCatalog.list().map((r) => ({ ...r, muscles: [] }));
    full = false;
    error = "";
    options(muscle, [], "All muscles");
    options(
      equipment,
      records.flatMap((r) => r.equipment),
      "All equipment",
    );
    fit();
    dialog.showModal();
    render();
    search.focus({ preventScroll: true });
    load();
  }
  for (const control of [search, muscle, equipment])
    control.addEventListener(control === search ? "input" : "change", () => {
      limit = 30;
      body.scrollTop = 0;
      render();
    });
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    dismiss();
  });
  addEventListener("labgeometry", () => {
    if (dialog.open) fit();
  });
  // history.js supplies the user's own exercises (routines and recorded workouts).
  function setLocalSource(fn) {
    localSource = typeof fn === "function" ? fn : () => [];
  }
  root.FormExercisePicker = { open, setLocalSource, display };
})(globalThis);
