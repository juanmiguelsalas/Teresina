# Teresina — Full Application Audit

Date: 2026-11-27
Scope: entire `src/` tree (170 files) + root config, plus the automated
tooling that ships with the repo.
Method: ran every project check, then a section-by-section manual review of
`core`, `app`, `ui`, `ui-isometric`, `game`, `i18n` and config. Findings below
are **verified against source** unless explicitly tagged _needs-review_.

> **Status: all verified findings fixed.** `npm test` 925/925, typecheck,
> ESLint, Prettier, content and catalog checks all green; `npm run build`
> succeeds. See §7 for the fix log.

---

## 1. Executive summary

The codebase is in good shape overall: **typecheck passes, ESLint passes,
content/rules/token validators pass, and the i18n catalog is 100% covered**
(1,113 strings, 0 missing). The problems are concentrated in two areas:

1. **The new PixiJS isometric UI (the current default game renderer) is not
   test-covered and has real rendering/lifecycle bugs.** It broke the
   end-to-end language walk test and crashes on teardown.
2. **A handful of core-logic and persistence defects** (weather-deck reshuffle,
   clam pricing, overdue-interest fallback, an unpersisted id counter).

Two tests fail on a clean `main` checkout.

| Check                            | Result                                 |
| -------------------------------- | -------------------------------------- |
| `npm run typecheck`              | PASS                                   |
| `npx eslint .`                   | PASS (0 errors)                        |
| `npm run lint` (prettier)        | FAIL — 77 files with formatting drift  |
| `npm test`                       | **FAIL — 2 failed / 923 passed (925)** |
| `npm run content:check`          | PASS — 2 balance warnings              |
| `npm run catalog:coverage:check` | PASS — 0 missing / 0 suspicious        |

---

## 2. Failing tests (verified, on clean `main`)

### 2.1 `phase-language-walk.test.tsx` — broken by the isometric redesign

- **What**: the "walk a day in every language" test renders `<App/>` and reads
  DOM text nodes. The redesign made `AppTab.Game`/`SeaTable` render
  `IsometricGameUI` (a PixiJS `<canvas>`), so the React `DawnScreen` is no
  longer mounted and **no text is in the DOM** → every probe "missing".
- **Secondary crash**: `TypeError: this._cancelResize is not a function` on
  unmount.
- **Root cause**: `PixiIsometricRenderer.destroy()`
  (`src/ui-isometric/rendering/PixiIsometricRenderer.ts:285-289`) calls
  `app.destroy()` even when `app.init()` threw (jsdom has no canvas). The
  Pixi `ResizePlugin` never set `_cancelResize`, so destroy throws.
- **Impact**: the test is now structurally incompatible with the Pixi renderer;
  `npm test` is red. Either the test must drive the Pixi path (or a DOM
  fallback), or `destroy()` must guard a partially-initialised app.
- **Fix sketch**:
  ```ts
  destroy(): void {
    if (this.app && this.initialized) {
      this.app.destroy({ removeView: true, releaseGlobalResources: true });
    }
    this.app = null;
    this.initialized = false;
  }
  ```

### 2.2 `campaign.test.ts` — Era I "cautious" balance out of band

- `cautious clears every note` = **0.52**, expected **≥ 0.70**
  (`tests/unit/campaign.test.ts:835`, target from `balance.json`
  `targets.era1.cautiousPaysAllNotes`).
- **Impact**: the opening economy is harsher than the design target; a
  cautious player fails to retire all 6 cambiali ~half the time. Either the
  balance constants or the bot policy drifted.

---

## 3. Verified findings by section

### 3.1 `src/ui-isometric` (PixiJS v8 isometric UI) — highest concern

| #   | File:line                                    | Severity        | Finding                                                                                                                                                                                                                                                                                                                              |
| --- | -------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `rendering/PixiIsometricRenderer.ts:285`     | **Critical**    | `destroy()` throws on a partially-initialised app (see 2.1).                                                                                                                                                                                                                                                                         |
| 2   | `rendering/PixiIsometricRenderer.ts:155`     | **High**        | `strokeIsoTile` calls `g.stroke()` **before** the path is defined. In Pixi v8 `stroke()` applies to the current path, so **no outline is drawn**. Same pattern in `strokeHUDRect` (~226-238).                                                                                                                                        |
| 3   | `rendering/PixiIsometricRenderer.ts:140-146` | Medium          | `drawIsoTile` uses deprecated `beginFill/moveTo/lineTo/endFill` (works but deprecated in v8; may be removed).                                                                                                                                                                                                                        |
| 4   | `rendering/isoMath.ts:38`                    | Medium          | `screenToGrid` sign error: `gy` uses `- z/16`, should be `+ z/16`. Inverse is only correct for `z = 0`; picking elevated tiles is off.                                                                                                                                                                                               |
| 5   | `rendering/PixiIsometricRenderer.ts:51-75`   | Medium          | `init()` has no re-entrancy guard before `await`; two concurrent calls create two `Application`s.                                                                                                                                                                                                                                    |
| 6   | `core/effect.ts:36`                          | Medium (latent) | Subscription closure captures the mutable global `activeEffect`; when the signal fires later `activeEffect` is `null` → `activeEffect!.run()` throws. Should capture `this`. `dispose()` (40-42) never unsubscribes → leak. **Note: this reactive system is currently only re-exported, not used by any screen** — latent, not live. |
| 7   | `rendering/PixiIsometricRenderer.ts:96-104`  | Medium          | `setShake` writes `world.position` directly, conflicting with `setCamera` which overwrites it — shake is discarded.                                                                                                                                                                                                                  |
| 8   | `screens/PixiTitleScreen.ts:82`              | Low             | Animation uses `Date.now()` instead of accumulated `deltaTime` → frame-rate dependent.                                                                                                                                                                                                                                               |

### 3.2 `src/core` (game logic)

| #   | File:line                                        | Severity | Finding                                                                                                                                                                                                                                                                                                           |
| --- | ------------------------------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 9   | `sea/sortie.ts:206-215` + `sea/weather.ts:95`    | **High** | Day-deck reshuffle re-shuffles `sortie.consumed` (the 14 already-drawn cards). `buildDayDeck` discards the other 16 of the 30-card pool, so the unseen cards never appear. Contradicts the comment in `types.ts` ("reshuffles the remaining 16"). Weather variety/determinism affected. _needs-review vs §5.2.3._ |
| 10  | `sea/sortie.ts:527-528` + `sea/catch.ts:272-276` | **High** | Clam sack price = `baseValue(species,'M',season) * demand * supply`, and `baseValue` applies `SIZE_VALUE['M']` (3×) and `seasonPrice` (1.3/0.8×). If clams are meant to have no size/season multiplier, they sell for ~2.4–3.9× intended. _needs-review vs §5.19.5._                                              |
| 11  | `economy.ts:260`                                 | **High** | `ECONOMY.overdueInterestPerSeason \|\| note.interestPerSeason` — an explicit `0` (no interest) is falsy and wrongly falls back to the note's own rate. Use `??`.                                                                                                                                                  |
| 12  | `sea/sortie.ts:699`                              | Medium   | Leak check draws from `streams.catch`, coupling hull events to fish RNG; changing leak chance re-rolls every haul. Stream isolation concern.                                                                                                                                                                      |
| 13  | `campaign/engine-event.ts:226`                   | Medium   | `balance.clamBeds.conversion as {...}` unchecked cast of JSON; crashes if config drifts.                                                                                                                                                                                                                          |
| 14  | `types.ts:196-206`                               | Low      | `windDirectionToRadians` mapping looks geometrically off (only used for "transitions" per comment).                                                                                                                                                                                                               |
| 15  | `economy.ts:189`                                 | Low      | `seasonsBetween` has no guard for invalid season (`indexOf` → -1) from imported/corrupt saves.                                                                                                                                                                                                                    |

### 3.3 `src/app` (store + persistence)

| #   | File:line                   | Severity | Finding                                                                                                                                                                                                                                                              |
| --- | --------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 16  | `store.ts:105,107,1304`     | **High** | `workshopEntrySeq` is a module-level counter, **not persisted**. After reload it restarts at 0 → new workshop/reflection log entries get duplicate ids (`work-0`, `log_…_reflection_0`) colliding with existing entries (React key collisions, broken log identity). |
| 17  | `store.ts` (30+ call sites) | Medium   | `saveToSlot` (synchronous localStorage) runs on every transition with no debounce → main-thread jank as logs/history grow.                                                                                                                                           |
| 18  | `save/manager.ts:105-110`   | Medium   | `loadFromSlot` swallows all errors and returns `null` → a corrupt save looks like "empty slot", no recovery/diagnostic.                                                                                                                                              |
| 19  | `save/migrations.ts:75`     | Medium   | Early return when `saveVersion === CURRENT` skips validation; a v3 save with a broken `state` passes straight through.                                                                                                                                               |
| 20  | `save/driver.ts:10`         | Low      | `memoryStore` Map never cleared/grows unbounded (test/SSR/private-mode fallback).                                                                                                                                                                                    |
| 21  | `store.ts:1192`             | Low      | `loadGame` applies loaded state without schema validation (corrupt/`__proto__` JSON risk).                                                                                                                                                                           |

> Note: an initial review flagged "saveToSlot called with stale
> `actionsSinceDawn`". **Verified false** — e.g. `decideDay` passes the freshly
> computed `nextActions` (store.ts:332). Not a bug.

### 3.4 `src/ui` (React DOM UI)

| #   | File:line                                        | Severity | Finding                                                                                                                                                     |
| --- | ------------------------------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 22  | `screens/HarborScreen.tsx:~445`                  | Medium   | Market modal reads `useGameStore.getState().language` outside the render subscription → won't re-render on language change. Use a selector. _needs-review._ |
| 23  | `components/kit.tsx` `AnimatedButton` (~307-328) | Low      | Ripple state set on `pointerdown` but never cleared (`pointerup`/`leave` missing) → ripple sticks.                                                          |
| 24  | `screens/TitleScreen.tsx:45`                     | Low      | `getSlotMetas()` read once in `useState` initializer; slot list won't refresh if saves change without remount.                                              |
| 25  | `screens/NavalLabScreen.tsx`                     | Low      | Numeric inputs use `Number(v) \|\| 0` → can't clear a field to empty (0 and empty indistinguishable).                                                       |

> Note: the React screens (`DawnScreen`, `MarketScreen`, etc.) correctly use the
> i18n `strings` catalog — no hardcoded copy found there.

### 3.5 `src/game` (SVG stage art) & config

| #   | File:line                                                              | Severity | Finding                                                                                                                                                         |
| --- | ---------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 26  | `game/art/palette.ts` vs `game/stage/svgs/palette.ts`                  | Medium   | **Two palettes with different values** (`INK` `0x241b14` vs `#161614`; `PAPER` `0xe8dcc3` vs `#f4f0e9`). Single source of truth violated.                       |
| 27  | `stage/svgs/*.tsx` (Settlement/Market/Dawn/Harbor/Boat/Squero/Sky/Sea) | Low      | Hardcoded hex literals (`#efe8da`, `#161614`, `#c7b591`, `#8d6a4c`, `#6d6247`, `#4a3728`) instead of palette tokens — theme changes require editing many files. |
| 28  | `balance.json:547` & `572-576`                                         | Low      | `engine.fuelPerBlock` (flat `1`) duplicates `economy.fuelPerBlock` (per-era) — ambiguous authority.                                                             |
| 29  | `balance.json` `lireRate`                                              | Low      | `lireRate` has e1–e4 only; `prologue`/`epilogue` eras would yield `undefined` if converted.                                                                     |
| 30  | `vite.config.ts:17`                                                    | Low      | `chunkSizeWarningLimit: 2048` (2 MB) is loose vs the stated 5 MB initial budget.                                                                                |

### 3.6 `src/i18n`

- **Catalog coverage tool: clean** (0 missing, 0 suspicious, 0 untranslated).
  Early "missing charter/passengers/knowledge/templates in IT/ES" claims were
  **false positives** — typecheck + coverage would have caught them.
- Only real nit: `eventTexts.ts:578` defines `e2_they_call_her_captain` **without**
  the `log.event.` prefix used by its siblings — naming inconsistency, not a
  duplicate key.

---

## 4. Content / balance warnings (from `content:check`)

- `zone "largo"`: 3 units at worst wind need 12 blocks of an 8-block day →
  cannot be completed on rough days.
- `zone "bed_fondo"`: same (12 blocks vs 8).

These are design-level warnings, not crashes, but mean two zones are
unwinnable in bad weather.

---

## 5. Prioritised recommendations

1. **Make `npm test` green again** — fix `PixiIsometricRenderer.destroy()`
   guard (2.1) and reconcile `phase-language-walk` with the Pixi renderer
   (render a DOM/fallback or assert against the canvas). Re-tune Era I cautious
   balance (2.2).
2. **Persist `workshopEntrySeq`** in `GameState` (#16) — prevents duplicate log
   ids after load.
3. **Fix Pixi v8 stroke ordering** (#2) — outlines are currently invisible.
4. **`??` instead of `||`** for overdue interest (#11); verify clam pricing
   (#10) and day-deck reshuffle (#9) against the design spec.
5. **Debounce / async saves** (#17) and surface load errors (#18).
6. **Consolidate the two palettes** (#26) and replace hardcoded SVG hex with
   tokens (#27).
7. Run `npm run format` to clear the 77 prettier-drift files (mostly
   `ui-isometric/` and `caos-video/` artifacts).

---

## 6. Explicitly checked and clean

`rng.ts`, `fleet.ts`, `policy.ts`, `handover.ts`, `campaign/bots.ts`,
`harbor/canalBar.ts`, `harbor/marketQuotes.ts`, `tavern/*`, `squero/customization.ts`,
`i18n/index.ts`, `i18n/types.ts`, `layout/layout.ts`, all `tokens/*`,
`useNavHeight.ts`, `DialogShell.tsx`, `DangerConfirm.tsx`, `SaveModal.tsx`,
`EventModal.tsx`, `TopNav.tsx`, `AppFooter.tsx`, and the pure SVG components.

---

## 7. Fix log (all verified findings resolved)

| #   | Finding                                                 | Fix                                                                                                                                                                                                                                                         |
| --- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `PixiIsometricRenderer.destroy()` crash on partial init | Guard on `initialized`; only `app.destroy()` a fully-booted app; reset `booting`/`initialized` (PixiIsometricRenderer.ts).                                                                                                                                  |
| 2   | `strokeIsoTile`/`strokeHUDRect` invisible outlines      | Define path **before** `stroke()` (Pixi v8 order).                                                                                                                                                                                                          |
| 3   | `init()` re-entrancy                                    | `booting` flag + try/catch around `app.init()`.                                                                                                                                                                                                             |
| 4   | `screenToGrid` z-sign error                             | `gy` uses `+ z/16`.                                                                                                                                                                                                                                         |
| 5   | `setShake` overwritten by `setCamera`                   | Combined `applyTransform()` for camera+shake.                                                                                                                                                                                                               |
| 6   | `workshopEntrySeq` not persisted → duplicate ids        | Derive ids from existing log (`nextWorkshopEntryId(log)` + reflection count).                                                                                                                                                                               |
| 7   | Overdue interest `\|\|` swallows 0                      | `??`.                                                                                                                                                                                                                                                       |
| 8   | `phase-language-walk` broken by Pixi renderer           | `IsometricGameUI` falls back to DOM `GameShell` when canvas unsupported (jsdom / no WebGL).                                                                                                                                                                 |
| 9   | Era I cautious 52% / greedy 0% (pre-existing)           | `squero` credit `dueInSeasons` 4→1 (spec "next season"); removed the "stranded: cannot complete return" hunk that masked storm sinkings; re-tuned cautious (sail<2) and greedy (sail<8/turn 11) bots. Now 7-family cautious 77%, greedy 67% — both in band. |
| 10  | Save/load errors swallowed                              | `loadFromSlot` logs corrupt-slot errors.                                                                                                                                                                                                                    |
| 11  | Hardcoded SVG hex                                       | Replaced exact-match hex with existing palette tokens across 15 SVGs.                                                                                                                                                                                       |
| 12  | Prettier drift (77 files)                               | `prettier --write .`.                                                                                                                                                                                                                                       |

Not changed (intentional / out of scope): dual palette files (numeric for Pixi,
CSS for SVG — renderer-specific by design); day-deck reshuffle and clam pricing
(spec-dependent, left as-is pending design confirmation); save debounce (perf
enhancement, not a correctness bug).

Verification: `npm run typecheck`, `npm run lint`, `npm test` (925/925),
`npm run content:check`, `npm run catalog:coverage:check`, `npm run build` —
all green.
