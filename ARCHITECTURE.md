# FORM architecture
Build 125 (strict detection and viewport scale test). Shared SVG surface renderer and CSS tokens; hardware detection retained, layout profiles retained, Home read-only metrics, Profile username and diagnostics. No workout editor, timer or import runtime. Existing storage untouched except explicit username saves. Static reset integrity checks only; browser and physical acceptance pending.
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
