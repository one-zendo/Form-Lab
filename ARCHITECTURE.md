# FORM Lab architecture
Diagnostic Build 26: index.html shared semantic components; hardware.js raw detection; layout.js explicit orientation profiles; style.css shared styling and anchored controls; app.js interactions; diagnostics.js observational overlay. No storage writes or workout engine. Unknown viewport uses explicit uncalibrated stacked fallback. Native-sized is browser simulation. Tests cover basic interactions and ten profiles; physical calibration and expanded regression coverage pending.
Global posture adjustment is implemented in layout.js for both card arrangements across the five diagnostic layouts; diagnostic simulation is explicitly labeled. No physical hinge boundary is inferred from midpoint.
update.js checks deployed versions independently of layout; app.js supplies reload safety guard.
Four page panels share navigation and timer; app.js switches visible panel before refreshing layout; diagnostic controls are session-global. Diagnostic owns card-pair tests; Home has independent dashboard composition. Other pages use simple stacked test content.
Automatic hinge adjustment requires matching reported segments and sufficient local space; simulation alone permits midpoint. Stacked pair maintains constant target total height.
Timer visibility independent of countdown and destination state.

Diagnostics coalesces frame requests, uses bounded transition settling rather than recursive animation polling, and isolates overlay exceptions from navigation.

Navigation groups four destinations in a shared capsule and includes the independent timer toggle inside the same capsule.

Navigation visibility changes are restricted to direct page panels in #scroll; the shell's data-page is state metadata, never a visibility target.

Explicit timer toggles temporarily enable Home viewport-bottom or other pages’ scroll-padding transitions, plus timer opacity/translation; tab navigation cancels the resize transition before changing destination. Countdown remains independent. Other pages scroll behind a pointer-transparent gradient backdrop layer; Home does not.

Local Lucide SVGs for interface icons; diagnostic and countdown graphics remain custom.

Home alone uses zero horizontal scroll-container design padding, full-width flexible dashboard, 8px card gap and 24px card titles; header internal alignment and other page layouts are unchanged.

Shared sticky headline uses backdrop filtering on the actual header with opaque fallback.

The actual header starts at viewport top and owns calibrated padding. App diagnostic master guides default off; individual categories remain selected.

Build 26 adds history.js, an explicit local JSON import with read-only workout and routine views; local date/streak calculation; shared timer liquid layer using blend inversion and a single animation loop. Hardware unchanged.

Build 27: shared appearance tokens in style.css, Profile radio selection in app.js, independent local appearance key, liquid overlay clipped to matching fill. No hardware/layout changes.

Build 28 extends the private importer with paste input and atomic batch merge.

Appearance resolver in the head script owns effective theme, Safari theme-color and color-scheme for startup, selection and live system changes. Studio follows system appearance; Graphite remains independent. Safari tint follows the effective canvas; app.js invokes the same resolver and persists only the user's theme choice.

Studio Dark uses white foreground for both timer layers through the shared theme tokens.

Build 34 extends the shared appearance resolver and tokens with Obsidian Red. System appearance events affect Studio only.

Build 35 adds a shared timer-glass sibling between scroll content and timer. It inherits theme and safe geometry, with no additional layout calculations or event listeners.

Build 37 adds a navigation glass sibling below the timer and dock, using existing rail and safe-area tokens. Home keeps reserved viewport boundaries. Other pages extend the scroll viewport to the safe edge with equivalent navigation and timer padding. No new event listeners.

Build 38 isolates weather in src/weather.js, independent of training, timer, layout and storage. Weather dialog participates in update guard.

Build 40 uses a shared SVG weather-orbit group and CSS-only figure-eight motion; no extra JS animation loop or weather API changes.

FP headline grid is local to Home. Build 42 removes Home overflow observation and edge glass; Home uses fixed viewport bounds, non-scrollable overflow and flexible card tracks with local container-relative sizing.

Build 48 defines shared semantic surface/row/outline/popup tokens in style.css; existing Profile groups opt into settings semantics in index.html. All existing HTML dialogs share the translucent popup style with opaque fallback. No new state or event handlers.

Build 52 renders semantic greeting/name spans in the existing headline. Profile name form merges only the explicit name field into existing local preferences; no migration or training data changes.

Build 53 uses one CSS corner-shape token under feature detection, with explicit round capsule exceptions and unchanged border-radius fallback. No scripting, hardware, state or layout changes.

Build 54 updates Home card markup and shared adaptive card CSS; history.js only changes presentation of existing derived streak and day data. Existing workout navigation, history calculations and storage unchanged.

Build 55 derives bottom/side navigation reservations from shared CSS component geometry and one timer-to-navigation gap token. No hardware or JS changes.

Build 56 separates three primary destinations from the Profile-owned Diagnostic subpage. Existing history import remains the sole source of Progress metrics; presentation derives rolling buckets and detail views in history.js, with no storage migration. Workouts blank; saved routines/history accessible from Profile. Diagnostic test controls preserved under Diagnostics. No hardware changes.

Build 57 renames the blank destination Training and rotates only its navigation dumbbell presentation; the shared Lucide geometry and data remain unchanged.

Build 58 consolidates FP headline rules and duplicate reduced-motion weather declarations; no changes to weather engine, geometry, state or storage.

Build 59 removes the weather module, markup, styles and update guard dependency. Progress headline retains greeting and date; shared typography refined. No hardware or storage changes.

Build 60 supersedes fixed Home/Progress layout: Home uses the shared scroll viewport and overlay clearances, intrinsic cards, independent existing profile columns and screenshot-derived presentation tokens. Destination state uses Home; history and storage logic stay unchanged, except chart bar width presentation. No hardware changes.

Build 61 introduces demo-data.js, an authorized public snapshot and isolated mode/key resolver. history.js owns mode selection and uses the existing workout engine with mode-specific keys. Existing personal keys unchanged.

Build 62 updates only the calibrated top padding values in layout.js; all consumers use the existing shared --top variable. Unknown fallback and FL1 Native remain unchanged.

Build 63 adds profile.js as a presentation-only subview controller; existing form nodes and storage handlers remain intact. Profile menu values reflect existing name, theme and mode state.

Build 64 extends profile.js with a reusable anchored modal choice presentation over existing radio/select adapters, including update guard and viewport positioning. Existing persistence handlers unchanged.

Build 65 removes navigation timer-toggle ownership and visibility state; countdown and timer bar remain independent of destination selection.

Build 66 removes nav-glass overlay and uses a noninteractive measured selection lens inside the existing navigation dock; app.js updates lens geometry on selection and layout events.

Build 67 refines navigation material in existing CSS selectors; no new interaction or geometry logic.

Build 68 updates the shared settings typography token and reuses it for selection choices; no interaction or geometry logic changes.

Build 69 adds corners.js as a presentation-only progressive enhancement; resize and theme/DOM observers refresh paths without modifying hardware or data.

Build 73: app.js owns independent timer visibility preference and clearance; history.js publishes active session presence without changing timer countdown ownership or storage schema.

Build 74: navigation material consumes shared settings surface and outline tokens; no interaction or geometry changes.

Build 80 shares headline-row/form-headline CSS between shell and dynamically generated detail headers; history retains navigation handlers.

Build 83 replaces routine library inline presentation with shared CSS classes; existing create/edit/start/resume handlers and storage remain unchanged.

Build 84 changes routine-library presentation only: summary text derived from existing exercise entries and compact CSS tokens; no storage or workout-engine changes.

Build 85 extends the existing routine draft editor with scoped presentation classes and anchored dialogs. Existing save transaction retained; editor changes do not affect stored records until Done.

Build 86 centralizes displayed workout-title normalization in history.js without storage migration.

Build 87 consolidates routine card radii into global --card and separates internal spacing from inter-card spacing. No controller changes.

Build 88 derives routine presentation and last-trained labels from existing data; new active and completed sessions retain the originating routine_id. Legacy records are unchanged.

Build 89 refines existing appearance tokens, matching startup Safari tint and routine Start presentation. No new state, layout ownership or controllers.

Build 90 changes Home chart presentation in history.js and card paint in style.css only.

Build 91 changes FP Safari shared headline calibration and shell diagnostic stacking only; date presentation already matches approval. No storage or hardware changes.

Build 92 extends shared folded Safari headline calibration to FL1/FL2; FL2 uses mirrored top reference. No hardware or storage changes.

Build 93 adds shared build metadata styling to primary and detail headers; detail label reads existing form-build meta. No storage changes.

Build 94 adds shared metric, supporting and trend typography tokens and adopts shared section/body tokens in Home. No layout or state controller changes.

Build 95 unifies Home surfaces and uses the same continuous fallback path for border and clipping. CSS-only streak presentation changes; history controller untouched.

Build 96 separates fallback Home outline paint from rounded background clipping; shared corner measurement uses fractional bounds. Streak date ring is CSS-only.

Build 97 separates Home card material entirely into one SVG fill/stroke paint layer, preserving host layout and controls. No history or storage changes.

Build 98 removes Home-specific SVG painting from corners.js and makes Home dashboard surfaces CSS-only. Existing non-Home progressive enhancement remains isolated. No state or storage changes.

Build 99 introduces one opt-in inline SVG card surface in corners.js for Home. ResizeObserver updates measured path/viewBox only on dimension/token changes; inherited CSS colors update directly. Legacy renderer excludes Home. No state or storage changes.

Build 100 parameterizes the existing shared cubic generator; Home consumes two scoped geometry tokens rather than separate paths or orientation overrides. Other pages retain existing geometry.

Build 101 promotes card geometry and outline to global semantic tokens and makes the existing renderer opt-in via data-form-card. Home is the currently migrated implementation; other pages retain legacy rendering until reviewed.

Build 102 extends opt-in surface rendering to shared navigation and timer. Navigation uses calibrated cubic; timer true capsule. Existing selection lens, timer animation and state controllers remain independent. CSS-only clipping of timer liquid and shape-matched navigation blur are effects, not duplicate surface paint.

Build 103 consolidates streak presentation colors in one CSS token. No controller changes.

Build 104 centralizes scroll content inset ownership and shared header horizontal alignment; signature offset is derived from stroke and glyph width. No data or hardware changes.

Build 105 introduces a shared card content-inset token and binds Home headline text and build metadata to it; other headers retain their existing alignment.

Build 106 unifies opt-in surface class, removes unused CSS tokens and fixes generic article specificity. DESIGN.md is active authority; DESIGN-HISTORY.md is historical only. Existing layout profiles and state controllers unchanged.

Build 107 stabilizes Build 106's editor modal lifecycle: explicit cancel handling, synchronous idempotent teardown and trigger focus restoration. No CSS, layout, hardware or persistence changes.
