# FORM — Restart Design Standard

Status: incremental design review, not yet the active runtime specification.
The root DESIGN.md continues to govern the existing application. This document is the sole collection of newly approved restart design decisions; it does not authorize a reset, migration or runtime change. Promote it to root DESIGN.md only after the restart specification is accepted. Do not import unreviewed historical settings automatically.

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
| Graphite Lime outline | #3D3F42 |
| Studio Dark outline | #363638 |
| Obsidian Red outline | #363638 |

- **Permanent rendering ownership:** one reusable responsive SVG surface renderer owns shape, corner geometry, surface fill and outline for all cards, buttons, inputs and settings surfaces. CSS owns layout (width, height, padding, spacing and placement), typography and shared theme/design tokens. SVG consumes the actual layout dimensions and shared geometry/color tokens and recalculates its path on resize. CSS must not use border-radius or competing surface paint to override the SVG shape; mutually exclusive startup fallback remains permitted. Filled actions need not have a visible outline.
- Continuous geometry: for nominal radius R, width W, height H and stroke width S, inset i = S/2; effective corner extent r = min((R - i) × 1.25, (W - 2i)/2, (H - 2i)/2); control distance k = 0.38 × r. Use the same cubic construction on all four corners, recalculated from actual dimensions, never a stretched fixed path.
- Cards (standard content, metric, compact, routine, expandable exercise, grouped settings and insight), settings action surfaces and text input surfaces inherit the card radius. Standard and large buttons inherit the button radius unless explicitly configured as capsules. Exact compact corner variant remains open.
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

## Reference and approval notes

- The continuous curve and Studio outline were calibrated against ChatGPT screenshots; the curve is a squircle-style approximation, not verified ChatGPT internal or native iOS geometry. Dark outline colors are retained design values, not measured guarantees.
- Prior reference review at the stated 3× screenshot scale suggested approximately 48 pt circular controls, 57 pt single/grouped settings rows and 54 pt text inputs. These are approximate reported screenshot-derived measurements, not native API measurements, and were not independently repeated in this documentation commit.
- Button radius, standard/compact/large sizes and capsule variants are approved cohesive FORM design choices, not measured ChatGPT button specifications. Settings row height is normalized to the large token, and input height is reference-inspired. Minimum touch target is an adopted accessibility convention.
- Illustrative preview content, colors and unapproved layout measurements are not production data or approved screen specifications. Browser and physical acceptance remain pending.

## Restart scope — complete reset with retained card layouts

User-approved scope: rebuild the app on the new global component system rather than carrying forward legacy styling and competing component implementations. Retain existing card compositions as layout references, not legacy surface styles. Preserve card order, grouping, arrangement direction, column count and local layout relationships across screens and orientation/environment profiles. Existing dimensions and gaps are layout references; if they conflict with approved shared padding, minimum targets or accessible content fit, flag the conflict instead of adding local geometry overrides.

Reference baseline: Build 107 at 57d5b6d8230147300a3a327d1a7db4adedf95a56. Home dashboard: stacked in FP/UP, two columns in FL1/FL2/UL; Workouts library: two equal columns in every profile; Profile: existing grouped settings sequence; routine editor and active workout: existing exercise-card order and expansion compositions. Preserve other existing card layouts from the pinned source rather than inventing replacements. Hardware assets and all existing user storage remain protected. Do not clear or migrate storage. Unreviewed typography, themes, navigation, timer, motion and functional implementation are not automatically approved by retaining layouts.

This scope records the reset direction; it does not itself execute or verify the reset. Preserve the baseline in Git history, and separate reset implementation and acceptance from this documentation review.

## Review discipline

Append or replace decisions in their owning section as they are approved. Do not add conflicting parallel definitions. Mark unresolved settings explicitly.

Next reviews: internal padding and spacing, typography, full theme palettes, icons, state colors, hardware, navigation, timer, layout, diagnostics, motion, functionality and verification. No runtime code or user data changes are authorized by this document.
