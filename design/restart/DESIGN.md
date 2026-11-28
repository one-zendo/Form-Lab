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
- Use the existing calibrated cubic formula: for width W, height H and stroke width S, inset i = S/2; effective corner extent r = min((24 - i) × 1.25, (W - 2i)/2, (H - 2i)/2); control distance k = 0.38 × r. Use the same cubic construction on all four corners.
- No competing CSS background, border, shadow or corner renderer may paint the same surface. Any necessary startup fallback must be mutually exclusive with the SVG.
- Width, height, arrangement, inter-card spacing and placement belong to the local screen/orientation layout, not to the global card renderer.
- Compact content may use an explicitly reviewed padding variant without changing the shared geometry. Exact compact padding values remain open for review.
- Do not carry forward the legacy 22 px and 28 px content-card geometries as competing defaults in the restart.

### Card compositions reviewed
Standard content, metric, compact, routine, expandable exercise, grouped settings and insight cards share the same surface. Their content and local dimensions vary. The preview's illustrative content and layout measurements are not approved production data or screen specifications.

### Calibration status
The cubic geometry and light outline were calibrated from ChatGPT screenshots; they are approximations, not verified ChatGPT internal or native iOS geometry. Dark outline colors are retained design values, not screenshot-measured guarantees. Physical acceptance and browser verification remain pending.

## Review discipline
Append or replace decisions in their owning section as they are approved. Do not add conflicting parallel definitions. Mark unresolved settings explicitly. Buttons, typography, full theme palettes, hardware, navigation, timer, spacing, layout, diagnostics, motion, functionality and verification are still to be reviewed for the restart. No runtime code or user data changes are authorized by this document.
