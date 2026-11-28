# FORM — Design Standard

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

Runtime reference: `src/hardware.js` contains full/Safari dimensions and offsets, and distinguishes FL1 at 90° from FL2 at 270° using reported screen orientation; matching tolerance is ±2 CSS px per dimension. These are browser detection conventions, not additional physical measurements. Unknown profiles must remain unknown rather than inventing calibration. Build 124 adds a constrained fallback for the two observed unfolded Safari reports: UP layout 681 × 885 CSS px at angle 0°, UL layout 883 × 681 CSS px at angle 270°, both at reported scale 0.9818799495697021 and bottom safe inset 34 CSS px. Accept only when raw dimensions match the corresponding observed pair within the existing ±2 px tolerance, the angle matches, and multiplication by a finite positive scale below 1 matches the original Safari reference within ±2 px per dimension. Nominal matches retain priority. No physical reference, SVG, native geometry, safe-area or folded detection change. The anomalous reported visual heights (-83.5 and 0 px) are invalid for sizing; use layout dimensions and scale only for this fallback, and report raw visual values with validity, normalized dimensions, detection source, document viewport/scroll bounds and shell bounds for further diagnosis. Scale correction identifies the known configuration, not the cause of viewport scaling. Device revalidation is required; do not broaden the fallback to unobserved configurations. `src/layout.js` retains independent orientation/environment placement profiles; do not infer Native calibration from Safari. The existing five hardware assets and ten layout configurations are unchanged.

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

Implementation: standard is the default for standalone buttons and capsules; data-size selects compact or large explicitly. Compact paint is centered within a host at least as large as the minimum target and expands with content without clipping; circles remain standard squares. Home selectors inherit standard height rather than a page-local override. Settings rows and inputs retain their shared minimums; the editable input itself and diagnostic checkbox targets inherit the minimum in both axes. Card dimensions, component widths (except circles), arrangement, placement and inter-card spacing belong to the local screen/orientation layout, not the global renderer.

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

Use data-content-stack, data-related-stack and data-section-stack to select the shared vertical gap roles. Card spacing, form content, settings and metric alignment use these tokens. Diagnostic icon dimensions remain the existing provisional 22 px; divider offset derives from actual icon box plus shared gap. Do not approve new icon dimensions here. Existing navigation container placement and outer padding remain local; standalone navigation buttons inherit button padding, with icon-only content. Screen margins, inter-card gaps, viewport exclusions and arrangement remain local. Compact padding, related text stacks and internal section stacks are available for future components without forcing new sections into current pages. Spacing choices are FORM standards informed by screenshot references, not confirmed proprietary ChatGPT layout tokens.

### Semantic button variants

Purpose determines appearance and behavior independently of geometry and size. All variants use the same global button component and inherit the geometry and size rules above.

| Variant | Purpose | Surface | Text |
| --- | --- | --- | --- |
| Primary | Main action | Studio foreground fill; no visible outline | Contrasting surface color |
| Secondary | Alternative action | Studio surface fill; shared outline | Studio foreground |
| Selection | Mutually exclusive options | Selected: Studio selection fill; unselected: transparent; neither has a visible outline | Selected: foreground; unselected: muted |
| Destructive | Removal action | Subtle red tint; no visible outline | Red, with sufficient contrast |

Selection groups expose selection accessibly (e.g. aria-pressed), retain one selected option and update only their own selection. Home metric and period selectors use this variant. Implementation: explicit data-variant attributes select the shared CSS appearance rules; selection also supports aria-current for navigation. Save name uses Primary; Profile back actions use Secondary; Home and Profile navigation use Selection. Destructive is available globally but has no active removal action in the current page scope. Settings rows retain their grouped surface instead of nested button paint. Appearance tokens affect only the direct SVG path and foreground, never geometry or dimensions. Preserve keyboard accessibility and the shared interactive target. Resolve fill, stroke and foreground through the Studio appearance tokens below.

### Global typography

Approved FORM typography, inspired by the supplied ChatGPT screenshots; not verified proprietary font tokens. Reference sizes and line heights below are CSS logical pixels at the default 16 px browser root. Use the Apple system font stack (-apple-system, BlinkMacSystemFont, system-ui, sans-serif), default letter spacing, relative rem font sizes and unitless line-height ratios. Respect user text scaling and allow content to grow; do not alter approved surface geometry or semantic paint. Numeric metrics, weights, repetitions and timers use tabular numerals (opt in with data-numerals=tabular). Each role is defined once at the CSS root; consumers inherit or select the role using data-type. No page-local font sizes or line heights.

| Role | Size | Weight | Line height |
| --- | ---: | ---: | ---: |
| display metric | 36 | 600 | 44 |
| display headline | 30 | 600 | 36 |
| large title | 24 | 600 | 30 |
| page headline | 22 | 500 | 28 |
| card title | 20 | 600 | 26 |
| body | 19 | 400 | 27 |
| button | 19 | 500 | 24 |
| secondary | 16 | 400 | 22 |
| caption | 14 | 400 | 20 |
| micro | 11 | 400 | 16 |

Body/settings and text inputs use Body; standalone buttons use Button; page heading uses Page headline; card and diagnostic section titles use Card title; metric values use Display metric; units and username value use Secondary; date, feedback and weekday labels use Caption; build marker, diagnostic report and chart labels use Micro. Navigation is icon-only; accessible names are independent of typography. Existing emphasis on current day and date weekday uses semibold (600). Large title and display headline are available for future components. Text can change measured content heights without changing nominal component sizes. Native font and accessibility behavior still require device acceptance.

### Global interaction states

| State token | Approved value |
| --- | --- |
| Pressed | 12% semantic foreground overlay on actionable region |
| Focus | 2 px ring, 2 px clear separation, Studio Light #007AFF / Dark #0A84FF |
| Disabled | 40% opacity, no activation |
| Loading | 20 × 20 px 12-segment radial indicator, semantic foreground, shared 12 px label gap |

Normal and selected semantic appearance remains underneath. Press is immediate, no scale or layout shift; release restores normal state. Only actions receive press feedback; grouped rows highlight only their own region. Disabled and busy suppress press; busy retains full opacity and existing eligible focus. Focus is independent: keyboard-visible focus for actions, active text entry focus on input wrapper, no persistent ordinary-touch button ring. Surface focus follows the existing renderer path using an independent masked outer stroke; ordinary non-surface native controls retain outline fallback. No geometry, typography or spacing changes; motion follows the shared roles below. Focus clipping and device/browser behavior require acceptance.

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

Initial press and essential state feedback are immediate; release and small appearance crossfades use Quick/Standard easing. Independent selection buttons crossfade fill over Quick; dedicated continuous selection tracks use Standard/Standard easing movement. Selection and associated data update immediately. Inline expansion and collapse use natural grid height over Standard with Quick content fade; surface renderer recalculates actual bounds and text is never scaled. Content reveal uses Standard/Entry, fade and 8 px upward travel, only on intentional entry, not routine data refreshes. Extended duration is reserved for larger presentations; navigation choreography remains unapproved. No default overshoot.

Loading: 1000 ms per clockwise full rotation, Linear, only while a real operation is pending. No start delay or artificial minimum duration; restore immediately on completion, failure or cancellation. System reduced-motion preference makes nonessential transitions immediate and loading static, including when preference changes during movement. Preserve accessible status and functional state independent of animation.

Interruptions: latest valid input wins; CSS transitions reverse from current rendered value, programmatic transitions capture current rendered appearance before cancelling obsolete movement. Collapsed content is inert and focus returns to its controller if necessary. Cancel obsolete motion on hardware profile/environment changes, settle to current logical layout; hardware itself never animates. Use CSS root-owned roles and derived reduced-motion duration aliases; no local numeric durations or transition-all. Reusable FormMotion.expand/reveal/selection helpers are opt-in; existing reset Home selectors and press release use shared CSS, loading lifecycle consumes shared spinner animation. Future expansion/track/reveal components may use the helpers without introducing new page features. Dedicated track placement is a layout responsibility: equal-size highlight movement interpolates translation only; when target dimensions differ, settle to correct bounds rather than stretch geometry. Actual track and navigation layout remain for review. Browser and physical performance, clipping and accessibility acceptance remain pending.

### Shared page headline

One shared header serves Home, Profile, Username, Diagnostics and future pages. Signature uses the retained 24 × 32 px SVG box, 3 px rounded vertical stroke, and 44 px minimum row height. Align visible signature leading edge to the outer card leading axis by offsetting the glyph by half the difference between stroke and box widths. Align the title to the shared standard card inset (17 px); Home date ends at the outer trailing card axis. Headline uses Page headline; build marker uses Micro and Studio muted, directly following the title at the shared associated spacing (8 px), baseline aligned. Remove the separate build row. Allow title wrapping and build marker to move to the next line when needed, never reduce typography or overlap the trailing date. Date remains Home-only. Use the existing independent orientation/environment top calibration and scroll safe areas; retain effective screen margins, rail reservations and existing 12 px header-to-content gap. The primary first line is anchored independently of secondary lines: default axis 22 px below calibrated row top, title first line centered on this axis, signature center and Home date region aligned to it. Use start-aligned grid items, not whole-header centering. Inline build is atomic and may wrap at a collapsible whitespace break opportunity without shifting the first line; long titles may wrap naturally. The inline 8 px gap uses collapsible whitespace with shared associated spacing, not a build-marker margin. When wrapping, the gap is discarded and the build marker begins on the same inner leading axis as the title. The decorative whitespace has zero glyph size and is not a text role. FP Safari Build 121 physical screenshot confirms primary signature and title alignment; wrapped indentation was the remaining headline defect. Build 122 FP Safari screenshot confirms wrapped build leading alignment visually. During diagnostic/review builds, the single shared secondary metadata label includes detected orientation and environment: Build {n} · {profile} {environment}, or Build {n} · Unknown when detection is unrecognized. All pages use the same label, refreshed from the existing hardware detector on layout refresh and navigation; no separate detector or guessed profile. Keep Micro, Studio muted, baseline and atomic wrapping rules unchanged. This temporary diagnostic metadata is removed for production; no production release mechanism is added here. The longer label requires browser/device acceptance. Preserve existing top offsets: FP Native/Safari 8/26, FL1 76/26, FL2 8/26, UP and UL 8/8 CSS px; respect safe-area constraints. At default text scale FP/FL1 Safari axis is 48 px, before extra safe-area constraints. Native/other positions remain reference values, not newly verified. Layout.js owns effective side margin (FP 16 px, all other profiles 8 px in both environments), replacing unused left references; CSS consumes --margin and retains unknown fallback. No change to effective margins. No hardware, navigation, card geometry or global token change. Browser text wrapping and physical clearance require acceptance.

### Global navigation

One persistent navigation component, shared across all Duo orientations and environments. Current destinations are Home (house icon) and Profile (user-round icon); Profile remains selected for Username and Diagnostics. Use icon-only native buttons with explicit accessible labels, decorative nonfocusable SVG icons and exactly one aria-current=page destination. Destination changes are immediate, with existing Quick/Standard semantic selection fill crossfade, press, focus and reduced-motion behavior. No separate navigation palette, moving highlight or new page choreography. Retain card R24 container and standard R16 button surfaces, shared 48 px minimum visible height, 44 px minimum target and shared horizontal padding; do not override minimum target for the rail.

| Profile | Native | Safari |
| --- | --- | --- |
| FP | Right rail | Bottom |
| FL1 | Right rail | Right rail |
| FL2 | Right rail | Right rail |
| UP | Bottom | Bottom |
| UL | Bottom | Bottom |

Placement continues to use the existing layout.js profile mapping and existing CSS offsets, rail width and container spacing unchanged. These physical offsets remain provisional pending screen-layout calibration. Icons use their existing 24-unit Lucide-style coordinate system with a provisional 24 CSS px display box (fits existing 56 px rail interior minus shared horizontal padding); no new approved global icon size. Icon dimensions and optical alignment remain open for actual-screen review. Navigation and hardware geometry remain independent. Browser/device acceptance pending.

## 02 · Appearance

Studio is the only theme; it follows system light/dark appearance. Retain the existing Studio palette as implementation reference.

| Semantic token | Studio Light | Studio Dark |
| --- | --- | --- |
| Outline | #E5E5E5 | #363638 |
| Destructive foreground | #D70015 | #FF6961 |
| Destructive tint reference | #FF3B30 at approximately 7% opacity | Same shared tint |

Primary, secondary and selection appearances reference the existing Studio foreground, surface, outline, selection and muted colors rather than separate page palettes. Verify destructive contrast before runtime acceptance.

## 03 · Pages

Home retains Build 107 training performance and consistency card compositions and labels: FP/UP stacked; FL1/FL2/UL side by side. Profile contains only Username (edits existing local name preference) and Diagnostics (visual guides and measurements). No other destinations, timer, training editor or settings in this reset. Home metrics read existing history without mutation. Preserve existing user storage and canonical Duo hardware assets.

Baseline: bcf08ad02ebc12e466a7dfc466ab005844bb87d1.

## Open review items

Icon dimensions; remaining local screen spacing and navigation calibration; Studio Light destructive pressed alternative; future destination structure and unfinished detail actions. Implementation defaults and illustrative previews do not constitute approval.

## Calibration and acceptance

The continuous shape and Studio Light outline are screenshot-calibrated ChatGPT-inspired approximations, not verified native iOS or ChatGPT internal geometry. Studio Dark outline is a retained design value. Prior screenshot review at stated 3× scale suggested approximately 48 pt circular controls, 57 pt settings rows and 54 pt inputs; these reported estimates were not independently repeated here. Button radius, shared button sizes and capsule variants are approved FORM choices, not measured ChatGPT button specifications. Settings height is normalized to the large token; input height is reference-inspired; minimum touch target is an adopted accessibility convention.

Browser and physical acceptance remain pending.
