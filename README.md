# FORM Lab
Diagnostic Build 237. [Live site](https://one-zendo.github.io/Form-Lab/). Read DESIGN.md (design authority), AGENTS.md and ARCHITECTURE.md (module ownership map at the top) before editing. Physical device acceptance pending.

## What works
- **Progress (home)** — Today card (resume, routine scheduled today by weekday name or least recently done, last workout, first-use state); rolling Last 7 days (workouts, volume, sets, time vs the 7 days before); strength movers (e1RM, 6 weeks); consistency calendar; 28-day training split. All from recorded workouts.
- **Workouts** — routine cards (last done, round Start, today tag) with performance charts; create (+), edit, duplicate, reorder, archive/restore, delete; exercise reorder/replace, rest, notes, set types, rep ranges, per-exercise units in Digital Paper.
- **Active workout** — start a routine, an empty workout or Repeat a past one; previous-performance and target placeholders; weight/reps, timed (seconds) and distance sets; set types; add/remove/reorder/replace exercises and sets; rest timer (±15 s, skip, end alert); pause; minimize/resume; reload recovery; screen wake lock; finish confirmation and summary.
- **Exercise library and picker** — your own exercises first (offline), ExerciseDB catalog search/filters/details/media online, custom exercises.
- **History** — month-grouped sessions, detail, Edit (corrections recalculate Progress), Repeat, Save as routine, Delete.
- **Profile** — Username; Units (kg/lb); Rest timer (default, alert, keep screen on); Data & backup (export, restore, undo); Theme; Diagnostics; About (version, privacy, platform limits).
- **Offline** — opens and records workouts without a connection after the first visit.

## Not available (by platform or scope)
Apple Watch / watchOS (web app; requires a native build), push notifications for rest timers while the app is closed, cloud sync and accounts, Hevy CSV import (FORM backups and bare datasets only), explicit routine schedules beyond weekday names. Viewport zoom remains disabled per the approved Build 125 decision pending your production review.

## Data
Training data lives only in this browser's localStorage under the existing keys (src/demo-data.js `keys`; default dataset `form.demo.import.v1`, personal mode `form.hevy.import.v1`); preferences in `form.preferences.v1`. Records are stored in kilograms. No migrations. Back up from Profile > Data & backup; on iOS the Home Screen app and Safari have separate storage.

## Verify and continue
```
for f in sw.js src/*.js tests/*.cjs; do node --check "$f"; done
node --test tests/*.test.cjs
node --test tests/*.browser.cjs        # Playwright Chromium + WebKit; each suite covers all ten Duo configurations
tools/bump-build.sh                    # build marker, asset versions and version.json together
```
CI (.github/workflows/quality.yml) runs unit and browser suites in both engines; the layout gate (reborn-baseline.yml) compares every screen with the protected Build 232 capture at a fixed clock. CHANGELOG.md holds each build's verification record and open items.
