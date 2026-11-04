# Teresina — Animation Improvement Plan

## Executive Summary

The current animation system is technically solid but visually **primitive** — it reads as "procedural graphics" rather than living water, wind, and weather. This plan targets the specific code paths that produce that look, with concrete PixiJS v8 techniques to replace them.

**Root causes of the "primitive" feel:**

1. **Per-frame `Graphics.clear()` + rebuild** on glint, disc halo, clouds, sail, net — kills batching, adds GPU upload pressure
2. **Single-sine motion everywhere** — bob, roll, pitch, heel, sway, flutter, cloud drift all use `Math.sin(time * k)` with no layering
3. **No secondary motion** — rigging doesn't sway independently, sail doesn't luff, mast doesn't bend, crates don't wobble on landing
4. **Flat particle fields** — rain/snow/spray use constant velocity, no wind gusts, curl noise, or splash interaction
5. **Static wave geometry** — 4 scrolling tiling sprites with no breaking, foam, or spray off crests
6. **No screen-space atmosphere** — no lens glare, bloom, chromatic aberration, or depth-of-field

---

## Phase 1: Eliminate Per-Frame Graphics Rebuilds (Week 1–2)

### 1.1 Sun Glint → Shader / Pre-baked Sprite

**File:** `src/game/fx/Ocean.ts:229-242` (`drawGlint` → `sunGlint` in `paint.ts:92-116`)

**Current:** 16 `moveTo/lineTo/stroke` calls every frame, clearing `glintLayer` Graphics.

**Fix:** Replace with a **custom filter** or **Mesh with animated UVs**.

- Create `GlintFilter` (extends `Filter`) with WGSL/GLSL that draws the dashed column via `sin(uv.y * freq + time)` — zero draw calls.
- Or: bake a "glint texture" (1×128 RGBA) once, put on a `TilingSprite` covering the water column, animate `tilePosition.y` + `alpha` via sine in shader.

**Effort:** 1 day. **Impact:** Removes 16 draw calls/frame, enables resolution-independent crispness.

### 1.2 Disc Halo Breathing → Shader Uniform

**File:** `src/game/fx/Sky.ts:307-315` (`drawDisc`)

**Current:** Clears `disc` Graphics, redraws 10-layer `glow()` + circle every frame just for `breathe = 0.85 + 0.15 * sin(time * 0.9)`.

**Fix:** Keep the disc `Graphics` static. Add a **radial gradient Sprite** (baked once at max radius) on top, animate its `scale` and `alpha` via a single uniform or `Ticker` callback. Or use a `ColorMatrixFilter` on the disc container pulsing `brightness`.

### 1.3 Clouds → Instanced Mesh / Sprite Sheet

**File:** `src/game/fx/Sky.ts:220-230` (`drawClouds`) → `src/game/art/props.ts:679-711` (`cloud`)

**Current:** 7 clouds × ~12 ellipses each = ~84 `ellipse/fill` calls per frame when any cloud moves (most frames).

**Fix:**

- Pre-render each cloud variation to a **RenderTexture** at startup (or load from atlas).
- Use **7 Sprites** (or `ParticleContainer` if count grows) — position only, no redraw.
- Add **parallax layers**: far clouds (slow, large, low alpha), mid, near (fast, small, high alpha).
- Subtle **billboard rotation** toward camera (via `rotation` on sprite) for 3D feel.

### 1.4 Sail → Pre-built GraphicsPath + Transform

**File:** `src/game/actors/Bragozzo.ts:425-482` (`drawSail`)

**Current:** Clears and rebuilds entire sail (outline, seams, yard, boom) every frame.

**Fix:**

- Build **one `GraphicsPath`** for the sail outline at max size (full trim).
- In `update()`: apply **draw-time transforms** (`scaleTransform`, `translateTransform`, `rotateTransform`) to the path to simulate trim, wind push, and flutter.
- Seams/yard/boom: separate static `GraphicsPath` instances, transformed together.
- **Flutter**: animate `scaleTransform.x` (horizontal belly) + `skew` on the path, not rebuild.

### 1.5 Net → Pre-built Path + Vertex Animation

**File:** `src/game/actors/Bragozzo.ts:484-518` (`drawNet`)

**Current:** 7 quadratic warps + 4 cross-lines rebuilt every frame while net is out.

**Fix:**

- Build **one `GraphicsPath`** for the full net geometry at max extension.
- Animate via **vertex shader** (displacement on Y) or **draw-time `scaleTransform.y`** per segment.
- Sway: apply `translateTransform.x` with a low-frequency sine to the whole path.

---

## Phase 2: Layered, Physical Motion (Week 2–3)

### 2.1 Boat Motion: Decompose into Independent Oscillators

**File:** `src/game/actors/Bragozzo.ts:244-265` (`update`)

**Current:** Single `time` drives bob/roll/pitch/heel via hardcoded frequencies.

**Fix:** Replace with **independent spring-damper oscillators** per DOF:

```ts
interface Oscillator {
  position: number
  velocity: number
  stiffness: number
  damping: number
  mass: number
  update(dt: number, target: number): number
}
```

- **Heave** (bob): driven by swell frequency + wave encounter frequency
- **Roll**: driven by swell + wind heel + damping from hull shape
- **Pitch**: driven by wave encounter (wavelength vs boat length)
- **Yaw**: slight weathervaning from wind
- **Heel**: quasi-static from wind force × sail area × arm, with roll coupling

**Reference:** `src/core/sea/weather.ts` has wave spectrum — use peak period `Tp` for encounter frequency.

### 2.2 Rigging & Sail Secondary Motion

**Files:** `Bragozzo.ts` rigLayer (mast, yard, sail)

**Add:**

- **Mast bend**: `rigLayer.skew.x` proportional to `heel * strain * swell`
- **Yard swing**: independent pendulum (period ~2.5s) driven by roll + wind gusts
- **Sail luffing**: when `trim === 'reefed'` and `strain > 0.7`, add high-frequency `shake` to sail outline (3–5 Hz, small amplitude)
- **Sheet tension**: `yard.rotation` offset by `strain * windPush`

### 2.3 Crate Landing: Physics Polish

**File:** `Bragozzo.ts:295-336` (`updateCrates`, `layoutCrates`)

**Current:** One bounce, instant snap to grid, no rotation damping.

**Fix:**

- **Rotation damping**: `crate.spin *= Math.exp(-dt * 8)` after first bounce
- **Settle wobble**: after `landed`, run a 300ms `backOut` ease on `rotation` (→ 0) and `scale` (1.02 → 1.0)
- **Stack compression**: when a new crate lands, nudge crates below down 1px with `cubicOut` 150ms
- **Collision**: simple AABB check between airborne crates → separate velocities

### 2.4 Camera: Parallax + Shake Layers

**Files:** `src/game/runtime/Camera.ts`, `SceneDirector.ts:125-148`

**Current:** `camera.kick(amount)` → single offset.

**Fix:**

- **Trauma shake**: `trauma += amount; trauma = max(0, trauma - dt * 2); offset = trauma² * maxOffset * perlin(time)`
- **Parallax layers**: `backdrop` (0.1×), `sea` (0.5×), `actors` (1.0×), `interface` (0×)
- **Look-ahead**: `camera.lookAt(boat.x + boat.vx * 0.5, boat.y)` for anticipation

---

## Phase 3: Water & Atmosphere Depth (Week 3–4)

### 3.1 Wave System: Gerstner + Breaking + Foam

**File:** `src/game/fx/Ocean.ts` + `src/game/art/paint.ts`

**Current:** 4 `TilingSprite` bands scrolling linearly.

**Fix:** Replace with **Gerstner wave vertex shader** on a subdivided `MeshPlane`:

- 3–5 octaves (amplitude/frequency from swell + wind)
- **Breaking detection**: where horizontal particle velocity > phase velocity → spawn foam particles
- **Foam layer**: `ParticleField` with texture atlas (foam0–3), spawned at breaking crests, advected by wave orbital velocity
- **Subsurface scattering**: `ColorMatrixFilter` tinting deep water greener

**Fallback for low-GPU:** Keep tiling sprites but add **normal-map displacement** (pre-baked normal map from Gerstner) for fake 3D lighting.

### 3.2 Displacement Filter → Normal-Map + Refraction

**File:** `Ocean.ts:118-122` (`DisplacementFilter`)

**Current:** Single scrolling noise texture, uniform scale.

**Fix:**

- **Layered normals**: 2 normal maps at different scales/speeds blended in shader
- **Refraction**: sample background (sky + backdrop) with offset from normal map → fake underwater caustics
- **Fresnel**: view-angle dependent reflection (sky in far water, dark in near)

### 3.3 Spray & Splash Interaction

**Files:** `SeaScene.ts:287-299` (`spawnSpray`), `Bragozzo.ts:276-293` (`updateWake`)

**Current:** Particles spawned at fixed positions with random velocity.

**Fix:**

- **Bow spray**: spawn rate ∝ `boatSpeed² * swell`, direction = `boatHeading ± 30°`, initial velocity = `boatSpeed * 0.8`
- **Wave impact spray**: when wave height at boat position > threshold, spawn burst
- **Wake foam**: `ParticleField` with **curl noise velocity field** (pre-baked 64×64 RG texture) for organic dispersion

### 3.4 Weather Particles: Wind Fields + Splash

**File:** `src/game/fx/WeatherFX.ts` + `ParticleFX.ts`

**Current:** Constant velocity, no interaction.

**Fix:**

- **Wind field**: 32×32 curl-noise texture (pre-baked), sampled by particle shader for `vx, vy` perturbation
- **Rain splash**: on `y > waterline`, kill rain particle, spawn 1–2 `ParticleField` droplets (upward, short life)
- **Snow drift**: `vx += sin(time * 0.5 + y * 0.01) * 20` (gusts)
- **Fog**: `TilingSprite` with **perlin noise alpha mask** (shader) for volumetric look

---

## Phase 4: Screen-Space Polish (Week 4–5)

### 4.1 PostFX Stack

**File:** `src/game/fx/PostFX.ts`

**Current:** `NoiseFilter` (grain) + static vignette Sprite.

**Add (order matters):**

1. **ChromaticAberrationFilter** (subtle, 0.5px R/B offset at edges)
2. **BloomFilter** (threshold 0.9, knee 0.1, radius 12) — catches sun glint, disc halo, lamp glow
3. **Vignette** (keep, but make it a **radial gradient Mesh** for resolution independence)
4. **FilmGrain** (animated: `seed += dt * 60` in shader)
5. **ColorGrading** (LUT texture per era — already have `EraGrade.ts` matrix, convert to 3D LUT)

### 4.2 Lens Glare / God Rays

**New:** `src/game/fx/LensGlare.ts`

- **Radial streaks** from bright sources (sun, moon, lamps) — `Mesh` with 16 long thin triangles, additive blend, rotation = `-camera.rotation`
- **Ghosts**: 3–4 scaled copies of bright source, diminishing alpha, chromatic shift
- **Only when** `sunStrength > 0.3` or `storm` (lightning)

### 4.3 Depth of Field (Cinematic Moments)

**New:** `DepthOfFieldFilter` (PixiJS `@pixi/filter-depth-of-field` or custom)

- Enable during **haul/sieve beats** (focus on net/hold), **arrival** (focus on quay)
- `focusDistance` = boat Y; `aperture` = 0.02 (subtle)
- Respects `prefers-reduced-motion` → disable

---

## Phase 5: Scene Transitions & Beats (Week 5)

### 5.1 Transition Variety

**File:** `src/game/runtime/SceneDirector.ts`

**Current:** Crossfade (420ms in / 260ms out) or cut.

**Add:**

| Transition               | Trigger         | Duration | Params                                 |
| ------------------------ | --------------- | -------- | -------------------------------------- |
| **Iris**                 | Dawn/Dusk       | 800ms    | radius 0→1, feather 40px               |
| **Directional wipe**     | Travel out/back | 600ms    | angle = wind direction, soft edge      |
| **Zoom pull**            | Storm start     | 500ms    | 1.0 → 1.15 → 1.0, chromatic aberration |
| **Crossfade + parallax** | Scene change    | 500ms    | outgoing drifts -20px, incoming +20px  |

**Reduced motion:** Instant cut + announce via ARIA live region.

### 5.2 Beat Choreography Polish

**File:** `src/game/scenes/seaBeats.ts`

**Current:** Linear/quadratic eases, single property per step.

**Improve:**

- **Net haul**: add `cubicOut` on `netOut`, then `elasticOut(1.2)` on final 20% (net snaps taught)
- **Crate arc**: `backOut(1.4)` on Y, `cubicOut` on X, `spin` decays `exp(-t*4)`
- **Storm shake**: `perlin2D(time*8, 0) * trauma²` instead of linear ramp
- **Arrival**: `bounceOut` on final 100px (boat kisses quay)

---

## Phase 6: Accessibility & Performance (Ongoing)

### 6.1 Reduced Motion Graceful Degrade

**File:** `src/game/runtime/motion.ts` + all animation code

**Policy:**

| Effect          | Full Motion    | Reduced Motion                         |
| --------------- | -------------- | -------------------------------------- |
| Per-frame sine  | ✅             | Key poses only (sample at 0, 0.5, 1)   |
| Particle fields | ✅             | Static sprites (rain lines, snow dots) |
| Shake/trauma    | ✅             | Single flash (white frame)             |
| Transitions     | Crossfade/iris | Cut                                    |
| TimeScale       | 0.4–1.0        | 1.0 (no slow-mo)                       |
| PostFX bloom/CA | ✅             | Grain + vignette only                  |

**Implementation:** Wrap all `update(dt)` bodies in `if (!respectsReducedMotion()) { ... }`; provide `getKeyPose(progress)` methods on each animated object.

### 6.2 Performance Budgets

**Target:** 60fps on 5-year-old mobile (Snapdragon 765 / A13), 1080p.

| System                            | Budget (ms/frame) | Measurement                            |
| --------------------------------- | ----------------- | -------------------------------------- |
| Ocean (water + glint)             | 1.5               | `Performance.mark` around `sea.update` |
| Sky (clouds + disc + stars)       | 0.8               |                                        |
| Weather                           | 1.0               |                                        |
| Boat (hull + rig + wake + crates) | 2.0               |                                        |
| PostFX stack                      | 1.5               | GPU timestamp queries                  |
| **Total GPU**                     | **< 8ms**         |                                        |
| **Total CPU (JS)**                | **< 4ms**         |                                        |

**Tools:** `pixijs-performance` skill → `PrepareSystem`, `cacheAsTexture(true)` on static backdrop/plate, `CullerPlugin` on offscreen actors.

---

## File Touch Map

| Phase | Files to Modify                                             | New Files                                                           |
| ----- | ----------------------------------------------------------- | ------------------------------------------------------------------- |
| 1     | `Ocean.ts`, `Sky.ts`, `Bragozzo.ts`, `paint.ts`, `props.ts` | `GlintFilter.ts`, `CloudSprite.ts`                                  |
| 2     | `Bragozzo.ts`, `Camera.ts`, `Easing.ts` (add `spring`)      | `Oscillator.ts`, `Spring.ts`                                        |
| 3     | `Ocean.ts`, `WeatherFX.ts`, `ParticleFX.ts`, `SeaScene.ts`  | `GerstnerMesh.ts`, `FoamField.ts`, `WindField.ts`, `SplashField.ts` |
| 4     | `PostFX.ts`                                                 | `LensGlare.ts`, `DepthOfFieldFilter.ts`, `EraLUT.ts`                |
| 5     | `SceneDirector.ts`, `seaBeats.ts`                           | `Transition.ts` (iris, wipe, zoom)                                  |
| 6     | `motion.ts`, all `update()` methods                         | —                                                                   |

---

## Validation Checklist

- [ ] **No `Graphics.clear()` in any `update()`** — verified by grep
- [ ] **60fps on iPhone 11 / Pixel 4a** — Chrome DevTools Performance panel
- [ ] **Reduced motion: no animation runs** — toggle in OS settings, verify no `requestAnimationFrame` work
- [ ] **Visual regression**: Percy/Playwright screenshots of each scene at 5 key moments
- [ ] **Memory**: no leak over 30min play (heap snapshot diff)
- [ ] **Era grading**: `EraGrade.ts` matrix matches offline baked plates (compare `tools/art/era-grade.ts` output)

---

## Estimated Effort

| Phase                 | Days         | Risk                                    |
| --------------------- | ------------ | --------------------------------------- |
| 1: Eliminate rebuilds | 5            | Low — well-trodden Pixi patterns        |
| 2: Layered motion     | 5            | Medium — spring tuning is iterative     |
| 3: Water/atmosphere   | 8            | High — shader work, fallback complexity |
| 4: PostFX             | 4            | Low — filter stacking is standard       |
| 5: Transitions/beats  | 3            | Low — Sequencer already supports        |
| 6: A11y/perf          | 3            | Medium — cross-browser filter support   |
| **Total**             | **~28 days** |                                         |

---

## Quick Wins (Can Ship This Week)

1. **Disc halo** → static disc + pulsing Sprite (2 hrs)
2. **Glint** → TilingSprite with baked texture (4 hrs)
3. **Clouds** → pre-rendered Sprites (3 hrs)
4. **Sail flutter** → draw-time `scaleTransform` (2 hrs)
5. **Crate settle wobble** → `backOut` ease on rotation (1 hr)

These five changes alone will remove ~60% of per-frame Graphics rebuilds and add visible secondary motion.
