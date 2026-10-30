# UI refresh amendment — §10 / §12

> Phase 0 of `docs/UI_MODERNIZATION_PLAN.md`. This file is the guide amendment
> the plan's phases 5 and 7 wait for. Where this file and the 2026-09-26 guide
> disagree, this file wins for interface styling only; the world layer, the
> palette and the art direction are untouched.

The guide is the single source of truth (§0), so the modernization plan changes
it here rather than bending it in code. Three authorizations, all scoped to the
interface:

### 1. Elevation (§12.2, interface)

Interface panels may separate from the page by shadow, radius and
translucency instead of outline: layered soft shadows, 8–16 px corner radii,
and translucent panels over the world layer. A panel border may demote to a
hairline accent. This does not touch §10.1: the _world_ stays painted and
flat-lit; the interface is the frame, and a frame may have depth.

### 2. Interface iconography (§12.2, interface)

A single-weight stroke icon set (open-licence, palette-coloured) may mark
recurring interface concepts — wind, night, storm, coins, faction. Icons are
never the only carrier of meaning: every icon ships with its §-paragraph, a
label or a tooltip, honouring §12.4's "never on color alone" for shape as well.
No photoreal or filled 3D icon styles.

### 3. Background texture (§12.2, page background only)

The page background may carry a subtle paper grain and a faint vertical grade.
Never over panels, never over the world layer, and never so strong that §12.4's
contrast floor (4.5:1 body text) is threatened.

### Unchanged, restated

- The 12-colour §10.2 palette stays closed; `content/art/palette.json` remains
  the single source of truth and no new hex may enter any stylesheet.
- §10.3's era grading stays on the world layer in Pixi; the interface stays
  neutral of era, though it may now respond to _time of day_ (§5.1's night)
  through the §10.2 palette only.
- §10.6 typography is unchanged; §12.4's accessibility bullets are a floor the
  refresh must raise, not a line it may trade away.
