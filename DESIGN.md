# FORM — Design Standard

## Global component system

Approved rule: define once, inherit everywhere, configure when necessary, and never duplicate.

**Permanent global component identity:** A component of the same semantic family must inherit identical geometry tokens and the same renderer on every page, orientation, environment and theme. All content cards, including Home and Workouts cards, use the same nominal card radius, curve ratio, extent multiplier and outline width. Recalculate the shared curve for actual dimensions using the global clamp; different dimensions do not authorize different radius tokens. No page-local, orientation-local or theme-local radius overrides or alternate corner engines. Component size variants and local layout may differ only through approved shared tokens and layout rules. Any future geometry change must be explicitly approved at the global token owner and propagate to every inheriting component. This rule survives the restart and future feature additions. Verify token inheritance and geometry consistency across pages when implementing and testing the restart. All component dimensions below are CSS logical pixels, not verified native points.

### 01 · Geometry

| Shared token | Value |
| --- | --- |
| Cubic Bézier control ratio | 0.38 |
| Curve extent multiplier | 1.25 |
| Outline width | 1 px |
| Card continuous radius | 24 px |
| Button continuous radius | 16 px |
| Studio outline | #E5E5E5 |
| Studio Dark outline | #363638 |

- **Permanent rendering ownership:** one reusable responsive SVG surface renderer owns shape, corner geometry, surface fill and outline for all cards, buttons, inputs and settings surfaces. CSS owns layout (width, height, padding, spacing and placement), typography and shared theme/design tokens. SVG consumes the actual layout dimensions and shared geometry/color tokens and recalculates its path on resize. CSS must not use border-radius or competing surface paint to override the SVG shape; mutually exclusive startup fallback remains permitted. Filled actions need not have a visible outline.
- Continuous geometry: for nominal radius R, width W, height H and stroke width S, inset i = S/2; effective corner extent r = min((R - i) × 1.25, (W - 2i)/2, (H - 2i)/2); control distance k = 0.38 × r. Use the same cubic construction on all four corners, recalculated from actual dimensions, never a stretched fixed path.
- Cards (standard content, metric, compact, routine, expandable exercise, grouped settings and insight), settings action surfaces and text input surfaces inherit the card radius. All continuous buttons (compact, standard and large, across every semantic variant) inherit the single global button radius, regardless of size. The shared continuous-corner formula clamps the effective corner extent to available dimensions. Explicit circle and capsule variants retain true arc geometry; no separate compact radius token or local override.
- Circles and capsules use true circular arcs in the same renderer; capsule radius is half the shorter drawable dimension. Inset the stroke centerline consistently for outlined surfaces.
- No competing CSS background, border, shadow or corner renderer may paint the same surface. Necessary startup fallback must be mutually exclusive. Do not carry forward legacy 22 px and 28 px content-card geometry as competing defaults.

### 02 · Sizes

| Shared token | Value |
| --- | --- |
| Compact visible height | 36 px |
| Standard visible height | 48 px |
| Large visible height | 56 px |
| Input visible height | 54 px |
| Minimum interactive target | 44 × 44 px |

- Standard, compact and large buttons use the corresponding height token. Capsule actions inherit standard height by default and may use size variants. Circular controls inherit standard height for both width and height. Settings rows inherit large height as their minimum; text inputs inherit input height.
- Compact visible height does not reduce the interactive target below the shared minimum. Apply that target to interactive components where applicable. Allow accessible content to fit without clipping.
- Card dimensions, component widths (except circular controls), placement and arrangement belong to local screen/orientation layout.

### 03 · Spacing

| Shared token | Value |
| --- | --- |
| Standard card padding | 16 px |
| Standard card content inset | Card padding plus shared outline (derived) |

- Compact card padding may be an explicitly reviewed variant; exact values remain open. Button, input and settings padding and other internal spacing remain open. Inter-card spacing belongs to local screen/orientation layout.

### 04 · Semantic button variants

One global button component; semantic purpose selects appearance and behavior, independently of the approved geometry and size tokens. Every page, orientation and environment inherits these variants; no local redefinition.

| Variant | Purpose | Surface | Text |
| --- | --- | --- | --- |
| Primary | Main action | Studio foreground fill; no visible outline | Contrasting surface color |
| Secondary | Alternative action | Studio surface fill; shared outline | Studio foreground |
| Selection | Mutually exclusive options | Selected: Studio selection fill, no visible outline; unselected: transparent, no outline | Selected: foreground; unselected: muted |
| Destructive | Removal action | Subtle red tint, no visible outline | Red, with sufficient contrast |

- All variants inherit the shared SVG renderer and standard continuous button radius; size is chosen independently from global size tokens. No new geometry engine or radius.
- Selection groups expose their selected state accessibly (e.g. aria-pressed on mutually exclusive buttons), retain a single selected option, and update only the relevant selection. Volume/Reps/Time and 1W/1M/1Y use this variant.
- CSS supplies semantic fill, stroke and foreground tokens to SVG; no competing CSS surface paint. Studio light/dark resolve semantic colors globally. The approved sample uses existing Studio foreground, surface, outline and selection colors; destructive tint reference #FF3B30 at approximately 7% opacity, foreground #D70015 in light and #FF6961 in dark. Check contrast before runtime acceptance.
- Focus, disabled, pressed and motion details remain open for review; no page-specific state styling. Preserve keyboard accessibility and minimum interactive target.

## Reference and approval notes

- The continuous curve and Studio outline were calibrated against ChatGPT screenshots; the curve is a squircle-style approximation, not verified ChatGPT internal or native iOS geometry. Studio Dark outline is a retained design value, not a measured guarantee.
- Prior reference review at the stated 3× screenshot scale suggested approximately 48 pt circular controls, 57 pt single/grouped settings rows and 54 pt text inputs. These are approximate reported screenshot-derived measurements, not native API measurements, and were not independently repeated in this documentation commit.
- Button radius, standard/compact/large sizes and capsule variants are approved cohesive FORM design choices, not measured ChatGPT button specifications. Settings row height is normalized to the large token, and input height is reference-inspired. Minimum touch target is an adopted accessibility convention.
- Illustrative preview content, colors and unapproved layout measurements are not production data or approved screen specifications. Browser and physical acceptance remain pending.

## Studio
Studio is the only theme; follows system light/dark appearance. Retain existing Studio palette as implementation reference; typography and spacing beyond approved tokens remain provisional.

## Pages
Home retains Build 107 training performance and consistency card compositions, labels and orientation arrangements (FP/UP stacked, FL1/FL2/UL side by side). Profile contains only Username and Diagnostics. Username edits the existing local name preference. Diagnostics retains visual guide controls and measurements. No other destinations, timer, training editor, or settings in this reset. Existing user storage and canonical hardware assets are preserved. Home metrics read existing history without mutation. Baseline: bcf08ad02ebc12e466a7dfc466ab005844bb87d1. Minimal two-destination navigation and unfinished detail actions are provisional. Physical and browser acceptance pending.
