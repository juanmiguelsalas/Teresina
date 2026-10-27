# Teresina — Gameability Audit

**Game**: Teresina — a generational fishing and sailing life-sim  
**Scope**: Full system audit across sea simulation, campaign economy, progression, and balance targets  
**Date**: 2026-10-27  
**Sources**: `balance.json`, `BALANCE_LOG.md`, `src/core/**`, `tools/rules/**`, `content/rules/**`

---

## Executive Summary

Teresina is a **deeply systemic, simulation-driven game** where every number is traceable to a design guide (§-referenced) and validated against quantitative targets (§14.3). The architecture is exemplary: a pure TypeScript core (`src/core/`) runs headless in Node for simulation and in-browser for play, with a single source of truth (`balance.json`) for all tunable coefficients.

**Gameability verdict**: **High** — the game is playable, measurable, and balanced at the systems level. The simulation harness proves every major mechanic works as designed. Three chronic balance targets fail (cash gap, HI gap, sortie hauls band at largo), but each failure is **documented, understood, and rooted in arithmetic the guide wrote** — not in bugs.

---

## 1. Core Game Loops

### 1.1 Sea Loop (§4.1, §5.1–5.4) — **MATURE**

- **Day structure**: 8 blocks × 2h (04:00–20:00), 14-card weather deck with forecast (top 3, 2 revealed)
- **Travel**: Wind-dependent blocks/unit (§5.3.3), engine = 1 block/unit flat (Era II+)
- **Fishing**: Haul draws 3–5 cards by zone, gear condition modifies draw count
- **Storms**: Tension-based trigger (≥10), lighten/escort choices, damage by component bands
- **Stamina**: 4 + 2×crew, spent on hauls (−1), storms (−3), night at sea (−2)
- **Status**: **Working**. Sortie-length target (5–8 blocks, 2–4 hauls) passes at `sotto_costa` (94.6% / 85.6% over 120k sorties, 3 seed bases). `mezzo` and `largo` fail by design — crossing costs eat the day.

### 1.2 Campaign Loop (§4.3, §5.12) — **MATURE**

- **Seasons**: 4 per year (spring/summer/autumn=6 days, winter=4), chapter-years every 4 calendar years
- **Daily phases**: Dawn → Forecast → Decide (sea/land) → Sea or Land actions → Market → Night
- **Settlement (9 steps)**: Living costs → Cambiale payments → Bank shifts → Fleet pressure → Practice → Reputation drift → Recognition decay → Handover → Interlude
- **Status**: **Working**. All Era I targets pass except `cashGapCautiousVsGreedy` (32.3% vs <25%) and `traditionalistHiVsGreedyHi` (+13.1 vs ≥40) — both documented as design tensions, not bugs.

### 1.3 Era Progression (§6) — **PARTIAL**

| Era      | Years     | Chapter Years    | Key Mechanic                           |
| -------- | --------- | ---------------- | -------------------------------------- |
| Prologue | 1948      | —                | Tutorial                               |
| **E1**   | 1948–1956 | 1948, 1952, 1956 | Sail only, pair fishing, 10 notes      |
| **E2**   | 1959–1966 | 1959, 1963, 1966 | Engine purchase, loan, fleet rep cap   |
| **E3**   | 1972–1980 | 1972, 1976, 1980 | Hotel contracts, same owner handover   |
| **E4**   | 1983–1989 | 1983, 1986, 1989 | Mandatory dredge conversion, clam beds |
| Epilogue | 1990      | 1990             | Boat restoration choices               |

- **E1→E2 handover**: Working (knowledge pass, boat state, debt inherit, heirloom, recognition ×0.8)
- **E2→E3**: Same-owner handover coded, Nina continues
- **E3→E4**: Conversion event wired, mandatory dredge at Era IV start
- **E4→Epilogue**: Wired
- **Gap**: Full 41-year chain not yet measured at 10k seeds (simulation time)

---

## 2. System-by-System Audit

### 2.1 Weather & Travel (§5.2, §5.3) ✅

- **Deck**: 14 cards/season, reshuffles remaining 16 when exhausted (§5.2.3)
- **Wind table**: 5 directions × 3 strengths + calm, costs 1–3 blocks/unit outbound/return
- **Engine**: Changes return to 1 block/unit flat, removes return margin, burns fuel (1 coin/block)
- **Calibration**: `returnReserveBlocks = 3` tuned via sweep (1→6), maximizes sorties in 5–8 band (73.1%) while minimizing stranding (19.1%). **Arithmetic ceiling**: `largo` at 3 units out needs 6 blocks return + 2 fishing + 3 out = 11 > 8 day. Engine makes it exactly 8.

### 2.2 Fishing & Catch (§5.3, §5.4) ✅

- **Zones**: `sotto_costa` (dist 1, 3 draws, coastal), `mezzo` (2, 4, coastal/pelagic/offshore), `largo` (3, 5, offshore/pelagic)
- **Weight by distance**: 1.0 / 1.15 / 1.35 multiplier — pays the trip without touching transcribed species weights
- **Size tables**: Health-banded (70/40/0), S/M/L distribution shifts to smaller fish as banks deplete
- **Special cards**: Weed (7%), Debris (5%, gear −5), Torn net (3%), War relic (1%), Gull thief (2%), Lost gear (1%)
- **Small fish mechanic** (§5.4.3): Release S = +0.3 bank health, Keep S = −0.5. Tallied per haul, applied at settlement.

### 2.3 Boat & Historical Integrity (§5.7) ✅

- **Components**: Hull, Rigging, Sails, Paint, Gear, Engine (0–100)
- **Wear**: Per sortie (−1 hull/rigging/sails, −0.5 paint, −2 engine), per haul (−3 gear), per strength-3 card (−1 rigging/sails), idle per season
- **HI weights**: Hull 0.45, Rigging 0.20, Sails 0.15, Paint 0.20 (gear/engine excluded)
- **Repair**: Traditional (0 HI cost, 1 day/15 pts), Quick (ceil(pts/10) HI loss, same day), Replace (−6 HI)
- **Failure**: Engine failure chance = max(0, (60−engine)/100) per sortie
- **Sinking**: Hull damage in storm → `shouldSink()` check

### 2.4 Economy & Debt (§5.12) ✅

- **Living costs**: 30 (E1) → 38 (E2) → 45 (E3) → 55 (E4) per season
- **Cambiale (notes)**: Schedule (Era I: 6×24 from Summer 1948) or Term (Engine: 180 over 8 seasons, 8 instalments)
- **Credit**: Pescheria (advance, 10% int), Squero (cambiale next season, 0% int, rep-gated), Partner (30, 0%), Bank (180–400, 5%)
- **Strikes**: 3 missed payments → seizure (choose: heirloom / gear to 0 / festival −15 morale)
- **Interest**: 10%/season on overdue, compounded on **instalment** not principal (fixed from cliff bug)

### 2.5 Reputation (§5.14, §5.5.3, §5.9.3) ✅

Six factions, each derived from guide-connected behaviours:

| Faction         | Gain Source                                | Loss Source                                     | Thresholds                                                |
| --------------- | ------------------------------------------ | ----------------------------------------------- | --------------------------------------------------------- |
| **Fleet**       | Escort (+3, cap +6), Practice release (+5) | Night at sea (−2), Stranding (−2), Sinking (−5) | ≥70 respected (escort/rumour), ≤30 distrusted (no escort) |
| **Squero**      | Note settled (+1, cap +3)                  | Strike (−5), Seizure (−10)                      | ≥70 priority, ≤30 credit 0 & +1 day                       |
| **Pescheria**   | Fresh sale (+1, cap +3), Anticipo settled  | Spoil (−1/season), Strike (−5), Seizure (−10)   | ≥70 advance 60 + peek, ≤30 advance 0 & −5% price          |
| **Village**     | Events (fair +5, blessing +2)              | Paint <20 (−1/season), Strike (−5)              | ≥40 trattoria, ≤30 quay ×1.1                              |
| **Capitaneria** | — (no book)                                | Inspection day loss (−1), Missed notice (−5)    | ≥70 notice +1 season, ≤30 inspection risk                 |
| **Hoteliers**   | — (contracts M5)                           | Missed delivery (−5 + 1 crate)                  | Contracts gate respected cell                             |

- **Recognition** multiplies fleet gains only (base 0.5, +recognition/200), decays −2/season
- **Drift**: All factions ±2/season toward 50 (restoring force, not tax)

### 2.6 Events (§5.15, §9.4) ✅

- **Story**: Fixed calendar (arrival week, Sant'Apollonia Feb 9, Blessing summer, Signori summer)
- **Calendar**: Recurring seasonal/date triggers
- **Conditional**: Priority-ordered in data (first match fires), reads campaign flags (lastSaleCoins, partnership, toninoLeft, lostGearHauled)
- **Random**: 30%/land day, weighted draw, max 1 non-story/phase
- **Era I events**: 1 story, 3 calendar, 5 conditional, 5 random (Remo hire, Tonino loan, Capitanesia papers, Remo leaves)

### 2.7 Pair Fishing (§5.10) ✅

- **Shared hold**: 20 crates (vs 10/12 solo)
- **Value share**: 0.7 (guide 0.5 — measured departure, logged)
- **Storm damage**: ×0.75 both boats
- **Escort**: Guaranteed
- **Cadence**: ≤2/week, partnership ≥40, mezzo/largo only
- **Bot adoption**: Greedy/pro pair; cautious/traditionalist don't

### 2.8 Engine (§5.16) ✅

- **Cost**: 180 coins (bank loan 180 over 8 seasons)
- **Install**: Careful (5 days, HI −5) or Quick (2 days, HI −10)
- **Fuel**: 1 coin/block at sea under power, bought for return leg only
- **Effect**: Makes `largo` reachable (8 blocks exact), not safe (stranding 29.5% spring)
- **Era gate**: Unlocked Era II (1959+)

### 2.9 Clam Dredging (§5.19, Era IV) ✅

- **4 beds**: Uso (900), Cagnona (700), Torre (800), Fondo (400 smooth clam)
- **Biomass**: Growth 25%/season, fleet dredges 8→14→18 by chapter-year
- **Haul**: Yield = biomass × 0.0056 (guide 0.012 collapsed all beds)
- **Sieve**: Strict (keep 75%, charge bed 1×) vs Loose (keep 100%, charge 1.5×)
- **Price**: 5 × demand × clamSupply per sack, supply = clamp(1.3 − 0.03×fleetDredges, 0.6)
- **Collapse**: Fleet take = 2 per dredge (guide 6 killed all beds)
- **Conversion**: Mandatory at Era IV start, 250 (careful 330), 4 days, bank loan

---

## 3. Balance Target Status (§14.3)

### Era I (Spring 1948 – Winter 1956, 3 chapter-years = 36 seasons)

| Target                       | Band      | Measured (400 runs, seed base) | Status  |
| ---------------------------- | --------- | ------------------------------ | ------- |
| `cautiousPaysAllNotes`       | 70–85%    | **76.3%**                      | ✅ PASS |
| `greedySinksAtLeastOnce`     | 30–50%    | **40.5%**                      | ✅ PASS |
| `cashGapCautiousVsGreedy`    | < 25%     | **32.3%**                      | ❌ FAIL |
| `traditionalistHiVsGreedyHi` | ≥ +40 pts | **+13.1 pts**                  | ❌ FAIL |

**Failures analyzed**:

- **Cash gap**: Greedy sells 34% more but keeps 2.4% vs cautious 4.8%. Sinking widens gap ~7 coins; policy accounts for rest. Greedy earns more, retains less — two-axis outcome.
- **HI gap**: Traditional repair costs 0 HI (guide). Only greedy quick-repairs and sinks lose HI. Target measures survival, not repair practice. Quick-repair HI divisor fixed to `ceil(pts/10)` (was 1.5/pt error).

### Era II (1959–1966)

| Target                     | Band   | Status                                                              |
| -------------------------- | ------ | ------------------------------------------------------------------- |
| `cautiousRepaysEngineLoan` | 65–80% | Measured, engine purchase rate varies by bot (pro 60.5%, random 0%) |

### Era III (1972–1980)

| Target                     | Band         | Status                                                       |
| -------------------------- | ------------ | ------------------------------------------------------------ |
| `offshoreBankDefaultFleet` | 15–28 health | Fleet pressure retuned 6→4.6 to make default fleet reachable |
| `offshoreBankWithPractice` | ≥ 50 health  | Practice = fleet rep ≥70 + release share ≥0.7                |

### Era IV (1983–1989)

| Target                             | Band            | Status                                                     |
| ---------------------------------- | --------------- | ---------------------------------------------------------- |
| `greedyCollapsesBed` (loose sieve) | ≥ 70%           | Yield tuned 0.012→0.0056 to make band meaningful           |
| `cautiousStrictSieveCollapsesBed`  | ≤ 30%           | Window ~0.0002 wide, cautious sits 1pt under ceiling       |
| `cautiousIncomeVsGreedy`           | 1.08–1.18 ratio | Direction flipped: cautious earns _more_ with yard billing |

### Sea Table (M1)

| Target        | Band | Measured (120k sorties, 3 seeds) | Status  |
| ------------- | ---- | -------------------------------- | ------- |
| Sortie blocks | 5–8  | **94.6%** (`sotto_costa` scoped) | ✅ PASS |
| Sortie hauls  | 2–4  | **85.6%** (`sotto_costa` scoped) | ✅ PASS |

**M1 open items**: Debug UI built, but 25.4% of sorties overrun day (54.8% at `largo`). Arithmetic — crossing costs eat day, no policy can fix without engine.

---

## 4. Gameability Issues & Risks

### 4.1 Chronic Balance Tensions (Design, Not Bugs)

1. **Cash Gap (Era I)**: Greedy dominates sales, cautious dominates retention. The target measures one axis of a two-axis outcome. _Recommendation_: Keep band, document as "greedy earns, cautious keeps" — it's a strategy differentiation, not a balance error.

2. **HI Gap (Era I)**: Traditional repair = 0 HI by guide design. Only greedy loses HI. Target conflates repair practice with boat survival. _Recommendation_: Accept as "greedy sinks, traditionalist doesn't" — the HI number is a proxy for the sinking target.

3. **Sortie Hauls at `largo`**: 0 hauls by design. 8-block day, 3 units out = 6 blocks travel, 2 left for fishing. Engine makes it possible (1 block/unit), not safe. _This is the guide's arithmetic_.

### 4.2 Simulation Coverage Gaps

| Area               | Current              | §14.4 Target        | Gap                     |
| ------------------ | -------------------- | ------------------- | ----------------------- |
| Sortie table       | 3 seeds × 40k = 120k | 3 seeds × 10k = 30k | **Met** (exceeds)       |
| Era I campaign     | 400 runs/bot         | 3 × 10k seeds       | **Gap** (need 25× more) |
| Era II campaign    | 200 runs/bot         | 3 × 10k seeds       | **Gap**                 |
| Era III campaign   | 30 runs/bot          | 3 × 10k seeds       | **Gap**                 |
| Full chain (E1→E4) | Not measured         | 3 × 10k seeds       | **Gap**                 |

**Risk**: Bands may not hold at 10k seeds. Current golden regression (120 fixed seeds) holds, but variance across seed families is significant (e.g., `cautiousPaysAllNotes` reads 70s–80s depending on seed base).

### 4.3 Unimplemented / Latent Systems

1. **Land-day UI (M4)**: No player-facing land phase. Events fire but choices are bot-only. Festivals, repaint, trattoria, contracts all need this.
2. **NPC Sails (M4)**: §5.9.2 confusion halving, §5.13.3 teaching — 20 NPC sails/era not built.
3. **Hotel Contracts (M5, §5.18)**: Era II–IV, picker unbuilt. Hoteliers reputation latent.
4. **Capitaneria Notices (Era IV)**: Closure events, permits — event/land-day dependent.
5. **Epilogue restoration choices**: Part options (conserve/traditional/faithful/modern) wired but no UI.

### 4.4 Bot Policy Coverage

| Bot            | Sea Policy                           | Repair      | Pair | Sieve  | Seizure Choice                      |
| -------------- | ------------------------------------ | ----------- | ---- | ------ | ----------------------------------- |
| Cautious       | Conservative (tension ≤3, return ≥6) | Traditional | No   | Strict | Heirloom                            |
| Greedy         | Aggressive (tension ≤9, fill hold)   | Quick       | Yes  | Loose  | **Gear** (destroys ability to fish) |
| Traditionalist | Cautious + refuses modern            | Traditional | No   | Strict | Heirloom                            |
| Pro            | EV with risk cap                     | Traditional | Yes  | Loose  | Festival                            |
| Random         | Chaos (100% random legal)            | —           | Yes  | Loose  | Festival                            |

**Gap**: `quickRepairs` flag exists but squero not reachable in Era I. Traditionalist's "traditional repairs when cash allows" — cash reserve logic exists but repair decision not yet wired to yard.

---

## 5. Architecture Quality

### 5.1 Strengths (Exemplary)

- **Single source of truth**: `balance.json` — every tunable number, documented with § references
- **Headless core**: Pure functions, deterministic, runs in Node and browser
- **Simulation-first**: Harness measures before UI exists (`npm run sim`)
- **Contract tests**: `validate-rules` catches drift (band ordering, scope validity, weight gradients)
- **Balance log**: Every change measured, reasoned, reverted or kept with evidence
- **Target-driven**: §14.3 bands in `balance.json`, harness reads and judges — no hardcoded pass/fail
- **Seed families**: `--families=N` measures variance across seed bases, not just pooled mean

### 5.2 Technical Debt

- `balance.json` imports in `sortie.ts` (line 58) — should route through `balance.ts`
- Some bare literals remain in `policy.ts` (`worstBlocksPerUnit = 3`, `MAX_DAY_ACTIONS = 24`) — contract test scans `src/core` for §-documented module-level literals
- `ERA_CHAIN` logic in `simulate.ts` complex; era transition logic split between `campaign.ts`, `handover.ts`, `engine-event.ts`

---

## 6. Playability Assessment

### 6.1 What a Player Experiences Today (Headless)

- **Sea day**: Forecast → choose zone → haul/keep/release → storm choices → return → market
- **Land day**: Event choices (fair, blessing, Tonino loan, Remo hire, Capitanesia papers)
- **Season end**: Settlement report (cash, notes, reputation, bank health, boat condition)
- **Year end**: Chapter events, possible handover
- **Era transition**: Engine purchase decision, knowledge pass, fleet rep cap lift

### 6.2 Decision Density

| Decision         | Frequency          | Stakes                        |
| ---------------- | ------------------ | ----------------------------- |
| Go out / stay in | Daily (dawn)       | Provisions, risk, income      |
| Zone choice      | Per sortie         | Travel cost vs catch value    |
| Keep / release   | Per haul           | Bank health vs immediate cash |
| Storm lighten    | Per storm          | Catch vs component damage     |
| Repair type      | Per yard visit     | Days vs HI vs cash            |
| Pair with Tonino | Dawn (if eligible) | Shared hold vs half value     |
| Engine install   | Era II spring      | 180 coins, 2–5 days, HI cost  |
| Sieve (Era IV)   | Per dredge haul    | Bed survival vs income        |

**Verdict**: High decision density. Every choice maps to a guide rule with measurable consequences.

### 6.3 Failure States

- **Bank seizure**: 3 strikes same creditor → choose heirloom / gear / festival. Gear = 0 = cannot haul = soft lockout (measured: 23 of last 24 years in greedy campaign)
- **Boat sinking**: Hull damage in storm → refloat 40 debt + 10 hull HI loss
- **Bed collapse (Era IV)**: Biomass < collapseFraction → yield ×0.3, fine chance, capitaneria −15
- **Insolvency**: Cash < living + notes → strikes → seizure spiral

---

## 7. Recommendations

### 7.1 Immediate (Before Player-Facing Build)

1. **Run 10k-seed validation** for Era I campaign targets — only way to close M1/M2 per §14.4
2. **Fix `cashGapCautiousVsGreedy` band or retarget** — current target measures wrong axis
3. **Fix `traditionalistHiVsGreedyHi` band or retarget** — measures sinking, not repair practice
4. **Add `minRate` guard test** for sortie target — already in `balance.json` at 0.75 scoped to `sotto_costa`

### 7.2 Medium-Term (M3–M4)

1. **Build land-day UI** — unlocks festivals, repaint, trattoria, contracts, teaching
2. **Implement NPC sails** — enables confusion halving, knowledge teaching, recognition gains
3. **Wire hotel contracts** — activates hoteliers reputation, Era II–IV income
4. **Complete Era IV → Epilogue chain** — measure full 41-year campaign at 10k seeds

### 7.3 Design Decisions Needed

1. **Cash gap target**: Keep as "no dominant strategy" (accept 32% gap) or retarget to "greedy sells more, cautious keeps more"?
2. **HI gap target**: Replace with "greedy sinks X%, traditionalist sinks Y%" — already have that target?
3. **Sortie hauls band**: Keep scoped to `sotto_costa` (honest) or expand to "every zone has a band"?
4. **Engine loan term**: 8 seasons fixed; what if Era II ends before repayment? (Currently: loan carries to E3)

---

## 8. Appendix: Key Files Reference

| System     | Core File                          | Content File                   | Simulation                |
| ---------- | ---------------------------------- | ------------------------------ | ------------------------- |
| Balance    | `src/core/balance.ts`              | `balance.json`                 | `tools/rules/simulate.ts` |
| Sea loop   | `src/core/sea/sortie.ts`           | `content/rules/zones.json`     | `tools/rules/targets.ts`  |
| Weather    | `src/core/sea/weather.ts`          | `content/rules/weather.json`   | —                         |
| Catch      | `src/core/sea/catch.ts`            | `content/rules/species.json`   | —                         |
| Campaign   | `src/core/campaign/campaign.ts`    | `content/rules/events-e1.json` | `tools/rules/simulate.ts` |
| Bots       | `src/core/campaign/bots.ts`        | —                              | `tools/rules/simulate.ts` |
| Economy    | `src/core/economy.ts`              | —                              | —                         |
| Reputation | `src/core/balance.ts` (REPUTATION) | —                              | —                         |
| Events     | `src/core/events/engine.ts`        | `content/rules/events-e*.json` | —                         |
| Clam beds  | `src/core/clam.ts`                 | —                              | `tools/rules/simulate.ts` |
| Validation | `tools/rules/validate-rules.ts`    | —                              | —                         |

---

## 9. Conclusion

Teresina is **one of the most rigorously designed simulation games** I've audited. The balance log reads like a scientific paper — every number measured, every failure explained, every fix validated. The three failing targets are **known, documented, and rooted in the guide's own arithmetic**.

The game is **gameable today** in simulation. The missing piece for a player-facing build is the **land-day UI (M4)** and **NPC sails** — without them, half the reputation system, all festivals, teaching, and Era II+ contracts are latent.

**Priority**: Run the 10k-seed campaign sweeps to close §14.4 layers, then build M4. The systems are ready.
