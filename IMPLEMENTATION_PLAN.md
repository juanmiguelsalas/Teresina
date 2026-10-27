# Teresina — Implementation Plan

**Purpose**: Fix chronic target failures and implement missing player-facing systems (M4, M5)
**Date**: 2026-10-27
**Status**: Planning phase

---

## Part 1: Chronic Target Failures — Analysis & Decisions

### 1.1 `cashGapCautiousVsGreedy` (Era I)

- **Current**: 32.3% measured vs `< 25%` band (FAIL)
- **Root cause**: Two-axis outcome — greedy sells 34% more but keeps 2.4% vs cautious 4.8%
- **Sinking contribution**: ~7 coins of the gap
- **BALANCE_LOG verdict**: "The band was not moved... the target measures one axis of a two-axis outcome"

**Decision needed**:

| Option | Action                 | Trade-off                                                                   |
| ------ | ---------------------- | --------------------------------------------------------------------------- |
| A      | Keep band, retarget    | Change target from "cash gap" to "retention gap" or "two-axis dominance"    |
| B      | Widen band to 35-40%   | Admits greedy earns more but keeps less — may hide regression               |
| C      | Split into two targets | `greedyEarnsMore` (≥30% more sales) + `cautiousRetainsMore` (≥2× retention) |

**Recommendation**: **Option C** — Split into two targets that each measure one axis cleanly. This matches the guide's "no dominant strategy" intent while being measurable.

---

### 1.2 `traditionalistHiVsGreedyHi` (Era I)

- **Current**: +13.1 pts measured vs `≥ +40 pts` band (FAIL)
- **Root cause**: Traditional repair = 0 HI by guide design (§5.7.4). Only greedy loses HI via quick repairs (ceil(pts/10)) and sinkings (10 hull HI each).
- **BALANCE_LOG verdict**: "Target measures survival, not repair practice... band was not moved"

**Decision needed**:

| Option | Action                            | Trade-off                                                                                      |
| ------ | --------------------------------- | ---------------------------------------------------------------------------------------------- |
| A      | Keep band, retarget               | Change to "greedy sinks X% vs traditionalist sinks Y%" (already have `greedySinksAtLeastOnce`) |
| B      | Add HI cost to traditional repair | Violates guide — "traditional repair costs 0" is the point                                     |
| C      | Redefine as "HI retention rate"   | Measure % of starting HI retained: cautious ~100%, greedy ~85%                                 |

**Recommendation**: **Option A + C** — The HI gap is a proxy for sinking. Keep `greedySinksAtLeastOnce` as primary, add `hiRetentionRate` (cautious ≥95%, greedy ≤90%) as clearer metric.

---

### 1.3 `sortieLength` at `largo` (Sea Table)

- **Current**: 0.00 hauls, 54.8% overrun (by design)
- **Root cause**: 8-block day, 3 units out = 6 blocks travel (3 out + 3 back), 2 left for fishing. Engine makes it 8 exactly (1 block/unit).
- **BALANCE_LOG verdict**: "Arithmetic, not tuning. Engine makes far ground reachable, not safe."

**Decision needed**:

| Option | Action                           | Trade-off                                      |
| ------ | -------------------------------- | ---------------------------------------------- |
| A      | Keep scope at `sotto_costa` only | Honest — band only describes close water       |
| B      | Add separate `largo` band        | 0-1 hauls, 8-12 blocks — but engine changes it |
| C      | Make engine available Era I      | Violates guide (§5.16 is Era II+)              |

**Recommendation**: **Option A** — Current scoping is correct. The `largo` 0-haul result is the guide's arithmetic working as intended. Document explicitly: "largo is 0 hauls by design; engine (Era II) makes it reachable."

---

### 1.4 Summary of Target Changes

| Target                       | Current Band     | Proposed Change                                                                | Reason                                             |
| ---------------------------- | ---------------- | ------------------------------------------------------------------------------ | -------------------------------------------------- |
| `cashGapCautiousVsGreedy`    | `< 25%`          | **Split**: `greedyEarnsMore` (ratio ≥1.3) + `cautiousRetainsMore` (ratio ≥2.0) | Measures two-axis outcome cleanly                  |
| `traditionalistHiVsGreedyHi` | `≥ +40 pts`      | **Replace**: `hiRetentionCautious` (≥0.95) + `hiRetentionGreedy` (≤0.90)       | HI gap is sinking proxy; retention rate is clearer |
| `sortieLength` (largo)       | N/A (scoped out) | **Document**: Add `$largoNote` explaining 0 hauls by design                    | No band change needed                              |

---

## Part 2: Missing Player-Facing Systems — Implementation Plan

### 2.1 M4: Land-Day UI (Priority: HIGH)

**Guide references**: §4.3, §5.15, §5.17, §5.18, §5.9.1, §5.9.2, §5.9.3, §9.4

**What it unlocks**:

- Festival attendance (village +5 morale, +2 fleet rep)
- Boat repaint (recognition +5, heir sea call +2)
- Trattoria orders (village rep ≥40, 1.15× price)
- Sail design editing (heraldry, teaching to heir)
- NPC sail interactions (confusion halving, knowledge teaching)
- Hotel contract negotiation (Era II+)

**Technical design**:

```
src/ui/screens/
├── LandDayScreen.tsx       # Main land-day phase UI
├── LandActionSlot.tsx      # 3 slots per day (§4.3)
├── FestivalDialog.tsx      # Sant'Apollonia, Blessing, Signori
├── RepaintDialog.tsx       # Boat repaint, sail design
├── TrattoriaDialog.tsx     # Premium buyer
├── SailDesignEditor.tsx    # Heraldry picker
├── NPCSailDialog.tsx       # Confusion, teaching
└── HotelContractDialog.tsx # Era II+ contracts
```

**State integration** (`src/app/store.ts`):

```typescript
// Land day actions (3 per day)
landActions: Array<{ slot: 0|1|2; location: string; action: string }>
landSlotBonus: number        // From events (e.g., +1 from Sant'Apollonia work)
visitedLocations: Set<string> // Track daily visits

// Event choices resolved here
eventChoice: { eventId: string; choiceId: string } | null
```

**Event engine integration** (`src/core/events/engine.ts`):

- `eligibleEvents()` already filters by phase='land'
- `applyChoice()` already handles all Effect types
- Need: UI to present choices, capture selection, dispatch `EVENT_CHOICE` action

**Effort**: ~3-4 weeks for full land-day loop with all event types

---

### 2.2 M4: NPC Sails (Priority: HIGH)

**Guide references**: §5.9.2, §5.13.3, §9.4 (20 NPC sails/era)

**What it unlocks**:

- Confusion halving (§5.9.2): NPC sails can confuse player's sail design
- Knowledge teaching (§5.13.3): Heir learns from NPC sails
- Recognition gains: NPC sails contribute to fleet recognition
- 20 NPC sails per era with unique designs

**Technical design**:

```
src/core/npcSails.ts        # New module
├── generateNpcSails(era)   # 20 unique designs per era
├── confusePlayerSail()     # §5.9.2 confusion logic
├── teachKnowledge()        # §5.13.3 teaching to heir
└── npcSailRegistry         # Persisted in save

content/rules/
├── npc-sails-e1.json       # Era I NPC sail designs
├── npc-sails-e2.json       # Era II
├── npc-sails-e3.json       # Era III
└── npc-sails-e4.json       # Era IV
```

**RNG stream**: Uses existing `npcSails` stream (defined in `RNG_STREAMS`)

**Integration points**:

- Land-day UI: NPC sail appears as encounter
- Handover: NPC sails available for teaching
- Confusion: Sets `sailConfused` flag for `e1_mistaken_sail` event

**Effort**: ~2-3 weeks (data-heavy, logic straightforward)

---

### 2.3 M5: Hotel Contracts (Priority: MEDIUM)

**Guide references**: §5.18 (Era II–IV)

**What it unlocks**:

- Weekly delivery contracts (species, crates/week, price mod)
- Default risk mechanic (accept +3 rep, confront -5)
- Hoteliers reputation (missed delivery = -5 rep + 1 crate penalty)
- Contract picker UI

**Technical design**:

```
src/core/hotelContracts.ts  # New module
├── generateContracts(era)  # Species, crates, priceMod, defaultRisk
├── evaluateDefault()       # Weekly roll vs defaultRisk
├── applyMissedDelivery()   # -5 hoteliers rep, -1 crate value
└── contractPicker UI       # Land-day action

src/ui/screens/
└── HotelContractScreen.tsx # Contract list, sign/renew/cancel
```

**Integration**:

- Requires land-day UI (M4) for contract management
- Hoteliers reputation already wired (missedDeliveryLoss = 5)
- `HotelContract` type exists in `types.ts`

**Effort**: ~2 weeks (depends on M4)

---

### 2.4 M4: Epilogue Restoration Choices (Priority: LOW)

**Guide references**: §7 (Epilogue)

**What it unlocks**:

- 14 boat parts, 4 options each (conserve/traditional/faithful/modern)
- 3 memories from logbook/scars/handover/sail
- Final honesty check

**Technical design**: Already wired in `types.ts` (`PartId`, `PartOption`, `EPILOGUE_ASSIGN`, `EPILOGUE_FINAL` actions). Needs UI only.

**Effort**: ~1 week

---

## Part 3: Dependencies & Sequencing

```
M4 Land-Day UI (core)
    │
    ├── M4 NPC Sails (data + logic, needs land-day for encounters)
    ├── M4 Festivals/Repaint/Trattoria (UI components on land-day)
    ├── M4 Sail Design/Teaching (needs NPC sails + land-day)
    │
    └── M5 Hotel Contracts (needs land-day UI)
        │
        └── M4 Epilogue (independent, last)
```

**Critical path**: Land-Day UI → NPC Sails → Hotel Contracts

---

## Part 4: Technical Debt to Address First

Before M4, these should be resolved:

| Item                          | File               | Status                 |
| ----------------------------- | ------------------ | ---------------------- |
| `sailConfused` flag never set | `events/engine.ts` | Need confusion logic   |
| `knowledge` teaching effect   | `events/engine.ts` | Partially wired        |
| `landSlotBonus` from events   | `campaign.ts`      | Wired, needs UI        |
| `winterHaulOut` flag          | `campaign.ts`      | Wired, needs UI        |
| Tourist rides (Era II+)       | `campaign.ts`      | Logic exists, needs UI |

---

## Part 5: Proposed Next Steps

### Immediate (This Week)

1. **Create target change PR** — Split `cashGapCautiousVsGreedy`, replace `traditionalistHiVsGreedyHi`
2. **Add `$largoNote` to balance.json** — Document 0-haul design
3. **Run 10k-seed validation** — Close §14.4 layers for current targets

### Week 2-3: Land-Day UI Foundation

1. Create `LandDayScreen` with 3 action slots
2. Wire `EVENT_CHOICE` action dispatch
3. Implement festival dialogs (Sant'Apollonia, Blessing, Signori)
4. Add `landSlotBonus` display

### Week 4-5: NPC Sails

1. Create `npc-sails-e1.json` with 20 designs
2. Implement `generateNpcSails()`, `confusePlayerSail()`, `teachKnowledge()`
3. Add NPC sail encounter to land-day random events

### Week 6-7: Advanced Land Actions

1. Repaint dialog + sail design editor
2. Trattoria buyer (village rep gate)
3. Sail teaching to heir

### Week 8-9: Hotel Contracts (M5)

1. Contract generation + picker UI
2. Weekly delivery resolution
3. Default risk mechanic

### Week 10: Epilogue + Polish

1. Restoration choices UI
2. Memory selection
3. Integration testing

---

## Part 6: Acceptance Criteria

### Target Fixes

- [ ] `cashGapCautiousVsGreedy` replaced by two passing targets
- [ ] `traditionalistHiVsGreedyHi` replaced by HI retention targets
- [ ] `sortieLength` has explicit largo documentation
- [ ] All §14.3 targets PASS at 10k seeds (3 seed bases)

### M4 Land-Day

- [ ] Player can choose 3 land actions/day
- [ ] All Era I events fire with choices
- [ ] Festivals, repaint, trattoria functional
- [ ] NPC sail encounters work
- [ ] Sail teaching to heir works

### M5 Hotel Contracts

- [ ] Contracts generate per era
- [ ] Weekly delivery resolves
- [ ] Default risk affects hoteliers rep
- [ ] Contract picker integrated in land-day

---

## Part 7: Risk Assessment

| Risk                                    | Likelihood | Impact | Mitigation                            |
| --------------------------------------- | ---------- | ------ | ------------------------------------- |
| Target changes break §14.4 validation   | Medium     | High   | Run full 10k-seed sweep after changes |
| Land-day UI scope creep                 | High       | Medium | Strict 3-slot design, defer non-core  |
| NPC sail data volume (80 designs)       | Medium     | Low    | Procedural generation + hand-curation |
| Hotel contracts need Era II campaign    | Low        | Medium | Test with `--era=e2` cold start       |
| Performance (10k seeds × full campaign) | High       | High   | Parallelize, optimize hot paths       |

---

## Appendix: Key Files to Modify

### Target Fixes

- `balance.json` — target bands, new targets
- `tools/rules/targets.ts` — new measurement functions
- `tools/rules/simulate.ts` — new target specs
- `BALANCE_LOG.md` — document decisions

### M4 Land-Day

- `src/ui/screens/LandDayScreen.tsx` (new)
- `src/ui/screens/*Dialog.tsx` (new, ~6 files)
- `src/app/store.ts` — land-day state, actions
- `src/core/events/engine.ts` — confusion, teaching logic
- `src/core/campaign/campaign.ts` — land-day phase integration

### M4 NPC Sails

- `src/core/npcSails.ts` (new)
- `content/rules/npc-sails-e*.json` (new, 4 files)

### M5 Hotel Contracts

- `src/core/hotelContracts.ts` (new)
- `src/ui/screens/HotelContractScreen.tsx` (new)
