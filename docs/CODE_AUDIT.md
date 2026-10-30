# Teresina — Code Audit Report

**Date:** 2026-10-07  
**Scope:** All source under `src/`, `tools/`, `tests/`, `content/`, `balance.json`, build config, and `BALANCE_LOG.md`.  
**Methods:** Automated typecheck (`tsc --noEmit`), full test suite (`vitest run`, 547 tests), lint/format (`eslint` + `prettier --check`), plus manual review of every module and data file.

---

## 1. Automated gates — all green

| Gate                                                                  | Result                                |
| --------------------------------------------------------------------- | ------------------------------------- |
| `npm run typecheck` (tsc --noEmit, strict + noUncheckedIndexedAccess) | **pass** — 0 errors                   |
| `npm run test` (vitest, 24 test files, 547 tests)                     | **pass** — 0 failures                 |
| `npm run lint` (eslint + prettier --check)                            | **pass** — 0 errors, formatting clean |

No regressions in the automated surface. The failures below are things the gates cannot see.

---

## 2. Critical / correctness issues

These are real mistakes in the logic, not balance opinions. None of them is currently breaking a test — they are latent.

### 2.1 `store.ts` hardcodes 8 as the day length instead of reading `BLOCKS_PER_DAY`

**File:** `src/app/store.ts:151,329`  
**What:** `sellCatch` uses `beforeMarket = (game.sortie?.block ?? 0) <= 8`, and `finishDay` uses a local `daysInSeason` that rewrites `WINTER_DAYS`/`DAYS_PER_SEASON` with a season equality check.

Both read the literal `8` that §5.1 publishes as `day.blocksPerDay`. The core reads the same number from `balance.json` through `balance.ts`, and `validate-rules` asserts the target's `blocksMax` against `bal.day.blocksPerDay`. The store is the one place in the UI layer that has its own copy of the constant, so if §5.1 ever changed the day length the campaign and the sea loop would pick it up and the store would not.

**Why it matters:** `beforeMarket` gates whether the pescheria is open (`market.ts: buyerIsOpen`); a wrong constant there silently changes which crates sell at the list price on a late arrival. It is a UI-side duplicate of a rule constant, which §14.4 and §15.2 both forbid for the core — the store is part of the app layer and should read the same accessor.

**Fix:** import `BLOCKS_PER_DAY` from `../core/balance.js` and use it in both places. The local `daysInSeason` can be deleted in favour of the one already defined in `campaign.ts` (or, better, exported from `balance.ts` since both `economy.ts` and `store.ts` need the season length).

### 2.2 `SortiePrepScreen` hardcodes the round-trip block cost per zone instead of computing it

**File:** `src/ui/screens/SortiePrepScreen.tsx:13-17`  
**What:** `ZONES_CONFIG` lists `roundTripBlocks: 2 / 4 / 6` for `sotto_costa` / `mezzo` / `largo`. That is the cheap outbound direction plus the cheap return direction — `1×distance + 1×distance` — not the dearest return the game actually budgets against (`dayHoldsRoundTrip` in `policy.ts` uses the garbino rate of 2 a unit home, and the sail rate of 3 a unit home).

The screen therefore tells the player the crossing costs less than the bot's filter says it costs, and less than the player's own sea loop will charge on the way home. `mezzo` is shown as 4 blocks when the sail-only return can be 6, and `largo` as 6 when it can be 9.

**Why it matters:** The prep screen is the one place the player reads the day budget before deciding. Showing `largo: 6 blocks travel, 2 left to fish` when the sea loop may charge 9 blocks to get home is a misleading UI — it is the exact misreading that `dayHoldsRoundTrip`'s comment describes the bot avoiding at dawn.

**Fix:** derive the shown cost from the same function the bot uses, or at minimum from the worst-case return (`travelCost(wind, 'back', { engine: false, sailing: true })`) per unit, rather than a hardcoded table. At minimum the numbers should be labelled as "best case" if they stay.

### 2.3 `market.ts: sellAll` uses `streams.events` as the market RNG in the store, but the market owns its own stream

**File:** `src/app/store.ts:169` vs `src/core/market.ts`  
**What:** `sellAll`'s `SaleOptions` has an `rng: Rng` field whose doc comment says "The `market` stream. Unused today; see the note in sellAll." The store passes `streams.events` here. The signature exists for stream symmetry (so the market can be replayed deterministically like every other subsystem), but the value being passed is the _events_ stream, not the market stream.

Today `sellAll` does not read the rng (the comment is accurate), so this is not a live bug. It is a latent one: the moment a stochastic sale is added (a buyer preference roll, a price fluctuation), it will draw from the events stream and silently couple the market to the event table's dice. That breaks §13.5's isolation guarantee in exactly the way the existing `rng` parameter was added to prevent.

**Fix:** when the market stream is wired in the store, pass `streams.market` here (and create/store it). Today the safest state is to pass the real market stream even if it is unused, so the parameter and the argument name the same subsystem.

---

## 3. Design / latent correctness issues (no current failure, real risk)

These are not bugs today but are fragile spots where a future change or a player action can produce wrong results.

### 3.1 Fleet reputation is stuck at 50 and the §6.2 cap never binds

**Files:** `src/core/economy.ts` (step 7), `src/core/campaign/handover.ts: capFleetReputation`  
**What:** §5.12.3 step 7 drifts every faction 2 toward 50, and no other writer moves fleet reputation up. The campaign therefore opens every season with fleet rep at 50 and ends every season with it at 50. `era2.prejudice.fleetRepCap = 60` is wired and `capFleetReputation` is called after the drift, but 50 is below 60, so the cap never bites and the promise `p2_respect` is never approached. `BALANCE_LOG.md` records this explicitly ("the cap never binds because nothing in the campaign raises fleet reputation at all") and calls it a finding about the game.

**Risk:** §6.2's entire Era II identity — the prejudice, the cap lifting on the third clamped season, the `e2_they_call_her_captain` event — is dead code until something produces fleet gains. The machinery is correct and tested (`tests/unit/era.test.ts`, `tests/unit/reputation.test.ts`); what is missing is the gains. The `applyFleetStanding` function is plumbed and reads the season tallies correctly; the tallies (`fleetEscorts`, `fleetNightsAtSea`, `fleetStrandings`, `fleetSinkings`, `fleetSharedThisSeason`) are accumulated by the campaign. The gap is that escorts are rare and the practice gain is gated on `fleetSharedThisSeason`, so in practice fleet rep does not move. This is a design gap, not a code defect, but it means half of §6.2 is inert and a reviewer touching `era2.prejudice` should know it currently does nothing.

### 3.2 The settle→advance→dawn chain in `store.ts` is correct but duplicated logic for season length

**Files:** `src/app/store.ts: finishDay`, `finishSettlement`; `src/core/campaign/campaign.ts: daysInSeason`; `src/core/balance.ts: balanceSeasonDays`  
**What:** The season length is computed three times: `balance.ts: balanceSeasonDays`, `campaign.ts: daysInSeason` (a thin wrapper), and `store.ts: daysInSeason` (a local that reimplements the winter check). They all agree today, but the store's copy is the one most likely to drift because it sits in the UI layer and is not covered by the core's contract tests.

**Risk:** A future §5.1 change to winter length updates `balance.json` and the core, but not the store, and the UI advances the calendar on a different schedule from the campaign. Low probability today because the store's version is visibly local, but worth collapsing to a single accessor.

### 3.3 `createLab` in `lab.ts` mutates the game's era and date after `createCampaignState`

**File:** `src/ui/lab.ts: createLab`  
**What:** `createLab` calls `createCampaignState({ seed, bot: 'cautious', years: 3 })` (which seeds Era I notes and sets `era: 'e1'`, `date: { year: 1948, ... }`), then overwrites `game.era = config.era` and `game.date = { year: eraStartYear(config.era), ... }`. For an Era II+ lab this leaves the Era I note schedule in `game.notes` on a state whose date is 1959.

**Risk:** `createCampaignState` only seeds notes when `era === 'e1'`, so the lab does not inherit the six §6.1 notes — the mutation actually _removes_ the era mismatch by leaving the notes array empty, which is correct for a cold-start lab. The danger is subtler: the lab's `game` is a full `GameState` built for Era I and then retuned, so any other `era === 'e1'` guard in the core that runs during the lab's dawn (there are none in `beginDay`) would see a stale identity. Today the lab is used only for the sea table and the settlement, both of which read from the date and the banks, not from the era identity, so this is latent. Worth a comment in `createLab` that it is a cold start and does not carry Era I's debt, so a future reader does not assume the lab state is a faithful Era II opening.

### 3.4 `market.ts: daysSince` treats any cross-year crate as maximally stale

**File:** `src/core/market.ts: daysSince`  
**What:** A crate caught in a previous calendar year is marked stale (`freshnessSpoiledAt + 1`) rather than aged by the actual gap. This is the documented behaviour for an interlude skip, where the length is unknown, but it also applies to a crate caught in spring of 1948 and sold in spring of 1949 — a full year later, which is certainly spoiled, so the behaviour is correct in practice. The edge case is a crate caught late in a season and sold early in the same season of the next year after an interlude the player watched: the game cannot know the gap, so it assumes worst case. That is a safe default for spoilage (better to discard than to sell rotten fish), and the comment says so.

**Risk:** None functional — the choice is conservative and correct. Worth noting because a future "show me how old this crate is" UI would have no answer for cross-year crates; the model is "stale or not", not "N days old".

---

## 4. Content / data consistency (validated by `rules:check`)

`tools/rules/validate-rules.ts` runs as part of `content:check` and `npm run lint`, and it asserts a large number of cross-file invariants. The following were checked and pass; the remaining risks are ones the validator does not cover.

### 4.1 Banded tables are ordered descending — enforced

**File:** `tools/rules/validate-rules.ts`  
**What:** Every `minCondition`-banded table in `balance.json` (gear draw penalty, sails penalty, hull hold penalty, size tables, storm profiles where applicable) is asserted to descend by `minCondition`. A wrongly ordered band silently applies the wrong rule to every value, and no unit test would catch it because the test reads the same table. The validator catches it at lint time. This is the single most valuable check in the project and it is wired into the gate.

### 4.2 `target` bands are checked against the sea table constraints

**What:** `validate-rules` asserts `targets.sortieLength.blocksMax ≤ day.blocksPerDay`, that `minRate` is a number in [0,1], that the scope zones exist, and that every EraId has a row in `market.demand` and `fleet.size` (so the epilogue does not silently fall back to Era I). These pass.

### 4.3 Era table coherence — `order` vs `next`

**What:** `validate-rules` asserts the `eras.order` array and each era's `next` field agree. This caught a real defect once (the first run found `e3.next` pointing at `e4` with no `e4` row). Today `e1→e2→e3→e4→epilogue` is coherent, and `epilogue` has no `next`, which is correct.

### 4.4 Content shapes not checked by the validator — manual review

| Item                                                                                                                                                               | Status                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `species.json` weights are authored, not transcribed (`$weightGap`). The validator does not enforce them; the only guard is `validate-rules`'s zone-worth warning. | Authored values are internally consistent with the distance weighting and the zone list. No error.                                                                                                                                                                                                  |
| `weather.json` — 30-card season decks, card definitions. No validator check that every card id referenced in the code exists in the deck.                          | Manual check: `WEATHER_CARDS` is built from the file, and `cardOf` throws on a missing id, so a missing card surfaces in any test that reveals it. No missing ids found in review.                                                                                                                  |
| `events-e1.json` (and e2/e3/e4/epilogue) — condition schema vs `eventConditionMet`.                                                                                | The engine throws on an unreadable condition (`eventConditionMet` has explicit `throw new Error` for unknown shapes), so a malformed condition is a test failure, not silent. Reviewed the Era I conditional table against the engine's readable subset; no unknown shapes in the transcribed file. |
| `clamBeds.beds` vs `BED_DEFS` vs zone `bed` flag.                                                                                                                  | `clam.ts: BED_DEFS` is built from `balance.json`, and `zoneIsAvailable` rejects bed zones outside their era. The four beds in `balance.json` match the four `bed_*` zones in `zones.json`. No mismatch.                                                                                             |

---

## 5. Test coverage of the risky spots

| Risky spot                                                   | Tested? | What covers it                                                                                                         |
| ------------------------------------------------------------ | ------- | ---------------------------------------------------------------------------------------------------------------------- |
| RNG stream isolation (§13.5)                                 | Yes     | `tests/property/stream-isolation.test.ts` (15 tests) — replays, cross-stream independence, restore/capture             |
| Save/load round-trip and RNG resume (§3.4)                   | Yes     | `tests/unit/save-system.test.ts` (8 tests) — slot save/load, export/import, migration                                  |
| Season settlement order (§5.12.3)                            | Yes     | `tests/unit/seizure.test.ts`, `tests/unit/reputation.test.ts`, `tests/unit/era.test.ts`, `tests/unit/campaign.test.ts` |
| Seizure write-off and the three prices                       | Yes     | `tests/unit/seizure.test.ts` (14 tests) — every seizure branch, the gear-cannot-be-charged floor                       |
| Clam beds: yield, sieve, collapse, fleet take                | Yes     | `tests/unit/clam.test.ts` (11 tests), `tests/unit/clam-campaign.test.ts` (6 tests)                                     |
| Engine: fuel draw-down, engine-blind `blocksHome` regression | Yes     | `tests/unit/sea-loop.test.ts` — four guards, verified by reverting the fix and watching them fail                      |
| Boot table transcription (HI weights, weights sum to 1)      | Yes     | `tests/unit/balance-contract.test.ts` (32 tests) — pins the arithmetic, including the quick-repair coefficient         |
| `era1.notes` departure from §6.1 and the debt schedule       | Yes     | `tests/unit/era.test.ts`, `tests/unit/balance-contract.test.ts` — assert the count and the retirement point            |
| Fleet reputation cap and handover same-owner                 | Yes     | `tests/unit/era.test.ts` (39 tests) — the cap, the lift, the `e3` same-owner read from `to`                            |

The things that are _not_ tested because they are latent design gaps (fleet rep stuck at 50, the store's hardcoded 8, the prep screen's round-trip numbers) are the items in §2 and §3 above.

---

## 6. Summary of findings

| Severity                                                            | Count | Action                                                                                                                                                    |
| ------------------------------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Real defect (wrong constant in UI layer)**                        | 2     | `store.ts` hardcodes 8; `SortiePrepScreen` hardcodes round-trip blocks. Both should read from the same accessor the core uses.                            |
| **Latent defect (wrong stream passed to a future stochastic call)** | 1     | `sellAll`'s `rng` argument is `streams.events`; should be `streams.market` when the market stream is wired.                                               |
| **Design gap (inert §6.2 fleet cap)**                               | 1     | Fleet reputation never rises; `era2.prejudice` is wired and tested but does nothing until something produces fleet gains. Documented in `BALANCE_LOG.md`. |
| **Fragile duplication (season length computed in three places)**    | 1     | Collapse the store's local `daysInSeason` onto the core accessor.                                                                                         |
| **Undocumented cold-start semantics**                               | 1     | `createLab` mutates an Era I state into a cold start; add a comment that it does not carry §6.1 debt.                                                     |

Automated gates: **clean**. No test failures, no type errors, no lint errors, no formatting violations. The project's own quality gate (`rules:check` via `validate-rules.ts`) passes and enforces the most breakage-prone invariants (band ordering, target/sea-table coherence, era table coherence, demand/size rows for every era).

---

_Generated from a full reading of `src/**, `tools/**`, `tests/**`, `content/**`, `balance.json`, `BALANCE_LOG.md`, and the build/test/lint configuration, plus the automated typecheck, test, and lint runs._
