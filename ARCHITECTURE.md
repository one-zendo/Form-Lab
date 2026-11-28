# FORM architecture
Build 116 (global spacing). Shared SVG surface renderer and CSS tokens; hardware detection retained, layout profiles retained, Home read-only metrics, Profile username and diagnostics. No workout editor, timer or import runtime. Existing storage untouched except explicit username saves. Static reset integrity checks only; browser and physical acceptance pending.
Approved geometry and size tokens are owned by :root in src/style.css. The SVG renderer consumes the CSS curve multiplier and ratio explicitly; its pure curve helper has no independent design defaults. Card content inset is derived in CSS and applied by one shared selector. Local screen layout remains independent; component spacing and typography are globally tokenized. 

The shared surface renderer reads root tokens, measures fractional bounds and explicitly dispatches card/input/settings, continuous button and true arc families. Resize and DOM observers register/release surfaces, refresh on reveal and skip unchanged paths. Direct-child SVG paint selectors isolate nested surfaces. 

Shared semantic button appearance is owned by CSS data-variant rules and explicit HTML assignments. The SVG geometry renderer is unchanged. Selection consumes aria-pressed or aria-current; primary, secondary and destructive use shared Studio tokens. No active destructive action is introduced.

Shared CSS sizes govern button/capsule hosts, circular controls, inputs, settings rows and diagnostic targets. Compact SVG paint is centered independently inside the minimum hit host; renderer and CSS use the same derived host-to-paint difference, allowing larger content to expand the surface. Content-card and settings padding share the derived inset; provisional navigation padding is retained. Component padding is approved; remaining screen and navigation spacing stays provisional.

Final reset-scope audit covers token ownership, family dispatch, semantic assignments, dimensions, adaptive compact geometry and build marker consistency. Physical and browser acceptance are separate; no new layout or state design is approved here.

Typography uses root-owned role shorthands with rem sizes, unitless line heights and the shared system font stack. CSS maps existing labels and metrics to roles; chart text inherits the micro role instead of inline numerical font size. Navigation rail uses the micro role provisionally pending navigation review. Numeric metrics use tabular figures. Surface renderer and approved geometry and appearance tokens are unchanged.

Global spacing uses root-owned semantic roles, derived standard and compact insets, explicit stack attributes, shared button/input padding and settings group/row rules. Settings separators derive their leading offset from the icon box and shared gap; native input padding is reset. Existing navigation rail placement and icon dimensions are provisional. No geometry or typography token changes.
