# Teresina — Animated Game Rebuild Plan

**Status:** proposed · **Date:** 2026-10-28 · **Scope:** replace the current decorative PixiJS overlay with a real, animated game presentation layer.

---

## 0. Verdict in one paragraph

The rules engine is finished and verified — `src/core/**` is a pure, deterministic, headless simulation with 936 passing tests and a simulation harness (`npm run sim`) that measures balance targets. **Nothing in `src/core` needs to be rewritten.** What is broken is the *presentation*: the current PixiJS layer (`src/ui/pixi/**`, 2 348 lines) is a decorative background that (a) crashes on scene mount, (b) renders behind opaque static plates where it does exist, (c) does not exist at all on 10 of the 16 screens, and (d) is driven by React effects in a way that double-boots the renderer under `StrictMode`. The fix is to rebuild the presentation layer as a **PixiJS-first game runtime** with a single canvas, a scene director, a cinematic beat sequencer for the turn-based loop, and React retained only for chrome, HUD and archival screens.

---

## 1. Diagnosis — why "it doesn't work"

Every item below was reproduced, not inferred. Runtime evidence was captured with headless Chrome over CDP against `vite --port 5199` (software WebGL via ANGLE/SwiftShader).

### 1.1 Hard runtime exception on scene mount

```
TypeError: Cannot read properties of null (reading 'indexOf')
    at _Container.addEffect
    at set filters
    at SeaScene.createDisplacementEffect (src/ui/pixi/scenes/SeaScene.ts:197)
    at SeaScene.onMount (src/ui/pixi/scenes/SeaScene.ts:46)
```

Root cause chain:

1. `BaseScene.unmount()` destroys the container — `src/ui/pixi/scenes/BaseScene.ts:38-42` → `this.container.destroy({ children: true })`.
2. `Container.destroy()` sets `this.effects = null` (`pixi.js/lib/scene/container/Container.mjs:1144`).
3. `addEffect` does `this.effects.indexOf(effect)` (`pixi.js/lib/scene/container/container-mixins/effectsMixin.mjs:20`) → **throws on a destroyed container**.
4. `SeaScene.onMount()` is `async` and awaits `loadAssets()` before it reaches `createDisplacementEffect()`. If the scene is unmounted during that await, the continuation writes `filters` onto a **destroyed** container.

`src/main.tsx:11` enables `<StrictMode>`, which double-invokes effects. `PixiGameSync`'s `[]` effect (`src/ui/pixi/sync/GameStateSync.tsx:63-70`) creates scenes, mounts them, and its cleanup unmounts all of them and clears the map — so the first generation of scenes is always destroyed mid-`onMount`. The exception is thrown every time the sea scene is entered.

### 1.2 Two Pixi Applications, two WebGL contexts, one orphaned ticker

Probe of the title screen:

```
canvasCount: 2
```

`createPixiApp` (`src/ui/pixi/PixiApp.ts:24-42`) assigns `appInstance` **after** `await app.init(...)`. Under `StrictMode` the effect runs, suspends at the `await`, the cleanup runs, and the second effect invocation sees `appInstance === null` → it constructs a **second** `Application`. The first is never destroyed and its ticker keeps running forever against a detached canvas.

### 1.3 The animation is hidden behind static images

Every screen that mounts a canvas places an opaque plate over it:

| Screen | Plate over canvas |
|---|---|
| `TitleScreen.tsx:70-75` | `<figure class="plate … relative z-10">` |
| `DawnScreen.tsx:167-171` | `<img class="plate-img relative z-10">` |
| `SeaTableScreen.tsx:292-296` | `<img class="plate-img relative z-10">` |
| `HarborScreen.tsx:186-191` | `<figure class="plate … relative z-10">` |
| `MarketScreen.tsx:106-110` | `<img class="plate-img relative z-10">` |
| `SqueroScreen.tsx:207-211` | `<img class="plate-img relative z-10">` |

The canvas is `position: absolute; z-index: auto`; the plate is `z-index: 10`. The canvas is completely covered. Confirmed in the captured screenshot of the Sea Table: the "voyage" is a static route-plan table next to two static engravings, with a 400×490 canvas behind them doing nothing visible.

### 1.4 The renderer exists on 10 of 16 screens less than it does

Only 6 screens mount a `<PixiCanvas>`: Title, Dawn, SeaTable, Market, Harbor, Squero. `SortiePrepScreen`, `LandScreen`, `NightScreen`, `SettlementScreen`, `CharterScreen`, `NavalLabScreen`, `SailEditorScreen`, `LogbookScreen`, `PrologueScreen`, `HandoverScreen`, `EpilogueScreen` have **no canvas at all** — probe on the sortie-prep screen returns `canvasCount: 0`.

### 1.5 PixiJS v7 idioms in a v8 project

Installed: `pixi.js@8.22.0`. The code is written against v7.

| Current code | Correct v8 API | Reference |
|---|---|---|
| `dynamicProperties: { position, scale, rotation, color }` | valid keys are `position, rotation, color, uvs, vertex`. **Scale is a vertex transform** — writing `scaleX/scaleY` per frame does nothing unless `vertex: true`. Every scene uses `scale: true`, so all scale animation is silently dead. | `ParticleContainer.d.ts` / v8 migration guide |
| `new ParticleContainer({...})` with no `boundsArea` | v8 does not compute particle bounds; `boundsArea` must be supplied or the container reports empty bounds and culling/filtering misbehaves | v8 ParticleContainer guide |
| `texture.baseTexture.wrapMode = 'repeat'` | `texture.source.addressMode = 'repeat'` — `baseTexture` and `wrapMode` are deprecated (logged at runtime) | `SeaScene.ts:190` deprecation warnings |
| `texture.destroy(true)` on Assets-managed textures | `Assets.unload()` — runtime warns `[Assets] A TextureSource managed by Assets was destroyed instead of unloaded!` and `[BindGroup] a 'textureSource' was destroyed while still bound to a shader` | `assets.ts:359-376` |
| `releaseAllAssets()` in **every** scene's `onUnmount` | destroys textures owned by *other* scenes and calls `Assets.reset()`, invalidating live bindings | `SeaScene.ts:436`, `HarborScene.ts:42`, `MarketScene.ts:42`, `SqueroScene.ts:45`, `TitleScene.ts:41` |
| manual `renderer.resize()` on mount | `resizeTo` + `ResizePlugin` handles element resizing; the current code never re-measures, so the drawing buffer (400×490) and the CSS box (400×301) disagree — the scene is squashed | `PixiApp.ts:24-42` |

### 1.6 Missing assets

`AssetManifest` points at `/assets/particles/*.png` and `/assets/displacement/*.jpg`; `public/assets/` contains **only** `illustrations/` (19 files). Every particle load 404s and falls back to `Texture.WHITE` (white squares). The uncommitted change to `src/ui/pixi/assets.ts` adds procedural texture generation as a workaround — that workaround should be generalised and kept, not discarded.

### 1.7 Non-deterministic visuals

Every scene uses `Math.random()` (`SeaScene.ts:293`, `HarborScene.ts:118`, `MarketScene.ts:122`, `SqueroScene.ts:133`, `TitleScene.ts:102`). The project has a deterministic RNG discipline (`src/core/rng.ts`, 7 named streams, `scopedRng(saveSeed, label)`) and a simulation harness that asserts determinism. Visuals must not use `Math.random()`.

### 1.8 The deepest problem: the animation is not connected to gameplay

The game is **turn-based** — 8 daylight blocks per sortie, discrete `stepSea` actions, hauls, storms, sieves. The current Pixi layer is a **real-time decorative overlay** with no relationship to game state beyond a few booleans. Nothing the player does produces motion; nothing that moves changes the game. Even if every bug above were fixed, the result would still not be "an animated game".

---

## 2. What must be kept (the golden assets)

| Asset | Why it is worth more than the code around it |
|---|---|
| `src/core/**` (types, sea, harbor, events, economy, market, campaign, rng) | Pure, deterministic, DOM-free, 936 green tests, balance-verified by `npm run sim`. **Do not touch.** |
| `src/app/store.ts` + `src/app/save/**` | Single source of truth, serialisable, versioned. Keep the save format stable; the rebuild adds **no** new saved fields. |
| `public/assets/illustrations/*.webp` (19 plates) | The game's actual visual identity: hand-coloured Venetian engravings. They become the **backdrop layers** of the new scenes, not the whole scene. |
| `src/ui/screens/squero/TeresinaBoatSvg.tsx` (1 274 lines) | A detailed, layered, parametric boat drawing — the ideal source for the animated boat actor. |
| `src/ui/screens/squero/SailPreviewSvg.tsx`, `HeraldicEmblemArt.tsx` | Same: parametric vector actors that can be re-used as Pixi `Graphics`/SVG sources. |
| `src/ui/components/svg/*` (fish, compass, barometer) | Animated counterparts are needed; these are the static reference art and the i18n'd fallback. |
| `src/i18n/**` (en/es/it) | All Pixi text and all new HUD strings come from here. |
| `src/ui/kit.tsx`, `src/styles.css`, `theme.ts` | The HUD/overlay design system. |
| `content/rules/*.json`, `content/art/manifest.json` | Tunables and the art manifest the pipeline reads. |

> **Note on `.taste-skill/direction.json`:** it describes an unrelated admin/dashboard identity ("framed-sheet", IBM Plex Sans, builder/analytics screens). It is stale relative to the shipped game. The rebuild follows the identity already in the build: engraved plate, serif display type, paper ground, era sepia grading.

---

## 3. Target architecture

### 3.1 The split

> **PixiJS renders the world. React renders the chrome.**

- **Pixi** owns every screen in the daily loop, where motion carries meaning: Title, Dawn, Sortie Prep, Sea, Market, Land, Night, Harbor, Squero, Settlement, Epilogue.
- **React (DOM)** owns the chrome and the archival surfaces: top nav, footer, HUD panels, action buttons, logbook (9 sub-screens), save/load, settings, charter (passenger cards), sail editor (heraldry), naval lab, prologue, handover, era dossiers.

This keeps the accessible, translatable, testable DOM where density matters, and puts the animation where the player actually plays.

### 3.2 New module layout

```
src/game/                        # NEW — the animated game
├── runtime/
│   ├── GameRuntime.ts           # owns THE single Application; module-level singleton promise
│   ├── SceneDirector.ts         # scene stack, async-safe swap, transition beats
│   ├── Scene.ts                 # contract: onEnter/onExit/onUpdate/onIntent
│   ├── RenderStack.ts           # bg / world / entity / ui RenderLayers
│   ├── Camera.ts                # pan, zoom, parallax, shake
│   ├── Sequencer.ts             # deterministic beat + tween engine (see 3.4)
│   └── Easing.ts
├── bridge/
│   ├── storeBridge.ts           # zustand subscribe → runtime intents (no React in hot path)
│   ├── selectors.ts             # pure GameState → ViewModel functions
│   └── intents.ts               # typed command bus (scene → game)
├── scenes/                      # one per loop phase
│   ├── TitleScene.ts  DawnScene.ts  PrepScene.ts  SeaScene.ts
│   ├── MarketScene.ts LandScene.ts  NightScene.ts HarborScene.ts
│   ├── SqueroScene.ts SettlementScene.ts EpilogueScene.ts
├── actors/
│   ├── Bragozzo.ts              # boat rig: sail states, oars, engine, lamp, hull tilt
│   ├── Harbor.ts  MarketStalls.ts  Family.ts  Gulls.ts
├── fx/
│   ├── Ocean.ts                 # TilingSprite waves + displacement
│   ├── Sky.ts                   # gradient ramp per daylight block + era
│   ├── WeatherFX.ts             # rain, fog, lightning, spray
│   ├── ParticleFX.ts            # v8-correct ParticleContainer wrappers
│   ├── EraGrade.ts              # ColorMatrixFilter per era (replaces tools/art/era-grade)
│   └── shaders/                 # custom GlProgram filters
├── ui/                          # Pixi-side widgets: gauge, compass, hold, crate, tooltip
└── assets/
    ├── manifest.ts  loaders.ts  procedural.ts
```

### 3.3 Runtime invariants (these are the fixes for §1)

1. **Exactly one `Application`**, created by a module-level `const runtimePromise = GameRuntime.create()` — created outside React entirely, so `StrictMode` cannot double-instantiate it.
2. **Exactly one `<canvas>`**, mounted once by `App.tsx` (`<GameCanvas/>`), reused for every scene. Scenes swap *contents*, never the canvas.
3. **Scene lifecycle is Pixi-owned.** React sends `Intent`s; the `SceneDirector` performs an async-safe swap with a generation token — an `onEnter` that resumes after its scene was swapped out is discarded, never resumed against a destroyed container.
4. **A scene is never destroyed while alive.** `onExit` removes children and cancels tweens; `destroy()` is only called by the director after the scene is retired for good. Scenes are re-entered by re-running `onEnter`, not by resurrecting a destroyed container.
5. **The React layer never drives Pixi.** `storeBridge` subscribes to the zustand store outside React and dispatches intents to the runtime. React re-renders do not touch Pixi objects.
6. **Resize is automatic.** `app.init({ resizeTo: container, resolution: min(dpr, 2), autoDensity: true })` via `ResizePlugin`.
7. **Deterministic visuals.** All randomness comes from `scopedRng(game.seed, 'visual')` — derived from the save seed, never captured in the save, never `Math.random()`.
8. **Asset ownership is explicit.** A texture registry owns every texture; scenes release *their own* textures; `Assets.unload()` is used, never `texture.destroy(true)`.

### 3.4 The cinematic layer — how a turn-based sim becomes a game

This is the core design decision. The game is turn-based, so a real-time loop alone will not do it. The new runtime has **two clocks**:

- **Visual clock** — continuous, 60 FPS: waves, spray, fog, lantern flicker, gull flight, rain.
- **Beat clock** — a deterministic `Sequencer` that plays *story beats* triggered by game state transitions. A beat is a scripted, skippable animation that ends by dispatching an intent or waiting for player input.

Example — a haul becomes a sequence, not a button press:

```
beat 'haul.cast'    → net swings out over the rail, line pays out      (700 ms)
beat 'haul.tension' → net rises, water drains, foam burst               (900 ms)
beat 'haul.reveal'  → catch cards arc from the net into the hold, one
                      per crate, each with a species splash              (1400 ms)
beat 'haul.confirm' → player chooses keep/release over the hold          (input)
```

Beat clock rules:

| Rule | Reason |
|---|---|
| Beats are driven by game state, not by the UI | A beat can only run once per logical transition |
| Beats are skippable (`Space` / click / reduced-motion) | The player controls pacing; the sim never waits on an animation it cannot skip |
| Beats never gate the *simulation* | `src/core` state advances independently; the beat catches up and plays the delta |
| Beats are deterministic given the same seed + inputs | Enables replay tests and screenshot tests |
| `Sequencer` is pure and unit-testable (no Pixi import) | The beat scripts are testable in Node |

The `Sequencer` is ~200 lines of internal code (no new dependency): a timeline of `{ at, duration, ease, apply, until }` entries, driven by the visual clock, with `skip()`, `pause()`, `cancel(group)` and a completion promise. This replaces the need for GSAP and keeps determinism.

### 3.5 How the sea screen becomes a game

The current `SeaTableScreen` (663 lines) becomes a Pixi scene plus a slim React HUD.

| Element | Today | Rebuild |
|---|---|---|
| Time | 8 static squares (B0…B7) | A horizon whose sky ramp, sun/moon position and colour shift across the 8 blocks; the clock advances as the boat travels |
| Position | none | The boat moves along a route on a chart: departure → zone → zone → port, with the travelled path drawn in |
| Boat | a static webp | A rigged actor: sail reefed / balanced / full, oars rowing, engine smoke (Era II+), lamp lit after block 5, hull heel into the wind, wake and spray scaled to boat speed |
| Sea | a static engraving | Animated `TilingSprite` sea with scrolling UVs, displacement filter, foam at the bow, swell that rises with the wind strength |
| Weather | a text chip | Rain / fog / lightning / spray layered onto the scene; the sky darkens; lightning flashes the hull; the screen shakes on a storm |
| Tension | a 10-segment barometer | A physical gauge with a needle that springs, plus hull instability and a creaking sound-of-motion cue (visual) as tension climbs |
| Haul | a button + a card grid | The net sequence in §3.4; the catch lands in the hold as animated crates; triage happens over the hold itself |
| Storm | two buttons | A storm cinematic: the sea rises, the sky turns, the boat heels, the player answers *lighten the boat* / *hold*, then the damage is shown on the hull |
| Return | a button | The boat sails home along the chart; the harbour lights come up; the passage is scored |

---

## 4. Implementation phases

Each phase ends with a runnable, verifiable state. Effort estimates assume one developer familiar with the codebase.

### Phase 0 — Runtime foundation *(3 days)*

Create the new runtime; do not delete the old layer yet.

- [ ] `src/game/runtime/GameRuntime.ts` — module-level singleton promise, one `Application`, `resizeTo` container, `ResizePlugin`, `resolution: min(devicePixelRatio, 2)`.
- [ ] `src/game/runtime/SceneDirector.ts` — scene registry, async-safe swap with generation token, transition beats, `destroy()` only on retirement.
- [ ] `src/game/runtime/Scene.ts` — the scene contract.
- [ ] `src/game/runtime/RenderStack.ts` — four `RenderLayer`s: `bg`, `world`, `entity`, `ui`.
- [ ] `src/game/runtime/Camera.ts` — pan/zoom/parallax/shake.
- [ ] `src/game/GameCanvas.tsx` — mounts the canvas once at the `App.tsx` shell; `aria-hidden`; resize observer.
- [ ] `src/game/assets/{manifest,loaders,procedural}.ts` — real registry with ownership; procedural fallbacks generalised from the current `assets.ts` workaround; `Assets.unload()` on release.
- [ ] `src/game/fx/ParticleFX.ts` — v8-correct `ParticleContainer` helpers (`boundsArea` set, `dynamicProperties` using `vertex` for scale).
- [ ] Delete `src/ui/pixi/scenes/**` usage from the screens (keep the files until Phase 5) and mount `<GameCanvas/>` in `App.tsx`.

**Exit criteria**
- Exactly **1** `<canvas>` and **1** WebGL context in the DOM for the whole app session, under `StrictMode` and in production builds.
- `grep` shows zero `Math.random()` in `src/game/**`.
- Zero PixiJS deprecation warnings in the console.
- A blank scene renders and survives a full navigation sweep of all 16 screens.

---

### Phase 1 — Bridge, selectors, sequencer *(3 days)*

- [ ] `src/game/bridge/storeBridge.ts` — subscribe to `useGameStore` outside React; map state deltas to intents; debounce/coalesce bursts.
- [ ] `src/game/bridge/selectors.ts` — pure `(GameState) => ViewModel` per scene. **Read-only.** No `src/core` changes beyond optional new exported helpers.
- [ ] `src/game/bridge/intents.ts` — typed command bus; the only write path into the store from the game layer.
- [ ] `src/game/runtime/Sequencer.ts` + `Easing.ts` — the beat engine from §3.4 (pure, no Pixi import).
- [ ] `src/game/runtime/loop.ts` — fixed-step visual accumulator with interpolation, decoupled from React and from the store.
- [ ] Tests: `tests/unit/game-sequencer.test.ts`, `tests/unit/game-selectors.test.ts`.

**Exit criteria**
- A beat script can be played, skipped, interrupted and resumed; unit-tested without a DOM.
- Store writes originating in the game layer are traceable to a single intent type.
- 936 existing tests still green.

---

### Phase 2 — Visual foundation *(4 days)*

- [ ] `src/game/fx/Sky.ts` — gradient ramp per daylight block × era, sun/moon arc, star field at night.
- [ ] `src/game/fx/Ocean.ts` — `TilingSprite` sea, scrolling UVs, displacement filter, wind-driven swell amplitude, foam line.
- [ ] `src/game/fx/WeatherFX.ts` — rain, fog, snow (rare), lightning, spray; each with its own particle budget.
- [ ] `src/game/fx/ParticleFX.ts` — completed: bubbles, foam, spray, splash, dust, ember, coin sparkle.
- [ ] `src/game/fx/EraGrade.ts` — `ColorMatrixFilter` per era (E1–E4) replacing the CSS-only era tint; must be equivalent to `tools/art/era-grade.ts`.
- [ ] `src/game/fx/shaders/` — one custom `GlProgram` filter: a **paper/print grain** overlay that unifies the illustrated backdrops with the rendered actors, so the two do not look pasted together.
- [ ] Parallax wiring: the 19 illustration plates are loaded as backdrop layers at 3 depths with camera-driven offsets.

**Exit criteria**
- 60 FPS at 1920×1080 on an M-series Mac with 2 000 particles live.
- Reduced-motion mode renders a static composed frame with identical information.
- The era grade is visually equivalent to the current CSS grading (side-by-side screenshots).

---

### Phase 3 — The sea loop, end to end *(7 days)* — **the centrepiece**

This is the slice that makes the game a game. Deliver it before anything else in Phase 4.

- [ ] `src/game/actors/Bragozzo.ts` — the boat actor, derived from `TeresinaBoatSvg.tsx`: rig states for `reefed | balanced | full`, rowing, engine, lamp, hull heel, wake.
- [ ] `src/game/scenes/SeaScene.ts` — chart route, boat movement between blocks, sky/time ramp, sea, weather, tension gauge, animated compass, hold.
- [ ] Beat scripts: `outbound`, `travel.block`, `haul.*`, `storm.*`, `sieve.*`, `return`, `stranded`, `sunk`.
- [ ] `src/game/ui/` — tension gauge, wind compass, hold counter, crate widget (all animated).
- [ ] React HUD: `src/ui/screens/SeaTableScreen.tsx` is reduced to the action panel (trim, heading, depth, haul, return) rendered *over* the canvas; the route-plan table, barometer, compass and hold leave the DOM and become Pixi.
- [ ] Catch triage moved onto the Pixi hold (click/choose per crate) — the DOM grid is removed.

**Exit criteria**
- A complete sortie (outbound → 2–4 hauls → storm → return → landing) is played **entirely in the canvas**, with no DOM form in the flow.
- Every `stepSea` action in `src/core/sea/sortie.ts` has a corresponding visual beat.
- The visible boat state matches the simulation state (sail, position, hold contents, tension) — verified by a test that asserts the view model against the store.

---

### Phase 4 — The rest of the loop *(7 days)*

In priority order:

- [ ] **Title** — animated sea horizon, the *Teresina* sailing, gulls, era title card, drifting fog.
- [ ] **Dawn** — the harbour at first light, the day's forecast as a weather-deck reveal.
- [ ] **Prep** — the route drawn on the chart, zone selection as map pins, the budget as a ledger.
- [ ] **Market** — the pescheria stalls, crates stacked, buyers arriving, the price ticker as an animated board.
- [ ] **Land** — the village square; the three daily actions as animated vignettes.
- [ ] **Night** — lantern light, the family, the log entry written as it happens.
- [ ] **Harbor** — the port with moored boats and gulls; landmarks as a walkable strip.
- [ ] **Squero** — the yard: sparks from the caulking iron, the boat in the cradle, the repair progress as a working part.
- [ ] **Settlement** — the season ledger as a document that fills in line by line.
- [ ] **Epilogue** — the final sea, the handover, the boat restored.

**Exit criteria**
- The full loop Title → Dawn → Prep → Sea → Market → Night → Dawn … → Settlement → Handover plays without a single un-animated phase.
- Every screen listed in `GAMEABILITY_AUDIT.md` §1.2 is covered.

---

### Phase 5 — Retire the old layer *(2 days)*

- [ ] Delete `src/ui/pixi/**` (13 files, 2 348 lines) and the four empty scaffold directories (`ui/`, `shaders/`, `events/`, `effects/`).
- [ ] Remove `<PixiCanvas>` / `<PixiGameSync>` from the six screens; remove the `plate-img relative z-10` overlays that the new scenes replace (keep them where the plate is genuinely the right thing, e.g. prologue, handover, logbook).
- [ ] Remove the duplicated `useReducedMotion` hook from `src/ui/pixi/accessibility.ts` (its `import { useEffect, useState }` sits at line 43, mid-file) and keep one implementation under `src/game/`.
- [ ] `src/ui/index.ts` — drop the re-export block.
- [ ] Remove `pixi.js` filters that are no longer used; keep the bundle under the existing 6 MB budget (currently ~334 KB gzipped).

**Exit criteria**
- No file under `src/ui/pixi/` remains; no screen imports from it.
- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` all green; bundle-budget test passes.

---

### Phase 6 — Polish, accessibility, performance *(3 days)*

- [ ] Performance: `CullerPlugin` + `cullable`/`cullArea`, particle budgets per scene, texture-atlas consolidation, `resolution` clamp, ticker paused when the tab is hidden or a React-only screen is showing.
- [ ] Accessibility: canvas `aria-hidden`; every gameplay-critical value also exposed in the React HUD; `aria-live` announcements on phase change, storm, haul and settlement; full keyboard path through every action; a visible focus ring on Pixi buttons; the existing `prefers-reduced-motion` path plus an explicit in-game setting.
- [ ] i18n: every new string in `en/es/it`; no hard-coded text in scenes.
- [ ] Documentation: `GAME_DESIGN.md` describing the beat scripts and the scene/beat contract for future maintainers.

**Exit criteria**
- Axe scan clean on every screen.
- 60 FPS sustained; 30 FPS floor on the target low-end device.
- 100 % of `src/i18n` keys present in all three languages; `npm run catalog:coverage` green.

---

## 5. Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Scope: 11 scenes is a lot | High | High | Phase 3 ships a complete sea loop first; the rest are incremental. The slice is playable on its own. |
| Visual quality below the engravings | Medium | High | The plates stay as backdrops; the paper-grain shader unifies them; actors are drawn in the same engraved register. |
| `src/core` needs changes to feed the visuals | Medium | Medium | Selectors are read-only projections. If a field is missing, add a *derived* selector, never mutate core state. |
| Save-format compatibility | Low | High | The rebuild adds **no** saved fields. If one becomes unavoidable, bump `SaveFile` version and add a migration. |
| Beat sequencer fights the simulation | Medium | Medium | The sim never waits on a beat; beats catch up on the delta. This is a hard rule in §3.4. |
| Bundle growth | Medium | Medium | No new runtime dependency; the bundle-budget test is the gate. |
| 938 tests break | Low | Medium | The rebuild is additive; the old layer is only deleted in Phase 5, behind a green build. |
| i18n coverage drift | Medium | Low | The catalog coverage gate already exists — keep it green rather than working around it. |

---

## 6. Definition of Done

The rebuild is done when:

1. The game boots with **one** canvas and **one** WebGL context, with zero console errors or PixiJS deprecation warnings.
2. A full sortie is played entirely on the canvas — boat, sea, sky, weather, nets, catch, storm, return — with no DOM form in the flow.
3. Every phase of the daily loop has an animated scene; the game never shows a screen with a bare canvas and a form.
4. The simulation is unchanged: `src/core` is byte-identical apart from additive read-only helpers, and `npm run sim` reports the same balance targets.
5. 60 FPS sustained; reduced-motion mode fully playable; Axe clean; all three languages complete.
6. `npm run typecheck`, `npm run lint`, `npm test` (938+ tests) and `npm run build` are green.
7. The obsolete `src/ui/pixi/**` layer is deleted.

---

## 7. First steps (the first two hours)

1. Create `src/game/runtime/GameRuntime.ts` with a module-level singleton and mount one canvas in `App.tsx`; remove the per-screen `<PixiCanvas>` mounts. **This alone fixes §1.2 and §1.4.**
2. Move `src/ui/pixi/scenes/SeaScene.ts` into `src/game/scenes/` with a director-owned lifecycle; fix the destroyed-container crash (§1.1) and the v8 API defects (§1.5).
3. Put the canvas **above** the plate instead of behind it and confirm the sea animation is visible (§1.3).
4. Replace `Math.random()` with `scopedRng(seed, 'visual')` (§1.7).
5. Build the `Sequencer` and script the `haul` beat (§3.4) — the first beat proves the architecture.

---

## Appendix A — Research sources

- PixiJS v8 migration guide — <https://pixijs.com/8.x/guides/migrations/v8> (ParticleContainer rework, `IParticle`, `boundsArea`)
- Particle Container (v8) — <https://pixijs.com/8.x/guides/components/scene-objects/particle-container> (`dynamicProperties` keys, `update()`, limitations)
- Resize Plugin (v8) — <https://pixijs.com/8.x/guides/components/application/resize-plugin> (`resizeTo`, `app.resize()`)
- Tiling Sprite (v8) — <https://pixijs.com/8.x/guides/components/scene-objects/tiling-sprite> (`tilePosition`, `tileScale`, `clampMargin`)
- Scene Objects (v8) — <https://pixijs.com/8.x/guides/components/scene-objects> (Container vs leaf nodes, `boundsArea`)
- Render Groups / layers / culling (v8) — <https://pixijs.com/8.x/guides/concepts/render-groups> (`RenderLayer`, `CullerPlugin`, `cullArea`)
- PixiJS v8 filters API — `node_modules/pixi.js/lib/filters/` (`BlurFilter`, `ColorMatrixFilter`, `DisplacementFilter`, `NoiseFilter` all ship in core in 8.22)
- Local typings used as ground truth — `node_modules/pixi.js/lib/scene/particle-container/shared/{Particle,ParticleContainer}.d.ts`, `node_modules/pixi.js/lib/scene/container/container-mixins/effectsMixin.mjs`

## Appendix B — PixiJS v8 corrections to apply everywhere

| v7 idiom currently in the code | v8 replacement |
|---|---|
| `dynamicProperties: { scale: true }` | `dynamicProperties: { vertex: true }` (scale lives in the vertex transform) |
| `new ParticleContainer({...})` | `new ParticleContainer({ ..., boundsArea: new Rectangle(...) })` |
| `texture.baseTexture` | `texture.source` |
| `texture.baseTexture.wrapMode = 'repeat'` | `texture.source.addressMode = 'repeat'` |
| `texture.destroy(true)` on an Assets texture | `Assets.unload(key)` |
| `renderer.render(stage)` | `renderer.render({ container, target, clear })` |
| `container.destroy()` then reuse | never reuse; the director owns destruction |
| manual resize on mount | `app.init({ resizeTo })` + `ResizePlugin` |
| `Math.random()` | `scopedRng(seed, 'visual')` |
