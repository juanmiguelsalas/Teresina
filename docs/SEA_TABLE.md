# Sea table — implementation notes and open questions

What `src/core/sea` implements, and the places where the guide did not say
enough to build it without a decision. Everything below is a question for the
author, not a change I made to the design.

`npm run sim -- --sea` reproduces every number here; `npm run sea:sim` is the
same sweep under its older name. `npm run rules:check` validates the tables the
loop is driven by, and `npm run sim -- --era=e1 --bot=<bot> --runs=2000` is the
campaign harness of §14.2, which hangs the §14.3 targets off `balance.json`.

**`--engine` fits §5.16's engine and fuels it**, which is the only way to
measure the far ground: `largo` is 3 blocks out and 3 back, so a sail-only boat
has nothing left to fish with and records 0.00 hauls in every season. The flag
exists because `makeState` hardcoded `hasEngine: false` and `fuel: 0`, so until
it was added every sea cell in the harness was a sail-only boat and the engine —
the design's own answer to the far water — was unmeasurable. It is fuelled
generously on purpose: the question is what the hull can do, not whether the
family can afford the diesel.

## What is implemented

| Section                                                            | Where                                  |
| ------------------------------------------------------------------ | -------------------------------------- |
| §4.2 dawn: day deck, forecast, fleet signal                        | `beginDay` in `src/core/sea/sortie.ts` |
| §5.2.1–5.2.2 weather cards, season decks, reveal, tension          | `src/core/sea/weather.ts`              |
| §5.2.3 day deck, forecast modifiers                                | `buildDayDeck`, `buildForecast`        |
| §5.2.4 storms: damage, escort, distribution, scars, sinking        | `stormDamage`, `resolveStorm`          |
| §5.3.1–5.3.6 prep, travel, hauls, hold, stamina, arrival           | `src/core/sea/sortie.ts`               |
| §5.4 species, catch deck, sizes, special cards, keeping small fish | `src/core/sea/catch.ts`                |
| §5.6.3 fleet thresholds, signal, quality, supply                   | `src/core/sea/fleet.ts`                |
| §5.7.3 condition effects, §5.7.5 scars                             | `stormModifier`, `maybeScar`           |

The tables are data, not code: `content/rules/{weather,species,zones}.json`.

## Stream use

Four streams are consumed by a sortie and only these four:

| Stream    | Pays for                                                                      |
| --------- | ----------------------------------------------------------------------------- |
| `weather` | shuffling the 30-card season deck, choosing which forecast cards to show      |
| `catch`   | species, size, special cards, the hull-leak roll                              |
| `events`  | reserved — the loop emits `EVENT_FIRED` but the event tables do not exist yet |
| `fleet`   | the day's supply curve, engine failure, the storm escort roll                 |

`market`, `interlude` and `npcSails` are untouched. That is deliberate and it is
asserted by a test: a haul can be added to the game without re-rolling anything
that already happened.

Revealing a card off the day deck costs no randomness, because the deck is
already the shuffled randomness. Re-drawing on every block would make the
forecast a lie.

## Open questions in the guide

### 1. The catch deck has no base weights — `content/rules/species.json`

§5.4.2 step 1 weights each species by `baseWeight(zone) × seasonWeight ×
(0.3 + health/100)`, but the §5.4.1 table has **no weight column**. I authored
weights ordered inversely to value and rarity, so that the deck composition
matches the design intent in §5.2.2 ("autumn has the best fish").

The first simulation run showed the result is not right yet: `mixed_fish` takes
**31%** of all crates, and `turbot` — the 20-coin fish the whole `largo` zone
exists for — takes **0.5%**. The far zones currently earn less than the inshore
one, which inverts the risk gradient §5.3.2 sets up.

**This is the one number I invented, and it needs your call.**

### 2. The scar threshold contradicts itself

- §5.2.4.8: "Any component taking **≥ 10** damage in one storm creates a scar."
- §5.7.5: "A scar is created whenever a component takes **≥ 5** damage in one event."

I used 5, because §5.7.5 is the section that defines the type and §5.2.4 is
using it. A bora-3 storm at D=25 puts 12.5 into the sails, so the two readings
only differ for the smaller components. Both values live in
`content/rules/weather.json` as `stormDamage.scarThreshold`.

### 3. An exhausted, becalmed crew has no rule — `stranded`

§5.3.5 says stamina 0 forces the return and the crew cannot sail the next day.
It does not say what happens to a crew that is exhausted _and_ becalmed with no
engine: the boat cannot sail and cannot make port. That state is reachable — a
storm costs 3 stamina, and in autumn the storm rate is over one per sortie.

Rather than invent a sinking rule, the loop ends the sortie in a new phase,
`stranded`, and emits `FORCED_RETURN` with the reason. The catch is lost with
the boat. **If you would rather this were a sinking, or a tow home at a price,
that is a one-line change** — but it is a design decision, not a transcription.

### 4. Travel is allowed past the end of the day

§5.1 says a boat caught out at B7 takes "+3 tension once, then +1 extra tension
per further block". Those "further blocks" only exist if something can still be
spent, so travel runs past B7 while fishing does not. It is bounded by a hard
ceiling of 48 blocks that throws — unreachable in valid play, and a loud failure
rather than a hang if the night rules ever break.

## What the simulation says

`npm run sea:sim`, 120 seeds per cell, crew `bepi+nina`, Era I, starting banks
85/80/85:

| season | zone        | arrive | stranded | crates | gross | storms |
| ------ | ----------- | ------ | -------- | ------ | ----- | ------ |
| spring | sotto_costa | 87%    | 13%      | 7.9    | 37.1  | 0.23   |
| spring | mezzo       | 84%    | 16%      | 5.6    | 28.9  | 0.36   |
| spring | largo       | 74%    | 26%      | 1.5    | 7.8   | 0.75   |
| summer | sotto_costa | 82%    | 18%      | 7.6    | 43.2  | 0.18   |
| summer | mezzo       | 88%    | 13%      | 5.7    | 24.5  | 0.28   |
| summer | largo       | 86%    | 14%      | 2.5    | 14.4  | 0.53   |
| autumn | sotto_costa | 69%    | 31%      | 5.5    | 26.8  | 0.78   |
| autumn | mezzo       | 54%    | 46%      | 2.4    | 12.9  | 1.08   |
| autumn | largo       | 41%    | 59%      | 0.7    | 3.4   | 1.52   |
| winter | sotto_costa | 63%    | 38%      | 4.2    | 24.5  | 0.93   |
| winter | mezzo       | 51%    | 49%      | 2.0    | 11.4  | 1.21   |
| winter | largo       | 38%    | 62%      | 0.2    | 1.6   | 1.57   |

Three things stand out, all of them the guide's numbers rather than a
transcription error:

**The season gradient is right and strong.** Summer is the safest and autumn the
most dangerous, exactly as §5.2.2's design column says. Nobody would have
predicted 0.18 storms in summer and 1.57 in `largo` winter from reading the
table; the composition produces it.

**The risk gradient is inverted.** `sotto_costa` earns more than `largo` in
every season. With 8 blocks, a `largo` trip is 3 units out and 3 back, and bora
costs 2 blocks per unit outbound — so on any bora day `largo` is arithmetically
impossible to complete. §5.3.2 presents `largo` as the rare-fish zone worth the
risk, and as built it is simply worse. The candidates, in order of how little
design they disturb: more blocks per day, a cheaper bora outbound, or base
weights that make the far zones pay. **Your call.**

**There is a fourth candidate, and it is the guide's own.** §5.16's engine is
"1 block per unit regardless of wind" both ways, which turns `largo` from 3 out

- 3 back + margin into 3 + 3 exactly — six blocks and two to fish. Measured with
  `npm run sim -- --sea --engine`, spring goes from **0.00 to 1.43 hauls**. It
  was in the rules and inert: `blocksHome` sized the run home with `engine: false`
  hardcoded, so the one function that decides whether to turn around never saw it.
  That is fixed, and the fuel was never drawn down either — §5.16 prices it per
  block and lets the player sail to save it, but the quantity was only ever tested
  `> 0`, so buying fuel for the run home bought an engine for the whole day.

It does not close the question, though. Under power the policy drops the margin
— correctly, since every wind is one block — and stranding goes from 1.5% inshore
to 37.8%. The engine makes the far ground _reachable_; it does not make it
_safe_, and removing the margin removes the thing that was keeping boats home.

**§5.12.5 is missed.** The guide targets a sortie gross of 30–50 coins in
spring/autumn; a `mezzo` day returns 28.9 in spring and 12.9 in autumn. Note
this is with a deliberately naive policy that never sells, never picks a zone for
its fish, and never waits for a good forecast — and the market, which is where
the other half of a fish's value is added, does not exist yet. I would not tune
against this number until §5.6 is in.

## Verification

- 76 sea-loop tests, including a regression for each of the five dead ends found
  while building it and for §5.16's engine and fuel (all seven were verified to
  fail when reintroduced).
- The season decks' mean tension comes out at 0.60 / 0.30 / 1.17 / 1.30,
  matching the values §5.2.2 quotes, which is the strongest available evidence
  that the transcription is correct.
- `content:check` now runs `tools/rules/validate-rules.ts`, which catches a
  season deck off by one card, an ascending hull band table, a species listed in
  a zone it has no weight for, and a storm profile that does not sum to 1.
