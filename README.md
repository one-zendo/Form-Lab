# FORM Lab
Diagnostic Build 229. [Live site](https://one-zendo.github.io/Form-Lab/). Read DESIGN.md (design authority), AGENTS.md and ARCHITECTURE.md before editing. Physical device acceptance pending.

## What works (Build 228)
- **Progress** — training metrics by week/month/year, consistency, strength (e1RM), muscle distribution, records and training time, all computed from recorded workouts.
- **Workouts** — routine cards with performance charts; **+** creates a routine (saved only on Save); pencil edits in Digital Paper; Start/Resume a routine or an empty workout.
- **Active workout** — previous-performance and planned-range placeholders, set types, add/remove sets and exercises, rest timer with ±15 s/Skip and an end chime, pause, minimize/resume, reload recovery, finish confirmation and a Workout complete summary.
- **Exercise picker / library** — your own exercises (from routines and history) first and offline; ExerciseDB catalog, details and media when online; custom exercises.
- **Workout history** — month-grouped sessions with duration, volume, sets, records and set detail; delete; save as routine.
- **Profile** — username, Data & backup (export, validated restore, undo restore, storage status), theme, diagnostics.
- **Offline** — after one online visit the app opens and records workouts without a connection (service worker).

## Data
Training data lives only in this browser's localStorage under the existing keys (see src/demo-data.js `keys`; the default dataset key is `form.demo.import.v1`, personal mode uses `form.hevy.import.v1`). No key or schema migrations. Export a backup from Profile > Data & backup; a Home Screen app and Safari on iOS have separate storage.

## Verify
```
for f in sw.js src/*.js tests/*.cjs; do node --check "$f"; done
node --test tests/*.test.cjs
node --test tests/*.browser.cjs        # needs Playwright Chromium + WebKit
tools/bump-build.sh                    # increments build marker, asset versions and version.json together
```
Each browser suite covers all ten Duo configurations (five profiles × Native/Safari). See CHANGELOG.md for the verification record of each build and what remains pending.
