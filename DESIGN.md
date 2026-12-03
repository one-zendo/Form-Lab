# FORM — Design Standard

## Rebuild contract — FORM Reborn (Build 220 preparation)

This section governs the engineering rebuild; it does not approve a visual redesign or new measurements. Preserve the latest approved design for each component, including independently calibrated Native and Safari layouts. Later explicitly approved component changes supersede earlier descriptions of the same property only; unaffected requirements remain in force. Historical build notes below are retained as evidence during reconciliation, not a license to combine mutually exclusive implementations. A runtime discrepancy is a defect to investigate, not automatic approval to change a measurement.

### Protected acceptance baseline
- Preserve canonical Duo SVG assets, physical dimensions, camera boundaries, orientation detection, layout profiles, viewport exclusions, measured safe regions, and unknown/unverified calibration status. Do not infer Native from Safari.
- Preserve shared continuous surface geometry (24px card and 16px button nominal radii, existing curve parameters and outline rules), 17px standard and 13px compact card insets, 44px minimum interaction targets, 36/48/56px visible button sizes, 54px input height, existing typography roles including 19px body, and 4/8/12/16/24/32px spacing roles. Values remain CSS logical pixels, not newly measured native points.
- Preserve current headline/date and navigation alignment, Studio Glass, appearance themes, existing motion roles and reduced-motion behavior. Keep all latest approved page-specific dimensions and arrangements, including the compact Training selector (Build 208), trackless comparison bars (Build 206), unified routine card (Build 210), compact routine preview and explicit pencil entry, Digital Paper editor, Active Workout, Exercise Library detail and shared picker.
- Preserve existing workout data, local/provider exercise identities, custom exercises, history, recovery, preferences and website URL. Retain verified media mappings; unresolved mappings remain explicit placeholders until provider evidence supports them.
- Simplify implementation, not requirements: one owner per token, geometry, state transition, event lifecycle, chart calculation and persistence operation; reuse working modules; remove superseded code only after checking all consumers. No compensating layout overrides or duplicated orientation screens.

### Acceptance before replacing the runtime
Capture baseline screenshots and numerical bounds for headline, navigation, content, representative cards, editor and active-workout surfaces in all ten Duo configurations in Chromium and WebKit. Record approved values separately from observed defects. Compare candidate against approved requirements and baseline with documented tolerances; do not invent missing calibration. Exercise real storage-compatible fixtures for routine edit, workout completion/recovery, picker cancellation/selection, history and analytics. Retain relevant existing assertions; replace obsolete assumptions with equally meaningful current behavior checks. Report unexecuted checks and physical device acceptance separately. Commit atomically to main only after candidate verification; verify deployment separately.


## Current layout ledger — Build 220 baseline

Source extraction at 5c5038b0ac146e6a2c177d9283c705f29e643d2a; these are existing runtime configuration values, not measured browser rectangles. The hardware reference table below remains authoritative for physical dimensions.

| Profile | Native margin / top / rail | Safari margin / top / rail |
| --- | --- | --- |
| FP | 16 / 8 / yes | 16 / 5 / no |
| FL1 | 8 / 76 / yes | 8 / 26 / yes |
| FL2 | 8 / 8 / yes | 8 / 5 / yes |
| UP | 8 / 8 / no | 8 / 5 / no |
| UL | 8 / 8 / no | 8 / 5 / no |

Layout values above are CSS logical pixels. All profiles have a configured 12px gap; unknown fallback is margin 8px, top 16px, no rail. Do not confuse configured gap with every local card gap. The shell uses measured viewport dimensions; safe-area variables remain browser environment values. Routine Paper uses margin plus safe-area edges; Active Workout and picker additionally reserve max(top,safeT). This distinction is intentional for baseline preservation, not new approval of unverified native safe areas.

Current precedence: Build 191 natural headline casing supersedes Build 150 uppercase; Build 170 labeled navigation supersedes icon-only presentation while keeping accessible labels; Build 196 inline preview pencil entry supersedes prior paper entry; Build 198 enabled workout Start supersedes disabled placeholder; Build 208 removes Training history disclosure but retains history data; Build 206 comparison bars are 18px, superseding 8/10px earlier bars; Build 210 unified routine card and Build 209 routine chart govern their own layouts; Builds 216–219 govern live catalog, detail and picker rather than the earlier static-only experiment. These reconciliations do not delete unrelated earlier requirements.

Measurement capture is implemented in tests/reborn-baseline.browser.cjs and the dedicated FORM baseline workflow. Actual screenshots and rectangles remain pending until workflow completion. No runtime replacement is authorized by the mere existence of the capture harness.

## 00 · Duo hardware and orientation standard

The following reference dimensions are in points (width × height), distinct from component CSS logical pixels. Native denotes the full-display reference, not a verified native implementation.

| Profile | Orientation | Full display (pt) | Safari drawable (pt) | Safari exclusion |
| --- | --- | --- | --- | --- |
| FP | Folded portrait; hinge left, curved edge right | 466 × 678 | 382 × 678 | Right 84 pt |
| FL1 | Folded landscape; hinge bottom, curved edge top | 678 × 466 | 594 × 466 | Left 84 pt |
| FL2 | Folded landscape; hinge top, curved edge bottom | 678 × 466 | 594 × 466 | Right 84 pt |
| UP | Unfolded portrait; vertical fold | 669 × 951 | 669 × 869 | Top 82 pt |
| UL | Unfolded landscape; horizontal fold | 951 × 669 | 867 × 669 | Right 84 pt |

These are reference calibration targets, not independently measured guarantees. Use canonical SVGs in design/duo. Silver-gray chassis, no black bezel, circular camera. FP hinge left/curve right; FL1 hinge bottom/curve top; FL2 hinge top/curve bottom; UP vertical fold; UL horizontal fold. Folded hinge corner radius 8 pt, outer 59 pt; unfolded 28 pt provisional. Folded camera centers FP (418,48), FL1 (48,48), FL2 (630,418), radius 18.5 pt; unfolded camera unknown. Native safe areas unverified. Never invent geometry.

Canonical hardware assets: `design/duo/FP.svg`, `FL1.svg`, `FL2.svg`, `UP.svg`, `UL.svg` (all in the same directory). Preserve aspect ratios and a consistent physical scale across orientations. Hardware, drawable viewport, application layout and diagnostic overlays are independent; never distort hardware to fit interface content. Keep all UI within the applicable drawable viewport and calibrated safe regions.

Runtime reference: `src/hardware.js` contains full/Safari dimensions and offsets, and distinguishes FL1 at 90° from FL2 at 270° using reported screen orientation; matching tolerance is ±2 CSS px per dimension. These are browser detection conventions, not additional physical measurements. Unknown profiles must remain unknown rather than inventing calibration. Build 125 reverts Build 124's scaled viewport detection fallback and expanded diagnostics to Build 123 behavior; request a fixed 100% page scale during review using a single viewport meta declaration (width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover). No gesture interception or CSS zoom; Safari may override viewport zoom restrictions for accessibility or browser-level settings. Preserve text scaling and reassess the zoom restriction for production accessibility. Retest actual UP/UL layout and visual scale before adjusting any reference dimension. This is a diagnostic experiment, not proof of the cause of the earlier scale discrepancy. `src/layout.js` retains independent orientation/environment placement profiles; do not infer Native calibration from Safari. The existing five hardware assets and ten layout configurations are unchanged.

### App shell and viewport ownership

The accepted Lab architecture uses a single viewport-constrained shell containing a persistent shared headline, one independently scrollable content region, a persistent sibling navigation component and independent diagnostic overlays. `src/layout.js` consumes finite positive measured layout viewport dimensions from the hardware reader; `#shell` is relatively positioned with those dimensions and clipped overflow, with CSS viewport fallback only when measurements are unavailable. Do not restore the Build 126 fixed/inset shell or position navigation inside scrolling content. Document/body scrolling is suppressed; `#scroll` retains normal scrolling with contained overscroll and navigation clearance. Preserve existing hardware references and independent Native/Safari calibration; measured layout dimensions are not replacements for physical reference dimensions. Diagnostics report the actual shell bounds alongside layout and visual viewport readings.

Hide app content scroll indicators in every page and orientation using scrollbar-width and the WebKit scrollbar rule; do not disable scrolling. Suppress accidental selection and long-press text callouts on the app surface, preserving selection and callouts for editable inputs, textareas and editable content. Suppress Safari's native tap highlight within the shell; use deliberate component feedback instead. Preserve keyboard focus and text editing. These are Lab interaction rules, subject to production accessibility review.

## 01 · Global component system

**Permanent rule:** Define once, inherit everywhere, configure when necessary, never duplicate. Every instance of a component family inherits the same geometry, renderer, size conventions and semantic appearance rules across pages, orientations, environments and themes. No local geometry or semantic-style overrides. Future changes require explicit approval at the global owner and propagate to all consumers. Verify inheritance across pages.

Component dimensions in this section are CSS logical pixels, not verified native points.

### Geometry

| Token | Value |
| --- | --- |
| Cubic Bézier control ratio | 0.38 |
| Curve extent multiplier | 1.25 |
| Outline width | 1 px |
| Card nominal radius | 24 px |
| Button nominal radius | 16 px |

**Rendering ownership:** One responsive SVG surface renderer owns shape, fill and outline for cards, buttons, inputs and settings surfaces. CSS owns shared design and theme tokens, typography and layout (dimensions, padding, spacing and placement). SVG consumes those tokens and actual measured dimensions, recalculating on resize rather than stretching a fixed path. Implementation ownership: the root CSS token declarations are the sole runtime source of approved radius, curve ratio, curve multiplier, outline width, size and card padding values; content inset is derived there. Renderer parameters are supplied explicitly from CSS, not duplicated as JavaScript defaults. No competing CSS border-radius, background, border, shadow or alternate corner renderer may paint the same surface. A necessary startup fallback must be mutually exclusive with SVG paint.

**Continuous shape:** Use a single four-corner cubic construction. For nominal radius R, dimensions W and H, and global outline-width token S, inset i = S/2; effective corner extent r = min((R - i) × extent multiplier, (W - 2i)/2, (H - 2i)/2); control distance k = control ratio × r. Use the same nominal geometry reference inset for outlined and outline-free semantic states; suppress visible stroke through appearance, not a different path. The dimension clamp is the only automatic adjustment of corner extent.

| Component family | Geometry |
| --- | --- |
| Content cards (standard, metric, compact, routine, expandable exercise, insight), grouped settings and settings action surfaces | Card radius |
| Text inputs | Card radius |
| Continuous buttons (all sizes and semantic variants) | Button radius |
| Circles and capsules | True circular arcs; radius equals half the shorter drawable dimension |

Circles and capsules use the same renderer and geometry reference inset. Renderer implementation reads geometry tokens from the document root, measures fractional rendered bounds, maps explicit surface families to the shared formula, and observes new, resized and revealed surfaces. Semantic state is not a geometry input. Circle hosts must be square; unknown or invalid geometry is not rendered. Visible compact button and capsule paths use the compact token independently of the larger interactive host: subtract max(0, minimum target minus compact height) from the measured host height. At the nominal host size this yields 36 px; when content needs additional height, the surface grows with it. CSS and SVG use the same derived difference. All other paths use measured host bounds. No separate compact radius or legacy card radii.

### Sizes

| Token | Value |
| --- | --- |
| Compact visible height | 36 px |
| Standard visible height | 48 px |
| Large visible height | 56 px |
| Input visible height | 54 px |
| Minimum interactive target | 44 × 44 px |

Continuous buttons use the selected shared size; capsules default to standard and may use other approved sizes. Circular controls inherit standard for both dimensions. Settings rows inherit large as their minimum height; text inputs inherit input height. Maintain the minimum interactive target independently of visible paint, including compact buttons, and allow accessible content to fit without clipping.

Implementation: standard is the default for standalone buttons and capsules; data-size selects compact or large explicitly. Compact paint is centered within a host at least as large as the minimum target and expands with content without clipping; circles remain standard squares. Progress selectors inherit standard height rather than a page-local override. Settings rows and inputs retain their shared minimums; the editable input itself and diagnostic checkbox targets inherit the minimum in both axes. Card dimensions, component widths (except circles), arrangement, placement and inter-card spacing belong to the local screen/orientation layout, not the global renderer.

### Spacing

Shared CSS root scale; one numerical owner per approved spacing role. Component aliases reference these values rather than restating them.

| Role | Value |
| --- | --- |
| Related text / closely related elements | 4 px |
| Associated elements / metric-to-unit | 8 px |
| Independent content / icon-to-label | 12 px |
| Standard component padding | 16 px |
| Distinct internal sections | 24 px |
| Independent settings groups | 32 px |

| Component | Rule |
| --- | --- |
| Standard content card | 16 px padding + outline = 17 px inset |
| Compact content card | 12 px padding + outline = 13 px inset; explicitly selected with data-padding=compact, never inferred from orientation |
| Continuous button / capsule | 16 px horizontal padding; center label vertically using nominal minimum height and actual line box, allow growth; no fixed vertical padding |
| Text input | 16 px padding + outline = 17 px horizontal inset; centered, no second native input padding |
| Settings group | Shared 17 px horizontal inset; rows own their height, no duplicate vertical card padding |
| Settings row | 56 px minimum, vertically centered, 12 px icon-to-label, 4 px related text gap, zero gap between rows |
| Settings divider | Label leading axis to trailing content inset; decorative, does not add row spacing |
| Metric and unit | 8 px gap, baseline alignment |

Use data-content-stack, data-related-stack and data-section-stack to select the shared vertical gap roles. Card spacing, form content, settings and metric alignment use these tokens. Diagnostic icon dimensions remain the existing provisional 22 px; divider offset derives from actual icon box plus shared gap. Do not approve new icon dimensions here. Navigation container placement remains layout-owned; Studio Glass navigation uses the shared 8 px associated token for padding and gap, with zero horizontal padding on its icon-only buttons to permit the compact rail. Ordinary standalone buttons retain shared button padding. Screen margins, inter-card gaps, viewport exclusions and arrangement remain local. Compact padding, related text stacks and internal section stacks are available for future components without forcing new sections into current pages. Spacing choices are FORM standards informed by screenshot references, not confirmed proprietary ChatGPT layout tokens.

### Semantic button variants

Purpose determines appearance and behavior independently of geometry and size. All variants use the same global button component and inherit the geometry and size rules above.

| Variant | Purpose | Surface | Text |
| --- | --- | --- | --- |
| Primary | Main action | Studio primary-fill token; no visible outline | Contrasting primary-text token |
| Secondary | Alternative action | Studio surface fill; shared outline | Studio foreground |
| Selection | Mutually exclusive options | Selected: Studio selection fill; unselected: transparent; neither has a visible outline | Selected: foreground; unselected: muted |
| Destructive | Removal action | Subtle red tint; no visible outline | Red, with sufficient contrast |

Selection groups expose selection accessibly (e.g. aria-pressed), retain one selected option and update only their own selection. Progress metric and period selectors use this variant. Implementation: explicit data-variant attributes select the shared CSS appearance rules; selection also supports aria-current for navigation. Save name uses Primary; Profile back actions use Secondary; Progress, Workouts and Profile navigation use Selection semantics with one shared moving selection surface; individual button fills are transparent once that surface is ready. Destructive is available globally but has no active removal action in the current page scope. Settings rows retain their grouped surface instead of nested button paint. Appearance tokens affect only the direct SVG path and foreground, never geometry or dimensions. Preserve keyboard accessibility and the shared interactive target. Resolve fill, stroke and foreground through the Studio appearance tokens below.

### Global icon system (Build 137)

Use official Lucide 0.468.0, pinned locally. `src/icons.js` is the single registry for named interface icons; consumers reference names with data-lucide or FormIcons.create. Never redraw or approximate an official path. CSS owns rendered sizes: navigation 24 px, card headings 16 px, diagnostics 22 px (retained provisional values); official 24-unit viewBox, 2-unit stroke, rounded caps and joins, currentColor. Preserve accessible names on controls and hide decorative SVGs from assistive technology. No CDN or runtime library download. Preserve upstream ISC and Feather MIT licenses under licenses/. The FORM headline signature, diagnostic boundary swatches, chart geometry, surface renderer and radial loading indicator are bespoke functional graphics, not Lucide icons. Lab SVG favicon uses official Flask Conical; existing raster Home Screen icons are retained until regenerated from that geometry and verified.

### Global typography

Approved FORM typography, inspired by the supplied ChatGPT screenshots; not verified proprietary font tokens. Reference sizes and line heights below are CSS logical pixels at the default 16 px browser root. Use the Apple system font stack (-apple-system, BlinkMacSystemFont, system-ui, sans-serif), default letter spacing except the signature page headline, relative rem font sizes and unitless line-height ratios. Respect user text scaling and allow content to grow; do not alter approved surface geometry or semantic paint. Numeric metrics, weights, repetitions and timers use tabular numerals (opt in with data-numerals=tabular). Each role is defined once at the CSS root; consumers inherit or select the role using data-type. No page-local font sizes or line heights.

| Role | Size | Weight | Line height |
| --- | ---: | ---: | ---: |
| display metric | 36 | 600 | 44 |
| display headline | 30 | 600 | 36 |
| large title | 24 | 600 | 30 |
| page headline | 26 | 600 | 32 |
| card title | 18 | 500 | 24 |
| body | 19 | 400 | 27 |
| button | 19 | 500 | 24 |
| secondary | 16 | 400 | 22 |
| caption | 14 | 400 | 20 |
| micro | 11 | 400 | 16 |

Body/settings and text inputs use Body; standalone buttons use Button; page heading uses Page headline; card and diagnostic section titles use Card title; metric values use Display metric; units and username value use Secondary; date, feedback and weekday labels use Caption; build marker, diagnostic report and chart labels use Micro. Navigation is icon-only; accessible names are independent of typography. Existing emphasis on current day in the training calendar uses semibold (600); headline date is regular. Large title and display headline are available for future components. Text can change measured content heights without changing nominal component sizes. Native font and accessibility behavior still require device acceptance.

### Global interaction states

| State token | Approved value |
| --- | --- |
| Pressed | 12% semantic foreground overlay on actionable region |
| Focus | 2 px ring, 2 px clear separation, Studio Light #007AFF / Dark #0A84FF |
| Disabled | 40% opacity, no activation |
| Loading | 20 × 20 px 12-segment radial indicator, semantic foreground, shared 12 px label gap |

Normal and selected semantic appearance remains underneath. Navigation and Studio Flow selection tracks are explicitly approved exceptions: its own moving selection feedback replaces the ordinary 12% press overlay, which must remain suppressed on navigation and Studio Flow selector buttons to prevent a duplicate dark-gray flash. Other controls retain their existing press behavior. Press is immediate, no scale or layout shift; release restores normal state. Only actions receive press feedback; grouped rows highlight only their own region. Disabled and busy suppress press; busy retains full opacity and existing eligible focus. Focus is independent: keyboard-visible focus for actions, active text entry focus on input wrapper, no persistent ordinary-touch button ring. Surface focus follows the existing renderer path using an independent masked outer stroke; ordinary non-surface native controls retain outline fallback. No geometry, typography or spacing changes; motion follows the shared roles below. Focus clipping and device/browser behavior require acceptance.

Contrast exception: Studio Light destructive text on tinted canvas/surface fails 4.5:1 with the approved 12% foreground overlay (approximately 3.68/3.97); keep its normal appearance during press (0% overlay) pending separate approval of a visible contrast-safe destructive press appearance. Dark destructive retains 12%. All other tested pressed semantic foreground/background pairs exceed 4.5:1; focus colors exceed 3:1 against canvas, surface and selected backgrounds. Disabled controls are inactive, not subject to normal text contrast minimum; explanations remain legible outside disabled region. Read-only is not disabled.

Use native disabled where applicable; intentionally focusable unavailable actions use aria-disabled and activation guard. Loading uses the shared FormInteraction.begin/end API for real asynchronous button operations only: contextual label, radial spinner following the shared motion role (static with reduced motion), aria-busy and aria-disabled, live status, no duplicate activation or implicit form submission, original content retained for layout and restored on outcome. Icon-only controls opt in. Do not fake latency for synchronous username save or navigation; existing reset scope has no asynchronous submit action. Loading label fit, focus, keyboard, touch, cancellation and browser accessibility require later acceptance; no success is announced without actual caller outcome.

### Global motion

| Timing role | Duration |
| --- | --- |
| Instant | 0 ms |
| Quick | 120 ms |
| Standard | 240 ms |
| Extended | 320 ms |

| Easing role | Curve |
| --- | --- |
| Standard | cubic-bezier(.2, 0, 0, 1) |
| Entry | cubic-bezier(0, 0, .2, 1) |
| Linear | linear |

Initial press and essential state feedback are immediate; release and small appearance crossfades use Quick/Standard easing. Independent selection buttons crossfade fill over Quick; dedicated continuous selection tracks use Standard/Standard easing movement. Selection and associated data update immediately. Inline expansion and collapse use natural grid height over Standard with Quick content fade; surface renderer recalculates actual bounds and text is never scaled. Content reveal uses Standard/Entry, fade and 8 px upward travel, only on intentional entry, not routine data refreshes. Extended duration is reserved for larger presentations; Studio Glass navigation choreography is approved as specified under Global navigation. No default overshoot.

Loading: 1000 ms per clockwise full rotation, Linear, only while a real operation is pending. No start delay or artificial minimum duration; restore immediately on completion, failure or cancellation. System reduced-motion preference makes nonessential transitions immediate and loading static, including when preference changes during movement. Preserve accessible status and functional state independent of animation.

Interruptions: latest valid input wins; CSS transitions reverse from current rendered value, programmatic transitions capture current rendered appearance before cancelling obsolete movement. Collapsed content is inert and focus returns to its controller if necessary. Cancel obsolete motion on hardware profile/environment changes, settle to current logical layout; hardware itself never animates. Use CSS root-owned roles and derived reduced-motion duration aliases; no local numeric durations or transition-all. Reusable FormMotion.expand/reveal/selection helpers are opt-in; existing reset Progress selectors and press release use shared CSS, loading lifecycle consumes shared spinner animation. Future expansion/track/reveal components may use the helpers without introducing new page features. Dedicated track placement is a layout responsibility: equal-size highlight movement interpolates translation only; when target dimensions differ, settle to correct bounds rather than stretch geometry. The approved Studio Glass navigation variant alone permits temporary 5% scaling of its moving selection during direct manipulation; the container, icons and ordinary selection tracks are not scaled. Physical navigation calibration remains subject to verification. Browser and physical performance, clipping and accessibility acceptance remain pending.

### Shared page headline

One shared header serves Progress, Workouts, Profile, Username, Diagnostics and future pages. Signature uses the retained 24 × 32 px SVG box, 3 px rounded vertical stroke with 20 px centerline length, and 44 px minimum row height (36 px in FP Safari). Align visible signature leading edge to the outer card leading axis by offsetting the glyph by half the difference between stroke and box widths. Align the title to the shared standard card inset (17 px); Progress date ends at the outer trailing card axis. Headline uses Page headline; build marker uses Micro and Studio muted, directly following the title at the shared associated spacing (8 px), baseline aligned. Remove the separate build row. Allow title wrapping and build marker to move to the next line when needed, never reduce typography or overlap the trailing date. Date remains Progress-only. Build 143 replaces the stacked weekday and date with a single semantic time element formatted as abbreviated weekday, month and day (e.g. Sat, Nov 28) using regular 14/20 Caption and Studio muted. Align its first text baseline to the title and inline build metadata (Build 144 supersedes optical center), retain trailing card alignment, and use 8 px associated separation. Reserve the date's natural unwrapped width; diagnostic build metadata wraps before the primary title at supported viewport widths. At extreme text sizes title may wrap naturally; never overlap or shrink text. Build 138: the shared headline is a direct shell child outside #scroll. The shell uses two grid rows (natural headline height and remaining scrollable space); headline owns calibrated top and side margins, including safe insets and rail reservation. Retain the shared 12 px header-to-content gap and allow wrapping to increase headline height naturally. Only the content region scrolls; neither headline nor navigation may move on scroll. Build 139 overlays scrolling content beneath the fixed header after measuring its natural height including calibrated margins; the identical measured top reserve keeps the first card at its prior initial position. The normal two-row shell is the fallback before initialization.  Use the existing independent orientation/environment top calibration and safe areas; retain effective screen margins, rail reservations and existing 12 px header-to-content gap. The primary first line is anchored independently of secondary lines: default axis 22 px below calibrated row top, title first line centered on this axis, signature center and Progress date region aligned to it. Use start-aligned grid items, not whole-header centering. Inline build is atomic and may wrap at a collapsible whitespace break opportunity without shifting the first line; long titles may wrap naturally. The inline 8 px gap uses collapsible whitespace with shared associated spacing, not a build-marker margin. When wrapping, the gap is discarded and the build marker begins on the same inner leading axis as the title. The decorative whitespace has zero glyph size and is not a text role. FP Safari Build 121 physical screenshot confirms primary signature and title alignment; wrapped indentation was the remaining headline defect. Build 122 FP Safari screenshot confirms wrapped build leading alignment visually. During diagnostic/review builds, the single shared secondary metadata label includes detected orientation and environment: Build {n} · {profile} {environment}, or Build {n} · Unknown when detection is unrecognized. All pages use the same label, refreshed from the existing hardware detector on layout refresh and navigation; no separate detector or guessed profile. Keep Micro, Studio muted, baseline and atomic wrapping rules unchanged. This temporary diagnostic metadata is removed for production; no production release mechanism is added here. The longer label requires browser/device acceptance. Preserve existing top offsets: FP Native/Safari 8/5, FL1 76/26, FL2 8/5, UP and UL 8/5 CSS px (Build 147); respect safe-area constraints. At default text scale FP Safari axis is 23 px and FL1 Safari axis is 48 px, before extra safe-area constraints. Native/other positions remain reference values, not newly verified. Layout.js owns effective side margin (FP 16 px, all other profiles 8 px in both environments), replacing unused left references; CSS consumes --margin and retains unknown fallback. No change to effective margins. No hardware, navigation or card geometry change. Build 140 reduces the shared Page headline type role to 20/26. Browser text wrapping and physical clearance require acceptance.

### Global navigation

Build 130 approved Studio Glass navigation (renamed in Build 136): Progress, Workouts, Profile, icon-only accessible buttons and exactly one aria-current page. Workouts contains only the shared headline. Profile remains selected for its subpages. One shared capsule container and capsule moving selection surface (Build 144 supersedes R24/R16 navigation only), using the global SVG renderer. Navigation 52 px controls, 44 px minimum targets, 8 px associated padding and gap, existing provisional 24 px icons. Horizontal bar aligns to content margins; 68 px right rail reserves its width plus 8 px clearance. Preserve the ten existing orientation/environment placement profiles and bottom/right offsets except explicitly approved Build 141 portrait bottom clearance. Build 131 centers FL1 and FL2 Safari right rails vertically within the safe viewport; Native rail top offsets remain unchanged. Horizontal in FP Safari, UP and UL; vertical in FP Native and FL1/FL2 in both environments. Selection tracks the pointer along the navigation axis, commits nearest destination on release, cancels on interruption or orientation changes. At rest use the refined translucent gradient when glass is supported, otherwise Studio selection fill; interaction permits temporary 5% lift and translucent SVG paint with subtle shadow, exclusive to navigation. Settle using global Standard motion, reduced motion disables scale and transitions. Native Liquid Glass is not available on the web; this is a web approximation. Build 132 gives shell navigation positioning precedence over the generic relative surface rule, without changing shared geometry. Physical calibration and browser acceptance pending.

| Profile | Native navigation | Safari navigation |
| --- | --- | --- |
| FP | Right rail, top anchored | Expanded bottom |
| FL1 | Right rail, top anchored | Right rail, vertically centered |
| FL2 | Right rail, top anchored | Right rail, vertically centered |
| UP | Expanded bottom | Expanded bottom |
| UL | Expanded bottom | Expanded bottom |

Horizontal navigation edges follow the same effective side margins as content: FP 16 px; other profiles 8 px, plus corresponding safe insets. Build 141 portrait navigation: FP Safari and UP Native/Safari horizontal navigation meet the system-reported usable-area bottom boundary (bottom: var(--safeB), zero additional gap). UL and unknown fallback retain safe bottom + 12 px. FP Native and FL1/FL2 rails retain their existing positions. Do not override system safe insets or hardware exclusions. Keep existing scroll content clearance so the last card remains accessible; geometry, glass and motion unchanged. Physical gesture clearance and shadow clipping require device verification. Right rail clearance is safe right + 8 px, width 68 px, with a 76 px content reservation. Native rail top is safe top + 76 px. Safari FL1/FL2 center within the safe vertical interval. Keep the container anchored to the shell using a selector that takes precedence over generic surface positioning; it must not drift, disappear or clip during scrolling, rotation or unfolding. The moving indicator must not alter the container anchor. Preserve the single shared selection surface and native tap/duplicate press suppression from Build 134; do not reintroduce dark tap flashes. User reported smooth operation after Build 134; this is qualitative acceptance, not measured validation of every profile.

## 02 · Appearance

Studio is the only theme; it follows system light/dark appearance. Retain the existing Studio palette as implementation reference.

| Semantic token | Studio Light | Studio Dark |
| --- | --- | --- |
| Outline | #E5E5E5 | #363638 |
| Destructive foreground | #D70015 | #FF6961 |
| Destructive tint reference | #FF3B30 at approximately 7% opacity | Same shared tint |

Primary, secondary and selection appearances reference the existing Studio foreground, surface, outline, selection and muted colors rather than separate page palettes. Verify destructive contrast before runtime acceptance.

## 03 · Pages

Build 136 renames the existing analytics destination to Progress, replacing the house icon with the 24 px chart-no-axes-combined icon. Keep three destinations, unchanged geometry, alignment and motion; use the Progress title instead of the greeting, retaining the date region. Progress retains Build 107 training performance and consistency card compositions and labels: FP/UP stacked; FL1/FL2/UL side by side. Profile contains only Username (edits existing local name preference) and Diagnostics (visual guides and measurements). Workouts is intentionally empty except for the shared headline and persistent navigation. No other destinations, timer, training editor or settings in this reset. Progress metrics read existing history without mutation. Preserve existing user storage and canonical Duo hardware assets.

Baseline: bcf08ad02ebc12e466a7dfc466ab005844bb87d1.

### Studio Flow — Training performance (Build 135)

Preserve the existing card order, global R24 surface, R16 selection geometry, standard control heights, 17 px content inset, existing typography and 12 px content stack. The two equal-width selector tracks use the associated 8 px gap and a single shared SVG highlight each; Standard motion translates the highlight without scale or glass lift. Suppress duplicate press paint on these selectors while retaining keyboard focus. Metric value and unit remain baseline aligned. The chart uses the existing progress blue, a restrained gradient, quiet grid, real bucket labels and end marker; chart region is 142 CSS px high. Do not fabricate training data or alter existing source resolution, aggregation, time units or comparison logic. Retain no-history and no-prior-period states. Extended motion animates chart points when bucket counts match and crossfades when they differ; same-unit numeric values interpolate, while different-unit values and units crossfade using Quick motion to avoid presenting mismatched quantities. Interruptions settle or start from the currently displayed state; no animation on routine identical refresh, reduced motion settles immediately. Preserve navigation, consistency card and all orientation profiles. Accessible text can wrap naturally; avoid animation-driven card resizing. Physical and browser acceptance pending.

## 04 · Lab identity and review updates

Safari Home Screen default name is Lab in both the web manifest and Apple title metadata; internal app branding remains FORM. The Lab icon is a white Lucide-style Flask Conical on pure black. Provide explicit 180 × 180 PNG Apple Touch Icon and 192 × 192 and 512 × 512 PNG manifest icons; keep the SVG favicon. Existing shortcuts may require removal and reinstallation to refresh cached artwork.

The review app checks the deployed version.json every 2000 ms while visible, with cache bypass, and reloads only for a valid newer build in the form-diagnostic series. Pause while hidden, editing the username or viewing or editing an open routine; check on return to foreground. Do not reload on the same build or interrupt text editing. Keep release metadata and versioned asset references synchronized. This is a Lab review convenience, not a production update contract.

## Open review items

Icon dimensions; remaining local screen spacing and navigation calibration; Studio Light destructive pressed alternative; future destination structure and unfinished detail actions. Implementation defaults and illustrative previews do not constitute approval.

## Calibration and acceptance

The continuous shape and Studio Light outline are screenshot-calibrated ChatGPT-inspired approximations, not verified native iOS or ChatGPT internal geometry. Studio Dark outline is a retained design value. Prior screenshot review at stated 3× scale suggested approximately 48 pt circular controls, 57 pt settings rows and 54 pt inputs; these reported estimates were not independently repeated here. Button radius, shared button sizes and capsule variants are approved FORM choices, not measured ChatGPT button specifications. Settings height is normalized to the large token; input height is reference-inspired; minimum touch target is an adopted accessibility convention.

Browser and physical acceptance remain pending.

### Adaptive Studio Glass (Build 139)
Approved shared material direction: glass for controls and navigation, solid Studio surfaces for information. Headline is stationary, seamless canvas at rest, edge-to-edge frosted tint while scrolled, without outline or shadow. Navigation is persistently translucent with subtle rim and shadow; retain exact shared R24 SVG geometry via path clipping and existing R16 selection, 5% lift and all independent orientation placements. CSS material tokens own blur (24 px), saturation (headline 125%, navigation 160%), light/dark tint, rim and shadow; values are initial review values, not calibrated Apple material measurements. Reduced transparency and increased contrast use opaque surfaces; unsupported backdrop/clip falls back to original solid paint. Shared motion roles respect reduced motion. Keep content cards solid. Web approximation, not native Liquid Glass. Physical and browser validation pending.

### Build 140 — Approved headline and glass refinement
Global Page headline 20 px / 26 px line height, signature centerline 20 px within unchanged SVG box. FP Safari alone: top 5 px, minimum row 36 px, primary axis 18 px relative to row (23 px nominal viewport axis); safe inset still takes precedence. All other top offsets and axes unchanged. Physical clearance above the camera axis requires device verification. Refined headline tint .88 light/.87 dark; navigation .54 light/.57 dark, directional highlight and translucent selection gradient on existing SVG path, shared 24 px blur. Preserve reduced-transparency and increased-contrast solid fallback, 5% lift, exact R24/R16 geometry and 12 px content gap. Values are approved visual proposals, not physical validation.

### Build 142 — Adaptive Glass Rim
All navigation surfaces (including FP Native vertical rail) inherit one 1 CSS px outline from the existing shared SVG renderer. Glass rim uses rgba(100,100,115,.27) in light appearance and rgba(255,255,255,.30) in dark appearance; directional top highlight uses a 4 px fade inside the existing clipped material. Retain existing tint, blur, R24/R16 paths, selection motion, portrait safe-bottom placement and opaque accessibility fallback. No additional CSS border or geometry. Values are approved visual review tokens; physical contrast and WebKit rendering remain unverified.

### Build 144 — Chat Pill navigation and headline baseline
Approved ChatGPT-inspired navigation: use existing shared capsule geometry for outer surface, buttons and moving selection; 68 px horizontal height/vertical width, 52 px controls, 8 px padding and gaps, 24 px Lucide icons. Local optical perimeter .5 px uses the same SVG path geometry; subtle inner top highlight fades into glass. Retain adaptive tint, selection gradient, reduced transparency/increased contrast fallback, safe-area anchors, existing drag and motion. Rail reservation 76 px, horizontal scroll clearance safe bottom + 84 px. Date and headline title participate in CSS first-baseline alignment, preserving title top padding, diagnostic wrapping, signature and profile calibration. No production ChatGPT measurements asserted; physical acceptance pending.

### Build 145 — Studio Touch Motion
Touch-down on any destination immediately animates the shared bubble toward the touched target with existing 5% lift (disabled for reduced motion). Selection is committed once on release; pointer drag starts from the touched destination and directly tracks the navigation axis after the existing 4 px threshold. Cancel returns to committed destination; profile/environment changes cancel and settle. Preserve Standard 240 ms motion, capsule geometry, material and anchors. Keyboard activation remains native; suppress duplicate trusted pointer click after release. Physical touch and browser verification pending.

### Build 146 — Navigation motion rebuild
Supersede Build 145 gesture logic with one captured pointer lifecycle. Translate the unscaled shared capsule on touch-down, directly track drag after 4 px, and commit once on release. CSS Standard transition retargets the same bubble; cancellation restores active destination. Replace geometric lift with subtle optical shadow to avoid transformed SVG measurement. Geometry, glass, icons and anchors remain unchanged. Same-size geometry refresh does not interrupt motion. Reduced motion retains instant transition. Browser and physical acceptance required.

### Build 147 — Targeted headline top clearance
Only FL2, UP and UL Safari adopt FP Safari's 5 px top offset. Native profiles, FL1 and FP are unchanged. Preserve existing row heights and local alignment axes, safe-area maximum, 12 px content gap, navigation and motion. This aligns the configured top offset, not necessarily the visible glyph position because FP Safari has a distinct local axis (18 px versus 22 px). Physical confirmation required.

### Build 148 — FL1 Safari camera-aware headline
Only FL1 Safari top offset changes from 26 to 5 px, with local headline axis 18 px matching FP Safari. Retain its 44 px row minimum, existing 84 px left Safari exclusion, physical camera reference (48,48), safe-area maximum, navigation and other layout profiles. Diagnostics measure shell-relative rendered rectangles and observe layout size changes so guides refresh after glass reserve changes. Hardware references remain unchanged. Physical and browser verification pending.

### Build 149 — FL1 Safari camera-centered composition
Apply the proposed Native camera-aware composition to FL1 Safari only: align the shared 22 px headline axis to the physical camera center at y=48 using a 26 px top offset; retain 8 px content margin within the existing 84 px left Safari exclusion (physical leading edge 92 px). The camera remains outside the drawable viewport. Remove Build 148's FL1-specific 18 px CSS axis override entirely; use the shared headline rule. The 44 px minimum row and 12 px content gap place the initial card top at nominal y=82, subject to safe area and wrapping. Native and all other profiles unchanged. No attempt to draw into system-owned space. Physical acceptance pending.

### Build 150 — Signature headline
Supersedes prior headline typography: uppercase page title, 26 CSS px / 32 line height, weight 600, tracking −0.7 px; card title 18 / 24, weight 500. Signature path 22 px, stroke 3 px, rounded caps, 10 px leading column (7 px clear gap). Preserve SVG box, signature anchor, existing headline axes, top offsets, date and build baseline, wrapping and navigation. Browser and physical acceptance pending.

### Build 151 — Workouts layout
Supersedes empty Workouts scope: primary Start empty workout, My routines with add control, saved routine cards from the existing read-only history dataset, empty state, grouped library and history. Stack FP/UP; two-column routine grid FL1/FL2/UL. All surfaces inherit global tokens and renderer. Layout-only review: actions disabled until their respective workflows are implemented; no new storage or fabricated routines. Existing headline, hardware and navigation unchanged.

### Build 152 — Routine cards
Emoji-free display names; primary groups from shared template-ID catalog, sorted by working sets, unknowns explicit. Total set count includes warmups. Shared R24 card, primary R16 Start, caption counts, ellipsis and play icons, divider, adaptive content. Actions remain disabled pending workout runtime. No stored data changes.

### Build 153 — Workouts headline
Remove My routines section label; move Add routine to shared headline trailing column, compact shared button with 44px target, Workouts only. Existing disabled action remains.

### Build 155 — Empty workout action
Move Start empty workout to the end of scrollable Workouts content. Centered plain text action with shared blue focus color and standalone Lucide play icon, no surface, circle or outline. Retain global minimum touch target and disabled state until runtime exists. Routine Start buttons unchanged.


### Build 156 — Digital Paper routine editor

Open an existing routine from its Workouts card menu control. Present one modal floating card across the usable shell with existing safe-area and margin tokens, shared R24 surface, a stationary title and actions, and an independently scrolling body. The modal owns keyboard focus while open and restores it to the originating routine control on dismissal. The pencil enters inline edit mode in place. The same field nodes, rows and control slots stay in place when switching modes. Flat fields use the Studio divider and focus treatments. Edit controls become available in their reserved slots, and structural changes may add or remove rows.

Edit the routine name and description, exercise names, notes and rest, and set type, weight, repetitions, rep range, distance and time. Exercises and sets can be added or removed. Cancel or Escape in edit mode discards the draft and returns to the routine view. Close or Escape from the view returns to Workouts. Explicit Save applies changes to the selected routine in the active training dataset and refreshes its summary. If saving fails, retain the draft and show the reason. Add routine and workout-start actions retain their existing unavailable state.

Presentation uses shared Extended/Entry motion and edit activation uses Quick/Standard opacity. Reduced motion settles immediately. Underlying Workouts layout, hardware assets, diagnostics and navigation retain their existing placement. Physical acceptance remains pending.

## Build 160 · Workouts overview
Workouts overview: card body and accessible title button open existing Digital Paper editor; ellipsis opens management actions Duplicate, Move up/down, Delete with confirmation. Management reads current storage, rejects stale routines, uses existing dataset lock where available, and preserves workout history. Start occupies full card content width and remains disabled pending real session engine. Retain original FP layout and adaptive landscape grid. Browser and physical acceptance pending.

## Build 161 · Digital Paper table editor
Digital Paper uses a stationary routine header, muscle summary, exercise title rows and Set/kg/Reps/Rest grid. Pencil and check share the same header slot; cancel and close share a second slot. Editing changes field paint and reveals reserved controls without changing primary grid geometry. Rest is an exercise-level value synchronized across rows. Advanced set fields and notes remain in expandable details; explicit edits to structure may change height. Start is disabled pending the session engine; edit mode replaces it with Add exercise. Existing draft, validation and persistence retained. Browser and physical acceptance pending.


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
Collapsed title bar expands; pencil is expanded-only. View title bar collapses, edit title remains editable. Shared 44 px header, 17 px outer inset, 18 px medium title, 16 px icons, 44 px targets, 4 px gaps; 64×36 Save surface extends left of the 44 px pencil slot, while title origin and right chevron/cancel axis remain fixed. Chevron rotates and pencil fades using extended motion. Exercise cards reserve identical padding and five-column geometry in view/edit; edit outlines use 16 px radius and 1 px stroke, 24 px exercise gap, 36 px gray input surface with 8 px radius. Direct borderless red trash and X use existing adaptive destructive token, share the right 44 px column, mutate only the draft and renumber. Last deletion can be undone; notes remain available under routine details, set types via set number; advanced fields removed in Build 175. Add set space reserved to avoid edit-mode row shifts. Structural edits can change height. Preserve original storage, shell calibration, save/cancel and disabled Start. Browser, CI, deployment and physical acceptance pending.


## Build 170 — Compact labeled Studio Glass and shared routine summary
Replace full-width horizontal navigation with centered 240×58 CSS px capsule, 4 px internal inset, zero inter-button gap, 24 px icons, 11 px labels, 1 px rim and Extended 320 ms selection translation. Retain SVG surface renderer, adaptive glass/opaque fallback, pointer tracking, accessible tab names and existing destinations. Existing rail configurations retain their calibrated right/top/center anchors and use transposed compact 58×240 geometry, constrained by safe viewport height; long rail labels may truncate at available width. Horizontal dock centers within safe left/right bounds and retains existing bottom offsets. Preserve hardware calibration and scroll clearance. Routine muscle summary uses the same Caption 14/20 regular and muted foreground in collapsed, expanded and edit states, including matching unclassified wording; wrapping may differ with width. Browser, CI, deployment and physical acceptance pending.


## Build 171 — Progressive navigation backdrop
Add a shell-owned, noninteractive decorative backdrop below the existing dock and headline, above scrolling content. A 112 CSS px region plus corresponding safe inset fades toward bottom in horizontal layouts and toward right in rail layouts. Three masked backdrop-filter layers use 2/4/8 px blur and adaptive canvas fade; unsupported filter/mask falls back to a canvas gradient. Reduced transparency or increased contrast hides the decorative backdrop. Existing 24 px glass blur, capsule geometry, navigation positions, interaction, scroll clearance, hardware and storage are unchanged. This is a web approximation of the approved screenshot reference; actual composited blur, Safari behavior and device acceptance remain unverified. Browser, CI and deployment verification pending.


## Build 172 — Full-width collapsed routine summary
Collapsed routine card now has three rows: existing title/chevron header, full-width muscle summary, and counts/Start footer. Preserve Caption 14/20, muted foreground, 24 px card radius, 17 px inset, 44 px header controls, existing 8 px stack gap, 12 px column gap, 92×48 px Start button and natural adaptive height. Remove obsolete routine-information wrapper and CSS. Expanded editor, transitions, draft persistence, navigation, hardware calibration and disabled Start remain unchanged. Browser, CI, deployment and physical acceptance pending.


## Build 173 — Expanded Digital Paper exercise controls
Expanded routine title uses shared Page Headline; collapsed title and muscle caption unchanged. Each exercise has inline timer and note controls, no repeated Rest column; timer popover uses 224 px width, 28 px corners, 40 px wheel rows, 0–10 minutes and 00/15/30/45 seconds, Off/Done. Anchored mini menus for weight unit, repetition mode and set type use adaptive width, 20 px corners, 44 px rows and 24 px glass blur with solid fallback. Weight is stored in kg; optional exercise weight_unit and rep_mode preferences are written only on explicit Save; default currently kg (Profile unit setting not implemented). Existing imported values retained unless edited; range fields remain separately editable and prior range metadata preserved when switching to single. New sets copy previous type and kg/reps/range (Build 175 supersedes normal-only behavior); row insertion/removal animates via shared Standard motion, undo retains draft values. Note disclosure is inline. Preserve existing save/cancel and hardware/navigation. Active workout rest countdown remains unavailable pending session engine. Existing non-quarter-minute rest values display unchanged until picker confirmation. Browser, CI, deployment and device verification pending; wheel, overlay placement, motion interruption and narrow ranges require runtime acceptance.


### Build 175 — Compact routine fields
Set, weight and range controls share the existing compact height and 8px radius. Weight and individual range fields are capped at 48px, set surface at 38px, with existing row alignment and touch height retained. Normal numbering excludes special sets. Normal and warm-up changes propagate forward; failure and drop remain individual.


### Build 176 — Appearance
Profile → Theme offers System, Light, Dark and Obsidian. Light (Studio) is the initial selection; explicit choices persist locally, System tracks OS appearance. Obsidian uses black canvas, #1c1c1e surfaces, #2c2c2e inputs, #f5f5f7 text, #98989d secondary text and #a3e635 workout accent. Ordinary Save controls remain monochromatic. Hardware and geometry unchanged.


### Build 177 — Consolidation
Build 175 compact fields and set behavior, Build 176 theme selection and existing Studio Glass remain authoritative. Remove retired set-details and More fields styling and unused range helper. One resolved dark root token block, with Obsidian overrides following it. Preserve conditional accessibility overrides and existing headline rendering pending browser acceptance.


### Build 178 — FORM Motion
Preserve custom card bounds morph, reserved grid slot, FLIP movement, 7px background blur and header choreography. Remove whole-body edit fade; animate note disclosure, set row spacing and explicit menu dismissal using shared motion roles. Theme paint transitions use standard timing. Reduced motion remains governed by shared duration aliases. Browser acceptance pending.


### Build 179 — Reverse paper morph
Keep the returning source card hidden while releasing its reserved height; commit the measured destination bounds before the reverse animation. Reveal the source only when the dialog closes. Content fade uses extended timing. Preserve existing FLIP and blur.


### Build 180 — Exercise title exit
Freeze exercise title input width at the expanded measurement during collapse and fade exercise title bars over Quick 120ms, clipping overflow without reflowing text. Keep the existing reverse card morph and routine header unchanged.

## Build 181 — Progress redesign
Six shared card surfaces: Training volume (retain Volume, Reps and Time selectors), Strength, Consistency, Muscle distribution, Personal records and Training time. Retain 1W/1M/1Y bucket semantics and existing geometry profiles. Volume chart uses rounded SVG marks with no tracks, keyboard and tap selection, and existing motion and theme tokens. Additional card details use existing typography and disclosure. Values come from active training history only; no illustrative figures. Candidate visual and physical acceptance pending.

Build 181 candidate detail visualization: strength shows a single comparable exercise series, muscle distribution shows proportionate working-set segments and accessible labels. Detail entry uses shared Standard motion and respects reduced motion. No new hardware or surface tokens.

## Build 182 — FORM monochromatic Progress
Approved hero training card spans both columns, Strength and Consistency pair, Muscle distribution spans both columns with labeled relative working-set bars, and Records and Training time pair. Narrow available layouts may stack. Use existing theme ink, muted, selected and surface tokens; no new colors or geometry. Selected chart bars use ink; zero buckets use a short baseline mark. Retain metric and period controls, actual history, and keyboard selection. Supporting expandable cards use an accessible card-level trigger and existing FORM Motion expansion panels instead of generic Details labels. Strength shows comparable estimated 1RM change when at least two observations exist, otherwise the available estimate. Time uses hours and minutes. Hardware and navigation unchanged. Runtime acceptance pending.

## Build 183 — Studio semantic analytics colors
Studio Light uses Volume/Strength #3478F6, Consistency #EF963B, Muscle distribution #9B71DD, Records #D3A038 and Training time #34A886; Studio Dark uses appearance-adjusted versions of these roles. System follows resolved appearance. Obsidian overrides analytics roles with neutral ink/muted tokens. Color applies to existing chart marks and semantic icons only, not geometry or analytics. Existing theme selection labels, storage, motion and navigation remain unchanged.

## Build 184 — Apple-inspired Studio default
Light (Studio) is the initial theme for new or unset preferences; explicit saved choices remain intact. Studio uses Apple-inspired blue, purple, orange, indigo and cyan analytics tokens with dark appearance variants. Shared primary actions use contrast-adjusted blue; Obsidian retains neutral primary and analytics tokens and its existing workout accent. Geometry, storage schema and motion are unchanged. Browser, deployment and physical acceptance pending.

## Build 185 — Distinct Progress semantic colors
Studio Light: volume #007AFF, strength #AF52DE, consistency #FF9500, muscle distribution #FF2D55, records #34C759, training time #32ADE6. Studio Dark uses corresponding appearance-adjusted colors. Existing neutral surfaces, typography, Obsidian overrides, analytics and motion remain unchanged. Browser and deployment acceptance pending.

## Build 186 — Training volume card
Add a metric-aware total label, data-derived chart scale and subtle gridlines, rounded marks and semantic comparison colors in Studio. Retain real history, keyboard selection, existing FORM Motion, selectors, shared surfaces and Duo calibration. No new detail destination or decorative chevron. Browser and deployment acceptance pending.

## Build 187 — Final Progress refinement
Compact native period selector, inline accessible chart selection, weekly workout and active-day counts, comparable strength estimate, top-five muscle groups, latest historical record and duration chart with session detail. Retain existing calibrated layout, shared surfaces, theme tokens and motion. Native select is used instead of a custom anchored menu; muscle expansion lists groups rather than exercise breakdown. Runtime and deployment acceptance pending.

## Build 188 — Training chart color correction
Default bars use the shared analytics-volume token in Studio and Obsidian. Only nonselected bars dim when a selection exists. Existing focus, selection, motion and geometry retained. Browser acceptance pending.

## Build 189
Training period uses the existing paper-mini-menu surface; Progress expansion panels use shared motion clip/content structure to prevent collapsed numeric detail leakage. Browser validation pending.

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

## Build 198 · Active workout
Stationary title and Finish, independently scrolling shared exercise cards, compact set inputs, completion check and stationary rest controls. Existing hardware and layout tokens remain unchanged. Browser and physical acceptance pending.


## Build 199 — Training and routine performance

Training offers six metrics and calendar period comparisons. Expanded routines show session-specific Volume, Reps and Duration using stable routine IDs, with selectable date ranges. Unlinked historical sessions are not attributed by title. Header blur is deferred. Browser and deployment acceptance remain pending.

## Build 200 · Training card
Two-column metric selection, shared SVG button paint, semantic theme colors, 8px tile gap, 12px content inset, 10px comparison bars and shared motion. Existing hardware references unchanged. Browser acceptance pending.

## Build 201 · Compact Training
Comparison above borderless two-column metric grid; selected shared SVG fill only. 64 CSS px minimum cell height, shared 8px inset and 4px internal gap. Inline comparison bars and values; hide redundant headline. Retain calendar navigation and existing analytics and geometry. Browser acceptance pending.

## Build 202 — Training refinement
Use shared Card title, Secondary, Large title and Caption roles; 60px minimum adaptive metric cells with shared 8px padding, 4px internal/row gap, 8px column gap and 12px section gap. Three columns when content width reaches 520px; otherwise two. Shared comparison grid aligns labels, 10px bars and values. Retain all six percentage comparisons, semantic icons, calendar controls, real analytics, history disclosure, existing motion and hardware calibration. Remove redundant visible comparison heading and checkmark; retain hidden legacy chart targets for compatibility. Browser and physical acceptance pending.

## Build 203 — Training rebuild
Replace the Training card markup, renderer and local styles; remove hidden legacy controls and chart targets. Keep read-only period analytics, selected metric persistence, shared surface and motion, semantic colors, six percentage comparisons and calibrated shell. Visible calendar controls and aligned bars precede the adaptive metric grid; history uses a Lucide disclosure and accessible chart selection. Runtime and physical acceptance pending.

## Build 204 — Restore global stylesheet
Restore the complete pre-rebuild shared stylesheet and retain the new Training component style section. Build 203 accidentally removed global root tokens, reset and shell rules during legacy selector cleanup. No data or hardware changes. Legacy inactive selectors retained to avoid collateral deletion; browser acceptance pending.

## Build 205 — Tappable Training metrics
Compact period select in card header, date navigation, trackless 8px comparison bars with matching semantic colors, subtle neutral SVG surfaces for every metric, selected semantic tint and outline (neutral Obsidian). Preserve actual period analytics, percentages, icon colors, history disclosure, shared motion and hardware. Browser acceptance pending.

## Build 206 — Training Intelligence
Selected metric identity and actual period change above two full-width, trackless comparison bars, 18 CSS px high with 9px ends; labels and values above each bar. Previous bar uses 22% semantic opacity; both scale against the larger actual total. Neutral metric selection surface with semantic outline and existing Obsidian override. Compact caption labels, date navigation and history retained. Shared typography, analytics, motion, hardware and storage unchanged. Browser acceptance pending.

## Build 207 — One-tap Training period selection
Replace header dropdown with full-width Week, Month, Year segmented control above date navigation. Shared SVG button track and sliding selection surface use FORM Motion selection; selected option exposes aria-pressed, resizing recalibrates the indicator, same-period taps retain date offset. Preserve existing period calculations, date navigation, data and Duo hardware. Browser acceptance pending.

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

## Build 220 — shared modal layout
Preserve the existing safe-area-only Routine Paper policy and headline-reserved Active Workout/picker policy through one Layout.fitModal adapter. No measurement changes. Remove identical duplicate picker grid declaration. Baseline run 46295504214 passed 22/22; candidate browser verification pending.

## Build 221 — measurement verification and refresh protection
Retain Build 220 layout and measurements. Compare captured rectangles against the protected Build 219 artifact with a 1 CSS px provisional test tolerance, not a change to design tokens. Preserve the two-second update interval; defer reload while the exercise picker is open, in addition to routine and active workout dialogs and unsaved name editing. Browser comparison and physical acceptance pending.


## Build 223 — Workout history
Workouts subpage reached from the existing settings-row group; Secondary back button, month labels in Secondary/muted, compact cards (13 px inset) with 44 px expand target, three-column Caption/Secondary metric row, records in the records analytics color, expanded set rows using existing set-type colors and tabular numerals. Actions use shared compact Secondary (Save as routine) and Destructive (Delete, confirmed) buttons. Physical acceptance pending.

## Build 224 — Active workout completion
Header: 44 px minimize chevron, Page headline title with tabular elapsed clock, compact primary Finish. Exercise bar adds a destructive trash target. Set column is a 44 px target showing set number or semantic set-type letter. Completed values use the records color. Rest card: Card title countdown in focus blue while resting, −15s/+15s/Skip hidden when idle, Pause/Resume always available. Summary uses the headline modal bounds, Page headline, card metric tiles (Large title values) and a full-width primary Done. Physical acceptance pending.

## Build 225 — Routine creation and picker
Header + uses the existing compact secondary 44 px target. New routine paper is the existing edit mode. Picker groups rows under Caption section labels (Your exercises, Catalog); footer actions use the compact button size.

## Build 226 — Data & backup
Profile gains a separate settings group row. Data page: Secondary back button, one standard card with Card title, Secondary summary, Caption status lines and full-width standard Primary (Export) and Secondary (Restore, Undo) buttons; explanatory Caption note below the card.

## Build 229 — Settings
Profile groups: Username; Training (Units, Rest timer with trailing values); Data & backup; Theme, Diagnostics, About. Choice pages reuse the Theme row-and-checkmark pattern. Toggle rows use the new shared switch (51×31 CSS px track inside the 56 px settings row, records green when on, white 27 px knob, Standard motion; focus ring uses shared focus tokens) — provisional pending approval. About uses label/value settings rows and a Privacy card.

## Build 230 — Today card
First Progress card, spanning both columns in every profile. Progress card label row (Card title "Today" with Caption weekday trailing), Card title routine name, Caption muted meta, full-width standard Primary action with 16 px Lucide icon, and a Last workout row (Caption label, Secondary value, chevron-right) separated by the shared line. Existing Progress cards, order and compositions unchanged below it.

## Build 231 — Active workout menus
Exercise bar trailing control is an ellipsis (muted, 44 px) opening an anchored menu; set numbers open a set-type menu. Menu: surface fill, shared outline, 20 px radius, 44 px rows in Secondary type, destructive rows in destructive ink, disabled rows at disabled opacity. Timed exercises label the value column Time (s); distance exercises Distance (m).

## Build 232 — History corrections
Edit mode inside the expanded history card: Caption-labelled shared inputs (name, start, minutes; three columns from 420 px container width), set rows with two shared inputs and a 44 px destructive remove target, compact Secondary Cancel and Primary Save changes.

## Build 233 — Digital Paper exercise options
Edit-mode exercise settings row gains a third mini trigger (ellipsis + More) after Rest and Note, opening the existing 192 px mini menu. Hidden in view mode.

Layout ledger: the protected measurement reference is now the Build 232 capture (Today card adds a full-width first Progress card; all other approved rectangles unchanged).

## Build 234 — Archived routines
A centred muted Secondary disclosure row (44 px) after the active routine cards; archived cards render below it at 72% opacity with a semibold Caption "Archived" tag before the counts.
## Build 236 — Progress redesign (owner-approved)
Supersedes the Build 181–190 Progress card set, the Build 107 training/consistency compositions and the Training card period/metric selectors (Builds 186–208); the shared headline, navigation, Today card start/resume/last-workout behavior and all tokens are unchanged. Approved from the three-direction canvas: direction A (rolling 7 days) with B's merged start action and C's calendar.
- Four cards. Today (spans both columns): existing label, suggestion and primary Start, then a "Last 7 days" section above the existing Last workout row: Card title + Caption date range; Display metric workout count with Secondary unit and Caption "n the 7 days before"; seven day marks (32 px max circles, consistency color when trained, dashed consistency ring for an untrained today, Micro labels, Today semibold); three tiles (Volume, Sets, Time) on canvas fill with 16 px radius showing current value and Micro "… before". Rolling window = today and the six local days before, compared with the seven days before them, so a new calendar week never reads as empty or −100%.
- Strength: "Est. 1RM · 6 weeks"; up to four exercises with the most sessions (at least two) in the last 42 days; Secondary name, right-aligned semibold change (+ green #248a3d / dark #30d158, − destructive ink, 0 muted), 6 px track with strength-colored bar (destructive when negative) scaled to the largest change, Caption "first → latest". Empty state Caption.
- Consistency: Monday-first calendar of five weeks ending with the current week (max 340 px wide, 6 px gaps, 8 px radius squares): trained = consistency color, untrained = selected, future = dashed line outline, today = 2 px ink ring; Caption "n of the last 28 days active".
- Training split: working sets by muscle group over 28 days; 16 px segmented bar (top four groups in volume, consistency, strength, muscles colors, remainder "Other" muted) and a two-column Caption legend with tabular counts.
- Layout: single column by default; when the Progress page is at least 600 CSS px wide (FL1/FL2/UL) "today strength" / "calendar split". Obsidian renders trained marks in ink.
- Volume and sets follow the existing workout summary definition (all recorded sets); estimates use the existing e1RM formula. No fabricated data, no storage change.

## Build 237 — Workouts, History and Profile polish (owner-approved)
From the approved canvas mockups, adapted where expansion requires each item to stay its own card.
- Workouts: routine cards keep header, muscles and preview expansion; the counts row adds "Last done {Mon D}" and ends with a 48 px circular Start (primary for the Today-suggested routine, secondary otherwise; Resume stays a labelled primary button). A Micro semibold "Today" tag follows the suggested routine's title. Exercise library and Workout history become two card tiles (Card title + Caption; history shows "n workouts"); Start empty workout is a full-width standard Secondary button.
- History: three summary tiles (Workouts, Since, Last 28 days; Large title values); Monday-first week groups ("This week", "Last week", "Nov 16 – 22") with workout count and total time in Caption; each workout card shows title with the date trailing and one Caption line "duration · volume · sets · n records".
- Profile: header card (56 px avatar with initial or person glyph, name or "Add your name", Caption "n workouts since {date}") opening Username; captioned groups Training (Units, Rest timer), App (Data & backup, Theme, Diagnostics), Info (About with trailing build); Caption storage note.
- Back actions on subpages are plain leading links in focus blue (Secondary 500), not full-width capsules.
- New text-safe success token --success-ink (#248a3d light, #30d158 dark, ink in Obsidian) for completed set values and checks, workout summary records, History records and Progress gains; records green (#34c759) remains for fills only.

## Build 238 — Production release (owner-approved)
The temporary diagnostic/review metadata is removed for production as Build 140/147 notes anticipated: no inline build marker or detected profile/environment in the shared headline (the title row keeps its calibrated axis, margins and wrapping rules), no Diagnostics page, Profile row, measurement overlay or visual guides. The build number is shown only in Profile › About (trailing value). Hardware detection, layout profiles and calibration are unchanged; Hardware.reviewLabel remains as a pure helper. The release manifest series name stays "form-diagnostic" so installed copies keep receiving updates. Viewport zoom remains disabled (Build 125) — still an open owner decision for production.

## Build 239 — Rest timer bar (owner-approved)
Supersedes the Build 224 single-row rest card. The Active Workout footer timer is a compact card with three states (data-state):
- Resting: Caption "Rest · next: {exercise} set {n}", Display metric countdown in focus blue, 48 px circular secondary Pause icon trailing; a 6 px bar (selected track, volume-blue fill) whose width is remaining ÷ rest duration, draining linearly (no transition under reduced motion); a three-column row of standard buttons −15s, +15s (Secondary) and Skip (Primary).
- Paused: Caption "Paused · workout clock stopped", muted Display metric (remaining rest or "Paused"), muted frozen bar, primary "Resume" button with play icon; adjust/skip hidden.
- Ready: one line — Card title "Ready" with Caption "Rest {duration} starts when you complete a set" — and the circular Pause icon; no bar or adjust buttons.
Obsidian renders the fill in ink. Lucide "pause" added to the icon set.
