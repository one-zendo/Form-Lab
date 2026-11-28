# FORM — Restart Design Standard

Status: incremental design review, not yet the active runtime specification.
The root DESIGN.md continues to govern the existing application. This document is the sole collection of newly approved restart design decisions; it does not authorize a reset, migration or runtime change. Promote it to root DESIGN.md only after the restart specification is accepted. Do not import unreviewed historical settings automatically.

## 01 · Global surface geometry

Approved. All component dimensions are CSS logical pixels, not verified native points.

| Shared token | Value |
| --- | --- |
| Cubic Bézier control ratio | 0.38 |
| Curve extent multiplier | 1.25 |
| Outline width | 1 CSS px |
| Studio outline | #E5E5E5 |
| Graphite Lime outline | #3D3F42 |
| Studio Dark outline | #363638 |
| Obsidian Red outline | #363638 |

- One reusable responsive SVG surface renderer owns fill, geometry and outline for cards, buttons, inputs and settings surfaces. Theme tokens own colors; filled actions need not have a visible outline.
- Continuous geometry: for nominal radius R, width W, height H and stroke width S, inset i = S/2; effective corner extent r = min((R - i) × 1.25, (W - 2i)/2, (H - 2i)/2); control distance k = 0.38 × r. Use the same cubic construction on all four corners, recalculated from actual dimensions, never a stretched fixed path. Nominal radii belong to component sections below.
- Circles and capsules use true circular arcs in the same renderer; capsule radius is half the shorter drawable dimension. Inset the stroke centerline consistently for outlined surfaces.
- No competing CSS background, border, shadow or corner renderer may paint the same surface. Necessary startup fallback must be mutually exclusive.
- The cubic curve and Studio outline were calibrated against ChatGPT screenshots; the curve is a squircle-style approximation, not verified native iOS or ChatGPT internal geometry. Dark outline colors are retained design values, not measured guarantees. Browser and physical acceptance pending.

## 02 · Content cards

Approved.

| Card token | Value |
| --- | --- |
| Nominal continuous radius | 24 CSS px |
| Standard internal padding | 16 CSS px |
| Standard content inset | Padding plus shared outline (derived, not an independent token) |

- Inherit section 01's renderer, curve and outline. Width, height, arrangement, inter-card spacing and placement belong to local screen/orientation layout.
- Standard content, metric, compact, routine, expandable exercise, grouped settings and insight cards share the surface. Their content and dimensions may vary. Illustrative preview content and measurements are not production data or approved screen specifications.
- Compact padding may be an explicitly reviewed variant; exact values remain open. Do not carry forward legacy 22 px and 28 px content-card geometries as competing defaults.

## 03 · Buttons and controls

Approved.

| Control token | Value |
| --- | --- |
| Standard continuous radius | 16 CSS px |
| Standard visible height | 48 CSS px |
| Compact visible height | 36 CSS px |
| Large visible height | 56 CSS px |
| Minimum interactive target | 44 × 44 CSS px |

- Standard and large actions use continuous button geometry unless explicitly configured as capsules. Capsule actions inherit standard height by default and may use size variants. Circular controls use equal width and height, each inherited from standard visible height.
- All geometry uses section 01's renderer. Compact controls must retain the minimum interactive target even when the visible surface is smaller. Width (except circular controls) and placement belong to local layout. Allow accessible content to fit without clipping.
- Approximate ChatGPT circular control reference: 48 pt at the stated 3× screenshot scale. FORM standard height, 16 px radius, compact/large sizes and capsule variants are approved cohesive design choices, not measured ChatGPT button specifications. Minimum target is an adopted accessibility convention.
- Exact compact corner variant, internal button padding, icons, typography, state colors and motion remain open.

## 04 · Settings and inputs

Approved.

| Component | Geometry | Size |
| --- | --- | --- |
| Settings action surface | Inherit content-card radius (section 02) | 56 CSS px minimum row height |
| Text input surface | Inherit content-card radius (section 02) | 54 CSS px height |

- Inherit section 01's renderer and theme-dependent surface tokens, and section 03's minimum interactive target where applicable. Width and placement belong to local layout. Allow accessible content to fit without clipping.
- Approximate ChatGPT screenshot references at stated 3× scale: single/grouped settings rows 57 pt; text input surfaces 54 pt. FORM normalizes settings rows to the approved height and retains the reference-inspired input height as a design choice.
- Internal input padding, settings padding, icons, typography and other states remain open.

## Review discipline

Append or replace decisions in their owning section as they are approved. Do not add conflicting parallel definitions. Mark unresolved settings explicitly. Screenshot reference measurements above were reported in previous reviews, not independently repeated in this documentation commit. No claim of exact native geometry. Browser and physical acceptance remain pending.

Next reviews: internal padding and spacing, typography, full theme palettes, hardware, navigation, timer, layout, diagnostics, motion, functionality and verification. No runtime code or user data changes are authorized by this document.
