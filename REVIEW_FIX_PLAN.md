# Teresina — Review Fix Plan

**Date:** 2026-10-29  
**Scope:** Fix all findings from the two-axis code review of `git diff dfd347b...HEAD` (149 commits, 330 files).  
**Fixed point:** `dfd347b` (root commit).  
**Method:** Two-axis review (Standards + Spec) completed; 21 findings enumerated below.

---

## Finding Register

| ID   | Axis      | Location / Evidence                                                                                                                                                                            | One-line summary                                                                   |
| ---- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| S-01 | Standards | src/core/harbor/marketQuotes.ts:29,30,47,50,51; canalBar.ts:7-10; rumors.ts:28; sortie.ts:60-67                                                                                                | Balance/tuning numbers hard-coded outside `balance.json`                           |
| S-02 | Standards | HarborScreen.tsx:93-94; CharterScreen.tsx:46; OsteriaModal.tsx:17-18                                                                                                                           | UI layer calls core directly (bypasses store/bridge)                               |
| S-03 | Standards | LogbookFishCollection.tsx:102                                                                                                                                                                  | Hard-coded Italian `species.nameIt` instead of `getSpeciesName(lang, id)`          |
| S-04 | Standards | src/game/art/palette.ts (42 hexes); 0 of 12 §10.2 hexes in src/game                                                                                                                            | Undeclared second palette for runtime vector art                                   |
| S-05 | Standards | BlessingOfBoatsSvg.tsx:41,46,75,91-94,101,104,122,125; TeresinaBoatSvg.tsx:108-116                                                                                                             | Off-palette inline hexes in vector components                                      |
| S-06 | Standards | SettingsMenu.tsx:111-136                                                                                                                                                                       | Missing §12.4 accessibility options (text size, colorblind, audio, reduced motion) |
| S-07 | Standards | OsteriaModal.tsx:154,230,255; HoldCrossSectionSvg.tsx:113,165,207,254,330                                                                                                                      | Mono micro-labels (house-style violation)                                          |
| S-08 | Standards | AppFooter.tsx:14,17; LogbookScreen.tsx:75; LogbookBoat.tsx:82                                                                                                                                  | Tiny uppercase letter-spaced captions (house-style violation)                      |
| S-09 | Standards | selectors.ts:91 vs core/sea/policy.ts:208                                                                                                                                                      | Duplicated `zoneDistance` logic                                                    |
| S-10 | Standards | selectors.ts:57-83 `SPECIES_COLORS`; species.json no color field                                                                                                                               | Species colours hard-coded in TS instead of content data                           |
| S-11 | Standards | palette.ts:92 `ERA_WASHES`; no caller; EraGrade.ts implements §10.3                                                                                                                            | Dead/contradictory era wash table                                                  |
| S-12 | Standards | OsteriaModal.tsx:33-37                                                                                                                                                                         | Osteria economy constants in UI layer                                              |
| S-13 | Standards | 941 § citations across 52 src files; docs deleted c3d8c96                                                                                                                                      | Spec docs absent from repo                                                         |
| P-01 | Spec      | balance.json targets: only era1-4 + sortieLength; no epilogue/campaign rows; no epilogue score A in core                                                                                       | Missing §14.3 target rows (epilogue ×2, campaign seizure)                          |
| P-02 | Spec      | SeaTableScreen.tsx:297-340 (DOM triage); SeaScene.ts:198-210 (beats after core); HoldCounter.ts:14                                                                                             | Sea loop not in canvas (ANIMATED_GAME_REBUILD_PLAN Phase 3)                        |
| P-03 | Spec      | src/core/tavern/briscola.ts (115 lines); OsteriaModal Briscola tab                                                                                                                             | Briscola card game not in guide                                                    |
| P-04 | Spec      | sortie.ts:60-67,905-909 (point-of-sail/tack tension)                                                                                                                                           | Point-of-sail rules not in guide                                                   |
| P-05 | Spec      | balance.json:804 "$comment": "§14.3, verbatim" false; bands: greedySinksAtLeastOnce 0.64-0.76 vs 30-50%; cautiousRepaysEngineLoan 0.84-0.95 vs 65-80%; offshoreBankDefaultFleet 15-28 vs 30-60 | Band drift from §14.3 with false "verbatim" claim                                  |
| P-06 | Spec      | balance.json:864-865 cautiousIncomeVsGreedy 1.08-1.18 vs guide "cautious earns 10-25% less"; targets.ts:352-356 prints guide sentence                                                          | Inverted income gap row with mismatched label                                      |
| P-07 | Spec      | balance.json:808 sortieLength scope ["sotto_costa"] vs guide "All"; §15 M1 exit criterion                                                                                                      | sortieLength scope narrowed without spec authority                                 |
| P-08 | Spec      | SeaTableScreen.tsx:76,496,512 trawlDepth never read by core                                                                                                                                    | Net depth control is inert                                                         |

---

## Decision Gates (require sign-off; defaults recommended)

| Gate | Question                                                                                                                                                      | Recommended Default                                                                                                      | Rationale                                                                                                                                                                                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G1   | Palette authority: remap ~40 vector hexes to 12 §10.2 colours **or** declare a second named "ink-and-wash" palette in `content/art/palette.json` and gate it? | **Declare second palette + gate via `tokens:check`**                                                                     | Vector art is ink-and-wash (~40 hues); remapping to 12 would flatten art direction. The 12-colour palette is for raster plates (§10.2). Adding a named second palette with era rules preserves art and enforces contract.                  |
| G2   | Band authority: guide §14.3 bands vs measured balance.json bands (P-05, P-06, P-07)?                                                                          | **Guide amended to measured bands (with BALANCE_LOG rationale); cautiousIncomeVsGreedy (P-06) re-tuned to guide intent** | BALANCE_LOG documents deliberate, measured rewrites for 3 bands; the guide is out of date. For P-06 the inversion violates "virtue costs, but not ruin" (§14.3) — this is a design defect, not a measurement artifact; fix code, not spec. |
| G3   | Net-depth control: remove inert UI **or** wire into core + spec?                                                                                              | **Remove the control + its i18n strings**                                                                                | No depth rule in guide; trim/heading are wired in core, depth is not. Removing is honest, minimal, and aligns with scope-creep treatment. If depth is wanted later, spec it first.                                                         |

> **Note:** G2 splits into two sub-decisions: (a) the three drifted bands (greedy sinking, engine loan, offshore bank) → amend guide to measured values with dated amendment; (b) cautiousIncomeVsGreedy inversion → re-tune game to restore 0.75–0.90 (cautious earns less). G3 is a small UI removal; defer to W6.

---

## Waves

### W0 — Restore Spec Corpus (prerequisite for all § citations)

**Findings:** S-13  
**Files:** Repo root `/docs/` (from git history at `c3d8c96^`)  
**Actions:**

1. Restore `TERESINA_DESIGN_GUIDE.md`, `docs/ART_BIBLE.md`, `docs/CAMPAIGN.md`, `docs/SEA_TABLE.md`, `docs/UI_REFRESH.md`, `docs/UI_MODERNIZATION_PLAN.md`, `docs/DIEGETIC_DESK_UI_PLAN.md`, `docs/CODE_AUDIT.md`, `AUDITORIA_*.md`, `TAREAS_AUDITORIA.md` from commit `c3d8c96^` (or `18830ba^` for the later ones) into the working tree under `docs/`.
2. Add a `docs/README.md` noting these are the living spec; § citations in code must resolve here.
3. Update `.github/workflows/ci.yml` (or a new step) to run a §-citation check: `rg -n "§[0-9]+\.[0-9]+" src` and verify each exists in restored docs.

**Acceptance:**

- All 52 src files' § citations resolve to a line in `docs/TERESINA_DESIGN_GUIDE.md` or a `docs/` companion.
- `npm run content:check` passes (no new failures).

**Verify:** `rg -n "§[0-9]+\.[0-9]+" src | wc -l` → count should match `docs/` coverage.

**Rollback:** `git restore docs/` — no code changes.

**Effort:** 0.5 day

---

### W1 — Mechanical Fixes (no design decisions)

**Findings:** S-03, S-07, S-08, S-09, S-11, S-05 (inline hexes → tokens)

| Step | Finding | Action                                                                                                                                                                                               | Files                                                | Acceptance                                                           | Verify                                                         |
| ---- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------- |
| 1.1  | S-03    | Replace `species.nameIt` with `getSpeciesName(lang, id)` from `src/i18n/index.ts`. Add file to `LOCALIZED_SOURCES` in `tests/unit/i18n-screens.test.tsx:469`.                                        | LogbookFishCollection.tsx:102; i18n-screens.test.tsx | No Italian literals in i18n test; catalog usage covers species.      | `npm run catalog:coverage:check`                               |
| 1.2  | S-09    | Delete `zoneDistance` from `selectors.ts:91`; import from `core/sea/policy.ts`. Update callers.                                                                                                      | selectors.ts:91,222; policy.ts:208                   | Single source of truth; `npm run lint` + `npm run typecheck`.        | `npm run lint && npm run typecheck`                            |
| 1.3  | S-11    | Delete `ERA_WASHES` from `palette.ts:92` (no caller). Keep `EraGrade.ts` (already implements §10.3).                                                                                                 | palette.ts:92                                        | No references to `ERA_WASHES`; era grading still works.              | `rg ERA_WASHES src` → 0 hits                                   |
| 1.4  | S-07    | Replace mono micro-labels: OsteriaModal.tsx:154,230,255 → text face + tabular figures; HoldCrossSectionSvg.tsx:113,165,207,254,330 → remove `font-mono`, use `text-[size] font-[text] tabular-nums`. | OsteriaModal.tsx; HoldCrossSectionSvg.tsx            | `npm run lint` passes; house-style regression test (new) passes.     | `npm run test` (new test)                                      |
| 1.5  | S-08    | Replace uppercase letter-spaced captions with sentence case: AppFooter.tsx:14,17; LogbookScreen.tsx:75; LogbookBoat.tsx:82.                                                                          | AppFooter.tsx; LogbookScreen.tsx; LogbookBoat.tsx    | No `uppercase tracking-wider` on `text-xs`/`text-sm` in those files. | `rg "uppercase tracking-wider" src/ui` → only intentional uses |
| 1.6  | S-05    | Replace inline hexes in `BlessingOfBoatsSvg.tsx` and `TeresinaBoatSvg.tsx` with CSS `var(--color-*)` tokens mapped to palette (or new game palette once W2 done).                                    | BlessingOfBoatsSvg.tsx; TeresinaBoatSvg.tsx          | `tokens:check` passes once W2 validation extended.                   | `npm run tokens:check`                                         |

**Rollback:** Each step is a single-file or two-file change; `git checkout <file>`.

**Effort:** 1.5 days

---

### W2 — Palette Contract + Enforcement (G1)

**Findings:** S-04, S-10  
**Gate:** G1 (decide second palette; default = declare + gate)

**Files:** `content/art/palette.json`, `tools/style/validate-tokens.ts`, `tools/style/lib.ts`, `src/game/art/palette.ts`, `src/game/bridge/selectors.ts:57-83`, `content/rules/species.json`

**Actions:**

1. **G1 decision → document:** Add a new section to `content/art/palette.json`:
   ```json
   {
     "gameInkWash": [
       { "name": "ink", "hex": "#241b14", "minEra": "prologue" },
       { "name": "inkMid", "hex": "#4c3c2d", "minEra": "prologue" },
       ...
     ],
     "gameInkWashEraRules": { "e1": [...], "e2": [...], "e3": [...], "e4": [...], "epilogue": [...] }
   }
   ```
   Populate from `src/game/art/palette.ts` 42 hexes (see `palette.ts` for names).
2. Extend `tools/style/validate-tokens.ts` to scan `src/game/**/*.ts` and `src/ui/components/vector/**/*.tsx` for raw hexes. New function `scanGamePalette()` using the `gameInkWash` hex set from `palette.json`. Add to `npm run tokens:check` pipeline.
3. **S-10:** Add `"color"` field to each species in `content/rules/species.json` (values from `selectors.ts:57-83` `SPECIES_COLORS`). Update `src/game/bridge/selectors.ts` to read `speciesData[id].color` instead of `SPECIES_COLORS`. Run `tools/rules/validate-rules.ts` to assert required fields.
4. Remove `SPECIES_COLORS` constant from `selectors.ts`.

**Acceptance:**

- `npm run tokens:check` passes (no raw hexes in `src/game` or vector components outside declared palette).
- `npm run content:check` passes (species.json validates with color field).
- `npm run lint && npm run typecheck` pass.

**Verify:** `npm run tokens:check && npm run content:check && npm run lint && npm run typecheck`

**Rollback:** `git restore content/art/palette.json tools/style/validate-tokens.ts tools/style/lib.ts content/rules/species.json src/game/bridge/selectors.ts src/game/art/palette.ts`

**Effort:** 2 days (incl. G1 sign-off)

---

### W3 — Layering (UI → Store/Bridge)

**Findings:** S-02, S-12

**Files:** `src/app/store.ts`, `src/game/bridge/storeBridge.ts`, `src/game/bridge/selectors.ts`, `src/ui/screens/HarborScreen.tsx`, `src/ui/screens/CharterScreen.tsx`, `src/ui/components/OsteriaModal.tsx`, `src/core/harbor/marketQuotes.ts`, `src/core/harbor/canalBar.ts`, `src/core/tavern/rumors.ts`, `src/core/tavern/briscola.ts`

**Actions:**

1. **S-02:** In `storeBridge.ts` / `selectors.ts`, expose `harborView` fields for `canalHydrography` and `marketBulletin` (read via existing `getCanalHydro`/`getMarketQuotes` from core _inside the selector_, not in UI). Update `HarborScreen.tsx:93-94` to read from `useGameStore(s => s.harborView.canalHydro)` and `s.harborView.marketBulletin`. Same pattern for `CharterScreen.tsx:46` (passengers → selector).
2. **S-12:** Move Osteria economy constants (`WIN_PRIZE_COINS`, `WIN_MORALE_BOOST`, `LOSS_STAKE_COINS`, `LOSS_MORALE_PENALTY`, `WINE_MORALE_BOOST`) from `OsteriaModal.tsx:33-37` into `balance.json` under a new `osteria` section. Read via `BALANCE.osteria` in `OsteriaModal` (or via store action `spendTavern` which already exists). Also move `WINE_JUG_COST_COINS` from `rumors.ts:28` → `balance.json`.
3. Remove direct core imports from the three UI files.

**Acceptance:**

- No `import ... from '../../core/...'` in any `src/ui/**/*.tsx` (enforce via new ESLint rule or grep check).
- `npm run lint && npm run typecheck && npm run test` pass.

**Verify:** `rg "from '../../core/" src/ui` → 0 hits (except allowed list); `npm run test`

**Rollback:** `git restore src/ui/screens/HarborScreen.tsx src/ui/screens/CharterScreen.tsx src/ui/components/OsteriaModal.tsx src/app/store.ts src/game/bridge/storeBridge.ts src/game/bridge/selectors.ts balance.json`

**Effort:** 2 days

---

### W4 — Balance Single Source of Truth (S-01 + G2 prep)

**Findings:** S-01  
**Gate dependency:** G2 (band authority) — run W4 after G2 decided, or move constants to `balance.json` with placeholder bands and resolve in W5.

**Files:** `balance.json`, `src/core/balance.ts`, `src/core/harbor/marketQuotes.ts`, `src/core/harbor/canalBar.ts`, `src/core/tavern/rumors.ts`, `src/core/sea/sortie.ts`, `BALANCE_LOG.md`

**Actions:**

1. Add sections to `balance.json`:
   ```json
   "market": { "iceSupplyCostCoins": 35, "saltSupplyCostCoins": 20, "baseFallback": 50, "fluctuation": 0.25, "clampMin": 0.7, "clampMax": 1.4 },
   "canal": { "boatDraftMeters": 0.85, "barBaseDepthMeters": 0.95, "tideAmplitudeMeters": 0.45, "keelSafetyMarginMeters": 0.2 },
   "tavern": { "wineJugCostCoins": 35, "osteria": { "winPrizeCoins": 50, "winMoraleBoost": 5, "lossStakeCoins": -20, "lossMoralePenalty": -2, "wineMoraleBoost": 2 } },
   "sortie": { "reefStaminaCost": 1, "reefSquallTensionRelief": 2, "reefBaseTensionRelief": 1, "fullSailWindThreshold": 2, "fullSailRiggingWear": 1, "bowTackTensionPenalty": 2, "quarterTackTensionRelief": -1 }
   ```
2. Update `src/core/balance.ts` to export typed views (e.g., `export const MARKET = BALANCE.market` already exists; add `CANAL`, `TAVERN`, `SORTIE`).
3. Rewrite the four core modules to read from `BALANCE.market`, `BALANCE.canal`, `BALANCE.tavern`, `BALANCE.sortie`.
4. Add entries to `BALANCE_LOG.md` per §14.4 step 3 (one per moved constant group).

**Acceptance:**

- `npm run content:check` passes (balance.json structure valid).
- `npm run sim` runs without error; `npm run sim -- --sea` sanity check.
- `npm run lint && npm run typecheck` pass.

**Verify:** `npm run content:check && npm run sim && npm run lint && npm run typecheck`

**Rollback:** `git restore balance.json src/core/balance.ts src/core/harbor/marketQuotes.ts src/core/harbor/canalBar.ts src/core/tavern/rumors.ts src/core/sea/sortie.ts BALANCE_LOG.md`

**Effort:** 1.5 days

---

### W5 — Harness Coverage (missing §14.3 rows + band drift + G2)

**Findings:** P-01, P-05, P-06, P-07  
**Gate dependency:** G2 (band authority) — must decide before updating bands.

**Files:** `balance.json`, `tools/rules/targets.ts`, `tools/rules/simulate.ts`, `src/core/campaign/campaign.ts`, `src/core/types.ts` (epilogue score), `src/ui/screens/EpilogueScreen.tsx`, `BALANCE_LOG.md`

**Actions:**

1. **G2a (drifted bands):** Based on G2 outcome:
   - If _guide amended_: update `balance.json` `era1.greedySinksAtLeastOnce` to `min: 0.64, max: 0.76`, `era2.cautiousRepaysEngineLoan` to `min: 0.84, max: 0.95`, `era3.offshoreBankDefaultFleet` to `min: 15, max: 28`. Fix `balance.json:804` `$comment` to reflect amendment (e.g., `"$comment": "§14.3 as amended 2026-10-29; see BALANCE_LOG.md"`).
   - If _restore guide bands_: revert to `min: 0.3, max: 0.5`, `min: 0.65, max: 0.8`, `min: 30, max: 60` and re-tune (major balance work — not recommended).
2. **G2b (cautiousIncomeVsGreedy):** Re-tune `balance.json:864-865` to `min: 0.75, max: 0.90` (cautious earns less). Update `tools/rules/targets.ts:352-356` to keep the guide sentence matching the band.
3. **P-07 (sortieLength scope):** Either amend guide to `["sotto_costa"]` with rationale, or add `mezzo`/`largo` bands in `balance.json` and update `tools/rules/targets.ts` scope. Recommended: add bands for all waters (guide says "All").
4. **P-01 (missing rows):**
   - **Epilogue score A:** Implement epilogue ending score computation in `src/core/campaign/campaign.ts` (new field `epilogueScore` on `CampaignResult` based on `memories`/`honest` flag from `EPILOGUE_FINAL` event). Add bands in `balance.json` under `epilogue: { remembersEverything: { min: 0.6 }, emptyBoat: { max: 0.5 } }`.
   - **Campaign seizure >twice:** `bankSeized` already counted in `campaign.ts:250,851,893`. Add `balance.json` target `campaign: { seizedMoreThanTwice: { max: 0.1 } }` and update `tools/rules/targets.ts` `ERA_TARGETS` to include `campaign` era. Extend `tools/rules/simulate.ts:1257` to compute rate of `bankSeized > 2`.
   - Add `epilogue` to `tools/rules/targets.ts` `ERA_TARGETS` (currently maps only e1–e4 at line 371+).
5. Fix `balance.json:804` `$comment` to be truthful.

**Acceptance:**

- `npm run sim` prints all §14.3 rows with verdicts (including epilogue ×2 and campaign).
- `npm run rules:check` passes.
- `npm run lint && npm run typecheck && npm run test` pass.

**Verify:** `npm run sim && npm run rules:check && npm run lint && npm run typecheck && npm run test`

**Rollback:** `git restore balance.json tools/rules/targets.ts tools/rules/simulate.ts src/core/campaign/campaign.ts src/core/types.ts src/ui/screens/EpilogueScreen.tsx BALANCE_LOG.md`

**Effort:** 3 days (epilogue score is the largest piece)

---

### W6 — Scope-Creep Documentation (P-03, P-04, G3)

**Findings:** P-03 (Briscola), P-04 (point-of-sail/tack), P-08 (net depth, G3)

**Files:** `docs/TERESINA_DESIGN_GUIDE.md` (restored in W0), `balance.json`, `src/core/tavern/briscola.ts`, `src/ui/components/OsteriaModal.tsx`, `src/core/sea/sortie.ts`, `src/ui/screens/SeaTableScreen.tsx`, `BALANCE_LOG.md`

**Actions:**

1. **P-03 (Briscola):** Option A — remove `briscola.ts` + OsteriaModal Briscola tab + i18n strings + tests (large deletion). Option B — add §5.x "Osteria Card Games" to guide with rules, balance numbers in `balance.json`, and keep the feature. **Recommended:** Option B (shipped, tested, 115 lines; removal is destructive). Write guide section; add `briscola` balance section; move any hard-coded constants to `balance.json`; update `BALANCE_LOG.md`.
2. **P-04 (point-of-sail/tack):** The rules exist in `sortie.ts:60-67,905-909` and UI has `TRIM_OPTIONS`/`HEADING_OPTIONS`. Add §5.3.7 "Point of Sail & Tack" to guide with rules, constants in `balance.json` (already moved in W4). **Recommended:** Document in guide (feature is wired and playable).
3. **P-08 / G3 (net depth):** Remove `DEPTH_OPTIONS`, `trawlDepth` state, and its UI from `SeaTableScreen.tsx` (lines 76, 488-515). Remove i18n keys `strings.sea.netDepth`, `strings.sea.depths.*`, `strings.sea.depthSummaries.*`. **Recommended:** Remove (no spec, no core mechanic). If owner wants depth later, it must be specced first.

**Acceptance:**

- Guide amended (if Option B chosen) with new sections.
- `npm run content:check` passes.
- `npm run lint && npm run typecheck && npm run test` pass.
- No dead UI controls in SeaTableScreen.

**Verify:** `npm run content:check && npm run lint && npm run typecheck && npm run test`

**Rollback:** `git restore docs/TERESINA_DESIGN_GUIDE.md balance.json src/core/tavern/briscola.ts src/ui/components/OsteriaModal.tsx src/core/sea/sortie.ts src/ui/screens/SeaTableScreen.tsx BALANCE_LOG.md`

**Effort:** 2 days (mostly guide writing)

---

### W7 — Canvas Sea Loop (P-02)

**Findings:** P-02  
**Files:** `src/game/scenes/SeaScene.ts`, `src/ui/screens/SeaTableScreen.tsx`, `src/game/ui/HoldCounter.ts`, `src/game/runtime/GameRuntime.ts`, `src/game/bridge/storeBridge.ts`, `src/game/scenes/seaBeats.ts`

**Actions:**

1. Move DOM triage grid (`SeaTableScreen.tsx:297-340`) into PixiJS: implement `CatchTriageScene` in `src/game/scenes/` that renders fish cards on the hold sprite with keep/release interaction.
2. Move DOM action buttons (trim/heading/haul/return) into canvas overlay or `SeaScene` HUD.
3. Replace `HoldCounter.ts` (counter-only) with a PixiJS `HoldView` that animates crate fills per haul.
4. Ensure `SeaScene.onEvents` plays beats _during_ core events (not after) — refactor `seaBeats.ts` sequencing to be synchronous with state transition, or use `GameRuntime`'s `onStep` hook.
5. Keep a minimal React HUD for accessibility (per ANIMATED_GAME_REBUILD_PLAN: "every gameplay-critical value also exposed in the React HUD", "full keyboard path").

**Acceptance:**

- `SeaTableScreen.tsx` renders only the HUD (time, weather, tension, hold count, knowledge hand, actions) — no triage grid, no depth control (removed in W6), no card DOM.
- `SeaScene` handles haul reveal, triage, keep/release, return flow entirely in canvas.
- `npm run sim` passes; visual regression test (new) passes.

**Verify:** `npm run sim && npm run test` (add `tests/e2e/sea-loop.spec.ts` for Playwright visual check)

**Rollback:** `git restore src/game/scenes/SeaScene.ts src/ui/screens/SeaTableScreen.tsx src/game/ui/HoldCounter.ts src/game/runtime/GameRuntime.ts src/game/bridge/storeBridge.ts src/game/scenes/seaBeats.ts`

**Effort:** 5 days (largest wave; can split into W7a triage, W7b actions, W7c beats)

---

### W8 — Accessibility Settings (S-06)

**Findings:** S-06  
**Files:** `src/ui/components/SettingsMenu.tsx`, `src/ui/theme.ts`, `src/styles.css`, `src/i18n/translations/en.ts` (and it/es), `src/app/store.ts` (preference slice)

**Actions:**

1. Add preference slice to `store.ts`: `textScale` (100–150%), `colorblindMode` (off/protan/deutan/tritan), `audioEnabled` (bool), `reducedMotion` (bool — distinct from CSS `prefers-reduced-motion`).
2. Persist to `localStorage` (existing pattern: `DYSLEXIA_STORAGE_KEY`).
3. Apply `textScale` via CSS `--text-scale` multiplier on `:root`; `colorblindMode` via `[data-colorblind="protan"]` selectors in `styles.css` (use patterns/symbols per §12.4); `audioEnabled` via `SoundDriver.setMuted`; `reducedMotion` via `[data-reduced-motion]` CSS hook (disable billow, shake).
4. Add SettingsMenu rows for each (icons, labels, keyboard accessible).
5. Add i18n keys for new strings.

**Acceptance:**

- All four options toggle immediately and persist across reloads.
- `colorblindMode` makes sail similarity and card states distinguishable without color (verify manually).
- `npm run lint && npm run typecheck && npm run test` pass.

**Verify:** `npm run lint && npm run typecheck && npm run test`; manual smoke for colorblind + reduced motion.

**Rollback:** `git restore src/ui/components/SettingsMenu.tsx src/ui/theme.ts src/styles.css src/i18n/translations/en.ts src/i18n/translations/it.ts src/app/store.ts`

**Effort:** 2 days

---

## Coverage Matrix (Finding → Wave/Step)

| Finding | Wave | Step(s)                             |
| ------- | ---- | ----------------------------------- |
| S-01    | W4   | 4.1–4.4                             |
| S-02    | W3   | 3.1                                 |
| S-03    | W1   | 1.1                                 |
| S-04    | W2   | 2.1–2.2                             |
| S-05    | W1   | 1.6 (after W2 palette tokens exist) |
| S-06    | W8   | 8.1–8.5                             |
| S-07    | W1   | 1.4                                 |
| S-08    | W1   | 1.5                                 |
| S-09    | W1   | 1.2                                 |
| S-10    | W2   | 2.3–2.4                             |
| S-11    | W1   | 1.3                                 |
| S-12    | W3   | 3.2                                 |
| S-13    | W0   | 0.1–0.3                             |
| P-01    | W5   | 5.4                                 |
| P-02    | W7   | 7.1–7.5                             |
| P-03    | W6   | 6.1                                 |
| P-04    | W6   | 6.2                                 |
| P-05    | W5   | 5.1                                 |
| P-06    | W5   | 5.2                                 |
| P-07    | W5   | 5.3                                 |
| P-08    | W6   | 6.3                                 |

---

## Regression Guards (new tests to add)

| Guard                                  | Purpose                                                                                                                                     | Location                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `tests/unit/palette-contract.test.ts`  | Scan `src/game/**` and `src/ui/components/vector/**` for raw hexes outside `content/art/palette.json` declared sets.                        | Extends `tools/style/validate-tokens.ts` logic.                           |
| `tests/unit/layering-contract.test.ts` | ESLint-style: no `import from '../../core/'` in `src/ui/**/*.tsx` (allowlist: `core/balance.ts` via store, `core/types.ts` for types only). | New test file.                                                            |
| `tests/unit/house-style.test.ts`       | Detect `font-mono` on `text-xs`/`text-sm` and `uppercase tracking-wider` on captions.                                                       | New test file; uses design-taste-frontend `references/tells.md` patterns. |
| `tests/unit/balance-contract.test.ts`  | Extend existing scanner to catch `export const` in `src/core` with §-doc comments (currently only `const NAME = number` in `bots.ts`).      | Edit existing test at line 92.                                            |
| `tests/unit/i18n-screens.test.tsx`     | Already has `LOCALIZED_SOURCES`; add `LogbookFishCollection.tsx`.                                                                           | Edit line 469.                                                            |
| `tests/e2e/sea-loop.spec.ts`           | Playwright visual regression: SeaTableScreen → SeaScene transition; triage in canvas; HUD mirrors.                                          | New file; run with `npm run test:e2e` (add script).                       |

---

## Verification Command List

Run after each wave (or full suite at end):

```bash
npm run lint              # ESLint + Prettier
npm run typecheck         # tsc --noEmit
npm run test              # Vitest unit
npm run content:check     # art + rules + tokens validation
npm run tokens:check      # palette validation (W2+)
npm run catalog:coverage:check  # i18n coverage
npm run rules:check       # rules validation (W5+)
npm run sim               # 1k-run smoke simulation
npm run sim -- --sea      # sea-only simulation
```

**CI gate:** `.github/workflows/ci.yml` must include all above (most already present; add `tokens:check` and `catalog:coverage:check` if missing).

---

## Risks & Sequencing Notes

1. **W0 unblocks everything** — without restored specs, § citations are unverifiable. Do first.
2. **W2 G1 decision** blocks palette enforcement; get sign-off early (async via issue/comment).
3. **W4 → W5 dependency** — moving S-01 constants to `balance.json` must happen before adding missing target rows (they share the file). Order: W4 then W5.
4. **W5 epilogue score** is the largest single coding task (new core logic). Timebox; if >3 days, split into W5a (score) + W5b (harness rows).
5. **W7 is the riskiest** — canvas sea loop is a major refactor. Build incrementally: triage first, then actions, then beats. Keep `SeaTableScreen` functional as HUD throughout.
6. **G2/G3 sign-off** — don't block W1–W4; decide async. Default recommendations above are safe/reversible.
7. **Balance re-tune (P-06)** — if G2b chooses "re-tune game", that's a balance engineering task (multiple sim runs). Allocate time in W5.

---

## Definition of Done

All of the following pass:

- `npm run lint && npm run typecheck && npm run test`
- `npm run content:check && npm run tokens:check && npm run catalog:coverage:check && npm run rules:check`
- `npm run sim` — all §14.3 rows (era1–4, epilogue×2, campaign) print with PASS/FAIL and bands matching the (amended) guide.
- No `import from '../../core/'` in `src/ui/**/*.tsx` (grep check).
- No raw hexes in `src/game/**` or `src/ui/components/vector/**` outside `content/art/palette.json` declared sets (`tokens:check`).
- No mono micro-labels or tiny uppercase captions in UI (house-style test).
- Settings screen has four working accessibility toggles (text scale, colorblind, audio, reduced motion).
- Sea loop plays in canvas; `SeaTableScreen` is HUD only; `SeaScene` owns triage + actions + beats.
- `BALANCE_LOG.md` has an entry for every `balance.json` change in this plan.
