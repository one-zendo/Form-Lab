# FORM — Restart Design Standard

Status: incremental design review, not yet the active runtime specification.
The root DESIGN.md continues to govern the existing application. This document is the sole collection of newly approved restart design decisions; it does not authorize a reset, migration or runtime change. Promote it to root DESIGN.md only after the restart specification is accepted. Do not import unreviewed historical settings automatically.

## 01 · Shared card geometry and surface system

Accepted in the card-style review: use one ChatGPT-inspired continuous-corner surface across all new FORM content cards.

| Semantic setting | Value |
| --- | --- |
| Card radius | 24 CSS px |
| Cubic Bézier control ratio | 0.38 |
| Curve extent multiplier | 1.25 |
| Outline width | 1 CSS px |
| Standard internal padding | 16 CSS px |
| Standard content inset | 17 CSS px (padding plus outline) |
| Studio outline | #E5E5E5 |
| Graphite Lime outline | #3D3F42 |
| Studio Dark outline | #363638 |
| Obsidian Red outline | #363638 |

### Ownership and rendering
- One reusable responsive SVG card surface renderer owns fill, geometry and outline. Theme tokens own colors. Recalculate geometry from actual measured dimensions, not by stretching a fixed path.
- Use the existing calibrated cubic formula: for nominal radius R (24 for cards), width W, height H and stroke width S, inset i = S/2; effective corner extent r = min((R - i) × 1.25, (W - 2i)/2, (H - 2i)/2); control distance k = 0.38 × r. Use the same cubic construction on all four corners.
- No competing CSS background, border, shadow or corner renderer may paint the same surface. Any necessary startup fallback must be mutually exclusive with the SVG.
- Width, height, arrangement, inter-card spacing and placement belong to the local screen/orientation layout, not to the global card renderer.
- Compact content may use an explicitly reviewed padding variant without changing the shared geometry. Exact compact padding values remain open for review.
- Do not carry forward the legacy 22 px and 28 px content-card geometries as competing defaults in the restart.

### Card compositions reviewed
Standard content, metric, compact, routine, expandable exercise, grouped settings and insight cards share the same surface. Their content and local dimensions vary. The preview's illustrative content and layout measurements are not approved production data or screen specifications.

### Calibration status
The cubic geometry and light outline were calibrated from ChatGPT screenshots; they are approximations, not verified ChatGPT internal or native iOS geometry. Dark outline colors are retained design values, not screenshot-measured guarantees. Physical acceptance and browser verification remain pending.

## 02 · Global component geometry and size tokens

Approved in the component-family review. All sizes below are CSS logical pixels for FORM, not verified native points.

| Component | Geometry | Nominal visible size |
| --- | --- | --- |
| Content card | Continuous, 24 px radius (section 01) | Local width and height |
| Standard button | Continuous, 16 px radius | 48 px height |
| Settings action surface | Continuous, card radius from section 01 | 56 px minimum row height |
| Text input surface | Continuous, card radius from section 01 | 54 px height |
| Capsule action | True capsule | 48 px standard height; size variants allowed |
| Circular icon control | True circle | 48 × 48 px |
| Compact button | Explicitly configured shared geometry variant | 36 px visible height |
| Large action | Standard shared button geometry unless explicitly capsule | 56 px visible height |
| Minimum interactive target | Independent of painted geometry | 44 × 44 px |

### Shared geometry ownership
- Extend the single responsive SVG surface renderer in section 01; do not create separate card, button, input or settings corner engines.
- For continuous surfaces, parameterize the nominal radius R in section 01's cubic formula. All continuous surfaces inherit the same Bézier ratio, extent multiplier and outline token from section 01, with corner extent clamped to the available dimensions.
- For circles and capsules, use true circular arc geometry in the same renderer. The capsule radius is half the shorter dimension of the drawable shape; inset the stroke centerline consistently when outlined. Do not approximate capsules with the continuous-corner cubic.
- Surface fill, text and outline colors are semantic theme tokens; outlined variants use the shared 1 px outline standard. Filled actions need not have a visible outline. No independent competing CSS surface paint.
- The compact visible height does not reduce the interactive target below 44 × 44 px. Width, placement, card dimensions and screen arrangement belong to local layout. Shared component heights are defaults/minimums as specified; allow accessible content to fit without clipping.
- Exact compact corner variant, button/input internal padding, icon sizes, typography, state colors and interaction motion are not yet approved in this review.

### Reference versus design decision
- User-supplied ChatGPT reference screenshots reviewed previously suggested approximately 48 pt circular controls, 57 pt single/grouped settings rows and 54 pt text input surfaces at the stated 3× scale. These are approximate screenshot-derived references, not native API measurements; the measurements were not independently repeated in this documentation commit.
- FORM adopts a 48 px circular control, normalized 56 px settings row and 54 px input height. The 16 px button radius, 48 px standard button height, 36 px compact and 56 px large heights, and capsule variants are approved cohesive design choices, not measured ChatGPT button specifications.
- The 44 px target is an adopted accessibility design convention. The continuous curve and light outline inherit section 01's screenshot-calibrated approximation; no claim of exact ChatGPT or Apple proprietary geometry. Physical and browser acceptance remain pending.

## Review discipline
Append or replace decisions in their owning section as they are approved. Do not add conflicting parallel definitions. Mark unresolved settings explicitly. Button/input padding, typography, full theme palettes, hardware, navigation, timer, spacing, layout, diagnostics, motion, functionality and verification are still to be reviewed for the restart. No runtime code or user data changes are authorized by this document.
