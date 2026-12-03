# FORM architecture

## FORM Reborn — engineering contract (Build 220 preparation)

Reconstruct only where simplification is beneficial. Retain proven modules and public contracts. DESIGN.md defines the protected visual baseline. Maintain a dependency inventory and identify one owner for each responsibility before removing code:
- Hardware/layout/diagnostics: independent geometry, viewport calibration and measurement overlays.
- Shared UI: tokens, surface renderer, typography, icons, interaction feedback and motion; screens consume these rather than redefining them.
- Training domain: routine drafts, active session transitions, catalog identity and read-only analytics; no duplicate state machines.
- Persistence: preserve all existing storage keys, dataset isolation, validation, concurrency and failure behavior. Consolidate access only after compatibility tests; no destructive migration.
- Application shell: navigation, appearance, lifecycle and refresh; feature modules own only their own UI and state.

Use measured baseline comparisons and behavior tests across all ten configurations in both browser engines. Keep historical build notes until their still-active requirements have been reconciled into a current specification; do not delete them merely to shorten documentation. No performance improvement, absence of conflicts or test success is claimed until measured. This documentation pass does not change the runtime build number.

## Current module ownership (Build 236) — start here
| Responsibility | Owner |
| --- | --- |
| Hardware detection, layout profiles, modal bounds | src/hardware.js, src/layout.js |
| Shell navigation, page/headline, theme, username | src/app.js, src/navigation.js, src/glass.js |
| Surfaces, icons, interaction, motion | src/corners.js, src/icons.js, src/interactions.js, src/motion.js |
| Active dataset (single owner of `data`, storage key, validator, lock, re-rendering) | src/history.js |
| Routine edit/create/manage transactions + Digital Paper | src/routine-editor.js |
| Session transitions (pure) / active workout UI + summary | src/active-engine.js / src/active-ui.js |
| Workout summaries, history page, delete/save-as-routine | src/workout-history.js |
| Backup/restore/undo + Profile Data page | src/data-backup.js |
| Preferences (units, rest, alerts, wake lock) / Profile settings pages | src/preferences.js / src/settings.js |
| Today overview on Progress | src/today.js |
| Progress analytics (pure: rolling week, movers, calendar, summaries) / Progress cards / routine chart | src/progress.js / src/history.js renderProgress + src/today.js / src/routine-performance.js |
| Exercise catalog mappings, library, picker | src/exercise-catalog.js, src/exercise-library.js, src/exercise-picker.js |
| Release polling + service worker registration / offline cache | src/update.js / sw.js |

Every storage write is a validated read–modify–write transaction on the active key, serialized with the Web Locks API where available. Pure modules export through `module.exports` for Node tests; browser suites cover all ten configurations.

Build 156 uses the retained strict detector and viewport scale convention. Shared SVG surface renderer and CSS tokens; hardware detection retained, layout profiles retained, Home read-only metrics, Profile username and diagnostics. Workouts includes the saved-routine editor. Username and routine saves are explicit local writes. Physical acceptance remains pending.
Approved geometry and size tokens are owned by :root in src/style.css. The SVG renderer consumes the CSS curve multiplier and ratio explicitly; its pure curve helper has no independent design defaults. Card content inset is derived in CSS and applied by one shared selector. Local screen layout remains independent; component spacing and typography are globally tokenized. 

The shared surface renderer reads root tokens, measures fractional bounds and explicitly dispatches card/input/settings, continuous button and true arc families. Resize and DOM observers register/release surfaces, refresh on reveal and skip unchanged paths. Direct-child SVG paint selectors isolate nested surfaces. 

Shared semantic button appearance is owned by CSS data-variant rules and explicit HTML assignments. The SVG geometry renderer is unchanged. Selection consumes aria-pressed or aria-current; primary, secondary and destructive use shared Studio tokens. No active destructive action is introduced.

Shared CSS sizes govern button/capsule hosts, circular controls, inputs, settings rows and diagnostic targets. Compact SVG paint is centered independently inside the minimum hit host; renderer and CSS use the same derived host-to-paint difference, allowing larger content to expand the surface. Content-card and settings padding share the derived inset; provisional navigation padding is retained. Component padding is approved; remaining screen and navigation spacing stays provisional.

Final reset-scope audit covers token ownership, family dispatch, semantic assignments, dimensions, adaptive compact geometry and build marker consistency. Physical and browser acceptance are separate; no new layout or state design is approved here.

Typography uses root-owned role shorthands with rem sizes, unitless line heights and the shared system font stack. CSS maps existing labels and metrics to roles; chart text inherits the micro role instead of inline numerical font size. Navigation is icon-only with accessible destination names. Numeric metrics use tabular figures. Surface renderer and approved geometry and appearance tokens are unchanged.

Global spacing uses root-owned semantic roles, derived standard and compact insets, explicit stack attributes, shared button/input padding and settings group/row rules. Settings separators derive their leading offset from the icon box and shared gap; native input padding is reset. Existing navigation rail placement and icon dimensions are provisional. No geometry or typography token changes.

Interaction paint is layered on the same surface path, with masked independent focus stroke; non-surface actions retain outline fallback. CSS owns state tokens and disabled/pressed eligibility. src/interactions.js provides a shared busy lifecycle and capture guards; no artificial async operation is added to reset pages. Light destructive pressed overlay is suppressed for contrast pending alternative approval. Static contrast and reset checks are not browser acceptance.

Global motion uses root CSS timing/easing tokens and preference-derived duration aliases. Press release, independent selection fill and real busy spinner consume shared roles. Explicit expansion stacks and FormMotion helpers support interruptible future reveal and selection tracks without introducing navigation choreography. Geometry profile/environment changes cancel obsolete helper motion; reduced motion settles and disables spinner rotation. No motion gates functional state. Reset integrity only; browser and physical acceptance pending.

One persistent icon-only navigation container uses existing card/button surface families, semantic selection and Quick crossfade. Existing layout.js rail/bottom mappings and physical offsets are unchanged; redundant rail text and minimum-width override removed. Icon display size is provisional pending actual-screen review.

The active DESIGN.md section 00 records the retained Duo physical display references, Safari drawable dimensions/exclusions, orientation definitions and calibration limitations; runtime hardware and layout tables are unchanged.

Shared header grid uses the card inset as its signature column, glyph offset derived from existing SVG width/stroke, and a wrapping baseline-aligned title/build group with shared spacing. The existing page-title update changes only h1 text; Home date visibility is unchanged. Orientation profiles and safe-area scroll padding are unchanged.

Build 121 anchors the first title line and signature independently of subsequent text lines. Layout profiles own effective side margin and top, eliminating unused left references. Static integrity checks do not certify browser line boxes or physical alignment.

Build 122 replaces the persistent build-marker margin with collapsible inline whitespace using the shared associated spacing. The gap disappears at a line break; first-line anchoring and layout profiles remain unchanged.

Build 123 uses the existing hardware read result and HTML build meta to populate one shared headline-build node on every refresh. Hardware.reviewLabel formats the existing classification, with Unknown fallback; no detection or layout geometry changes. Review-only metadata uses existing styles unchanged.

Build 125 restores Build 123 hardware detector and diagnostics exactly, and changes only the viewport meta zoom request plus release metadata, documentation and tests. Browser enforcement and physical acceptance are pending; no gesture interception.

Build 152: src/muscles.js owns read-only routine summaries and curated template-ID classification; unknown IDs remain unclassified. No external library or mutation. Recompute on render; future routine editing must invoke rendering.


Build 156: src/routine-editor.js owns the native modal, inline fields and isolated routine draft. src/history.js supplies the active personal or demo data key, existing validator and summary refresh. Save reads current storage, checks that the original routine still matches by ID and value, and writes a single updated dataset with other routines, history and metadata preserved. The Web Locks API serializes cooperating editor saves when available. Corrupt data, write errors and stale drafts are surfaced without replacing the draft. Existing keys and schemas are retained. src/update.js defers Lab reloads while the modal is open.

The dialog uses the shared SVG surface and motion runtime. Browser regressions exercise the five hardware profiles in both viewport environments, with separate Chromium and WebKit runs, plus persistence and focus behavior. Simulated browser coverage and physical acceptance are tracked independently.

Build 160 adds routine management transactions to routine-editor.js; history.js owns overview interactions and focus restoration. Existing data keys, renderer and FP geometry retained.

Build 161 retains the existing routine-editor transaction and modal, changing only field presentation and synchronized rest inputs. Header and set grid share the same elements across modes.


## Build 163 — Digital Paper exercise refinement
Set numbers occupy an adaptive column with the shared 44 CSS px minimum target; value columns share remaining space equally with the shared 4 px gap. Advanced set fields and removal are contextual overlays in edit mode, not in-flow detail rows. Primary grid geometry is retained across modes. Existing rest synchronization, validation, storage and main-branch workout availability are unchanged. Browser and physical acceptance pending. The workout engine branch is not merged.


## Build 164 — Coordinated routine paper motion
Retain the full usable-shell modal, stationary edit geometry, and original routine grid. View close uses the shared chevron-down icon; edit cancellation retains X. Morph actual source-card bounds to modal bounds and back via Extended/Standard motion. Reserve the measured modal height in the source grid slot during expansion; animate displaced cards to their new positions and restore the slot on collapse. Blur the underlying header, scroll region and navigation by 7 CSS px, not the paper. Reduced motion settles immediately. Save/cancel persistence and unavailable workout-start behavior are retained. Browser and physical acceptance pending.


## Build 165 — Emoji-free routine editor names
Reuse the shared title sanitizer in routine and exercise name fields in view and edit modes. Explicit Save persists sanitized names; opening or cancelling does not write storage. Notes and other fields are unchanged. Emoji-only names require a valid replacement. Browser acceptance pending.


## Build 166 — Approved routine card and compact editor
Collapsed header uses borderless 16 CSS px pencil and down-chevron with 44 px targets and 4 px gap, centered on the 18 px name; muscle summary full width, counts combined. Pencil opens directly in edit mode. Expanded header retains a 64×44 px Pencil/Save slot, 64×36 px monochrome Save capsule, 44 px Collapse/Cancel slot and 18 px name. Header and footer remain fixed, exercise body scrolls, 24 px section gap, 44 px set targets with 36 px visible selected-surface paint and 8 px corners. Routine management moves into editable Routine details with existing confirmation and transaction safeguards; unsaved edits must be explicitly discarded before management. Existing workout Start stays disabled until the engine is implemented. Existing hardware geometry and storage schema unchanged. Browser, deployment and physical acceptance pending.


## Build 167 — Compact routine cards and clean Digital Paper
Replace routine-specific CSS with one component section. Overview uses a 92 px action column (two 44 px targets plus 4 px gap), right chevron, 48 px Start below controls, left metadata and no divider. Expanded paper uses measured shell bounds and safe insets, fixed header/footer and scrolling exercise body. Restrict icon sizing to Lucide SVGs so shared surface SVGs retain dimensions. Save uses 64×36 px capsule inside 64×44 px slot. Numeric fields retain 36 px visible paint inside 44 px targets. Add set is a plain text action; Add exercise uses plus. Hide unused edit-only rows in view and move routine details to the end; lower exercise positions may shift in edit mode. Preserve storage, transactions, 320 ms morph and 7 px blur. Start stays disabled pending session engine. Browser, deployment and device acceptance pending.


## Build 168 — Routine alignment and pointer focus
Remove the related-stack attribute from the routine title button; use row flex, start justification and center alignment within the existing 44 px header. Keep keyboard focus indicators; suppress routine card and paper focus paint after pointer input, including restored focus on collapse. Existing geometry, motion, storage and Start availability unchanged. Browser and device verification pending.


## Build 169 — Shared routine header and minimalist exercise editing
Collapsed title bar expands; pencil is expanded-only. View title bar collapses, edit title remains editable. Shared 44 px header, 17 px outer inset, 18 px medium title, 16 px icons, 44 px targets, 4 px gaps; 64×36 Save surface extends left of the 44 px pencil slot, while title origin and right chevron/cancel axis remain fixed. Chevron rotates and pencil fades using extended motion. Exercise cards reserve identical padding and five-column geometry in view/edit; edit outlines use 16 px radius and 1 px stroke, 24 px exercise gap, 36 px gray input surface with 8 px radius. Direct borderless red trash and X use existing adaptive destructive token, share the right 44 px column, mutate only the draft and renumber. Last deletion can be undone; notes remain available under routine details, advanced set fields via set number. Add set space reserved to avoid edit-mode row shifts. Structural edits can change height. Preserve original storage, shell calibration, save/cancel and disabled Start. Browser, CI, deployment and physical acceptance pending.


## Build 170 — Compact labeled Studio Glass and shared routine summary
Replace full-width horizontal navigation with centered 240×58 CSS px capsule, 4 px internal inset, zero inter-button gap, 24 px icons, 11 px labels, 1 px rim and Extended 320 ms selection translation. Retain SVG surface renderer, adaptive glass/opaque fallback, pointer tracking, accessible tab names and existing destinations. Existing rail configurations retain their calibrated right/top/center anchors and use transposed compact 58×240 geometry, constrained by safe viewport height; long rail labels may truncate at available width. Horizontal dock centers within safe left/right bounds and retains existing bottom offsets. Preserve hardware calibration and scroll clearance. Routine muscle summary uses the same Caption 14/20 regular and muted foreground in collapsed, expanded and edit states, including matching unclassified wording; wrapping may differ with width. Browser, CI, deployment and physical acceptance pending.


## Build 171 — Progressive navigation backdrop
Add a shell-owned, noninteractive decorative backdrop below the existing dock and headline, above scrolling content. A 112 CSS px region plus corresponding safe inset fades toward bottom in horizontal layouts and toward right in rail layouts. Three masked backdrop-filter layers use 2/4/8 px blur and adaptive canvas fade; unsupported filter/mask falls back to a canvas gradient. Reduced transparency or increased contrast hides the decorative backdrop. Existing 24 px glass blur, capsule geometry, navigation positions, interaction, scroll clearance, hardware and storage are unchanged. This is a web approximation of the approved screenshot reference; actual composited blur, Safari behavior and device acceptance remain unverified. Browser, CI and deployment verification pending.


## Build 172 — Full-width collapsed routine summary
Collapsed routine card now has three rows: existing title/chevron header, full-width muscle summary, and counts/Start footer. Preserve Caption 14/20, muted foreground, 24 px card radius, 17 px inset, 44 px header controls, existing 8 px stack gap, 12 px column gap, 92×48 px Start button and natural adaptive height. Remove obsolete routine-information wrapper and CSS. Expanded editor, transitions, draft persistence, navigation, hardware calibration and disabled Start remain unchanged. Browser, CI, deployment and physical acceptance pending.


## Build 173 — Expanded Digital Paper exercise controls
Expanded routine title uses shared Page Headline; collapsed title and muscle caption unchanged. Each exercise has inline timer and note controls, no repeated Rest column; timer popover uses 224 px width, 28 px corners, 40 px wheel rows, 0–10 minutes and 00/15/30/45 seconds, Off/Done. Anchored mini menus for weight unit, repetition mode and set type use adaptive width, 20 px corners, 44 px rows and 24 px glass blur with solid fallback. Weight is stored in kg; optional exercise weight_unit and rep_mode preferences are written only on explicit Save; default currently kg (Profile unit setting not implemented). Existing imported values retained unless edited; range fields remain separately editable and prior range metadata preserved when switching to single. New normal sets copy previous kg/reps/range; row insertion/removal animates via shared Standard motion, undo retains draft values. Note disclosure is inline. Preserve existing save/cancel and hardware/navigation. Active workout rest countdown remains unavailable pending session engine. Existing non-quarter-minute rest values display unchanged until picker confirmation. Browser, CI, deployment and device verification pending; wheel, overlay placement, motion interruption and narrow ranges require runtime acceptance.


### Current implementation (Build 177)
The current shell has Progress, Workouts and Profile tabs, with Profile subpages Username, Diagnostics and Theme. The routine editor uses anchored mini menus, inline notes, compact numeric fields, draft-only edits and explicit save. Retired details menus are removed. Appearance is resolved by app.js, persisted separately in form.theme.v1, and CSS owns the shared palette tokens. Earlier architecture descriptions of icon-only navigation and old set menus are historical. Workout Start remains disabled pending the session engine. Hardware and storage schemas unchanged.

Build 181: src/progress.js owns pure read-only summary analytics. history.js retains period and metric aggregation and existing animation lifecycle, and passes active workouts and canonical muscle catalog to the summary module. Epley estimate for 1–12 reps (single rep uses actual weight); warmups excluded from strength and muscle summaries. Records are session-best improvements over prior observed history, not first observations. Unknown muscle IDs are unclassified. No storage or hardware change.

Build 182: history.js renders monochrome data marks from the existing FormProgress summaries, with shared FormMotion.expand for supporting card disclosure. No analytics schema, storage, hardware or navigation changes. Card placement is CSS-owned; surfaces remain shared SVG.

## Build 184 — Apple-inspired Studio default
Light (Studio) is the initial theme for new or unset preferences; explicit saved choices remain intact. Studio uses Apple-inspired blue, purple, orange, indigo and cyan analytics tokens with dark appearance variants. Shared primary actions use contrast-adjusted blue; Obsidian retains neutral primary and analytics tokens and its existing workout accent. Geometry, storage schema and motion are unchanged. Browser, deployment and physical acceptance pending.

## Build 187 — Final Progress refinement
Compact native period selector, inline accessible chart selection, weekly workout and active-day counts, comparable strength estimate, top-five muscle groups, latest historical record and duration chart with session detail. Retain existing calibrated layout, shared surfaces, theme tokens and motion. Native select is used instead of a custom anchored menu; muscle expansion lists groups rather than exercise breakdown. Runtime and deployment acceptance pending.

## Build 190 — Progress measurements
Use shared card inset and spacing, stretch paired grid items to their row height, remove obsolete hero minimum height, and constrain card contents to available width. Narrow content uses the existing 340 CSS px threshold as a container query. Retain shared expansion timing and animate spacing compensation. Hardware/layout profiles unchanged. Expanded cards can increase their paired row height. Browser and physical acceptance pending.

## Build 191 — Compact Workouts
Use compact shared inset, related spacing, full inner-height Start surface with radius derived from card radius minus compact inset, and bottom chevron centered where available without overlapping Start. Preserve 44 px targets, stored titles and Digital Paper motion. Page headlines retain natural capitalization. Existing disabled Start remains disabled; no workout engine changes. Browser and physical acceptance pending.

## Build 192 — Static Workouts reset
Remove routine editor morph, sibling movement, note disclosure, row and menu animations. Preserve immediate modal geometry, reserve/release, focus, save and draft behavior. Scope static CSS to routine grid and paper; shared navigation and Progress motion remain. JavaScript syntax checked; browser, CI and physical acceptance pending.

## Build 193 — Motion 01
Measured routine-to-paper entry uses shared extended/standard motion, staged body opacity and measured Start transform. Collapse, editing, menus and rows remain static. Entry cancels on collapse, edit or geometry change; reduced motion uses immediate state. Start transform is an approximation during changing parent bounds, pending browser acceptance. Existing Start remains disabled. Syntax checked; CI, deployment and physical acceptance pending.

## Build 194 — Motion 02
Paper exit uses a dedicated shared 300ms role, measured released card bounds, early body fade, measured approximate Start return and background filter restoration. Source card hidden until exit completes; focus restored by existing close handler. Geometry interruption cancels exit. Other Workouts interactions remain static. Syntax checked; browser, CI, deployment and physical acceptance pending.

## Build 195 — Compact routine preview
Routine cards use compact inset, upper-right 44px chevron, 4px metadata spacing, 8px section spacing and full-width large Start. Inline read-only set chips show stored kg and reps/ranges; Edit routine opens existing Digital Paper. Existing disabled Start behavior retained. Hardware unchanged. Shared WAAPI motion for preview height and opacity. Browser and physical acceptance pending.

## Build 196 — Explicit routine editing
Expanded inline previews expose a bare pencil in the header with the shared 44px target; collapsed cards hide it. Pencil opens Digital Paper directly in edit mode. Save rebuilds the expanded preview and restores pencil focus; direct-edit cancel closes without saving. Expanded IDs are transient UI state, and scroll position is restored on close. No hardware or storage schema changes. Syntax checked; browser and physical acceptance pending.

## Build 197 — Routine expansion icon repair
Register missing chevron-up in shared icon catalog; previous expansion threw before revealing preview. Verify catalog contains routine icons and scripts parse. No geometry or storage changes. Browser acceptance pending.

Build 198: active-engine.js owns immutable session transitions and single dataset writes; active-ui.js owns the active workout dialog. History supplies the existing dataset key and serializes writes using its lock. Active sessions defer automatic refresh.

Build 202: Training card uses shared typography roles and container-width grid; comparison rows share a single grid. Legacy chart targets remain hidden for existing chart rendering. Analytics, storage and hardware unchanged. Runtime verification pending.

## Build 203 — Training rebuild
Replace the Training card markup, renderer and local styles; remove hidden legacy controls and chart targets. Keep read-only period analytics, selected metric persistence, shared surface and motion, semantic colors, six percentage comparisons and calibrated shell. Visible calendar controls and aligned bars precede the adaptive metric grid; history uses a Lucide disclosure and accessible chart selection. Runtime and physical acceptance pending.

## Build 208 — Compact Training selector
Centered borderless period control, 236 CSS px maximum width (three 76px options with 4px gaps), shared compact visible height and accessible target height, caption labels, gray sliding selection using the shared renderer and FORM Motion. Bare date navigation. Remove Training history disclosure and its renderer/styles from this card only; preserve workout history records and supplemental analytics. Browser acceptance pending.

## Build 209 — Routine performance
Replace existing inline routine chart with reusable FormRoutinePerformance renderer; shared FormProgress routineSeries and axisScale use stable routine IDs, real completed records, and existing metric calculations. Calendar range 1/3/6/12 months, labeled axes, actual time spacing, semantic Studio colors, compact gray selection surface and direct pointer/keyboard scrubbing. Shared extended entrance, standard metric/date transitions and paperExit collapse; reduced motion respected. No title-based attribution, data migration or hardware changes. Browser acceptance pending.

## Build 210 — Unified routine card
Retain 12px compact outer padding plus 1px outline, 44px header targets and 56px Start. Integrate performance without enclosing preview fill or inset; 12px major section spacing, separate value and unit, centered 248px gray selection. Mini exercises use shared SVG mini-card geometry (16px button radius token), 8px inset/gap, 4px internal gap, 24px set rows, shared secondary/caption/micro typography. One three-column grid centers timer group on Reps axis and preserves set types, weights, rep ranges and actual rest seconds. No storage or hardware changes; existing chart and motion retained. Browser acceptance pending.

## Build 211 — ExerciseDB adapter (partial integration)
Non-commercial free V1 API per https://oss.exercisedb.dev/docs; credit ExerciseDB / AscendAPI. No bulk asset copies, no external IDs written to training records. Ten conservative search candidates, NOT verified mappings: runtime accepts only one exact name/equipment match with official HTTPS media URL matching returned ID. Others remain placeholders. Shared lazy thumbnail, in-memory request deduplication, serialized requests, timeout, offline/error fallback, reduced-motion placeholder, visible attribution in expanded routine and active workout. DNS resolution and direct API fetch unavailable in implementation environment; live CORS and actual mapping counts unverified. Browser verification required. No data or hardware changes.

## Build 212 — Exercise media coverage and loading repair (partial)
Account for all 41 seed exercise IDs, with 36 conservative search candidates and 5 ambiguous variants intentionally unresolved. Candidate names are not verified provider mappings. Keep exact name/equipment and official CDN ID validation. Accept documented response envelope variants, attach image before load, avoid double lazy loading, distinguish unmatched, network and media errors. Direct API and CDN curl failed DNS resolution in implementation environment; web fetch also failed. No live external IDs or GIF rendering claimed. Add coverage and a manual CI live probe. Preserve records and geometry.

## Build 213 — ExerciseDB search parameter correction
Job 141433393249 confirmed HTTP 200 with empty data for q searches, and official example GIF decoded at 180x180 in Chromium and WebKit. Change search parameter to search, consistent with AscendAPI search conventions. Retain exact match and CDN validation. Add URL regression and require exact squat/shoulder-press GIF decoding in both engines. Corrected search and actual exercise mappings pending live verification; no external IDs guessed or persisted. No storage or geometry changes.

## Build 214 — Verified static exercise media (partial coverage)
GitHub job 141435771081 retrieved 1500 catalog records and decoded exact matches for dumbbell fly, dumbbell bench press and cable pulldown in Chromium and WebKit. Ship only these three permanent mappings, no runtime search or catalog downloads. Preserve unmatched placeholders and reduced-motion behavior. Development-only probe now logs names and equipment for further review; no bulk media copies. Full quality job 141435771266 failed on ambiguous Workouts role locators across browser configurations; additional regression remediation pending. No storage or geometry changes.

## Build 215 — Expanded local exercise metadata
Provider identities and equipment sourced from catalog job 141437214847. 21 conservative equivalents including three previously browser-verified GIFs; remaining ambiguous or absent variants retain placeholders. New mapped images require live decode verification; browser test now checks all static mappings directly without downloading the catalog. Expose immutable list() records with local and provider identities, names and equipment for the future library. No workout record, storage or geometry changes. Broader browser regression failures remain open.

## Build 216 — Exercise Library
Enable Workouts > Exercise library, using existing shell and Workouts navigation selection. Authorized catalog fetched only when library opens, session-memory cache, progress reporting, cursor integrity, sequential rate-aware requests, search and target-muscle/equipment filtering, 30-row batches, shared lazy media and attribution. No catalog redistribution or workout data mutation. Provider-prefixed identities separate from legacy mappings. Add seated dumbbell shoulder press equivalent from actual provider logs; posture not specified in local title, chosen seated standard variant. Browser and full quality verification pending; scope ambiguous Workouts test locator to nav without weakening assertions. No geometry changes. Exercise selection and details deferred.

## Build 217 — Exercise details
Library rows open a responsive detail screen inside the same calibrated Workouts shell; return preserves search/filter/list scroll and focus. Native 180px source GIF, shared lazy media, actual target and secondary muscles, equipment and instructions from validated provider detail endpoint; session cache, retry and stale-result protection. No synthetic instructions or user-data writes. Replace failed Romanian deadlift media o6LqKKP with catalog-confirmed equivalent wQ2c4XD (decode pending). Build 215 job 141438460288 decoded 20/21 GIFs in each engine; remaining image failed both. Existing broader quality failures not resolved. Add detail tests and mocked browser scenarios for all ten configurations per engine; not yet executed. Remaining 19 legacy mappings not safely resolved; no new guesses. No hardware changes.

## Build 218 — Shared exercise picker
Routine editor and active workout open one nested calibrated modal picker with shared catalog cache, search, equipment/target muscle filters, lazy thumbnails, offline mapped records and explicit custom exercise fallback. Existing provider mappings reuse local IDs; new catalog selections use exercisedb: IDs and active engine carries identity through completion. No migration or change to existing records/hardware. Add identity regression tests; live and browser checks pending. Remaining legacy mapping review and pre-existing regression failures unresolved.

## Build 219 — Picker stabilization
Fix modal close/selection lifecycle: invalidate asynchronous loads synchronously, restore opener before selection callback, preserve the editor's new-field focus, cancel explicitly. Preserve filters on catalog arrival, reset filters on new picker sessions, share progress with concurrent catalog consumers, bound custom titles and contain picker overflow. Add concurrent-loader unit regression and browser picker selection/custom coverage. Build 218 CI log unavailable (404) at inspection; existing failures and remaining 19 mappings unresolved. No data migration or calibration changes. Tests added but execution not yet verified.

## Baseline instrumentation
The independent baseline harness captures screenshots and numeric bounds across both engines and all ten configurations using isolated fixture storage. Its dedicated workflow uploads captures even on test failure. The runtime is untouched until captures are inspected; subsequent source consolidation must preserve the ledger and validated measurements.

## Build 220 — modal geometry ownership
Layout.modalBounds owns pure geometry; Layout.fitModal reads shell tokens and applies the existing CSS custom properties for Routine Paper or inline bounds for Active Workout and picker. Consumers retain their existing fit triggers. No storage changes.

## Build 221 — measurement regression gate
The FORM layout baseline workflow now runs on source and index changes; downloads the pinned Build 219 baseline and compares each captured rectangle within 1 CSS px. Update lifecycle uses a shared modal selector including the exercise picker. Storage and geometry remain unchanged.


## Build 223 — workout history
src/workout-history.js: pure summarize/groupByMonth/deleteWorkout/saveAsRoutine (Node-tested) and FormWorkoutHistory.mount UI. history.js remains the single data owner: it supplies getData and a locked transact(op) that reads, validates and writes the active dataset key, then re-renders routines, Progress and History. app.js maps the History page to the Workouts navigation destination.

## Build 224 — active workout completion
FormActive (pure) owns all session transitions including removal and rest adjustment; FormActiveUI owns rendering, focus restoration, minimize state (transient UI only, session persisted in the dataset), rest chime and the summary dialog, which reuses FormWorkoutHistory.summarize. update.js also defers reloads while #workout-summary is open.

## Build 225 — routine creation
FormRoutineEditor.open(routine, trigger, editing, {create}) reuses the single editor; saveRoutine owns the create transaction. FormExercisePicker.setLocalSource(fn) receives the user's exercise list from history.js (data owner); the picker never reads storage itself.

## Build 226 — backup
src/data-backup.js: pure build/parse/restore/revert (Node-tested) and FormBackup.mount for the Profile Data page. history.js passes getData, the active key, validator and lock, and re-renders all consumers after a restore.

## Build 227 — offline
sw.js is the only network cache owner; the update lifecycle (update.js) registers it and keeps polling version.json directly. Training data stays in localStorage; the worker caches only static application files.

## Build 229 — preferences
FormPrefs (src/preferences.js) is the only reader/writer of preferences apart from app.js username save (which spreads the existing object). Consumers call FormPrefs.unitFor(exercise)/toUnit/fromUnit/w/vol; history.js re-renders on formprefs. src/settings.js renders the Units, Rest timer and About pages via window.formGo.

## Build 230 — Today
src/today.js: pure suggest/latest/relativeDay (Node-tested) and FormToday.mount; history.js renders it with Progress (renderStreak) and supplies start/resume/history/create callbacks.