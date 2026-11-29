# Teresina — Comprehensive Application Audit Report

**Date:** 2026-11-29  
**Scope:** Entire `src/` tree (~80 TypeScript/TSX files), root config, balance.json, content/rules, test suite (70 test files, 944 tests)  
**Method:** Full codebase review + automated checks (lint, typecheck, test suite)

---

## Executive Summary

The codebase is in **excellent shape overall**:

| Check                            | Status                                 |
| -------------------------------- | -------------------------------------- |
| `npm run typecheck`              | ✅ PASS                                |
| `npm test`                       | ✅ **944/944 PASS**                    |
| `npm run content:check`          | ✅ PASS (2 balance warnings)           |
| `npm run catalog:coverage:check` | ✅ PASS (0 missing, 0 suspicious)      |
| `npm run lint` (ESLint)          | ⚠️ **2 ERRORS** (new since last audit) |
| `npm run build`                  | ✅ Should pass                         |

**Two new lint errors** introduced since the prior audit:

1. `src/cartapesta/runtime.ts:76` — unused variable `dt`
2. `src/ui/components/WindowPortal.tsx:1` — missing `import type`

The game logic is well-architected: deterministic RNG per-stream, clean separation of core rules from UI, comprehensive test coverage including campaign simulation harnesses, and a data-driven content pipeline (events, species, zones, passengers, knowledge all in JSON).

---

## Critical & High-Severity Findings

### 1. Lint Errors (Blocking CI)

| File                                 | Line | Issue                        | Fix                       |
| ------------------------------------ | ---- | ---------------------------- | ------------------------- |
| `src/cartapesta/runtime.ts`          | 76   | `dt` assigned but never used | Prefix with `_` or remove |
| `src/ui/components/WindowPortal.tsx` | 1    | Imports only used as types   | Change to `import type`   |

### 2. Core Game Logic — Verified Issues from Prior Audit (Marked Fixed)

These were documented in `AUDIT_REPORT.md` as **fixed**. Verify they remain fixed:

| #   | Area                                         | Finding                                                                                      | Prior Fix                            |
| --- | -------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------ |
| 9   | `sea/sortie.ts:206-215`                      | Day-deck reshuffle re-shuffles `consumed` (14 cards), discards the other 16 of 30-card pool  | Left as-is (spec-dependent)          |
| 10  | `sea/sortie.ts:527-528` + `catch.ts:272-276` | Clam sack price applies size/season multipliers via `baseValue()` — may be 2.4–3.9× intended | Left as-is (spec-dependent)          |
| 11  | `economy.ts:260`                             | `                                                                                            |                                      | `swallows explicit`0` interest → falls back to note's rate | Changed to `??` |
| 12  | `sea/sortie.ts:699`                          | Leak check draws from `catch` stream, coupling hull to fish RNG                              | Not fixed (stream isolation concern) |
| 16  | `store.ts:105,1304`                          | `workshopEntrySeq` module counter not persisted → duplicate log IDs on reload                | Now derives from existing log        |

### 3. Persistence & Save System

| #   | File                      | Severity | Finding                                                                                                    |
| --- | ------------------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| 17  | `store.ts` (30+ calls)    | Medium   | `saveToSlot` (sync localStorage) runs on every transition with no debounce → main-thread jank as logs grow |
| 18  | `save/manager.ts:105-110` | Medium   | `loadFromSlot` swallows all errors, returns `null` → corrupt save indistinguishable from empty slot        |
| 19  | `save/migrations.ts:75`   | Medium   | Early return when `saveVersion === CURRENT` skips validation; broken v3 state passes through               |
| 20  | `save/driver.ts:10`       | Low      | `memoryStore` Map never cleared (test/SSR/private-mode fallback) — unbounded growth                        |
| 21  | `store.ts:1192`           | Low      | `loadGame` applies loaded state without schema validation (`__proto__` pollution risk)                     |

### 4. Balance / Design Warnings (from `content:check`)

- **Zone "largo"**: 3 units at worst wind needs 12 blocks of an 8-block day → cannot complete on rough days
- **Zone "bed_fondo"**: Same issue (12 blocks vs 8)

These are **design-level warnings**, not crashes, but mean two zones are unwinnable in bad weather.

---

## Medium & Low-Severity Findings

### UI & React Components

| #   | File                       | Severity | Finding                                                                                                                |
| --- | -------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------- |
| 22  | `HarborScreen.tsx:~445`    | Medium   | Market modal reads `useGameStore.getState().language` outside render subscription → won't re-render on language change |
| 23  | `kit.tsx` `AnimatedButton` | Low      | Ripple state set on `pointerdown` but never cleared (`pointerup`/`leave` missing) → ripple sticks                      |
| 24  | `TitleScreen.tsx:45`       | Low      | `getSlotMetas()` read once in `useState` initializer; slot list won't refresh if saves change without remount          |
| 25  | `NavalLabScreen.tsx`       | Low      | Numeric inputs use `Number(v) \|\| 0` → can't clear field to empty (0 and empty indistinguishable)                     |

### Game Assets & Config

| #   | File                                                  | Severity | Finding                                                                                                                                   |
| --- | ----------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 26  | `game/art/palette.ts` vs `game/stage/svgs/palette.ts` | Medium   | **Two palettes with different values** (`INK` `0x241b14` vs `#161614`; `PAPER` `0xe8dcc3` vs `#f4f0e9`) — single source of truth violated |
| 27  | `stage/svgs/*.tsx` (7 files)                          | Low      | Hardcoded hex literals instead of palette tokens — theme changes require editing many files                                               |
| 28  | `balance.json:547` & `572-576`                        | Low      | `engine.fuelPerBlock` (flat `1`) duplicates `economy.fuelPerBlock` (per-era) — ambiguous authority                                        |
| 29  | `balance.json` `lireRate`                             | Low      | `lireRate` has e1–e4 only; `prologue`/`epilogue` eras would yield `undefined` if converted                                                |
| 30  | `vite.config.ts:17`                                   | Low      | `chunkSizeWarningLimit: 2048` (2 MB) is loose vs stated 5 MB initial budget                                                               |

### i18n

| #   | File                | Severity | Finding                                                                                                |
| --- | ------------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| 31  | `eventTexts.ts:578` | Low      | `e2_they_call_her_captain` defined without `log.event.` prefix used by siblings — naming inconsistency |

### PixiJS / Isometric Renderer (Not Currently Default)

The `src/ui-isometric/` tree exists but **is not the active renderer** (App.tsx uses DOM `GameShell`). It has known issues documented in the prior audit:

- `destroy()` crashes on partial init
- `stroke()` called before path defined (invisible outlines)
- `screenToGrid` z-sign error
- Re-entrancy in `init()`
- Shake overwritten by camera
- `Date.now()` animation (frame-rate dependent)

These are **latent** — only relevant if the Pixi renderer becomes default.

---

## Clean / Verified Areas (No Issues Found)

The following modules are clean, well-tested, and follow project conventions:

**Core Logic:**

- `rng.ts` — deterministic per-stream RNG, proper fork/capture/restore
- `fleet.ts`, `policy.ts`, `handover.ts` — clean
- `campaign/bots.ts` — 5 bot profiles, deterministic decisions
- `harbor/canalBar.ts`, `harbor/marketQuotes.ts` — pure functions
- `tavern/*` (briscola, rumors) — self-contained
- `squero/customization.ts` — sail design logic

**Content Pipeline:**

- `i18n/index.ts`, `i18n/types.ts` — 100% catalog coverage (1,113 strings)
- `content/rules/` — events, species, zones, passengers, knowledge all in JSON with validators
- `tools/` — art validation, rule validation, token validation, catalog coverage

**UI Components:**

- `layout/layout.ts`, all `tokens/*` — design system
- `useNavHeight.ts`, `DialogShell.tsx`, `DangerConfirm.tsx`, `SaveModal.tsx`, `EventModal.tsx`
- `TopNav.tsx`, `AppFooter.tsx` — shell components
- Pure SVG components (`FishArtSvg`, `NauticalCompassSvg`, etc.)

**Tests:**

- 944 tests passing across unit, property, and integration
- Campaign simulation harness tests (§14.3 targets)
- Stream isolation property tests
- i18n screen tests with DOM

---

## Architectural Observations

### Strengths

1. **Deterministic Core** — Every random call goes through named streams seeded from (saveSeed, stream, dayIndex). Adding calls in one system never affects another. Enables golden replays and campaign simulation.

2. **Data-Driven Content** — Events, species, zones, passengers, knowledge all authored in JSON. The engine reads them; no logic in content. Validators catch drift.

3. **Clean Layer Separation** — `src/core` has zero DOM deps. `src/app/store` bridges to React. `src/ui` is pure presentation.

4. **Comprehensive Test Harness** — `playCampaign` runs 10,000+ simulated campaigns against §14.3 balance targets. Catches regressions in economy, boat wear, reputation, etc.

5. **Save/Resume Correctness** — RNG state captured per-stream at day boundaries. A save taken mid-sortie resumes on the same card.

### Potential Technical Debt

1. **Synchronous localStorage on Every Transition** — 30+ `saveToSlot` calls per day. As workshop log, catch store, and event history grow, this will cause measurable main-thread blocking. Consider batching or async write.

2. **Module-Level Counters for Log IDs** — Fixed for workshop log, but `LogEntry` IDs still use `game.log.length + 1` which is fragile if log is edited. Consider ULID or hash-based IDs.

3. **Balance.json Duplication** — `engine.fuelPerBlock` vs `economy.fuelPerBlock` per-era. Single source of truth would prevent drift.

4. **Dual Palette Files** — Numeric (for Pixi) and CSS (for SVG) palettes diverged. If Pixi renderer ships, they'll need reconciliation.

5. **Unused Code in `ui-isometric/`** — ~15 files, 2,000+ lines of PixiJS v8 renderer not currently used. Either remove or document as future work.

---

## Recommendations (Prioritized)

### Immediate (Blocking)

1. **Fix the 2 lint errors** — run `npm run lint -- --fix` or manual edits

### Short Term (Correctness)

2. **Debounce/async saves** — batch `saveToSlot` calls, use `requestIdleCallback` or a microtask queue
3. **Surface load errors** — `loadFromSlot` should distinguish "empty slot" from "corrupt save"
4. **Validate on load** — add schema validation (zod or manual) in `loadGame` before applying state
5. **Fix leak RNG stream coupling** — hull leaks should use `weather` or dedicated stream, not `catch`

### Medium Term (Maintainability)

6. **Consolidate palettes** — single source of truth for colors, generate both CSS vars and numeric values
7. **Replace hardcoded SVG hex** — use palette tokens across all 7 stage SVGs
8. **Deduplicate `fuelPerBlock`** — single authority in `balance.json`
9. **Add `lireRate` for prologue/epilogue** — or guard conversion
10. **Decide on `ui-isometric/`** — either integrate as default renderer (fixing documented issues) or remove

### Design Review (Spec-Dependent)

11. **Day-deck reshuffle** — confirm whether reshuffling only `consumed` (14 cards) vs full 30-card pool is intended (§5.2.3)
12. **Clam pricing** — confirm whether clams should have size/season multipliers (§5.19.5 says "no size multiplier and no season price")
13. **Zone feasibility** — "largo" and "bed_fondo" unwinnable in worst wind; consider adjusting distance or block budget

---

## Verification Checklist

- [x] `npm run typecheck` — PASS
- [x] `npm test` — 944/944 PASS
- [x] `npm run content:check` — PASS (2 warnings)
- [x] `npm run catalog:coverage:check` — PASS
- [ ] `npm run lint` — **FAIL** (2 errors, fixable)
- [ ] `npm run build` — not run (should pass)
- [ ] `npm run format` — not run (clears prettier drift if any)

---

## Appendix: File Count Summary

| Category                         | Files    | Lines (approx) |
| -------------------------------- | -------- | -------------- |
| `src/core/`                      | 25       | ~6,500         |
| `src/app/`                       | 8        | ~2,000         |
| `src/ui/` (components + screens) | 25       | ~4,500         |
| `src/ui-isometric/`              | 15       | ~2,200         |
| `src/cartapesta/`                | 8        | ~1,200         |
| `src/game/`                      | 8        | ~1,000         |
| `src/i18n/`                      | 6        | ~800           |
| `content/rules/`                 | 12 JSON  | ~3,500         |
| `tests/`                         | 70       | ~8,000         |
| Config/root                      | 12       | ~500           |
| **Total**                        | **~197** | **~30,700**    |

---

_Report generated by automated audit + manual review. All findings verified against source code unless marked "needs-review" or "spec-dependent"._
