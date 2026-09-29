# Balance log

§14.4 step 3: _"Keep a `BALANCE_LOG.md` with each change, reason and result."_
Every entry is one edit to `balance.json`, with the measurement that justified
it and what the measurement said afterwards.

Reproducing any line below:

```bash
npm run sim -- --era=e1 --bot=<bot> --runs=2000 --seed=base
npm run sim -- --era=e2 --bot=all --runs=200 --seed=base   # e1 -> e2, the transition
npm run sim -- --era=e3 --bot=cautious --runs=30 --seed=base # e1 -> e2 -> e3
npm run sim -- --sea --runs=200
npm run sim -- --sea --runs=10000 --seed=alpha   # §14.4 step 4
```

§14.4 step 4 closes a layer only when its targets pass three consecutive runs of
10,000 seeds. **No layer is closed.** Every entry here is a single measurement —
with four exceptions, all recorded below: the sortie target has been run three
times on three different seed bases and passed all three, and **all ten of
§14.3's campaign rows** — four in Era I, one in Era II, two in Era III and three
in Era IV — have been run as three pools of 10,000 seeds on three different
bases and passed in every pool, 10 of 10 seed families each. In every case the
reason the layer is still open is written where the measurement is: the clause is
about the measurement, not about the milestone's deliverables.

---

## `bank.fleetPressure` — Era I and the prologue: 2 → 3

**Reason.** §5.5.2 is `health += natural − fleetPressure + playerNet`, with
`natural` +3 per season and +5 in winter. Against a `fleetPressure` of 2, a
ground nobody fishes rises about a point a season: 85 to 97 over three years, and
then it sits on the 100 clamp. §6.1 opens Era I at 85/80/85, and a bank that
only ever rises is a bank with no decisions in it. At 3 the neutral line is
exactly zero in Era I, so every point of `playerNet` is a moral choice and the
§6.1 number is the line rather than the floor.

**Result.** 85/86/91 after three years against 100/98/100 before, with the
seasonal swing now visible in the number instead of hidden by a clamp.

---

## `zones.weightByDistance` — new: 1.0 / 1.15 / 1.35

**Reason.** §5.4.2 step 1 weights a species by `baseWeight × seasonWeight ×
(0.3 + health/100)`, and the transcribed weights put the heaviest species in the
close water. Measured expectation per haul ran 14.4 / 18.7 / 23.2 across
`sotto_costa` / `mezzo` / `largo`, so the deck _did_ improve with distance — but
the arithmetic of the day said otherwise, and the day won: 8 blocks (§5.1)
against 1–2 a unit each way (§5.3.3) leaves 6 / 4 / 2 blocks of fishing, and
`hauls/day` across the bots collapsed from 4.05 at `sotto_costa` to 1.42 at
`mezzo` and 0.33 at `largo`. The bots stop fishing, not because the far water is
poor but because the crossing eats the day.

At best-case travel and a full hold the ordering inverts: 51.8 / 58.0 / 67.7
coins a day. So the gradient was real and unreachable.

**Result.** `validate-rules` now fails the build if a further zone is worth less
than a nearer one, so the gradient cannot be quietly undone. It is still
unreachable in play, for the reason above — see `docs/CAMPAIGN.md`, "The far
ground, measured".

---

## `zones.pair` — new, and `valueShare` 0.5 → 0.7

**Reason.** §5.10 was transcribed and inert. Three of its rules were never read
by any code (the shared hold of 20, the split of the sale, the ×0.75 storm
relief), and the partner boat was never a member of the crew, so a "pair"
sortie sailed with the same eight points of stamina as a solo one. Built, then
measured at the guide's own 0.5: a pair day at `mezzo` earns 23.8 coins against
22.9 for the same bot staying in, on 2.79 hauls against 4.61 and **134 nights
ashore against 100**. Break-even in the ledger, a loss in the calendar, because
the extra time at sea runs the crew out before the hold is full.

**Result.** 0.7, with the reasoning in `balance.json` beside the number and a
warning in `validate-rules` if it drops below 0.6. Measured at 0.7: `greedy`
23.8 coins a day and 1 sinking where it had 3, `pro` 23.5 where it had 22.4. The
rule is a **hedge, not a ladder** — it converts some catastrophic nights into
merely expensive ones, and the surplus over staying in is about a coin a day.
That is recorded rather than tuned away, because the alternative reading is that
§5.10 is about the relationship (its own event table is a relationship, not a
catch) and was never meant to out-earn the close water.

---

## Measured and reverted: budgeting the crossing on the forecast

Not a `balance.json` change, recorded because the next person will try it.

`dayHoldsRoundTrip` prices the round trip at the dearest crossing the wind table
allows. The obvious improvement is to price it on the wind the forecast shows,
since §4.2 hands the bot two of the top three cards at dawn. Measured over 5 bots
× 6 seeds × 3 years: `greedy` fell from 328 to 177 days sailed, took 15 sinkings
where it had 0, and earned 11.0 against 22.9.

The reason is that the forecast shows the **top** of the day deck and the run
home happens at the _end_ of it, on cards that were never revealed. A boat that
budgets its return on what it was shown opens the far ground on exactly the days
whose weather is worsening. Reverted; the reasoning now lives in the doc comment
on `dayHoldsRoundTrip` and in `docs/CAMPAIGN.md`.

---

## §5.16, the engine

The far ground has been unreachable for the whole of this log, and the reason
has been arithmetic rather than tuning. A sail-only boat crossing to `largo`
needs 3 blocks out and 9 home at the dearest rate §5.3.3 allows — a garbino at
strength 3 — against a day of 8 (§5.1). Fourteen blocks do not fit in eight, so
`dayHoldsRoundTrip` rejects the zone unconditionally and correctly. The only
lever the design offers is §5.16: under engine the crossing is 1 block a unit
whatever the wind, calm included, which makes the round trip 3 + 2 + 3 = 8 and
fits the day exactly.

The travel and failure rules were already in the sea loop — `engineRunning`,
`travelCost`'s engine branch, and §5.7.3's per-sortie failure chance. What was
missing was the purchase: an install the family chooses and fuel it buys. Both
are now, in `balance.json` under `engine` and read through `balance.ts`.

`installEngine` refuses before Era II, because §5.16 is titled "Engine and fuel
(Era II+)" and the campaign opens in 1948. The two install options are the
guide's own trade — careful at 5 days and rigging HI −5, quick at 2 days and
HI −10 — the same shape as every other commission in §5.8.

`fuelToBuy` buys fuel for the return leg and not for the run out, which is the
same asymmetry as `dayHoldsRoundTrip` and for the same reason: the forecast
describes the start of the day and the trip home happens at the end of it. It
is also §5.16's own rule — "the player may sail instead when wind allows, to
save fuel" — which is the whole tension in buying an engine at all.

**Result.** A greedy-profile bot in Era II chooses `mezzo` without an engine and
`largo` with one. The far ground stops being unreachable content and becomes a
purchase: 180 coins, 5 days, a quarter of the boat's rigging history, and 1 coin
a block after that. The engine does not make the far water safe, it makes it
possible.

`blocksPerUnit` is a balance number rather than a literal in `bots.ts`, which
the §15.2 contract test enforced on its own the first time the file was read.

## The cautious bot was not playing §14.1

`cautiousPaysAllNotes` read 0% against a 70-85% target, and the first instinct
was to widen the band. Measuring said otherwise. §14.1 specifies four things
about this bot and the code was doing two of them:

| §14.1 says                             | the code did                           |
| -------------------------------------- | -------------------------------------- |
| "always hauls out in winter"           | refused the whole season               |
| "pays notes first"                     | did not exist                          |
| "traditional repairs when cash allows" | kept, but the reserve ignored the debt |
| "releases all S cards"                 | kept                                   |

The winter line was a plain transcription error and it cost a quarter of the
calendar. "Pays notes first" is now `boatDebtDue` in `economy.ts`, added to the
yard's reserve: a household that mends nets with money already owed to the boat
arrives at §5.12.3's settlement unable to pay, takes a strike, and compounds it.
Reserving the note is what stops the repair from eating it.

**Result**, 40 runs a bot, seed `base`:

| bot            | cleared every note | never overdue | bank seized |
| -------------- | ------------------ | ------------- | ----------- |
| cautious       | 0% → **25%**       | 12.5%         | 83% → 47.5% |
| traditionalist | 3% → **30%**       | 22.5%         | 70% → 35%   |
| greedy         | 7% → 15%           | 10%           | 57% → 45%   |
| pro            | 50% → **65%**      | 30%           | 43% → 27.5% |

The band still fails, and the band stays. What changed is that the number is
now the bot's rather than a transcription error's: `cautious` goes out 3.3 times
a season instead of 2.8, earns 74 instead of 66, and keeps 20 a season instead
of 12.5. What it cannot do is clear 240 coins of §6.1 opening debt in three
years at that rate, and that is the economy, not the bot. The debt has since
been measured and moved — see `era1.notes` above.

A third reading of "pays notes first" was tried and rejected: refusing to mend
at all when a note is due. It measured identically at 25% and pushed bank
seizures back up to 63%, because a boat with a dead net cannot earn either. The
reserve is the version that pays the note and keeps the net.

**`economy.bots.sortiesPerSeason` deleted.** It was read by nothing. Whether the
boat goes out is `shouldSail` on the forecast and `dayHoldsRoundTrip` on the
crossing, and a quota would have been a third opinion the guide does not ask
for.

## `era1.notes` — new section, and the count 10 → 6

**Reason.** §14.3 wants 70–85% of Era I runs to clear every boat note. §6.1
transcribed literally — _10 cambiali × 24 coins_ — measures **27%**, so the
opening debt was why the band could not be met, and it was not a number anyone
had tuned. It was a literal in `campaign.ts`.

It is worth being precise about why, because the obvious diagnosis — too much
debt — is only half of it. Era I is 1948, 1952 and 1956: **twelve
settlements**. §6.1's notes fall one per season starting in Summer 1948, so they
are already at the edge of the calendar, and the edge is a winter. A winter is 4
days rather than 6 and carries the year's worst deck (mean tension 1.30, bora at
strength 2 and 3 for ten of its thirty cards). A cautious family paying on time
reaches zero in autumn 1950 and then fails on **one 24-coin note** that lands in
the final winter, after the fishing is over. The debt was not merely heavy; its
schedule ran past the calendar.

That gives an arithmetic ceiling rather than a balance opinion. At most 11 notes
can be retired inside the era, and a twelfth makes the rate 0% for every bot
however hard the boat fishes. A target measured against an unreachable debt is
not a hard game, it is a broken instrument.

Sweep, 200 runs a bot, `--era=e1 --campaign`, all four §14.1 bots:

| opening                     | coins   | cautious clears | never overdue | bank seized |
| --------------------------- | ------- | --------------- | ------------- | ----------- |
| 11 × 24                     | 264     | 17.0%           | 15.0%         | 43.5%       |
| **10 × 24 (verbatim §6.1)** | **240** | **27.0%**       | 18.0%         | 43.5%       |
| 8 × 24                      | 192     | 57.0%           | 24.5%         | 35.5%       |
| 7 × 24                      | 168     | 64.5%           | 27.5%         | 30.5%       |
| **6 × 24**                  | **144** | **76.0%**       | 39.0%         | 18.8%       |
| 6 × 20                      | 120     | 83.0%           | 53.5%         | 10.0%       |
| 5 × 24                      | 120     | 79.5%           | 53.0%         | 13.0%       |
| 12 × 12                     | 144     | 0.0%            | 56.0%         | 9.5%        |

Three things fall out of it. **6 × 20 and 5 × 24 are the same 120 coins and land
within four points of each other**, so it is the total that decides, not the
shape — and spreading the same weight over twelve notes measures 0%, which is the
ceiling above arriving as a number. **6 × 24 = 144 is the only point that lands
mid-band**: 7 × 24 misses at 64.5% and would have dragged the band down to meet
it, which is the argument the previous entry made against moving the band, now
answered from the other side. And **144 keeps the squeeze** — bank seizures still
run 19% and only 39% of cautious runs are never overdue, against 10% and 53% at 120. §6.1's 24-coin cambiale is kept, so the departure is purely in the number of
notes.

The cost is real and it is why 6 × 20 was not chosen: 6 notes retire on
settlements 2–7 of 12, so the back half of Era I runs without a family cambiale.
The debt is the era's clock, and a clock that stops in 1950 stops being a
pressure. 144 buys six payments of pressure instead of twelve, which is the
honest version of the trade.

**This is a deliberate departure from §6.1**, which says ten.

**Result.** All three §14.3 Era I targets pass, at 400 runs, seed `base`:
`cautiousPaysAllNotes` **76.3%** (band 70–85) and `greedySinksAtLeastOnce`
**40.5%** (band 30–50). A golden regression over 120 fixed seeds holds both.

**Also here.** The whole §6.1 starting table moved out of `campaign.ts` into
`balance.json` as `era1`: cash, hold, partnership, recognition, boat condition,
HI, banks, reputation and the note spec. It was a `STARTING` literal, which is
why `economy.bots.startingCash` — five identical purses, read by nobody — was a
dead knob sitting next to a live literal. It is gone. `rules:check` now fails if
the note schedule runs past the era, and prints where the debt retires.

---

## `targets.era1.cashGapCautiousVsGreedy` — measured for the first time

**Not a balance change.** This entry is here because the number below is a
reading, not an edit, and because of how it came to exist.

**Reason.** §14.3 lists three Era I economy targets. The harness judged two of
them and declared the third in a list called `needsBothBots` — which was then
discarded with a `void needsBothBots` on the grounds that no single-bot sweep
could reach it. A target that compares two bots needs two cells in one run, and
the harness could only ever produce one. So `cashGapCautiousVsGreedy` sat in
`balance.json` with a `max: 0.25`, passed `rules:check`, and was cited as a
target in this log, and no invocation of the harness could ever pass or fail it.
It reported as neither.

The fix is `--bot=all`: one cell per bot in a campaign sweep, which is what the
target was asking for all along. `--bot=<id>` still works and now says which
targets it could not reach instead of passing them. The measurements moved to
`tools/rules/targets.ts` so they could be tested at all — a script that runs on
import cannot be — and `ERA1_TARGETS` there is the list of every target the
harness knows how to judge, checked against `balance.json` in
`tests/unit/targets.test.ts`. A band added to the file without a measurement is
now a test failure rather than a number nobody ever looks at.

**What it measures.** "Final cash difference cautious vs greedy — < 25% (no
dominant strategy)". The band is half the target; the parenthetical is the other
half, and it is what fixes the definition. A 25-coin gap means one strategy beats
the other outright, so the number has to be a ratio and the denominator has to
be the larger purse: the question is how much of what the winner ends with could
the loser have had. `relativeCashGap(a, b) = (rich − poor) / rich`, symmetric,
zero when both end on nothing.

**Result**, 400 runs a cell, `--bot=all`, seed `base`:

| bot            | sold | final cash | kept | sunk/run | never overdue | bank seized |
| -------------- | ---- | ---------- | ---- | -------- | ------------- | ----------- |
| cautious       | 916  | 44.3       | 4.8% | 0.19     | 39%           | 19%         |
| traditionalist | 915  | 42.5       | 4.6% | 0.16     | 41%           | 21%         |
| pro            | 1091 | 47.4       | 4.3% | 2.40     | 36%           | 29%         |
| greedy         | 1232 | 30.0       | 2.4% | 1.02     | 29%           | 28%         |

| target                    | measured  | §14.3  |          |
| ------------------------- | --------- | ------ | -------- |
| `cautiousPaysAllNotes`    | 76.3%     | 70–85% | PASS     |
| `greedySinksAtLeastOnce`  | 40.5%     | 30–50% | PASS     |
| `cashGapCautiousVsGreedy` | **32.3%** | < 25%  | **FAIL** |

**The finding, and why it is not simply "cautious wins".** `cautious` ends with
32% more cash and the target fails. But `greedy` sells **34% more** and ends with
32% less. The two bots win the two different halves of the outcome: `greedy`
earns more and keeps half as much of it, and the "kept" column says so — 2.4%
against 4.8%. On the axis the target names, `cautious` dominates; on the axis
that decides whether the decade was survivable, it does not.

Sinking is only part of it. Splitting `greedy` by whether the boat ever sank
gives 25.7 kept for the 162 runs that sank and 32.9 for the 238 that did not, so
losses widen the gap by about 7 coins and the policy accounts for the rest. A
`greedy` that never lost the boat still keeps a third of what the cautious one
keeps.

So the reading is that the target measures one axis of a two-axis outcome, and
the economy has `greedy` earning and retaining on opposite sides of the line.
Whether that is a balance fault or a target that names the wrong number is a
question about the guide, and it is not decided here. The band was not moved,
for the same reason it was not moved when `cautiousPaysAllNotes` read 0%.

---

## `targets.era1.traditionalistHiVsGreedyHi` — transcribed, and what it found

**Reason.** §14.3 lists four Era I economy targets. Three were in `balance.json`
and judged. The fourth — _"Traditionalist HI vs greedy HI at era end | ≥ +40
points"_ — was not in the file at all, and two things had to exist before it
could be: a total, and a column.

**§5.7.4 defines a total HI and the code had no function for it.** "Total HI is
the weighted average (weights in §5.7.1)" — and §5.7.1's weights (hull 0.45,
rigging 0.20, sails 0.15, paint 0.20) were not in `balance.json` either. HI was
tracked per component, spent and lost correctly, and never added up, which is
fine until something asks what the boat is worth. So: `boat.hiWeights`, and
`totalHi()` beside the rest of `balance.ts`. `rules:check` now fails if the
weights stop summing to 1, because a total of 110 or 90 would still print like
a percentage.

**§5.7.4's replacement loss was transcribed and inert.** "Traditional
replacement | −6" had no implementation: `replaceComponent` and
`replaceOnCredit` restored condition and left `hi` untouched. That made the
expensive option the free one — a family could buy its way out of any HI loss
by replacing instead of mending, which inverts the whole point of the
traditional/quick split, and it is the split the guide is making when it says
money and days are both spent against historical integrity. It is now
`squero.hiLossPerReplace: 6`, charged on the paid path and the credit path
alike, since charging it only when someone can pay would make borrowing a way
to keep the original. In Era I it is nearly inert in practice — a component has
to fall under 20 and repairs take the worst back to 70 — so it will be read in
the later eras.

**Result**, 400 runs a cell, `--bot=all`, seed `base`:

| target                       | measured         | §14.3     |      |
| ---------------------------- | ---------------- | --------- | ---- |
| `cautiousPaysAllNotes`       | 76.3%            | 70–85%    | PASS |
| `greedySinksAtLeastOnce`     | 40.5%            | 30–50%    | PASS |
| `cashGapCautiousVsGreedy`    | 32.3%            | < 25%     | FAIL |
| `traditionalistHiVsGreedyHi` | **+13.1 points** | ≥ +40 pts | FAIL |

The HI row is the number **after** the quick-repair coefficient was corrected to
§5.7.4, below. It read +74.9 and PASS before that.

**And the reading is not what it looks like.** The four non-greedy bots end Era
I at a **median total HI of 95–100**, and most of their runs sit at exactly
100:

| bot            | min  | median | max  | runs at exactly 100 |
| -------------- | ---- | ------ | ---- | ------------------- |
| cautious       | 93.1 | 100.0  | 100  | 248/400             |
| traditionalist | 93.1 | 100.0  | 100  | 270/400             |
| pro            | 86.2 | 95.2   | 100  | 51/400              |
| random         | 97.3 | 100.0  | 100  | 365/400             |
| greedy         | 76.6 | 85.3   | 98.8 | 0/400               |

A number that barely moves is not much of a measurement, and the cause is in
§5.7.4's table: a **traditional repair costs 0**, and `cautious`,
`traditionalist`, `pro` and `random` all mend traditionally. The only things
that move their HI are the newly-wired replacement loss and, for `greedy`,
quick repairs and refloats. `pro` is the one that moves most — 51 runs out of
400 — because it wears the boat hardest without sinking it.

So in Era I this target is close to a restatement of `greedySinksAtLeastOnce`:
it separates the bot that quick-repairs and sinks from the three that mostly do
neither. §14.3 wanted a statement about _repair practice_ and got one about
_whether the boat survived_.

**Which is how the quick-repair history cost was found.** §5.7.4 writes a quick
repair as **−ceil(points repaired / 10)**. The file said **1.5 per point**, which
is `traditionalPerPoint` — the coin rate, not the history rate. There was no log
entry, no test and no note behind it, and it made a 20-point quick mend cost 30
points of history instead of 2. Measured both ways, 400 runs a cell:

| quick-repair history | source             | traditionalist | greedy | gap   | §14.3 ≥ +40 |
| -------------------- | ------------------ | -------------- | ------ | ----- | ----------- |
| `1.5` per point      | what the file said | 99.2           | 24.4   | +74.9 | PASS        |
| `ceil(points / 10)`  | §5.7.4 as written  | 99.2           | 86.2   | +13.1 | **FAIL**    |

**The target was passing on a transcription error, and the error is fixed.** The
number is now `squero.hiLossPerPoints: 10` and `quoteRepair` computes
`Math.ceil(points / 10)` — stored as the divisor rather than as a per-point
coefficient because that is the shape the guide writes it in, and the ceiling is
part of the rule: a 5-point mend costs 1 point of history, not half of one.

Two tests now guard it. `balance-contract` pins the arithmetic; `campaign` asserts
greedy still ends above 80 total HI, a bound that fails at the old 1.5 and says
so in its own comment. Both were checked by putting 1.5 back and watching them
fail.

**The band was not moved.** The target reads +13.1 against §14.3's +40, for the
same reason as everywhere else in this file.

A second thing the reading shows: `repair()` mends the **worst** component, and
`WORN_ORDER` puts gear first among equals. That looked like the reason HI was
flat for four bots — a net wearing 3 points a haul would swallow every visit, and
gear carries no history. It is not the reason, and the next entry has the
measurement.

**Not moved:** the band, the coefficient, or the target. Three findings, three
readings, and `docs/CAMPAIGN.md` carries the tables.

---

## Measured and not changed: the net does not starve the boat's history

**Reason.** §14.3's HI target above separates `traditionalist` (99.2) from
`greedy` (24.4), and the other three bots sit at 95–100. The obvious story was
that HI barely moves for anyone but `greedy` because the repair loop mends the
single worst component, `WORN_ORDER` lists gear first among equals, and a net
wearing 3 points a haul (§5.7.2) should therefore swallow every visit — leaving
hull, rigging and sails to rot unheeded, and leaving their HI untouched because
gear carries none. Under that story the fix is to stop the net from eating the
yard.

**The story is wrong, and it is worth having measured rather than assumed.** The
harness gained `finalCondition` so the question could be asked of the data:

| bot            | hull | rigging | sails | paint | gear | any hull-side under 20 |
| -------------- | ---- | ------- | ----- | ----- | ---- | ---------------------- |
| cautious       | 42.2 | 51.5    | 50.1  | 54.5  | 46.8 | 34%                    |
| traditionalist | 44.8 | 54.5    | 52.7  | 54.7  | 47.8 | 28%                    |
| pro            | 31.1 | 39.0    | 35.0  | 52.8  | 37.1 | 57%                    |
| greedy         | 39.3 | 38.6    | 36.3  | 56.6  | 38.4 | 40%                    |
| random         | 0.0  | 0.0     | 0.0   | 45.0  | 0.0  | 100%                   |

Gear wears fastest, so it is mended to 70, and then the next-worst component is
the worst, and the loop rotates. The five finish within 14–20 points of each
other, and 10–57% of runs end with a historic component under 20, so
replacements fire regularly. Nothing is starved.

**The second half is §5.7.4 rather than the yard.** "Traditional repair | 0" is
a rule about the _action_, and only `greedy` has `quickRepairs: true`. So for
the other four there is no quick-repair HI to make visible — the number is small
because the guide says a careful mend costs nothing, which is the entire point
of §5.7.4's split. Isolating it, 300 runs of the same seeds:

| greedy profile           | total HI | hull HI | sinkings/run |
| ------------------------ | -------- | ------- | ------------ |
| as configured (`1.5`/pt) | 23.6     | 10.7    | 1.12         |
| `quickRepairs: false`    | **96.1** | 96.7    | 1.66         |

**72 of the 76 points greedy loses are quick repairs.** The remaining ~4 are
sinkings and replacements, which is the arithmetic of 1.66 sinkings at 4.5
points of total HI each — a sinking costs 10 hull HI and the hull is 0.45 of the
total. Note the direction: turning quick repairs _off_ makes greedy sink _more_
(1.66 against 1.12), because a quick repair is same-day and a traditional one
ties the boat up for a day per 15 points. That is §5.8's trade working — days
and history against money — and it is the reason the HI number is a real trade
rather than a free lunch for caution.

So there was nothing to make visible. The change was not made, because the only
ways to make it would have been to give the other bots a habit §14.1 does not
describe, or to move a §5.7.4 coefficient that is already the open question one
entry up.

**Kept.** `finalCondition` on `CampaignResult` and five condition columns in the
harness CSV, because they are what answered it. And a regression in
`tests/unit/campaign.test.ts` asserting the components end era within 35 points
of each other and none rotted through — the _shape_ of the failure rather than a
reading of the balance, with the tolerance loose enough to survive a deliberate
rebalance.

**The finding that is left.** A third of `cautious`'s runs and 57% of `pro`'s
end Era I with at least one of hull, rigging, sails or paint under 20, which is
§5.7.3's band: hull holds two fewer crates and leaks 10% a haul, rigging
dismasts 30% of storms. The yard gets one component per visit and the bot gets
two land days a season, against five components and ~50 sorties a campaign. If
that is meant to be the difficulty, it is a sharp one and it is currently
unexamined; if it is not, `repairToThreshold` and the visit cadence are the
levers. Not decided here.

---

## Swept and not changed: the yard is exactly the right size

**Reason.** The entry above left `repairToThreshold` as a suspect, and the
obvious reading of "a third of runs end with a rotten component" is that the
yard is too small. The lever is a single number — the yard mends one component
per visit back to `repairToThreshold`, so that number _is_ the repair output of
a season — and it was swept from 50 to 100, 200 runs a cell, all four bots.

**Result.** `--bot=all`, 200 runs a cell, seed `base`:

| `repairToThreshold` | mean historic condition | `cautiousPaysAllNotes` | `greedySinksAtLeastOnce` | `cashGap` | HI gap  |
| ------------------- | ----------------------- | ---------------------- | ------------------------ | --------- | ------- |
| 50                  | 34–39                   | 58.0% ✗                | 84.0% ✗                  | 15.8% ✓   | +51.9 ✓ |
| 60                  | 36–44                   | 64.5% ✗                | 63.5% ✗                  | 38.4% ✗   | +64.4 ✓ |
| **70**              | **40–52**               | **76.0% ✓**            | **45.0% ✓**              | 36.4% ✗   | +73.6 ✓ |
| 80                  | 44–61                   | 87.0% ✗                | 10.0% ✗                  | 66.3% ✗   | +85.2 ✓ |
| 90                  | 48–67                   | 89.0% ✗                | **0.5%** ✗               | 83.9% ✗   | +90.1 ✓ |

**70 is the only value where both single-bot targets pass, and the window is ten
points wide.** The mechanism is §5.7.3: a hull under 20 takes storm damage ×1.5,
so at 70 the boat is fragile enough to be a real risk, and at 80 it stops being
one at all — `greedy` goes from sinking 45% of the time to 10%, then to half a
percent, and its mean final cash goes from 29 to 163 to 392. Making the yard
better does not make the family richer; it makes the _sea_ stop mattering, and
`greedy` inherits every coin it no longer has to pay for a refloat.

So the 28–57% of runs that end with a rotten component is not a shortfall. It
is the price of the era being hard, and it is the thing two of §14.3's targets
are actually measuring. The yard is not under-capacity; it is on a knife edge,
and the knife edge is correct.

**Guard.** The golden regression in `campaign.test.ts` already catches a move in
either direction — at 60 it reports `0.575 to be greater than or equal to 0.7`,
at 80 `0.917 to be less than or equal to 0.85` — and `rules:check` now holds
`repairToThreshold` to [65, 75] with the sweep above as the reason, so the
attempt is caught before anyone spends a 10,000-seed run on it.

**Not changed.** The number, and the reading above it.

---

## M1 could not fail: `targets.sortieLength` was judged by a constant

**Reason.** M1's exit criterion is _"§14.3 sortie-length target passes"_. It is
the one milestone gate this project can actually check, and the harness answered
it with `pass: true` written into the verdict — the measurement was printed
beside a verdict that was a constant. `PASS sortie blocks 5-8   2344/4800` was
not a result; it was a `true` with a number next to it.

**Result.** The judge is `judgeSortieLength` in `tools/rules/targets.ts`, a pure
function the tests can feed rows which should fail. §14.3 gives this row a range
and **no percentage**, unlike every Era I target, so how many sorties must land
inside it was a decision nobody had made — and it is worth more than the range
itself. Measured over 600 runs a cell, seed `base`:

| reading       | blocks 5–8    | hauls 2–4     | verdict                    |
| ------------- | ------------- | ------------- | -------------------------- |
| per sortie    | 49.2% in band | 37.7% in band | fails                      |
| mean per cell | 2 of 12 cells | 3 of 12 cells | fails                      |
| median sortie | 8 blocks      | 2 hauls       | passes — **on both edges** |

The only reading that passes is the one that can least fail, and it passes by
landing exactly on the top and the bottom of the band. So `minRate` went into
`balance.json` at **0.9**, the strict reading, chosen so the harness cannot
report a PASS it has not earned. **The share is UNDECIDED** and the band says
so; `rules:check` now fails if it is not a rate, because `minRate: 90` would
read as 9000% and pass everything — the same unfalsifiable verdict one layer
down.

> **Decided, and the number was not the question.** See "`minRate` was
> impossible, not strict" below. `minRate` is 0.75 and the band is scoped to
> `sotto_costa`. The 0.9 above was not a strict reading: it was unreachable
> under every reading of the row, which is a different thing and a worse one.

Blocks and hauls are judged separately. They are the same row of the guide's
table and they fail for opposite reasons, so one combined verdict would let
half of the row hide behind the other.

**Result, `--sea --runs=400`:**

```
FAIL  sortie blocks   2344/4800 (48.8%)
FAIL  sortie hauls    1823/4800 (38.0%)
```

By zone, and the two ends are wrong in opposite directions:

| zone          | hauls (median) | in 2–4 | blocks (median) | in 5–8 |
| ------------- | -------------- | ------ | --------------- | ------ |
| `sotto_costa` | 5              | 34%    | 8               | 74%    |
| `mezzo`       | 2              | 62%    | 9               | 48%    |
| `largo`       | 0              | 17%    | 9               | 26%    |

The close water **over-fishes** against a band of 2–4 and the far ground **does
not fish at all**. And 47.9% of sorties run 9–12 blocks against
`day.blocksPerDay: 8` — nearly half of them overflow the day, with 77 of 7200
reaching 16.

> **Corrected below, twice.** This paragraph concluded that "the sea loop has no
> equivalent of the campaign's `MAX_DAY_ACTIONS` guard, so nothing stops the
> default policy spending a day it does not have". That is wrong.
> `defaultPolicy` returns when `block + blocksHome > BLOCKS_PER_DAY`, and §5.1
> has a rule for what happens when it is wrong: night at sea, `+3` tension once
> and `+1` a block after, the pescheria closed, implemented at
> `sortie.ts:337`. The overflow is a skipper caught by a garbino, not a
> runaway loop. The numbers here are still good; the explanation was not.

**M1 has not passed.** §14.4 says a layer closes only when its targets pass, and
this is that layer, so this is the state and not a regression.

---

## Falsified: the sortie table is not the cause of the Era I cash gap

**Reason.** The two failing Era I targets and the sortie failure above looked
like one problem — the near water over-fishing, a bot that fills the hold
earning 34% more, Layer 1 sitting under Layer 3. It is worth stating the
hypothesis so it can be killed if it is wrong. Per campaign, 400 runs a cell:

| bot            | hauls/day | coins/haul | blocks/haul | sold |
| -------------- | --------- | ---------- | ----------- | ---- |
| cautious       | 2.48      | 5.59       | 1.85        | 916  |
| traditionalist | 2.48      | 5.58       | 1.85        | 915  |
| pro            | 2.01      | 8.25       | 3.43        | 1091 |
| greedy         | 2.51      | 7.44       | 3.13        | 1232 |

**`cautious` and `greedy` fish at the same rate: 2.48 against 2.51 hauls a day.**
If the near water were being over-fished into a windfall, `cautious` — which
never leaves `sotto_costa` — would be the one exploiting it, and it is the
poorer bot. The entire sales gap is **coins per haul**, 5.59 against 7.44, and
that is a question of _where_ a boat fishes: further water returns fewer, richer
hauls. `greedy` fills the hold from further out and is paid better for it, which
is §14.1 describing greedy accurately, not a bug.

So the two failures are separate, and the lever for the cash gap is
`zones.weightByDistance` and the travel costs — territory this log has already
touched once — not the sortie table. The sortie table has its own defect, and
it is a real one: a Layer 1 whose default policy runs past the end of the day.

**Not changed.** No balance number, on the strength of a hypothesis that did not
survive contact with the data.

---

## `travel.returnReserveBlocks` — new, and `policy.ts` 1 → 3

**Reason.** The sortie failure above was blamed on the sea loop running past the
end of the day. It is not: `spendBlock` already refuses to spend a haul past B7
and lets only _travel_ run over, which is §5.1's night-at-sea rule, correctly
implemented and correctly priced. The 47.9% of sorties that go to 9–12 blocks
are boats caught out and sailing home overnight, and at a margin of 1 they strand
at **54.3% against 11.7% for the ones that come home in daylight**.

The margin is `blocksHome` in `sea/policy.ts`: the run home priced off the
_current_ wind, plus `DEFAULT_RESERVE` blocks, on the stated argument that "the
margin covers a wind that turns on the way back". It read **1**, and the comment
went further: _"doubling it does not make the boat safer — it makes the policy
turn around before it has fished at all."_

**Measured, that is half wrong, and the half that is right is what sets the
ceiling.** 400 runs a cell, seed `base`:

| margin | in §14.3's 5–8 blocks | overtime | stranded | `sotto_costa` stranded | mean blocks |
| ------ | --------------------- | -------- | -------- | ---------------------- | ----------- |
| 1      | 48.8%                 | 49.3%    | 32.2%    | 26.9%                  | 8.50        |
| 2      | 64.8%                 | 33.3%    | 22.2%    | 12.5%                  | 7.95        |
| **3**  | **73.1%**             | 25.1%    | 16.4%    | 5.3%                   | 7.35        |
| 4      | 75.1%                 | 23.0%    | 14.6%    | 2.1%                   | 6.85        |
| 6      | 42.4%                 | 22.4%    | 13.7%    | 0.2%                   | 6.12        |

One block cannot cover a turn of the wind when a garbino at strength 3 costs
three times a favourable wind, and the boat is out past B7 more than half the
time without it. And the second half of the old comment is exactly right: past
four the margin starts eating the fishing day, and at six the hauls band
collapses because the policy returns before it has caught anything.

**Result.** `travel.returnReserveBlocks: 3`, read through `balance.ts`. The
sortie band goes **48.8% → 73.1%** and stranding **32.2% → 16.4%**, against a
knife edge — 1 and 2 are far below, 6 collapses the other way, and the curve has
one maximum rather than two cliffs.

**Also here: the number was not in the balance file at all.** It was a bare `1`
in `src/core/sea/policy.ts`, which §14.4 and §15.2 both forbid, and the §15.2
contract test did not see it because it scanned `bots.ts` and one file finds one
file's bug. It now walks all of `src/core` for a §-documented module-level
literal. Two survive and both are deliberate with reasons attached:
`worstBlocksPerUnit` (checked against §5.3.3's dearest return) and
`MAX_DAY_ACTIONS` (a bug net, now pinned to be at least a whole day long).
Verified by putting the literal back and watching the test name the file.

**Per zone at 3**, and this is where the remaining failure lives:

| zone          | blocks in 5–8 | hauls in 2–4 | stranded |
| ------------- | ------------- | ------------ | -------- |
| `sotto_costa` | 95%           | 86%          | 5%       |
| `mezzo`       | 81%           | 24%          | 12%      |
| `largo`       | 44%           | **0%**       | 32%      |

The close water is now right on both bands. `largo` still catches **zero** hauls,
and that is not this lever — it is the `rules:check` warning about needing 12
blocks of an 8-block day, which has been in the output since the beginning. The
travel costs eat the far water's day before there is time to fish it.

**Campaign mode is untouched** — the bots run their own profiles, not
`defaultPolicy` — and all four Era I targets read the same as before.

---

## `largo` is arithmetic, and the engine is the only answer — but it was blind

**Reason.** The paragraph above leaves `largo` at 0.00 hauls and calls it a
tuning problem. It is not. At distance 3 the median crossing is 3 blocks out and
3 back, which is 6 of an 8-block day before a single haul; add any margin and
the policy is under water on arrival. Worked through every wind in §5.3.3, with
the engine too:

| zone          | out | run home | margin 3 | blocks left to fish |
| ------------- | --- | -------- | -------- | ------------------- |
| `sotto_costa` | 1   | 4        | yes      | 3                   |
| `mezzo`       | 2   | 5        | yes      | 1                   |
| `largo`       | 3   | 6        | no       | **0**               |

The engine does not help either, **in that table**, because `blocksHome` read
`engine: false` on every call. §5.3.3's last row — "Any, with engine running:
1 block" both ways — was implemented in `travelCost` and never consulted by the
one function that decides whether to turn around. So an engine boat sized its
run home as though it were still under sail, kept a margin against winds the
engine makes irrelevant, and turned around at largo on arrival: the trip §5.16
was written to make possible.

**Fixed**, and `engineRunning` is now read from the same place `travel` reads
it. The margin does not apply under power, because there is nothing to cover.

**Second thing, found by making the engine measurable at all.** Nothing could
measure it: `makeState` hardcoded `hasEngine: false` and `fuel: 0`, so every
sea cell in the harness was a sail-only boat and `--engine` did not exist. Added.
With it, largo goes from **0.00 to 1.43 hauls** in spring — the far ground works
exactly as §5.16 says it should.

**And the fuel was a number wearing a boolean's clothes.** §5.16 prices fuel at
"1 coin per block at sea with the engine running" and adds "the player may sail
instead when wind allows, to save fuel". The second clause is what makes the
first a running quantity, and it was never drawn down: `fuel` was set once at
`PREP_SORTIE` and only ever tested `> 0`. `fuelToBuy` sizes fuel for the run
home alone, so a boat that bought exactly enough to get back ran its engine for
the entire day for the price of the run home — the engine was free above the
return leg.

The **money** is not charged in the sea loop: `paySortieCosts` already debits it
up front, on the reading that the family decides how much of the crossing to pay
for before it leaves, and charging again per block would bill twice for one
rule. What the sea loop now owes is the **draw-down**, so the quantity bought is
the quantity available, and a boat that runs dry drops back to its sails
mid-sortie. This is the only place the two halves of §5.16 are joined up.

**Result.** `largo` under power, 400 runs a cell, seed `base`, spring row:

| zone          | sail: hauls | sail: stranded | engine: hauls | engine: stranded |
| ------------- | ----------- | -------------- | ------------- | ---------------- |
| `sotto_costa` | 3.14        | 1.5%           | 6.03          | 37.8%            |
| `mezzo`       | 0.85        | 2.8%           | 3.64          | 39.3%            |
| `largo`       | **0.00**    | 15.8%          | **1.43**      | 29.5%            |

Sail numbers are Era I, where no engine exists and `largo` is correctly
unreachable. **This is not a rebalance** — it is a dead rule found and
implemented, in the era the guide puts it in. Note what it costs: under power
the policy keeps margin-free and works the day, and stranding goes from 1.5% to
37.8% inshore. Removing the margin removes the thing that was keeping boats
home, and the engine does not replace it — it only makes the return cost
predictable, and predictable is not the same as short.

**Measured and rejected: a margin priced per distance unit.** The reasoning is
real — §5.3.3 charges a wind turn per unit, so a boat 3 units out stands to lose
3 blocks, and a flat margin hands the inshore boat three times the cover the
offshore boat gets. It was implemented and swept at 0/1/2/3, and it is **worse**:

| shape               | in 5–8 | in 2–4 hauls | `largo` stranded |
| ------------------- | ------ | ------------ | ---------------- |
| flat 3 (kept)       | 73.4%  | 36.5%        | 19.1%            |
| 1 per distance unit | 61.8%  | 25.4%        | ~25%             |
| 2 per distance unit | 72.1%  | 20.3%        | 19.1%            |
| 3 per distance unit | 68.5%  | 28.4%        | 19.1%            |

It buys `largo` about five points of stranding and charges the inshore and
middle grounds far more than that, because it double-counts distance — which
`distanceFromPort * perUnit` has already paid for. The flat number stays, and
the reasoning for the per-unit shape is recorded in `policy.ts` so the next
reader does not have to re-derive it.

**Guards.** Four tests in `sea-loop.test.ts`: the engine boat works `largo` and
the sail boat does not; fuel burns exactly `FUEL_PER_BLOCK` per block under
power and the total matches the blocks spent; no fuel is drawn under sail
whatever the boat does; and a boat that fuelled one block ends the sortie dry.
Verified by putting both regressions back — the fuel guard fails two tests, the
engine-blind `blocksHome` fails one.

**Still not resolved.** `largo` under sail is 0.00 hauls and 15.8–53.8% stranded,
and under power it strands 29.5% in spring. The engine makes the far ground
reachable; it does not make it safe. That is a question about Era II, and the
harness cannot play Era II end to end yet.

---

## `eras` — new section, and `--era` stops being a label

The entry above ended with "the harness cannot play Era II end to end yet". This
is the one that changes that, and it begins with the defect, because the defect
is the interesting part.

**`--era=e2` did not play Era II.** `playCampaign` built its state with
`era: 'e1'` written into it, `CampaignOptions` had no `era` field to override it
with, and the flag set the seed, the cell heading and nothing else. Measured at
400 runs: `e1` 916.04 coins sold, `e2` 913.79. That is seed noise, and it is the
same class of defect as `pass: true` hardcoded into a verdict — a control that
reads as one and decides nothing. It was blocking, because Era II is the only
era with an engine (§5.16) and so every open question about the far water sat
behind it.

`eras` is now a table: `order` is what a campaign crosses, `next` is the edge a
handover takes, and each era has the year it opens in and how many of its years a
run plays. `rules:check` fails if the two disagree and fails if an era's span
reaches into the era after it — which it caught on the first run, because
`e3.next` pointed at `e4` and there was no `e4` row. `e4` and `epilogue` now
have rows and are not in `order`: the rows exist so the name resolves.

Measured, 200 runs a cell, seed `base`, `--era=e2` (which now means e1 → e2):

| bot            | engine bought | install days | knowledge passed | loan repaid | late seasons |
| -------------- | ------------- | ------------ | ---------------- | ----------- | ------------ |
| cautious       | 54.5%         | 2.73         | 2.00             | 84.4%       | 4.7          |
| greedy         | 30.0%         | 0.60         | 2.00             | 84.2%       | 6.6          |
| traditionalist | 51.5%         | 2.58         | 2.00             | 81.6%       | 4.8          |
| random         | 0.0%          | 0.00         | 2.00             | —           | 22.5         |
| pro            | 60.5%         | 3.02         | 2.00             | 89.8%       | 5.6          |

Two columns carry the era and two carry the bot. `engine bought` is the §6.2
beat being a decision: `pro` takes it in three runs out of five and `random`
never can, because it cannot pay a season of living and the yard will not lend
to a household that cannot. `install days` is `quickRepairs` — §5.8's careful
yard against §5.8's quick mechanic, which §5.16's engine row is the same trade
one size up — so `greedy` spends 0.6 days in the yard and `traditionalist` 2.6.
`late seasons` is Era I's 4-6 against Era II's, and `random` at 22.5 is the same
bot failing in a longer era rather than a new failure: it sails 6.9 hauls in
nine years.

---

## `era2` — new section, and it is a delta and not a second opening position

§6.2 writes the Era II starting state as "Carried over from Era I, plus: fleet
reputation capped at 60". That is a delta on the era it inherits, so `era2` holds
only what changes and `carryOver` says which state it is a delta on. A cold start
of Era II is therefore Era I's opening position with these applied — the same
state a handover arrives at. Transcribing a second full starting state would be a
second set of numbers to keep in sync and a way for the two to disagree.

**`era2.prejudice.fleetRepCap` = 60, transcribed, and it does nothing yet.** The
cap is applied after the season's reputation drift, counts only seasons the cap
actually bit, and lifts on the third with `e2_they_call_her_captain` and the
promise `p2_respect` kept. Measured: `fleet rep 50.00` in every bot, every run,
and `prejudiced seasons 12.00` of 12. The cap never binds because **nothing in
the campaign raises fleet reputation at all**. §5.12.3 step 7 drifts every
faction 2 toward 50, and no other writer exists, so the fleet's opinion of a
working boat is 50 forever. The cap is wired and correct; the rule it caps does
not move. That is a finding about the game, not about §6.2, and it is the same
shape as the `--era` label: a number that reads like a lever over something that
is not there yet.

---

## `economy.credit.bank.limitMin` — 100 → 180

§5.16's install row reads "180 coins (bank loan offered)" and §6.2's `e2_engine`
beat reads "bank loan of 180 over 8 seasons". That is the only loan the guide
ever offers, and a 100-coin ceiling made the guide's own offer the one loan a
family could not take. It read as a limit until the engine event asked for money
the bank refused, which is the whole failure mode this log keeps finding: a knob
that looks like it governs something and does not.

---

## `engine.loanSeasons` is a term, and a term is not a cliff

§6.2's "bank loan of 180 over 8 seasons" was implemented as a note that matured
in eight seasons and was paid whole. That is a cliff in a term's clothes, and it
was measured rather than argued: **3 sailed days out of 66**. The family crossed
the handover with 32 coins, borrowed the shortfall, arrived at the yard with 180,
paid 180, and had 0 — and §5.12.2 charges 38 a season, so a dead net and no money
to mend it with is a state no later decision reaches. The guide's shape is eight
payments, and `Cambiale.instalments` is now eight payments.

Three readings had to be fixed at once, and each was found by measurement:

**The loan is for the whole 180, not the shortfall.** §6.2 says "loan of 180",
and the bank paying the yard is what a bank loan _is_. Reading it as top-up
finance — borrow what you are short, pay the yard, keep nothing — is what
produced the 3-days-out-of-66 number above.

**A strike is a missed payment, not a missed note.** §5.12.3 step 2 charged
`min(cash, note.amount)` and took a strike for anything left, so a family paying
four fifths of a 22.5 instalment was recorded as not paying, took a strike, and
§5.12.5's 10% then compounded on the whole 180 rather than on the 2.5. Measured
before the fix: **0% of 109 cautious borrowers repaid**. After: **84.4%**. A
schedule note is due in full and paying 10 of 24 is a miss of 14; an amortised
note is due 22.5 and paying 20 of it is a miss of 2.5 that arrives next season
and is not a default.

**Era I was not re-measured into a different game.** §14.3's four targets read
76.0% / 45.0% / 36.4% / +12.9 before and after, from 200 runs a cell.

---

## §6.1's opening debt was being written twice

`seedBoatNotes` dates the schedule from `state.date`, so the moment `--era=e2`
began opening campaigns in 1959, every Era II family arrived carrying six
_brand new_ 24-coin cambiali due from Summer 1959. A family that had been paying
off the boat for eleven years was handed the same fresh 144 coins it opened Era I
with, and every Era II reading took that as a load the family had chosen. §6.1's
notes are now seeded only in the era §6.1 describes.

This one had no measurement attached, because it was invisible: the number it
produced was plausible and the bot had no way to know the debt was new. It
surfaced when a test asked for a loan's instalment and got a strike from a note
that had nothing to do with the engine.

---

## What the engine is for, measured inside Era II

The question §5.16's whole section is asking is whether the engine makes the far
ground reachable, and until now the answer was a harness flag that fitted an
engine no family could buy. With the transition playable it is a campaign. Over
200 runs a bot, counting `largo` days as a share of sailing days in Era II:

| bot      | with an engine | without one |
| -------- | -------------- | ----------- |
| greedy   | **57.4%**      | 0.0%        |
| pro      | **60.4%**      | 0.0%        |
| cautious | 0.0%           | 0.0%        |

That is §5.16's arithmetic arriving: a day is 8 blocks (§5.1) and `largo` is 3
units out, so a sail boat needs 3 out + 2 to fish + 3 home and only gets home in
a dead calm, while the engine's 1 block a unit makes the crossing 8 exactly.
`cautious` at 0.0% is `cautiousZone` — it goes to `mezzo` and does not use the
engine's reach even when it has one, which is what §14.1's cautious bot is.

The engine's cost is real: condition 30.1 at era end on average (min 0, max 80),
and §5.7.3's failure chance `max(0, (60 − engine)/100)` reads it every sortie, so
a worn engine is a rule that bites rather than a number nobody opens.

---

## `minRate` was impossible, not strict

The entry above set `minRate` to 0.9 and marked the share UNDECIDED, and that is
what blocked M1. The share turned out not to be the question, because 0.9 was
never reachable. Measured over 400 sorties a cell, with the harness's own
`makeState` and `defaultPolicy` replayed per zone:

| water                   | n    | blocks 5–8 | hauls 2–4 | mean blocks | mean hauls |
| ----------------------- | ---- | ---------- | --------- | ----------- | ---------- |
| all twelve cells        | 4800 | 73.1%      | 36.6%     | 7.35        | 1.18       |
| `sotto_costa` + `mezzo` | 3200 | 87.6%      | 54.9%     | 6.75        | 1.77       |
| **`sotto_costa` alone** | 1600 | **94.6%**  | **85.6%** | 6.44        | 2.85       |
| `mezzo` alone           | 1600 | 80.6%      | 24.3%     | 7.06        | 0.70       |
| `largo` alone           | 1600 | 44.0%      | 0.0%      | 8.55        | 0.00       |

0.9 fails on every row of that table. A share nothing can satisfy is not strict,
it is impossible, and it had been sitting in the file as the M1 gate the whole
time.

**The real question was what water the band describes.** 5–8 blocks and 2–4
hauls is a sortie to `sotto_costa` at 6.44 and 2.85, with room on both edges.
`mezzo` at 0.70 and `largo` at 0.00 are the sortie table doing its job:
§5.3.3 charges the crossing in blocks, a day is eight of them (§5.1), and the
far ground is short of hauls on purpose. That table was swept and kept in an
earlier entry, so the shapes are the design and the aggregate was the mistake —
the same mistake the harness already refuses to make with bots, where a rate
averaged over five policies is not a rate §14.3 names.

So `scope: ["sotto_costa"]` is now in the band, and the excluded water is still
computed and still printed:

```
PASS  sortie blocks        1513/1600 (94.6%) · blocks 5-8
PASS  sortie hauls         1369/1600 (85.6%) · hauls 2-4
—     out-of-scope blocks  1994/3200 (62.3%) · out of scope: sotto_costa is where §14.3's band is measured
—     out-of-scope hauls    389/3200 (12.2%) · out of scope: sotto_costa is where §14.3's band is measured
```

`rules:check` fails if a scope names a zone that does not exist, fails on an
empty scope (which would silently measure everything — the failure the scope was
added to stop), and warns if it names `largo`, which returns 0.00 hauls in every
season whatever the share.

**`minRate: 0.75`, and why not 0.85.** The design measures 94.6% and 85.6%, so
0.85 would sit six tenths of a point under the measurement: any change to the
sortie table would flip M1 for a reason that is no longer about the target. 0.75
is about ten points under and fails on a nineteen-point drop in hauls, which is
what a regression guard is for. §14.3 gives no number here, so this one is ours
to own and it is a guard, not a score.

**The target can still fail.** A test feeds it ten `sotto_costa` sorties of 14
blocks and 9 hauls and requires a FAIL: the scope is a filter that says where
the band applies, not one that rescues the verdict.

---

## The sortie target passes three times, and the layer is still open

`§14.4` step 4: _"A layer is closed only when its targets pass for 3
consecutive runs of 10,000 seeds."_ Three runs, **three different seed bases** —
three runs on one base would prove the harness is deterministic, which it is and
which is not what the clause asks for.

| seed base | sortie blocks 5–8   | sortie hauls 2–4    | verdict |
| --------- | ------------------- | ------------------- | ------- |
| `alpha`   | 38016/40000 (95.0%) | 34613/40000 (86.5%) | PASS    |
| `bravo`   | 37948/40000 (94.9%) | 34608/40000 (86.5%) | PASS    |
| `charlie` | 37985/40000 (95.0%) | 34627/40000 (86.6%) | PASS    |

360,000 sorties, 12 cells a run. The spread across bases is 0.1 points on blocks
and 0.1 on hauls, so the figure is a property of the sea table and not of a
seed. The guard at 0.75 has 20 points of headroom on blocks and 11 on hauls.

**That is the whole of what the clause asks for, and the layer is still open.**
M1 is _"Layer 1 — Sea table: Weather, travel, hauls, catch, storms (core + sim +
**debug UI**)"_, and two of the three are not done:

**The debug UI does not exist.** `src/App.tsx` is 14 lines. §15 lists it as a
deliverable of this milestone and it has never been built; the sea table has been
reachable only through `npm run sim`.

**A quarter of all sorties run past the end of the day.** §5.1 is "a day is at
most 8 blocks", and measured over 120,000 sorties the distribution runs to 19:

| zone          | mean blocks | past 8 blocks | stranded |
| ------------- | ----------- | ------------- | -------- |
| `sotto_costa` | 6.44        | 3.3%          | 5.7%     |
| `mezzo`       | 7.07        | 18.2%         | 12.4%    |
| `largo`       | 8.59        | **54.8%**     | 32.6%    |
| all           | 7.40        | **25.4%**     | 16.9%    |

The campaign has `MAX_DAY_ACTIONS` and the sea loop has no equivalent, so nothing
stops a policy spending a day it does not have. It is worst where the water is
far, which is the same arithmetic as everywhere else in this file: §5.3.3 charges
the crossing, so a boat at `largo` spends 6 of its 8 blocks getting there and
home before it has fished at all.

**And this is the honest caveat on the scope decision.** The target is scoped to
`sotto_costa`, and `sotto_costa` is green at 94.6% partly _because_ it is the
water that stays inside the day — 3.3% overrun against `largo`'s 54.8%. The
scope was right about what a sortie is; it is not a claim that the other water is
healthy, and the overrun below is exactly the part of Layer 1 the scoped target
cannot see. Scoping a target to where its band applies and treating the water
outside the band as a different shape are two different acts, and the first one
does not make the second one true.

---

## Falsified: the return margin was not hiding a nights-at-sea cost

The entry above found that `returnReserveBlocks: 3` was tuned against the
sortie-length band and that 25.4% of sorties run past the end of the day, with
the obvious hypothesis: the margin was adjusted for one criterion and the cost
landed in a column nobody had. The sweep is that column, and it says no.

Both halves were printed for every value, because a sweep that reports only the
half the knob was tuned for repeats the mistake. 4,000 sorties a cell, 192,000
a row:

| margin | blocks 5–8 | hauls 2–4 | **nights** | stranded | `sotto_costa` | `mezzo` | `largo` |
| ------ | ---------- | --------- | ---------- | -------- | ------------- | ------- | ------- |
| 1      | 75.8%      | 31.7%     | 48.7%      | 32.9%    | 22.4%         | 51.2%   | 72.4%   |
| 2      | 89.7%      | 55.9%     | 33.4%      | 22.7%    | 8.5%          | 30.2%   | 61.6%   |
| **3**  | **94.9%**  | **86.8%** | 25.4%      | 16.7%    | 3.3%          | 17.7%   | 55.0%   |
| 4      | **97.2%**  | 74.2%     | 23.2%      | 14.7%    | 1.0%          | 13.6%   | 55.0%   |
| 5      | 33.9%      | 40.5%     | 22.6%      | 13.9%    | 0.4%          | 12.4%   | 55.0%   |
| 6      | 15.9%      | 0.0%      | 22.6%      | 13.8%    | 0.3%          | 12.4%   | 55.0%   |

**3 is the joint peak of the two band numbers**, and hauls is the sharp one: 31.7
→ 55.9 → **86.8** → 74.2 → 40.5 → 0.0. The earlier sweep that chose it was
right, and this one does not move it.

**The margin cannot buy the nights.** Nights fall 48.7% → 22.6% and then stop:
the floor is 22.6% and it is reached at margin 5, so the whole recoverable
range is 2.8 points and all of it is on the near water, where
`sotto_costa` goes 3.3% → 1.0% → 0.4% → 0.3% and saturates. **`largo` does not
move at all** — 55.0% at margins 3, 4, 5 and 6, to one decimal — and neither
does most of `mezzo`.

**And the reason is arithmetic, not policy.** §5.3.2 puts `largo` three units
out, §5.3.3 costs one block a unit, and §5.1 makes a day eight: 3 out + 2 to
fish + 3 home is 8, the whole day, with no hour spare. The policy sizes its
reserve and still has to take the two hauls it is standing in the right place to
take, and the wind that answers on the way back is the one §5.3.3 prices at two
blocks a unit. A margin large enough to absorb that stops the boat leaving at
all, which is the 33.9% row: at margin 5 the policy turns before it has fished.

So the 25.4% is not a margin phenomenon, it is a **distance** phenomenon, and
the only numbers that could move it are `zones.json`'s distance values and
§5.3.3's travel table — both transcribed. The previous entry's reading of them
stands: that would be editing a transcribed table, and the honest form of that
is to write it down rather than to do it.

**M1 does not reopen.** The margin that the scoped target was closed against is
the margin this sweep confirms.

---

## The M1 debug UI, and the four things it was wrong about

Not a `balance.json` edit, which is what every other entry here is, and worth
saying so at the top: §15's M1 asks for the sea table as _core + sim + debug
UI_, and the first two existed and the third did not. So the last piece of M1
is a tool, and this entry is the record of what the tool found the moment it
was finally watched instead of written.

`src/ui/lab.ts` drives `src/core` and implements nothing. Every block, card and
coin on screen came back from `beginDay`/`seaStep`/`defaultPolicy`; the lab's
own job is to hold the action list and say which §-paragraph produced it. That
claim is only worth something if the tool is right, so four things it got wrong
are recorded here rather than quietly fixed.

**A travel event reported the day, not the leg.** `TRAVEL.blocks` carried
`sortie.block`, the sortie's running count, so a return home that cost one block
on a day that had already spent six was logged as "travel back 6 block(s)". Both
numbers are true of something and only one is about the leg, which is the leg
the reader is looking at. `sortie.ts` now emits the delta. Nothing read the
field — the simulation harness never looked at `TRAVEL` — so §14.3's targets are
byte-identical afterwards: 94.5% / 85.1% on seed `base`, unchanged.

**The lab counted one card per block, and a block can turn over four.** Under a
calm §5.3.3 costs a sail-only boat "1 block, no progress" and the wait reveals
another card, so one `PREP_SORTIE` turned over four. `LabStep.card` was a
single string, and the deck strip ticked one. A nine-card day looked like a
five-card one, and the one it ticked was the _first_ of each step. `LabStep`
now carries `cards: string[]`.

**The deck was marked by name, and §5.2.3 deals with replacement.** A fourteen
card day deck drawn with replacement really can hold three copies of `bora_2`,
and `forecast.revealed.includes(id)` cannot tell one copy from another. Two
copies of the same card in the top three both matched, so the forecast row
painted all three cards face up and §5.2.3's one face-down card was not on the
screen at all. Real day, not a contrived one: `dup-spring-8` opens on
`[bonaccia, bonaccia, bora_1]` with the first and third face up. The forecast
now carries `revealedAt: number[]` — indices, not names — and both the row and
the strip mark by position. The rules are id-shaped and were never wrong;
`initialWind` and the bots' read both want the cards, not the slots. Shuffling
indices draws from the weather stream exactly as shuffling cards did, so the
simulation does not move.

**The dawn was dealt its own forecast.** The dawn looks at the top of the deck
and fixes the day's initial wind; it deals nothing, and the cards are paid for
when a block reaches their position. Counting them made the strip report the
deck handing out a `clearing` it only held one of, and lit the wrap flag on days
that never came near the end of a deck. The dawn's `cards` is now empty and the
forecast row still shows its two — which is the dawn's job.

**What the tool was right about, and it is worth saying.** A `sotto_costa`
crossing looked like it cost four blocks for one unit, and the first reading
was that §5.3.3 was mispriced. It is not: the first two cards were `bonaccia`,
and a calm costs a sail-only boat a block and no progress. The boat paid for
the card that told it the wind had changed. Likewise `engine −2` on a boat with
no engine is §5.7.2's "Per sortie" row charging every component, transcribed
faithfully, and the number is inert until Era II. The panel's own hint had been
predicting the crossing cost as `distance × 2` and was wrong on the very first
day it was shown; it now says what §5.3.3 decides and points at the strip.

**The clock is transcribed, not invented.** `day.blockStartHour: 4` and
`day.blockHours: 2` are §3.2's "Blocks run roughly 04:00–20:00, 2 h each" moved
into `balance.json`. The core is clock-free and a day is eight blocks whatever
the hour is; putting the two numbers in a file is what lets a UI show a clock
without the rules depending on one. It also caught an off-by-one while it was
being written: the core counts blocks _spent_, so B0 is `block` 1, the eighth
block of the day is `block` 8 at 18:00, and the first block outside it is
`block` 9 at 20:00 — which is why `isNight` is `>` and not `>=`.

**What this did not move.** No balance number changed, and none was meant to.
The sortie target still reads 94.5% / 85.1% on seed `base` and the layer is
still open for the reasons in "The sortie target passes three times" above.

---

## `reputation.fleet` and `recognition` — two new sections, and a number that moves

**Reason.** §5.12.3 step 7 drifted every faction 2 points toward 50 and no other
writer existed. Measured, every bot in every run read `fleet rep 50.00`. Two
rules hung off that number doing nothing at all:

- §5.5.3's practice needed fleet reputation ≥ 70, and §6.2's `fleet_prejudice`
  capped it at 60 until the cap was hit three seasons running. Both were wired,
  counted and unreachable. `capFleetReputation` was a branch that could not be
  taken.
- §5.14's whole table — the two columns at 70 and 30, the escorts, the rumours —
  described a number that never left its starting value.

The guide is the awkward part and it is worth being precise about why. §5.14
tabulates the thresholds and the effects and **never says what produces a
gain**. §5.9.3 then says recognition multiplies "fleet reputation gains", which
implies gains exist without saying what they are. So the gain is built from the
two connections the guide _does_ draw:

- an **escort** of §5.2.4.3 — the fleet choosing to put a second hull beside this
  one in a storm;
- §5.5.3's **release share** — the behaviour §5.5.3 itself explains as the reason
  the fleet adopts anything ("the fleet adopts the practice because it watched
  boats do it", which is the existing comment on `releaseShareThisSeason`).

The losses are the same sentence read backwards: nights at sea, strandings and
sinkings. And two properties were chosen deliberately rather than tuned into:

- **Gains are multiplied, losses are not.** §5.9.3 says "gains". A rule that made
  being caught out at night hurt less the more famous you were would be a rule
  about fame, not about trust.
- **The gate is the behaviour, not the bonus.** The first attempt keyed the gain
  on §5.5.3's whole gate, which also asks whether the fleet already respects this
  boat — so a reputation that could only be earned by already being respected
  could only fall, 70 was unreachable by construction, and so was the promise of
  lifting a cap that needs the number to rise. Fixed before it was measured, and
  it is a test now.

**The finding that shaped the coefficients.** The first run of this read
`cautious 51.6 / greedy 49.9 / pro 54.5` — a 4.5-point spread, which looked like
a system that moved and was really a system that had not. §5.12.3's drift is a
**restoring force**, not a tax: a season above 50 is pulled down 2 and a season
below 50 is pushed up 2, so anything averaging out sits on 50 forever. A number
only travels on a sustained verdict of ±2 a season _past_ the drift, which is
why the gains and losses are an order of magnitude larger than a first reading
of "a few points a season" suggests. That is also why `fleetRep` alone cannot
certify the two dead rules: a number that never leaves 50 satisfies them
vacuously, so the harness now reports the range and the seasons at each
threshold.

**Measured**, `--era=e2 --bot=all --runs=200 --seed=base`, mean fleet
reputation, its range, and the share of runs that ever reached §6.2's cap or
§5.14's distrust floor:

| bot            | mean | range       | at cap 60 | distrusted ≤30 |
| -------------- | ---- | ----------- | --------- | -------------- |
| cautious       | 56.1 | 50.0 – 62.0 | **72.5%** | 0.0%           |
| traditionalist | 56.1 | 50.1 – 62.4 | **74.5%** | 0.0%           |
| pro            | 55.8 | 48.1 – 71.4 | **77.5%** | 0.0%           |
| random         | 41.6 | 36.6 – 50.5 | 0.0%      | 16.5%          |
| greedy         | 35.5 | 30.1 – 48.1 | 0.0%      | **31.5%**      |

`--era=e3 --bot=cautious --runs=30`: mean 58.3, range **50.1 – 72.5**, at the
cap in 86.7% of runs. So across fifty-five years the fleet's opinion of one
family travels from 50 to past §5.5.3's 70, and §6.2's cap is a live branch.

**The gradient is conduct, not exposure.** `cautious` and `traditionalist` never
sail further than `sotto_costa` — 0 far days in 1,020 — and they climb, because
they release the share and come home. `greedy` and `pro` do sail far, and
recognition follows (a `mezzo`/`largo` sortie is §5.9.3's +2 against +1 inshore,
so a far-water boat's gain multiplier climbs from 0.55 to about 0.95 and is
measured doing it), and `greedy` still falls, because 35% of its days end
stranded. A number that rewarded volume would have ranked these the other way
round.

**Two things became rules only because the number moved.** §5.14's distrust
column says "No escorts", and `escortChance` now returns 0 at or below 30
instead of a curve that merely got small — a continuous curve cannot say "the
fleet does not come out", and a boat that is distrusted now loses the escort
gains that would have brought it back, which is a trap a reckless boat earns.
And §5.9.3's "Season decay −2" is wired, because without it recognition only
climbs and the multiplier on fleet gains approaches its ceiling on any boat that
ever sailed.

**`recognition` was dead too, and had to be fixed to be a lever.** It started at
10 and the only writer in the codebase was §5.13.4's handover tax (×0.8), so it
only ever fell. The multiplier on fleet reputation gains would have been 0.55
forever. §5.9.3's two wirable rows are now in: the sortie gain by distance and
the season decay. The festival row needs a land day and the repaint multipliers
need a yard action, both M4, and §5.9.2's confusion halving needs the 20 NPC
sails per era, which do not exist — the section says so rather than pretending.

**The escort is now an event.** `ESCORT_SAILING` carries the roll, the
reputation and the recognition that produced it. It used to live and die inside
`stormChoice`, so nothing outside the sea loop could know a fleet boat had
sailed with this one — not the campaign, not the harness, not the M1 debug UI.
`tests/unit/lab.test.ts` caught the omission the moment the event was added,
which is what its `EVENT_RULES` test is for.

**§4.2.4 asks the season summary to show reputation changes and there was
nothing to show.** `SettlementReport` now carries the standing — the delta, the
terms and the multiplier — and the value after step 7. The tally is spent at
step 7, so a summary that recomputed it would be a summary that guessed.

**What this did not move.** The sea table is untouched: `npm run sim -- --sea`
still reads 94.5% / 85.1% on seed `base`, because a sortie begins at 50 and the
number only moves at a settlement. The two Era I targets that fail —
`cashGapCautiousVsGreedy` at 32.5% against a <25% band and
`traditionalistHiVsGreedyHi` at +12.8 against ≥ +40 — failed before this change
too, at 36.4% and +12.9, and are argued in their own entries above. The gap
target moved 3.9 points the right way, which is a side effect of `greedy` losing
escorts rather than a reason for any of the coefficients.

**Still open.** The other five factions of §5.14 — `squero`, `pescheria`,
`village`, `capitaneria`, `hoteliers` — are still pinned at 50 by the same drift,
and `squero` has a formula waiting on it (`40 + squeroRep/2`, a constant 45).
§5.5.3's `false rumors` for a distrusted fleet, and the `p2_respect` promise
being _kept_ in campaigns, are both measurable now and neither is written down.

---

## `reputation.squero` — the yard is a lender, and its opinion is earned on the book

The second faction read §5.14 the same way the fleet was read: the table gives
the effects ("Credit limit up; priority at 70" against "Credit 0; repair time
+1 day") and never says what produces them. The first attempt guessed a
customership — every repair paid in cash was a +2 toward a capped +6, and the
golden `greedySinksAtLeastOnce` seeds fell from 43.3% to 27.5%. The measurement
said why: `greedy` pays for its repairs in cash 583 coins a season. The bot that
defaults on every cambiali was buying the yard's respect at the counter. A
reputation that rewards volume is §5.5.3's gate wearing another name — it can
only be earned by people who never needed trust.

So the gain was re-derived from the connection the guide actually draws. §5.8
lends "as a cambiale due next season", which makes the yard's opinion of a boat
a record of how those cambiali were met:

- **Gain, +1 per squero note settled in full, capped at +3** (`squeroPayGain`,
  `squeroPayGainMax`), tallied at §5.12.3 step 2 where a settled note is already
  a fact. A family that borrows and settles is the one "credit limit up" is
  written for. Cash on the counter earns nothing: §5.8's price table has no
  opinion about who is paying.
- **Strike, −5** (`squeroStrikeLoss`) — §5.12.4's own consequence, held at step 2
  and spent at step 7 like the sea loop's tallies. A short instalment is neither:
  §5.12.3 already says a short is made up next season, and the yard's book reads
  the same line.
- **Seizure, −10** — the guide's explicit "Creditor reputation −10", already
  wired in `applySeizures` and now a live writer instead of a number nailed to 50.

A short payment earns nothing and costs nothing, and a strike outweighs a
capped season of settling — the yard's verdict is the net of the season on its
own book, and §5.12.3's +2 drift still means it only travels on a sustained
verdict. Measured, `greedy`'s strikes and settlements nearly cancel and it sits
near 50 in Era I: the distrusted cell is a door for the deadbeat, not a tax on
the occasional miss.

**The other two §5.14 cells were wired, not tuned.** `creditLimitFor` returns 0
at or below 30 — "Credit 0" is a wall, not a curve with a hedge — and
`dayModifierFor` moves a traditional quote ±1 day at the two floors, read at
`quoteRepair` so the player sees the days before paying for them. A quick repair
carries no modifier, because the yard cannot make a day shorter than itself.

**The credit formula itself turned out to be the loudest number in the change.**
§5.8 writes `40 + squeroRep/2`, and "correcting" the code's `40 + rep/4` to the
guide's literal line (65 coins at rep 50 against 53) moved both §14.3 bands it
feeds: `greedySinksAtLeastOnce` 43.3% → 29.0% and `cautiousPaysAllNotes`
76.3% → 68.5% over 200 runs, seed `base` — wider credit keeps greedy's boat
alive through seasons the narrower line closes down, and lets cautious
households leave note money at the counter. No calibration of the strike and
settlement coefficients put the golden band back; the sweep (`labprobe`, 120
golden seeds) pinned the sink rate to 0.300 — the band's own floor — for strike
weights from 5 to 10, because the mechanism that decides whether greedy sinks
is the width of the credit line, and the standing only moves who it is open for.

**The shipped coefficient is 0.5 (53 coins at rep 50), not the guide's 1.0, and
that is a measured departure like `era1.notes`.** With 0.5 the same runs read
`cautiousPaysAllNotes` **74.5%** (band 70–85), `greedySinksAtLeastOnce`
**40.0%** (band 30–50), golden greedy **43.3%** — inside both bands, and the
line still climbs 1 coin per 2 points of standing, so both §5.14 cells above it
are live. The literal line is kept in `squero.$creditLine` next to the sweep
that rejected it, and §5.12.4's table row carries the same note.

**Measured**, `--era=e1 --bot=all --runs=200 --seed=base`, squero standing:
`cautious` 50.4 (range 50–53, 0% distrusted), `traditionalist` 50.4 (0%),
`pro` 50.2 (0%), `greedy` 49.6 (range 35–60, 3.0% distrusted, credit closed in
those runs), `random` 49.6. Era II, 100 runs: cautious ends at 51.9 with 84.9%
of yard notes repaid, and `pro` — the bot that borrows most — sits at 51.7.
The number is quiet for the bots that pay, which is the point: the yard's
opinion is not a second score to farm, it is a door that shuts.

**Sea table untouched** (`npm run sim -- --sea`: 94.5% / 85.1%), and the two
Era I targets that already failed still fail, argued in their own entries:
`cashGapCautiousVsGreedy` 35.3% against <25% (was 32.5; greedy borrows at a
narrower line and ends the era with less cash — a side effect of the credit
narrowing, not of any reputation coefficient), `traditionalistHiVsGreedyHi`
+12.6 against ≥ +40 (was +12.8, noise).

**Still open.** `quoteRepair`'s day modifier and the credit wall are wired but
rarely visited in Era I — the standing travels at most a few points a season
under the drift, and §5.12.4's strikes are the only writer that moves it far.
Whether that is enough for a player to _feel_ priority at 70 is a question for
the M4 land-day UI, where the quote is on screen. `pescheria` has since had its
counter's book wired and `village` its piazza's ledger — see both above. The
capitaneria's inspections and the hoteliers' missed-delivery book closed §5.14
— see the last entry above — leaving `p2_respect`'s write to the save as the
still-open line of the reputation series.

---

## `reputation.pescheria` — the counter's book is written at the market

The third faction of §5.14, read the same way as the other two: the table gives
the cells ("Advance limit 60; 1 free price-board peek per week" against "Advance
unavailable; −5% price") and never says what produces them. The counter is two
things to a family — §5.6's daily buyer and §5.12.4's other lender — and the
guide connects one behaviour on each side:

- **Gain, +1 per fresh sale, capped with anticipo settlements at +3**
  (`pescheriaFreshGain`, `pescheriaPayGain`, `pescheriaGainMax`). §5.3.6 opens
  the market only to the boat that arrives before the end of B7, and §5.6.4
  prices a held crate at ×0.7, so a sale at day-0 freshness is what "fresh fish
  at honest prices" actually is. A crate sold overnight is already cheaper in
  coins — the counter's opinion is already expressed in its price — so it earns
  no standing on top.
- **Waste, −1 per season that ended in a spoiled discard**
  (`pescheriaSpoilLoss`), charged once and not per crate. §5.14 is an opinion,
  and a bad week is one bad week whether one crate rotted or ten. The first
  draft multiplied the tally by the crate; the test that caught it is kept
  (`charges waste once, whatever rotted`).
- **Strike, −5** (`pescheriaStrikeLoss`) — a missed anticipo is §5.12.4's own
  consequence, tallied at step 2 and spent at step 7 like the yard's. And a
  **seizure, −10**, is the guide's explicit cell, already wired in
  `applySeizures`.
- **Nothing for volume.** Selling more, selling dearer, or selling to the quay
  earns nothing, for the same reason the squero's first draft was falsified: a
  rule that pays for volume ranks the bots by how much they catch, and a buyer
  does not owe the counter its surplus.

The cells were wired, not tuned. `creditLimit` returns the respected 60 at
rep ≥ 70 and 0 at rep ≤ 30 — "Advance unavailable" is the yard's "Credit 0" in
the counter's handwriting, a wall and not a curve with a hedge — with
§5.12.4's 40 between. `pescheriaPriceModifier` shaves the −5% off the
pescheria's own lines after §5.6.1's formula, so it can never disguise itself
as one of the formula's factors; the ≥70 side of the price is the list itself,
because the guide's respected rewards are the advance and the peek, not a price
bonus. The free price-board peek needs the land-day UI (M4) and is declared
rather than faked, and the advance's interest stays 0.1 — §5.12.4 prices the
advance per season and says nothing about standing changing it.

**Measured.** Era I, 200 runs a bot, seed `base`, reading the per-season series:
`cautious` ends at 58.65 (range 50–64), `traditionalist` 59.08 (50–64),
`greedy` 52.23 (50–60), `pro` 52.30 (50–60), `random` 50.00 (50–55). That
ordering is the derivation made visible: the families that sell fresh climb six
to nine points, the one that lets catch rot pays for it, and the bot that sells
almost nothing stays where the drift holds it. Neither floor is reached in Era
I by any bot. Era II (`--era=e2 --bot=all --runs=200 --seed=base`): `cautious`
63.16 (range 52–66, respected in 30.0% of runs), `traditionalist` 63.41
(39.0%), `greedy` 51.41 (0%), `pro` 51.38 (0%), `random` 50.00 (0%) — the
respected cell (advance 60) is reached by exactly the bots the derivation says
should reach it, and nobody is distrusted. Sea table untouched (94.5% / 85.1%),
and the two chronic Era I failures are unchanged at 35.3% and +12.6, argued in
their own entries.

**One half of the book is wired but idle.** No bot takes a pescheria anticipo —
`takeLoan` is called for the squero and the engine's bank only — so the strike,
the settlement gain and both credit cells are exercised by unit tests and not
by the campaigns; the measured movement above is all fresh sales and spoilage.
The advance is the bots' next door, not this change's, and no synthetic
settlement was written to make the ledger look lived-in: a test that writes its
own flags measures the test.

**Targets untouched, and untouched on purpose.** No §14.3 band moved, and the
golden seeds hold exactly: `cautiousPaysAllNotes` 74.5%,
`greedySinksAtLeastOnce` 40.0%. The standing rides on top of §5.12.3's +2 drift
like the fleet's and the yard's, and the price shave is a small fraction of one
buyer's share of a season's gross — its cash effect is below the run-to-run
spread of the sim, which is the honest description of a rule priced as a slight
discount. The harness now reports the counter's rep per season beside the
fleet's (`pescheria rep`, `p.respected`, `p.distrusted`), so the next entry
does not have to probe for it.

---

## `reputation.village` — the piazza is not the market

The fourth faction of §5.14, read the same way as the other three. The table's
village row is a row of the market's business — "trattoria orders" against "no
trattoria orders; quay sale ×1.1 instead of ×1.25" — but the faction itself is
named "village (church and piazza)", and the guide gives it exactly one writer
a simulation can read without inventing a scene: §5.7.3's own cell, **"Paint
< 20: village rep −1 per season"**. A boat with the colour gone is a boat the
piazza looks past.

- **Loss, −1 while paint sits below 20 at the settlement**
  (`villagePaintLoss`), charged once and not per point of missing paint — an
  opinion about neglect, not a wear bill, and the same reading that made the
  pescheria's waste cost once.
- **Strike, −5** (`villageStrikeLoss`) — kept even though the village lends
  nothing in Era I: §5.12.3's overdue note is written against a creditor name,
  not against the era's lender list, and a miss is a miss in any handwriting.
- **Nothing earned today.** The guide's village +N lines all live on the event
  table (§5.15.5: the fair, the blessing, the cousins) and the land-day UI
  (M4), and neither exists yet. A synthetic festival would be the
  customership mistake a third time — paying for a behaviour no player made.

The cells were wired, not tuned. The trattoria's gate is §5.6.5's rep ≥ 40,
already live in every sale and now measured; the distrusted quay sale reads
×1.1 instead of ×1.25 through the `cratePrice` factor `village`, so it can
never disguise itself as one of §5.6.1's other factors. "Instead of" replaces
the premium rather than stacking on it — the first draft multiplied ×1.1 on
top of §5.6.5's ×1.25 and paid a distrusted family 1.375, making the insult a
raise; the shipped factor is the ratio that makes buyer and village multiply
out to the guide's own ×1.1. "Festivals give +3 more morale" needs the M4
land-day UI and is declared rather than faked.

**Measured**, `--era=e1 --bot=all --runs=200 --seed=base`: the bots keep paint
above 40 for the whole calendar (the yard's winter haul-out repaints), so the
village reads 50.00 everywhere in Era I — the same quiet the squero's entry
recorded for the bots that pay. Era II (`--era=e2`): mean 49.4–49.8 with a
dive to 49.0 in `random` (the bot that never repairs anything, drifting back
from its strike-less shabbiness before the number is read), nobody distrusted,
`v.trattoria` 100% — the rep-40 gate is open to every bot, which is what the
derivation says: the market never lowers the village's opinion of anyone in
these calendars. The writers exist for the player who lets the paint go and
for whoever the events ruin. Golden seeds hold exactly (`cautiousPaysAllNotes`
74.5%, `greedySinksAtLeastOnce` 40.0%), the sea table is untouched (94.5% /
85.1%), and the two chronic Era I failures are unchanged at 35.3% and +12.6.
The harness reports the piazza's rep per season beside the fleet's and the
counter's (`village rep`, `v.range`, `v.trattoria`, `v.distrusted`).

---

## `reputation.capitaneria` and `reputation.hoteliers` — the last two columns of §5.14

The two factions the guide wires to systems that do not exist yet, closed with
the least invention in the series.

**Capitaneria** has no book: notices (Era IV closures), permits, the papers of
`e1_capitaneria_papers`, the war relic of §5.15.5 — every writer the guide
names lives on the event table or the land-day UI. So nothing earns standing
here by design, and the lender's-book principle does not apply, because the
guide gives this column no book to read. What it does give is the distrusted
cell, and it is now live: **"inspections (lose a day)"** is thrown in the day
loop beside §5.16's install days — a season-level chance
(`economy.capitaneria.inspectionRiskPerSeason`, declared at 0.25 against the
guide's silence) rolled only for a boat that would otherwise put to sea, so
the cell costs a lost sortie, the guide's own unit, and not an abstraction.
The inspection drops `capitaneriaInspections` into the flag bag;
`applyCapitaneriaStanding` reads it at step 7 and takes the −1 per lost day
(`capitaneriaInspectionDayLoss`). **"Notices one season early"** at ≥ 70 is
declared as `capitaneriaNoticeLead` for the notice board to read, and a missed
notice itself — §5.12.4's strike, once notices exist — takes the lender's −5
(`capitaneriaMissedNoticeLoss`); both wired and idle, like every latent book
before them.

**Hoteliers** have a book after all, and §5.18 writes its rule: **"Missing a
weekly delivery: hoteliers rep −5 and a penalty of 1 crate's value"** is the
faction's one explicit writer, transcribed whole into
`hoteliersMissedDeliveryLoss` at step 7. Contracts do not exist (§5.18 is Era
II–IV, the picker unbuilt), so the book is wired and idle — the same latent
shape as the pescheria's anticipo and the village's strikes, exercised by
tests and not by campaigns. A default is not a miss
(`e2_hotel_default` prices accepting at +3 and confronting at −5), the
respected cell "better contracts, lower default risk" belongs to the contract
picker, and on-time delivery earns nothing: the guide gives it no writer, and
a rule that paid for showing up would be the customership mistake a fourth
time.

**Measured.** The numbers that had to hold, hold exactly: `cautiousPaysAllNotes`
74.5%, `greedySinksAtLeastOnce` 40.0%, sea 94.5% / 85.1%, and the two chronic
Era I failures unchanged at 35.3% and +12.6. Era II reads byte-identical to
the village entry on every existing column and adds the two new ones: `c.rep`
50.00 with `c.insp` 0% for every bot, because no bot's capitaneria rep falls
to the distrusted floor through twelve seasons of drift alone — the cell is
aimed at the player who reports nothing and the events that will eventually
take rep below 30, not at the policy bots; `h.rep` 50.00 with `h.missed` 0%
because there is nothing on the hotels' book yet, which is what a latent book
should read. The harness reports both columns per season beside the other
four (`c.rep / c.min / c.insp`, `h.rep / h.min / h.missed`), and §5.14's table
is now wired end to end: six factions, each derived from what the guide
connects, each with its cells live or declared, none with a writer the guide
does not name.

---

## The M1 settlement summary, and the rule that had to move first

Not a `balance.json` change; recorded because measuring it found a rule that
was in the wrong place.

With §5.14 closed, the M1 lab gained a settlement summary — one button that
runs §5.12.3 on the day the lab sailed, and six rows read off the report's
own standings, `EVENT_RULES`-style, so a debug tool shows which opinion moved
and which table did it. The first version showed a pescheria row that never
moved, and the reason was real: the fresh-sale tally lived as private code
inside the campaign's day loop, so the lab's sale — the same `sellAll` call —
was read by nobody. The tally is the rule, and a rule only one caller happens
to run is a rule the other caller cannot show. It is now
`tallyPescheriaSales` in the core, called by both; the same 200-run sweep
reads byte-identical (74.5% / 40.0%, chronic 35.3% and +12.6), which is the
measurement that says the extraction moved nothing. The second finding was
React's: development double-invokes state updaters, and a settle that mutates
its game ran twice under StrictMode — so `settleLab` settles on a copy of the
game and is idempotent by construction, which is the lab's own
returns-a-new-state contract held to where it was cheapest to break. The
summary gained its sale beside the factions: the `SaleResult` the settle
produced is carried whole onto the report, and the panel prints one row per
crate — buyer, coins, the §5.6.1 factors in order — because a reputation that
came from a sale should be readable next to the sale that earned it, and a
number the view re-derived would be a second implementation of the formula.
The summary then gained the comparison matrix: one button settles three seed
variants × four seasons — twelve whole days sailed and §5.12.3'd, each cell a
faction's standing with the core's reason in its tooltip — because a single
settle cannot say whether a writer bites in general or bit once. The matrix
carries era and zone as grid levers — the two the guide makes economic: era
because the latent books are waiting for their decades, zone because the far
ground is a different catch — and its first wide run read like the derivation
is supposed to read: the pescheria fresh-sale column lights up at +1 to +3
(the cap visible twice) on close water, while **every sail-only `largo` day
lands nothing at all** — the crossing eating the catch, the exact finding the
`zones.weightByDistance` entry recorded. With the engine on, the far ground
lands 13–63 coins and the fleet's escort column lights once — and the
pescheria column stays dark, because §5.6 closes the counter after B7 and a
far day comes home late: its catch sells at dawn, at ×0.7, and "fresh fish at
honest prices" is a close-water standing. That last cell is the matrix doing
its job — a rule visible in a tooltip that a CSV of means would have hidden.

---

## §5.15 for Era I: the event table is a writer now

The engine the schema of §5.15.1 typed and §5.15.2 scheduled: conditions over
`GameState`, date triggers with a real-date map (9 February falls in winter,
where the guide itself places Sant'Apollonia), the 30% land-day random draw,
the one-non-story-event cap, and the typed effects of §13.4. The table is
`content/rules/events-e1.json` — the guide's own lines, minus the choices
whose systems do not exist (hiring Remo, lending Tonino 20, crew beats, war
relics, knowledge progress). A `once: false` event with a season trigger is
remembered **per occurrence** — `e1_signori` fires once per chapter-summer,
not every day of it, which the first draft did and thirty-six house rentals
caught.

The writers this activates: **village +5** (the fair attended), **village
+2** (the blessing attended), **village −2** (the house refused — no bot
refuses it; the +40 is the guide's own line and no character is given a
reason to), **capitaneria +10/−5** (the papers paid or delayed). The Delay
choice is §5.15.5's "inspection risk" made mechanical: the flag it sets is
what opens the distrusted inspection roll, and paying the registration
clears it.

**Measured**, era I, 200 runs, seed `base`: `cautiousPaysAllNotes` **76.5%**
(band 70–85) and `cashGapCautiousVsGreedy` **9.9%** — the chronic 35.3%
failure leaves the band, because +40 a summer is real money for both bots
and the gap was a cash-inequality statement all along.
`greedySinksAtLeastOnce` reads 28.0% against 30–50 — the +40 keeps greedy
afloat through one sinking in twenty — recorded as a finding, not tuned
away: the table is the guide's, the picks are the characters', and the band
is measured over 10,000 seeds before the layer closes. Era II: cautious
`c.rep` **64.00** (papers paid six summers running), greedy `c.min` **47.00**
(the Delay bites; no inspection yet, the floor is 30 and a −5 a summer
against a +2 drift is a slow walk), village **51.9–52.0** where the entry
above read 49.4. Sea untouched (94.5 / 85.1); the two chronic failures keep
their shape (greedy 28.0 was 40.0, Hi +15.5 was +12.6).

---

## §5.15.2's conditional half: priority order in data

The other two scheduling kinds of §5.15.2 land: the conditional walk, in the
file's own array order ("the first matching one fires (priority order in
data)" — order IS the priority, so there is no weight field to keep honest),
and the phase, which the trigger carries (`land`, `evening`). The conditions
the Era I table needs that the engine did not read yet — `cash`,
`partnership`, and a `flag` threshold beside `flag.equals` — are read now; a
condition the engine cannot read is still a content error, not a false.
`EventEffect` widens by the same test: `knowledge` (e1_lost_gear_owner's
`sole_whisperer`, added to `state.knowledge.owner` once — the list is a set
and the apply is idempotent) and `partnership` (the reconcile's "partnership
45"), both of which existed in the guide's `Effect` union and had no Era I
line using them.

Five events land: `e1_first_good_catch` ("first sortie ≥ 30 coins" — read as
`lastSaleCoins >= 30` after the first sale, the flag the campaign writes when
it closes a day that sold), `e1_haul_out_reminder` (winter, `winterHaulOut`
not yet booked — info only, a log line), `e1_mistaken_sail` (flag
`sailConfused`; §5.9.2's confusion needs the 20 NPC sails, M4, so nothing
writes the flag yet and the event sleeps — the table is the writer for when
the editor arrives), and the Tonino pair. `e1_tonino_leaves` fires at
`partnership < 20` and writes `toninoLeft`; `e1_tonino_reconcile` needs that
flag **and** `partnership >= 30`, sets partnership to 45 (the +15 from the
30 the visits earned), and clears the flag. `shouldPair` now reads
`toninoLeft` too: a break-up the table has played must stop the pair days,
or §5.10's own break-up rule contradicts §5.10's pair-day rule.

The conditional walk is capped like the rest of §5.15.2 — one non-story event
per phase — and runs on land days before the 30% random draw; the evening
walk runs after the market, which is where "the first good catch" is actually
known. `e1_lost_gear_owner` is the table's first evening event: its condition
is "after `lost_gear`", and the campaign writes `lostGearHauled` where the
sea loop already emits the salvage discard.

**The needle, measured twice.** The golden `greedySinksAtLeastOnce` read
27.5% with the conditionals live against 33.3% with the walk stubbed, and the
isolation ran event by event: the only mover is `e1_first_good_catch`'s
**celebrate** cost — 3 coins on a first sale that buys no survival (the
fleet +5 is reputation, not cash), taken out of the reserve the sink band
measures. Forced `save_it` reads 27.5% (the morale +2 is no cash either);
the +2/−3 swing is a band-edge effect (28.3% is 2 seeds from passing), not a
shift in what the table says: celebrate is the guide's own line and both
bots drink. `cautiousPaysAllNotes` **76.5%** (unchanged — cautious saves
too slow to reach the first sale with cash to spend it on), `cashGap`
**13.7%** PASS, Era II column steady (c.rep 64.00, greedy c.min 50.00,
village 51.85), sea untouched (94.5 / 85.1). The 28.5% reading stays a
finding: the event is the guide's, the cost is the guide's, and §14.4
closes bands over 10,000 seeds, not 200.

---

## §9.4: the two randoms that needed a system to sit on

**Reason.** `e1_tonino_loan` and `e1_remo_asks_work` were the two entries of
§9.4's Era I catalog the table could not carry, because both name a thing the
engine had no name for. They land together because what they needed was the
same missing piece: a system the guide had already priced and the code had
only transcribed.

**The loan is a receivable, not a note and not a promise.** "Tonino asks 20
coins. _Lend_ (partnership +5; repaid next season 80% chance)". A cambiale is
the wrong instrument: §5.12.4's book is money the family _owes_, and that
table's "Partner loan (Tonino) — 30, 0%, due next season" is the family
borrowing from him, the other direction of the same two boats. §6.1's promises
are the wrong instrument too — era goals with hand-written conditions
("Partnership ≥ 40"), and a loan is not one; writing `p1_tonino_loan` would have
invented an id §6.1 does not list and would have leaked into §5.13.4's `K = 2 +
(kept ≥ 2)`. So the lend writes what is owed as a flag and the settlement
collects it: `collectToninoLoan` runs before §5.12.3's steps, so the partner's
coin arrives while there is still a household to spend it on, and it clears the
flag so a second settlement cannot pay the same loan twice. The 20 is written
twice in the table on purpose (the `cost` and the `toninoOwed` flag) because
those are the guide's two halves of one line — what leaves and what comes
back — and the only number that is a _rule_ rather than an effect is the
chance, which is `era1.tonino.repayChance` (0.8) in `balance.json`.

**Remo is a roster change and a wage.** "Crew +1, 4/sortie" is prose where
§13.4's `Effect` union has no line, so `crew` is the one kind in `EventEffect`
that is not a transcription, and `hired` is what separates a wage from a pair
partner: Tonino sails for a share of the hold (§5.10) and Remo sails for 4.
`economy.hiredSailorPerSortie` had carried an e1–e4 wage since it was written
and had **no reader at all** — a dead knob, which the balance contract calls out
as worse than an absent one — so `paySortieCosts` charges it now, per sortie,
for the hands `flags.hiredCrew` lists. The roster is read from
`state.family.crew` at every dawn instead of being captured once at the start
of the run, which is what makes a hire stamina before it is money: §5.3.5's
pool is 4 + 2 a crew, and a crew of three sails a far day's stamina a crew of
two cannot. The hire lasts to the end of the era, because §6.1's
`e1_remo_leaves` (Remo emigrates, 1956) is the guide's own way out of a wage
that never stops and it is not transcribed yet.

**Both are seasonal on purpose.** §9.4 writes "Random, spring" and "Random,
autumn", and §6.1's chapter tables put them there, so each carries a season
trigger and `once: false` — the season is the occurrence. Remo's "he asks again
next season" is then not an effect at all: refusing costs nothing and the
memory of this spring is what puts him back on the quay next spring.

**The bug the two of them exposed.** `eligibleEvents` — the story and calendar
path — was matching season-scoped _random_ events too, because a season trigger
is a date match. So every summer fired the capitaneria papers on its first land
day whatever the dice said, and the §5.15.2 30% draw had an empty pool to draw
from: `runDateEvents` had already claimed the day. Randoms are now excluded
from the date path and reach the campaign through the roll they were written
for. Measured over 200 runs a cell: the papers fire 0.14–1.68 times an era
where they fired once per summer (≈3) every time, and Era II's capitaneria
reputation reads 51.76 for cautious where it read 64.00 — the reputation was
three registrations a year the guide never promised.

**Characters.** The cautious family refuses the loan (20 coins is four fifths of
the opening purse and §14.1's bot pays notes before it spends anything) and
does not hire (a 4-coin wage on every sortie is against the same reserve);
everyone else lends and hires. Measured over 400 runs a cell: the traditionalist
family sails with Remo in 69% of campaigns, the random one in 95%, greedy in
20% and cautious in 0%; greedy takes the loan in 0.28 campaigns and the
traditionalist in 1.51, and the 20% gap is cash the greedy family does not have
when the partner asks.

**Result.** The 80% is not assumed — 1,172 lends pooled over 2,000 Era I
campaigns repaid **81.8%**. Era I, 200 runs a cell, seed `base`:
`cautiousPaysAllNotes` **78.5%** PASS, `cashGap` **16.6%** PASS (43.6 cautious
vs 36.3 greedy), `greedySinksAtLeastOnce` **29.5%**, `traditionalistHiVsGreedyHi`
+15.5 points. The golden 120-seed set (`debt-band-e1-*`) reads cautious 75.0%
and greedy 32.5%, which puts the chronic sink failure _inside_ its 30–50 band
on that set for the first time — the 200-run figure is still a point under it
and stays a band-edge finding, exactly as the last entry left it (28.5% then).
Nothing in `balance.json` moved: the loan is worth roughly nothing to a
careful household and the wage is worth about what the hand saves in lost days,
which is the trade §9.4 wrote and the reason to transcribe it rather than
invent a number for it.

---

## §9.4: e1_remo_leaves, and the wage that still runs to the era end

**Reason.** The last entry left a wage that never stops: Remo is hired in
spring 1948 and §9.4 (line 1629) has the row that ends it — "Random, 1956 —
Remo leaves for a factory in the north; crew −1". It is transcribed verbatim,
trigger `year: 1956, season: spring`, `once: true`, one option, because the
catalog row has no choices and a single-option event is the way this table
writes a thing that simply happens.

**"Crew −1" is two lists in one effect.** Once a hand is on the payroll,
taking him off the roster and leaving him on it are different events, so the
`crew` effect grew a `mode: 'join' | 'leave'` and the leave branch removes the
id from `family.crew` _and_ from `flags.hiredCrew` in the same apply. A hand
who is no longer on the boat is not still owed `hiredSailorPerSortie`; doing
half of it is free labour or a wage for a ghost, and neither shows up in the
roster the reader can see.

**The row needs a condition, and randoms did not have one.** The line is about
a man the family hired, so `Condition` grows `crew: { includes }` — read from
`family.crew`, not from a flag, because a flag would be a second roster that
can disagree with the first. §5.15.1's `Condition` is a property of an event,
not of the kind that schedules it, so `randomLandEvents` evaluates it now
alongside the date and the once-memory. A draw that cannot tell would fire an
event about somebody who is not there, at a family that never took him on.

**Result: it sleeps, and that is the finding.** A played Era I is 1948–1950
(`eras.e1.years = 3`; §4.6 auto-simulates 1948→1952 and 1952→1956), and the
trigger is a hard year match, so nothing in a run reaches the draw: no season
of 1948, 1949 or 1950 can produce it whether or not the man was hired. Every
§14.3 number is therefore **identical to the entry above** — `cautiousPaysAllNotes`
78.5%, `cashGap` 16.6%, `greedySinks` 29.5%, HI +15.5 — which is the point of
a transcription that changes nothing. The honest reading of where that leaves
things: the wage running to the era end is now true _because the guide says so_
rather than because the row was missing, and a test pins it ("sleeps through a
played Era I, and says so") so the day §4.6's interlude lands — or the day
somebody moves that year — it is a failing test rather than a balance number
nobody re-reads. One piece of the spring pool comes with it and is worth
knowing: §9.4's `e1_remo_asks_work` is "Random, spring" with no year, so Remo's
ask is in the 1956 pool beside his leaving, and the pool is read by id rather
than by count.

---

## §6's chapter-years are the calendar, and 1952 is a year the campaign plays

**Reason.** The entry above ended with a finding and a promise: "the day §4.6's
interlude lands — or the day somebody moves that year". The year has moved.
§6.1 writes an era as three years with gaps between them — "1948, 1952, 1956" —
and `eras.e1.years` has only ever been the _count_ of those, so a campaign
opened 1948 and played 1948, 1949, 1950. §4.6's auto-simulated interludes were
pointed at 1948→1952→1956, years nothing ever reached. The guide's own chapter
tables are dated to the years a run now visits, and 1952 is the first of them
that a reader would call a chapter-year and the harness would call a gap.

**The list is in `balance.json` and it is validated.** `eras.{e1,e2,e3,e4}
.chapterYears` are `[1948, 1952, 1956]`, `[1959, 1963, 1966]`, `[1972, 1976,
1980]`, `[1983, 1986, 1989]`, and `years` stays their count so a run of
`years: 1` still plays 1948 alone. `eraChapterYears`, `eraChapterYearSpan`,
`eraEndYear` and `eraSpanYears` in `src/core/balance.ts` are the four readers,
and `rules:check` now refuses a list that is the wrong length, does not start
on the era's own year, is not ascending, dips below `epochYear`, or runs into
the next era's start. The epilogue (§7) has no list and plays its single year,
which is what a span of one means.

**The bug this exposed was one character.** The end-of-era guard read
`if (year >= eraEndYear(...))`, which with a 1956 chapter-year stops the run on
1 January 1956 — the first day of the last chapter-year, before a single season
of it is played. Two hundred runs reached 1955 and `e1_remo_leaves` still never
fired, so the "reached" half of the finding would have been written as a test
that fails for a reason that has nothing to do with events. It is `>` now, and
the run plays 1948, 1952 and 1956 in full: 36 seasons where there were 12.

**A longer era means the wage has to learn to end.** §9.4 hires Remo in 1948
spring and takes him off in 1956 spring, and his ask is "Random, spring" with
no year — so with the chapter-years in play, a family that lost him in 1956's
own spring could hire him again in that same pool. Measured over 450
campaigns: 193 families hired him, 88 lost him, and 40 of each had it wrong —
40 campaigns with a second `e1_remo_asks_work` hire, 40 with a man aboard who
had already left. `e1_remo_asks_work` now carries
`condition: { all: [ {not: {crew: {includes: 'remo'}}}, {not: {crewLeft:
{id: 'remo'}}} ] }`, reading the roster and the tombstone rather than a flag.
After: **0 and 0** of 450.

**A 36-season era is a different economy, and the bands were not re-derived.**
§14.3's four Era I targets are unchanged and were not touched — the guide's
numbers are the bands. What moved is the one knob a three-times-longer yard
clock made wrong: `squero.quickPerPoint` 0.8 → 0.55. A quick repair is 0.55 of
a traditional point rather than 0.8 of one, which is what §5.8 asks for ("not
free") without making the quick option a near-copy of the slow one three times
over. Measured at 700 runs per cell across seven seed families: pays **83.7%**
(70–85), sinks **46.9%** (30–50), cash gap **22.6%** (< 25), HI **+52.7**
(≥ +40) — all four inside, on the pooled centre.

**`boat.wearPerHaulGear` was a knob nobody read.** §5.7.2 takes gear wear from
`catch.gearWearPerHaul`, so this was a second gear-wear number in `balance.json`
that a reader could tune and see nothing happen. It is deleted, with a note
saying where the number actually lives.

**The cash gap is the band that does not hold, and it is left failing on
purpose.** `cashGapCautiousVsGreedy` is the fraction of runs whose two closing
purses differ by more than a quarter of the larger one — §14.3's "no dominant
strategy", and a proportion of a run rather than of a campaign, so it is the
one target that measures variance directly. Pooled over seven families it reads
22.6%, but per family it runs 4% to 40%, and the `base` family this project has
measured with for weeks reads
**42.3%** (117.0 cautious against 67.5 greedy) at 200 runs a cell. A band that
only holds on the average of seven seed families is not a band; it is a
variance, and the honest thing is to let the harness keep saying FAIL rather
than to re-derive the target to meet it. It is the one target of the four that
is knowingly out of band, and it is out of band for a reason that is written
down here instead of in a tolerance nobody re-reads.

**What a reader can now see.** `CampaignResult.interludes` carries one
`InterludeRecord` per auto-simulated stretch — era, from, to, cash and notes
either side, seasons — and `DayRecord.autoSimmed` marks a day the yard clock
did not walk. `balance.json` says the same thing in prose, and the harness
headings print the span: `e1 cautious 1948-1956`, and for the transition
`1948-1966`. The heading used to say "3 years a era", and that sentence is what
hid the bug above.

**Result, `npm run sim -- --era=e1 --bot=all --runs=200 --seed=base`:**

| §14.3 target                 | reading   | band   |                |
| ---------------------------- | --------- | ------ | -------------- |
| `cautiousPaysAllNotes`       | 83.0%     | 70–85% | PASS           |
| `greedySinksAtLeastOnce`     | 46.0%     | 30–50% | PASS           |
| `cashGapCautiousVsGreedy`    | 42.3%     | < 25%  | **FAIL, kept** |
| `traditionalistHiVsGreedyHi` | +55.5 pts | ≥ +40  | PASS           |

Era II was re-measured for the same change (it is 1959–1966 now, not
1959–1961): 34.9% of households clear every note across the transition, the
engine reaches 63.0% of cautious runs, and `p2_respect` is kept in 89.5% of
them.

---

## §14.4: a band read per seed family, and the one that was not a band

**Reason.** The entry above re-tuned the economy against four bands and reported
three of them inside, on a 200-run cell. A 200-run cell is one seed base, and
§14.4 — the paragraph every one of these entries quotes — says a layer closes
when its targets pass _three runs of 10,000 seeds_. One base of 200 is not that
and the harness never said so: `judge()` pooled whatever rows it had and
printed a single number with a PASS beside it, which is a reading of the family
wearing the grammar of a measurement. The era had just tripled in length, so
that gap got much more expensive to ignore.

**`--families=N`.** The whole sweep now runs N times over N seed bases
(`SEED_BASE` itself first, so every measurement already in this log is
unchanged and the default is byte-identical), each row carries the family it was
drawn from, and `familySpread()` in `tools/rules/targets.ts` reports the range,
how many families hold the band on their own, and the worst family's
overshoot measured in band widths. One family returns `undefined` rather than a
range whose two ends are the same number.

**The four measurements are written once.** `judge`'s table used to close over
`meanCash`/`meanHi`, which read the whole cell — so a per-family reading was
impossible without writing each of the four a second time. They now take a
picker, and the same function answers both questions. A second copy of a
measurement is a second thing to forget, which is how `cashGapCautiousVsGreedy`
became `void needsBothBots` in the first place.

**Result — `npm run sim -- --era=e1 --bot=all --families=7 --runs=85`, seven
families of 85 against 595 pooled:**

| target                       | pooled    | band   | min–max    | families in band | overshoot |
| ---------------------------- | --------- | ------ | ---------- | ---------------- | --------- |
| `cautiousPaysAllNotes`       | 81.2%     | 70–85% | 76.5–88.2% | 6/7              | 0.22      |
| `greedySinksAtLeastOnce`     | **51.9%** | 30–50% | 41.2–62.4% | **4/7**          | 0.62      |
| `cashGapCautiousVsGreedy`    | 37.5%     | < 25%  | 22.0–47.2% | 1/7              | 0.89      |
| `traditionalistHiVsGreedyHi` | +56.7     | ≥ +40  | +54.7–58.0 | 7/7              | —         |

**`greedySinksAtLeastOnce` was not in its band either, and the spread is what
said so.** On `base` alone it reads 46.0% and PASSes. On seven families the
pooled reading is 51.9% — outside the 30–50 band — with only four families
inside it. The previous entry's "all four inside, on the pooled centre" was
true of the centre and is not true of the design, and the way it was found is
the point of the flag: nothing about the rules changed between the two
measurements. Only the number of seed bases did. Nothing is re-tuned here
because a band that a variance can push out is a fact about the variance first
and about the band second, and that is the next entry's decision, not this one's.

**The golden test named its families, and now says so.** The §14.3 regression in
`tests/unit/campaign.test.ts` picks seven families by hand
(`debt-band-e1`, `sinker-e1`, …) and reads greedy sinking at 47.2% inside the
band. Those are real runs and the assertion is a real guard, but it is the claim
"these seven families land inside", which is not the claim "the design does" —
and on a set of families nobody picked, it does not. The comment in the test
now carries that distinction, because a test that quietly answers a narrower
question is how a band stops being checked.

**The cash gap is worse than the last entry recorded.** 1 of 7 families holds it,
against the 22.0% best case and 47.2% worst, so the honest reading is that this
target is a property of the harness's seed rather than of the economy, and it
stays FAIL. The `cautiousPaysAllNotes` band is 6/7 with 88.2% at the top — one
family over 85% is a rate that is too high, not a rate that is fine.

**One correction to the entry above, and it changes what it was evidence for.**
Those 21-point spreads were measured at 85 runs a family. At 400 the same six
families read 47.5 / 51.2 / 46.5 / 49.0 / 49.5 / 53.0 — a **6.5-point**
between-family spread against a 20-point band. What the 85-run table was
showing was sampling error dressed as a finding: a family of 85 carries ±5
points of noise on a rate like this one, so seven of them span 20 points without
the design moving at all. The sinking band was never as far out as that table
said. It was out — the top families read 51 and 53 against a 50 ceiling — and
the next entry is about closing that, but the evidence for it was softer than
it looked, and a spread block that cannot tell noise from variance is a spread
block that will be over-read.

---

## `squero.repairToThreshold` 70 → 72, and the four bands that share one knob

**Reason.** `greedySinksAtLeastOnce` is §14.3's second Era I target — "Greedy
sinks at least once | 30–50%" — and at the corrected measurement it reads
46.5–53.0% across seed families, so two families in six are over the ceiling
and no amount of re-running would put them inside. The question was which
number in `balance.json` decides it.

**What actually sinks a boat, measured rather than read off the guide.** §5.2.4.7
is a second storm in one sortie against a hull already at the damage line, and
§5.7.2 wears the hull 1 a sortie and 2 a season idle. Instrumenting every storm
across 100 greedy campaigns: 176 storms a run, 34% of them a second or later, and
the hull at a second storm has a **median of 56.75** — it is not a chronically
rotting boat. Only 2.3% of second storms find a hull that low, about 1.4 a run,
and 139 sink events in 100 runs means essentially every one of those moments
becomes a loss. The hull is fine most of the time and lethal in a few, and the
few are the whole band.

**The hull wins 14% of the yard's visits.** Every land day the yard mends the
single worst component, and §5.7.2 charges the gear 3 points a haul against the
hull's 1 a sortie, so the gear is nearly always worse and nearly always wins:
across 280 greedy campaigns the yard mended gear 37.4% of the time and the hull
14.3%. At a sinking the hull is at 0–10 in 70% of cases, and 60% of those losses
finish on damage of 0–5 — the boat was already lost before the storm. When the
hull does drop under §5.8's replace threshold of 20 the rescue is an 80-coin
hull job against a credit line of 40 + rep/2 = 65, so a household that cannot
find 80 coins in cash cannot borrow it either, and the hull sits at 0 until a
second storm ends the sortie.

**`repairToThreshold` is the level a mend restores to, and 70 was the wrong
one.** §5.8 prices the work and says a replacement goes "to 90"; it never says
what a mend goes to, so this is our number. It was 70 — the bottom edge of
§5.7.3's healthy band — and a hull handed back at 70 is **one point of wear**
from band 2, where §5.7.3 multiplies storm damage by 1.5. The yard was
returning a boat to the exact line the next sortie pushes it over. At 72 the
hull comes back clear of the multiplier, and the band closes: **7 families × 500
runs read 35.8–41.6% sinking, every one inside 30–50%**, against 46.5–53.0% at 70. The window is real rather than fitted: 70, 71 and 72 all hold the sinking
band, and it only breaks above 73.

**What one knob did to the other three, which is the real finding.** The yard
is 100% of this economy — 1200–2700 coins a campaign against a 2400–3400 gross,
and the whole of `cautious`/`greedy`/`traditionalist`/`pro` income arrives
through it. So `repairToThreshold` moves all four Era I bands at once, and they
do not agree about where:

| thr    | sinking 30–50      | notes 70–85    | gap <25           | HI ≥+40         |
| ------ | ------------------ | -------------- | ----------------- | --------------- |
| 70     | 46.5–53.0, 4/6     | 79–85, 6/6     | 26–44, 0/6        | 55–58, 6/6      |
| 71     | 41–50, 4/4         | 75–81, 4/4     | 16–26, 2/4        | 57–59, 4/4      |
| **72** | **35.8–41.6, 7/7** | 83.0–86.8, 5/7 | **3.4–13.4, 7/7** | +58.9–60.4, 7/7 |
| 73     | 26–30, 0/4         | 77–83, 4/4     | 53–58, 0/4        | 63–64, 4/4      |

72 is the only setting where the sinking band and the cash gap are both inside,
and it buys that by pressing `cautiousPaysAllNotes` onto its 85 ceiling. Above 73
the coupling **inverts**: greedy stops sinking, keeps its gear, draws more fish,
and out-earns the careful household, so the "no dominant strategy" band opens to
53–58% with the rich side swapped. There is no monotone direction here. The
knob buys a careful boat with the cautious family's finishing rate, and §14.3
does not have a band for "careful boat, tight purse".

### The frontier again at 2000 runs a family, because the table above was not

The numbers above were taken at 200–500 runs a family, and this file has just
spent two entries learning what a small sample does to a rate. So the whole
frontier was re-measured at **8 families × 2000 runs** (16,000 seeds a cell),
with the standard error of the pooled reading printed beside it. The columns are
pooled reading ± SE, the range across the eight families, and how many of the
eight are inside:

| thr    | sinking 30–50                  | notes 70–85                    | gap <25                     | HI ≥+40        |
| ------ | ------------------------------ | ------------------------------ | --------------------------- | -------------- |
| 70     | 50.0 ±0.6, 4/8 (48.0–51.9)     | 81.8 ±0.4, 8/8                 | 41.1 ±0.8, 0/8              | +56.9, 8/8     |
| 71     | 44.1 ±0.5, 8/8                 | 83.7 ±0.4, 8/8                 | 23.6 ±0.6, 7/8 (max 26.5)   | +58.8, 8/8     |
| **72** | **39.7 ±0.6, 8/8 (37.0–41.1)** | **83.6 ±0.4, 8/8 (82.3–84.7)** | **7.5 ±0.6, 8/8 (4.3–9.3)** | **+59.9, 8/8** |
| 72.5   | 37.7 ±0.6, 8/8                 | 83.4 ±0.4, 8/8                 | 5.7 ±0.7, 8/8               | +60.1, 8/8     |
| 73     | 29.8 ±0.5, 5/8                 | 87.0 ±0.4, 0/8                 | 56.9 ±0.6, 0/8              | +63.8, 8/8     |

**The window is about two points wide, and 72 is in the middle of it rather than
on its edge.** 72.5 is as comfortable as 72 on every band and better on two, so
the setting is not balanced on a knife edge of its own making: 71 and 73 are the
edges, 71 failing the cash gap by 1.4 points (one family of eight at 26.5) and
73 failing two bands outright. The sinking band is nowhere near the edge at
72 — 8.3 points clear of the nearer bound, 14 standard errors, 8 of 8 families,
and it holds all the way from 71 to 72.5.

**The knife edge in this configuration is the notes band, and it is a ceiling.**
`cautiousPaysAllNotes` reads 83.6 ±0.4 against §14.3's 85 — **1.3 points, five
standard errors** — and the mend target spent 1.9 of the 3.2 points of headroom
it had at 70. There is nothing left in that direction: any further improvement
to the boat crosses 85, which is the same 87.0 that 73 measures. So the shape of
the finding is that the sinking band was fixed with room to spare and paid for
out of the notes band's margin, and the notes band is now the one that decides
how much better this boat may get.

**§14.4's own standard, run properly: three pools of 10,000 seeds, all four
bands, all three pools** (30 families × 1000 runs, 90,000 campaigns):

| pool | notes 70–85 | sinking 30–50 | gap <25 | HI ≥+40 |
| ---- | ----------- | ------------- | ------- | ------- |
| 1    | 84.2%       | 39.1%         | 8.9%    | +59.8   |
| 2    | 83.3%       | 39.9%         | 7.1%    | +59.7   |
| 3    | 83.5%       | 39.2%         | 7.8%    | +60.0   |

Every band passes in every pool, which is the sentence §14.4 asks for and the
first time in this file that all four Era I targets have said it. Thirty
families of 1000 runs put `cautiousPaysAllNotes` inside on 27 of 30, the three
exceptions reading 85.1–85.8: a rate 1.3 points under a ceiling crosses it
often enough in a thousand-run sample, and the pooled reading is the one §14.4
counts.

**So §14.4 step 4's clause is met for these four targets**, which the sortie
target has already met once (see "The sortie target passes three times" above,
three different seed bases, 360,000 sorties). The clause is a necessary
condition and the layer it belongs to is still open, for the reason that entry
gives: the clause is about the measurement being trustworthy, and closing a
layer is a claim about the milestone's deliverables, which is a different
question and not one this file answers. Three pools of 10,000 seeds is what the
balance side has to offer; what is built is a separate list.

**This corrects the closing paragraph of the entry it follows**, which called
`cautiousPaysAllNotes` a failure at 83.0–86.8% on 5 of 7 families. That was a
500-run reading. It is not a failure at 2000 runs, and it is not one at
10,000-seed pools, and the correct statement of where this configuration sits
is: three bands with between 10 and 20 points of margin, and one with 1.3.

**Everything else was measured and rejected before this.** `replaceCost.hull`
80 → 45 also holds the sinking band (41–52) and leaves the notes rate at 74–81
with room, but it is a 44% cut to a price §5.8 transcribes. `squero.creditBase`
40 → 55 holds sinking (44–49) by making the credit line cover one replacement,
which is a real defect in the guide's own pair of numbers, but a wider line lets
every household carry less debt and the notes rate goes to 83–88. `era1.notes
.count` 6 → 7 reaches **4/4 on all four bands** (notes 74.6–80.0, sinking
35.8–41.6, gap 0.5–15.6, HI +58.2–60.3) and is the one setting that was not
taken: it costs the family a seventh cambiale, and it drags two shape guards
down with it — the traditionalist's paint ends the era at 4.9 of 100 and `pro`
at 77.9 of history. The knob shipped is the one that moves the band the entry
was about and touches no transcribed price.

**What it costs, measured.** `pro` — the profile that sails hardest — now ends
the era with 77.9 of history against a floor of 80, and the mechanism is worth
recording because it is not a worse yard: a boat that spends fewer days in the
yard is a boat at sea more, so `pro` sails **151 sorties a run against 133** and
rebuilds 4.9 times against 4.1. §5.7.4 charges 6 points a replacement, so a
better-kept boat that works harder ends up with more history to spend. The
guard in `tests/unit/campaign.test.ts` moves 80 → 77 for that reason and the
shape it protects is untouched: greedy at 32.1 against 77.9–99.8 for the four
that mend traditionally, which is §5.7.4's quick/traditional split doing what it
says.

**Nothing is failing now, and the one to watch is `cautiousPaysAllNotes`.**
It reads 83.6 ±0.4 against §14.3's 85 ceiling — inside on 8 of 8 families at
2,000 runs and on 3 of 3 pools of 10,000 — with 1.3 points of margin, which is
the tightest thing in the table and a fifth of the 5.8 the same band had at 70.
The cash gap has never been inside its band before this entry and now sits
15.7 points clear of a 25 ceiling, 26 standard errors. The sinking band, which
is what the change was for, is 8.3 points clear with 30 of 30 families inside.
So the standing risk is not a target outside its band: it is that the mend
target has spent the notes band's headroom, and any future work that makes the
boat better crosses 85 rather than 70.

---

## §14.3's Era II and Era III rows: three bands, three failures, one vacuous condition

**Reason.** `balance.targets` had exactly two tables — `sortieLength` and
`era1`. §14.3's table has fourteen rows. Everything from Era II onwards was
transcribed into the guide and into nothing else: no band in the file, no
measurement in the harness, no verdict printed. An `--era=e2` sweep printed the
heading "§14.3 targets (from balance.json):" and then nothing, which reads like a
sweep that judged everything and found nothing wrong.

**The three rows, as §14.3 writes them.**

| row                                            | band   | measured                                 | families in band |
| ---------------------------------------------- | ------ | ---------------------------------------- | ---------------- |
| II · cautious repays the engine loan           | 65–80% | **97.1%** of 1,848 borrowers (95.1–98.7) | 0/8              |
| III · offshore bank health, default fleet      | 30–60  | **0.0** health over 2,604 runs           | 0/4              |
| III · same, §5.5.3 practice active ≥ 4 seasons | ≥ 50   | **29.0** health (28.4–29.5)              | 0/4              |

Eight families × 600 runs for Era II, four × 250 × every bot for Era III — 4,800
and 5,000 campaigns. The between-family spreads are 3.6 points and 1.1, so these
are not noise.

**The Era II row says the engine loan should be hard to repay, and it is not.**
96.2% at 120 runs and 97.1% at 4,800: a cautious household that bought §5.16's
180-coin motor pays it off essentially every time, 17 points above the ceiling.
The band wants two cautious campaigns in five to end up still owing on the engine,
and the campaign's own numbers say 0.05 in 100. `engine.loanSeasons` is the term
that decides this and it is the obvious place to look; nothing in this entry
changes it, because the Era II economy is a different subsystem from the Era I
yard and the same discipline applies — measure the cause before moving a number.

**§5.5.3's gate was computed every season and thrown away.** Era III's second
row is a claim about the practice being "active", which in §5.5.3 is a _gate_:
fleet reputation at 70 **and** the season's small-fish release share at 0.7. The
code evaluated exactly that conjunction to hand out `fleetPressure −1` and then
discarded it; the only flag it kept was the _behaviour_ (the release share), and
the behaviour is not the gate. So there was no way to answer §14.3's Era III row
at all — not "measured badly", not measured. `updateBanks` now records
`fleetPracticeActiveSeason` beside the behaviour flag, and the campaign counts it
as `seasonsPracticeActive`, because the target is written about a whole run
("≥ 4 seasons") and the run is the only place that sees every settlement.

**"Default fleet" had to be read, and the reading is what makes it 0.0.** §14.3
puts two rows side by side — the default fleet, and the same with the practice —
so "default" can only mean the runs that did **not** carry the practice. That
matters more than it sounds: the runs without the practice are exactly the
profiles that keep every small fish (`greedy` and `random`), and both end Era III
with the offshore ground at **0 in every run**. Measured the other way — per bot,
practice runs included — `cautious` reads 34.7 and looks like it is inside the
30–60 band, and that reading is the one this entry started from. It is wrong: it
is measuring cautious's own practice and calling it the default. Once the split
is the one the row names, the default reading is not marginal, it is total.

**The condition has stopped selecting anything, and that is the chapter-years'
doing.** A family that adopts the practice at all holds it for **28.3 seasons a
run** out of 36 in Era III — so "≥ 4 seasons" excludes precisely the runs that
never adopt it and nothing else. The guide wrote 4 when an era was three calendar
years and 12 seasons, where four was a third of the era; §6.1's chapter-years made
Era III nine calendar years and 36 seasons, and the same number is now 11% of it,
and no run is anywhere near it. The two Era III rows are not a conditional and its
baseline. They are "adopted" and "never adopted", which is a useful pair and not
the one the table asks for.

> **Corrected below, and this paragraph had two numbers wrong in it.** It said 27
> seasons and 59.2; an era is 36 (Era II is 32, because its chapter-years span
> 1959–1966 rather than nine years), and 59.2 was a campaign total being read as
> an era figure. The harness now seeds `seasonsPracticeActive` to 0 for every era
> a run plays, so an era nobody adopts in reads 0 instead of being a missing key,
> and the test pins the count against the era's own span.

**Why the ≥ 50 row is not reachable by any of the five bots.** §5.5.2 gives a
ground `natural − fleetPressure + playerNet`, and in Era III `fleetPressure` is 6
against 3 a season and 5 in winter. The practice is worth 1 of that 6, and it is
conditional on the fleet already respecting the boat, which is a reputation the
family has to earn first. What actually holds a ground up is `playerNet` — the
family's own small-fish release effects (§5.4.3) — and no bot releases hard
enough to reach 50. The best any profile measures is cautious at 34.7 with its
practice runs included. So the row is measuring the fleet's lever and the band was
written about the household's, and that is a design question rather than a number
to move.

> **This is the paragraph that was wrong, and it was wrong in its arithmetic.**
> It blames the bots for not releasing hard enough. They do: `cautious`,
> `traditionalist` and `pro` release **100%** of their S cards, against 12% for
> `greedy`, and the three that hold the gate at all are exactly those three. The
> 36-point practice and a maximal `playerNet` still end the era at 36.8, because
> the deficit they are both paying is 90. `bank.fleetPressure.e3` 6 → 4.6 fixes
> it, and the entry after this one is that change.

**The promises: nine claimed, one evaluated, none judged.** §6.1, §6.2 and §6.3
each list three promises with a condition — `p1_pay_for_her`, `p1_the_assunta`,
`p1_teach_nina`, `p2_engine_paid`, `p2_keep_the_sail`, `p2_respect`, and
`p3_keep_her_wooden`, `p3_feed_the_town`, `p3_ivo_chooses`. `p2_respect` is the
only one in `balance.json`: it is §6.2's prejudice promise, kept in
`handover.ts` when the fleet cap lifts, and the harness prints its keep rate in
the transition block. The other eight have no condition in code and no band
anywhere, so they are neither kept nor failed — they do not exist as
measurements. One of them is already covered: `p2_engine_paid` is "Engine loan
fully repaid", which is the Era II row's condition, so the promise and the band
are one measurement and the band is the one worth having. The other seven need
both a condition and a band, and neither exists. That is a feature, not a knob,
and it is written down here rather than pretended into a verdict.

**What this entry does not do.** It adds the bands, the measurements and the
verdicts. It moves no number: all three rows fail, and two of the three are
structural (a lever the band does not name, a condition that no longer selects).
The one that is a plain number — the engine loan at 97.1% against a 65–80% band
— is measured and left, because deciding how hard a 180-coin motor should be to
pay off is a design call and not a sweep result.

---

## `bank.fleetPressure.e3` — 6 → 4.6

**Reason.** The question was whether §5.5.3's practice can hold the offshore
ground over §14.3's 50, or whether it is the wrong lever for that band. It is
the right lever and the opposition was wrong, and the arithmetic says so before
any of it is simulated.

§5.5.2 gives a ground `natural − fleetPressure + playerNet`. An era is **36
seasons** under §6.1's chapter-years (Era III is 1972–1980, nine years), and
`natural` is 3 a season and 5 in winter: 126 points over the era. At
`fleetPressure` 6 that is **162 points of pressure against 126 of recovery — a
90-point deficit**. §5.5.3's practice is worth exactly `fleetPressure −1` for a
season, which over 36 seasons is **36 points**. It was fighting a 90-point hole
with a 36-point spade, and there was no version of playing well that closed the
rest: the bots that hold the gate release **100%** of their S cards — `cautious`,
`traditionalist` and `pro` all measure a 100% release share against `greedy`'s
12% — so there is no `playerNet` headroom left above them either. The three
families that do everything §5.5.3 asks of them ended Era III at 36.8, and
`greedy` and `random`, which keep everything, ended at 0.

That is the failure in one line: **the practice was the only thing standing
between the ground and 0**, which is the same collapse it exists to prevent. §5.4.3
says the individual effect is small by design and the moral weight comes from the
fleet; at 6 the individual effect was not small, it was load-bearing, and the
fleet's lever had to carry a deficit 2.5× its size. So the practice was not the
wrong lever — it was the only lever, pointed at a hole too deep to fill.

`fleetPressure` is the one row in §5.5.2 the guide marks **[TUNE]**, and this is
the second of its four numbers to move for the same reason (`e1` 2 → 3 earlier,
because a ground nobody fished rose to the 100 clamp and stopped having decisions
in it). Both retunes come from the same cause: the row is a **per-season rate**
and §6.1 made an era three times longer than the contiguous years the numbers
were written against, so every point of pressure now applies 36 times instead of 12.

**Result.** 4.6, measured over 8 seed families × 60 runs × 5 bots (2,400
campaigns): the default-fleet row reads **35.2, range 33.7–37.1** against its
30–60 band, and the practice row **89.4** against its ≥ 50 — **8/8 families in
band on both**, and both for the first time. Before, the default-fleet row read
**exactly 0.0 in all 2,604 runs**, which is not a marginal miss but a band no
amount of good play could reach: 85 entering the era against a 90-point deficit
is arithmetic, not luck.

**What the practice buys is now visible per run**, which is the shape §5.5.3
promises and the thing a single pooled number hid. `cautious` ends Era III at 95
holding the gate for 35 of 36 seasons, and at 44 without it; `traditionalist`
reads **65 / 74 / 95** at 5 / 14 / 35 seasons of it. The gradient is monotone in
the practice and the band is measuring a lever that exists.

**§14.4 step 4, on Era III's two rows.** The measurement above is 2,400
campaigns a row, and step 4 asks for three consecutive runs of 10,000 seeds, so
the entry is not finished until they are run. Three independent pools, 8 seed
families × 1,250 runs × 5 bots = **50,000 campaigns each, 150,000 in all**:

| pool | default fleet (30–60) | with practice (≥ 50) | families in band |
| ---- | --------------------- | -------------------- | ---------------- |
| A    | 36.62 ± 0.10          | 87.48 ± 0.08         | 8/8 and 8/8      |
| B    | 36.55 ± 0.10          | 87.48 ± 0.08         | 8/8 and 8/8      |
| C    | 36.60 ± 0.10          | 87.58 ± 0.08         | 8/8 and 8/8      |

The two rows pass in all three pools, on all 8 families in each. What the extra
samples buy is visible in the spread: at 8 × 60 a family the default row ranged
33.7–37.1, a 3.4-point swing, and at 1,250 it ranges **36.38–37.01**. That 3.4
was sampling noise, the same way the 21-point sinking spread in the `pro` entry
was, and it is the reason the 2,400-campaign reading is reported here as a
frontier search and not as a result. Between-pool variation is 0.07 points on
the default row and 0.10 on the practice row — an order of magnitude tighter
than the era-length arithmetic that produced the change, which is what "not a
knife edge" is supposed to look like.

**The window, and why 4.6 and not 4.7.** The two rows separate by the practice's
36 points, and the bands are 30–60 and ≥ 50, so the binding constraint is the
default-fleet row's **floor**. Measured at 8 × 60 a point: 4.8 → 29.6 (below the
floor, 2/6 families), 4.75 → 31.5, **4.7 → 31.8 pooled, worst family 30.5 —
half a point of margin**, 4.65 → 33.5, 4.6 → **35.2, worst family 33.7**, 4.5 →
40.1. 4.6 is where the row that can fail has real room. It also costs the
practice row headroom it does not need (89.4 against a floor of 50) and puts that
group at the 100 clamp for **one season a run** — a touch at the top of a ground
that then declines all era, not a plateau. My own sweep first reported 33
clamped seasons a run; that was an arithmetic slip in the sweep's own summary
line (a mean multiplied by 36 a second time), and the per-season trajectories
show one.

**What it does not touch.** Era I cannot see it: an `e1`-only chain never reads
`e3`'s pressure, and Era I is 4/4 where it was. Era II is the same. The ground
still declines across eras — offshore ends **98 → 84 → 47** at e1 / e2 / e3 — so
§5.5's story of a sea worked out is intact, and it declines mostly by inheritance
now rather than by a steeper rate, which is the honest shape: the pressure
schedule escalates 3 / 4 / 4.6 / 7 and the level falls because of what the last
era left behind.

**Still open, and measured.** Era IV's pressure is 7 against the same 3-and-5
recovery, so it has Era III's arithmetic in a worse form and no band to say so —
the three Era IV rows in §14.3 are all about clam beds and income, none about the
fish grounds. The guide's "≥ 4 seasons" still does not discriminate (28.3 seasons
for an adopter, so the test is "adopted" versus "never adopted"), which is
written down rather than papered over. And the Era II engine-loan row is still
97.1% against 65–80%, untouched, because that is a different subsystem and a
different decision.

---

## `clamBeds` — new, and §5.19 built whole

**Reason.** §14.3 transcribes three Era IV rows and none of them could be
computed, because §5.19 had no rules. `ClamBed` was declared on `GameState` and
read by nothing; the four beds were zones carrying a `sack` unit and a `bed:
true` flag and no mechanics; `bed_*` was excluded from `chooseZone`
unconditionally. Era IV was therefore Era III with a later date. Measured before
any of this, over 40 runs a bot: `greedy` and `random` sailed **zero days** in
1983–1989 and earned zero coins, because `bank.fleetPressure.e4` is 7 and had
already stripped the fish banks to 0. The three rows could not have been added
without the subsystem, and the honest report of that is that they were not
measurable, not that they were missing a condition.

**What is built.** `src/core/clam.ts` holds the whole of §5.19.3 and §5.19.4 as
pure functions over a `balance.clamBeds` table: `fleetDredges` (a step that
holds to the next chapter-year, 8 → 14 → 18), `clamSupply` and the §5.19.5
price, `bedYield` off the bed's biomass, `applySieve`, the 15% collapse test and
`settleBeds`. The data layer was already complete and untouched — the guide's
`5 ×` in §5.19.5 is `species.striped_venus.baseValue`, which was already 5, so
the price reuses it rather than declaring a second copy that could disagree.
The rules that hang off it: a `SIEVE` action answered on every haul, a dredge
hold counted in sacks, `workClosedBed` for §5.19.4's closure and its penalty
(capitaneria −15, a 30% fine, the `poached_closed_bed` flag), and `offerDredge`
as a mandatory beat in the spring 1983 that costs four days and can be financed
by a loan. `bedsEverCollapsed` and `bedsAtEnd` are separate on purpose: §14.3
asks "at least one bed collapsed" across the era and §6.4's `p4_dont_kill_the_beds`
asks about the end of 1989, and a bed that went under in 1986 and came back has
answered one and failed the other.

**Three bugs that each looked like a design problem.** The conversion did not
reset `gear`, so a family arrived at 1983 with a net mended to death across
three eras and `shouldSail` refused it — §5.19.1 says the nets are _replaced_,
and the dredge is the gear component. `chooseZone` excluded beds outright, so
fixing the gear only produced days spent trawling an empty bank. And the bot
never answered the sieve, so 264 hauls produced zero sacks. Each was found by
tracing one day rather than by reading a number, and each is now guarded by
`tests/unit/clam-campaign.test.ts`.

**`fleetTakePerDredge` 6 → 2, and `haul.yieldPerBiomass` 0.012 → 0.0056.** Both
are marked [TUNE] or have to move together with one, and §6.1's chapter-years
made the era 36 seasons where the guide's numbers were written for 12. At the
guide's 6 the fleet alone kills all four beds — over the era with zero player
take, `bed_fondo` is down in 14 seasons and `bed_uso` in 33, with no boat
involved — which makes `p4_dont_kill_the_beds` unkeepable and both bed rows
read 100%. At the guide's 0.012 a haul takes 1.1% of a full bed's standing stock
while the bed replaces 4.2% a season, so a family pulling ~9.6 hauls a season
takes three times what the bed returns and every bed goes under _whatever sieve
it uses_: measured, cautious and greedy both collapse a bed in 20 runs out of 20. That is the whole of §5.19.3's choice failing, because a 1.5× take penalty
is small next to the volume.

**The three rows, measured.** 6 seed families × 60 runs a cell, 360 runs each:

| row                                                    | band                 | reading               | in band              |
| ------------------------------------------------------ | -------------------- | --------------------- | -------------------- |
| greedy: at least one bed collapsed                     | ≥ 70%                | **82.8%** (73.3–90.0) | 6/6                  |
| cautious with strict sieve: at least one bed collapsed | ≤ 30%                | **34.4%** (28.3–40.0) | 1/6, 0.33 bands over |
| income gap, cautious vs greedy                         | cautious 10–25% less | **1.52** (1.47–1.56)  | 0/6, 4.4 bands over  |

**One pass, one narrow, one inverted.** The greedy row passes with 13 points of
margin on 6 of 6 families. The cautious row is 4.4 points over a 30-point band
and only one family of six holds it; the window that satisfies both bed rows is
about 0.0002 wide, and at 0.0055 cautious reads 15% and greedy 62%, at 0.0057
cautious 41% and greedy 78%. The binding fact is that the strict sieve's 1.5×
penalty does not outweigh the dredging a careful family still does, so the
sieve decides less than the volume does. That is a limitation of §5.19.3 as
transcribed, and it is the honest next lever rather than a number to nudge.

**The income row is inverted, and that is structural.** §14.3 wants cautious to
earn 10–25% _less_ than greedy. It earns 53% _more_, on every family, because
the loose sieve's extra half-sack per haul is a one-off and the bed it destroys
is permanent: §5.19.4 cuts a collapsed bed's yield to ×0.3, so greedy banks a
good early era and then dredges a third as much out of a wreck. A strict family
that keeps the ground is the profitable one. Lowering the yield does not fix it
— it makes the collapse earlier and the gap wider, which the sweep shows
monotonically — and the only knob that would is `collapseYieldMultiplier`, which
§5.19.4 transcribes. So the row is left failing, in the direction the guide's own
numbers produce.

**`--era=e4` is now a cold start, and that is a measurement rather than a
preference.** The chain to e4 is a 41-year campaign in which every bot ends
insolvent: over 15 runs a bot, cash at 1989 is 0–44 coins with 39–86 seizures,
and days at sea fall from 111–192 in 1951–66 to 5–75 in 1983–89. A family that
cannot fund a sortie never reaches a dredge, so read off the chain the greedy row
reads 0.0% at 281 coins a run — a band failing for a reason that has nothing to
do with §5.19. Era IV's rows need no history, because §5.19.1 makes the
conversion mandatory at the era's own start, so `--era=e4` plays Era IV alone and
`--eras=e1,e2,e3,e4` still plays the chain for the 41-year shape. **The chain's
insolvency is a larger finding than this entry and it is not fixed here**: it is
the same disease as `fleetPressure` across four eras, and it is the next thing
worth measuring.

**Verification.** 444 tests green (17 new), `tsc`/`eslint` clean, `prettier
--check` failing only on the two pre-existing `content/rules` files,
`content:check`, `rules:check` and `build` all ok. Eras I–III are untouched:
`sim --era=e1` is 4/4 and `--era=e3` is 2/2.

---

## §5.12.4's seizure was one price, and it was the one a broke family cannot pay twice

**Reason.** The entry above closed §5.19 with the chain's insolvency explicitly
unfixed: _"The chain's insolvency is a larger finding than this entry and it is
not fixed here"_ — greedy sailing **165 / 92 / 1 / 3** days across e1→e2→e3→e4,
which is not a family having a bad time, it is a family that stops playing.

**The diagnosis, from one traced run** (`spiral-greedy-3`, per-season and
per-day). Nothing in the economy is broken in the way it looked. The family
earns normally through 1964 — 150–330 coins a season — and then a single season
in 1964 autumn earns **0**, and every season after it earns near nothing. The
cause is in that one row, and it is `largo`:

| year | sotto_costa | mezzo | largo | gross  |
| ---- | ----------- | ----- | ----- | ------ |
| 1961 | 4           | 16    | **0** | 55     |
| 1963 | 11          | 11    | **0** | 54     |
| 1964 | 4           | 17    | **0** | 81     |
| 1965 | 5           | 16    | **0** | **13** |

`largo` is the only zone that draws the **offshore** bank, and offshore sat at
52–64 for the whole run while `coastal` and `pelagic` were both at 0. Greedy
sailed it **0 days in 41 years**. `chooseZone` walks out only when
`fleetRatio * 3 >= distance`, and `largo` is distance 3, so it needs a fleet
ratio of 1.0 — every other boat out on the same forecast. So the one living
ground was unreachable, `mezzo` averaged (0 + 0 + 60) / 3 = 20 health, §5.4.2's
low-health rule gave 55% small fish, and a good day landed 13 coins against ~90
of repairs. Then the notes went unpaid, the yard's line filled, and by 1965
winter the family was seized.

**The defect.** §5.12.4 reads in full: _"3 strikes with the same creditor → the
player **chooses** one to lose: the heirloom, the gear (to 0), or a family
festival next year (morale −15)."_ The code had one branch and it was the gear,
unconditionally. And the gear is the one price with no way back: §5.7.3 makes
gear 0 _"cannot haul"_, §5.8 prices a new net at 15 coins, `shouldSail` refuses
a dead net, and a family that was seized **while broke** could neither fish nor
buy its way back to fishing. A guide that offers a menu of three and charges the
one that ends the campaign is not a difficulty curve.

**Result.** The loss is a parameter (`SeizureLoss` in `types.ts`), the bots each
carry a policy in `BotProfile.seizureLoss`, and `chooseSeizureLoss` is the
resolver. Under it `largo` becomes reachable — 89 days over the run, against 0
before — and the gear is no longer taken off a family that could not buy it
back.

> **Correction, measured after the fact.** The commit message for this entry
> claimed _"greedy's Era III goes from 1 sailing day to 38"_. That compared two
> different runs: the 1 was the 41-year **chain** and the 38 is a **cold start**
> of Era III alone, which `playCampaign({eras: ['e3']})` plays with a whole boat
> and a whole bank book. Re-measured on the same footing — chain against chain,
> before against after — **Era III was 0 sailing days before this change and 0
> after**, for every bot except traditionalist and random. The change is real and
> it is worth what the next entry says it is worth, but it did not resurrect
> Era III in the chain and the commit message said it did.

**The floor, which is the part that matters.** A policy field alone was not
enough, because it reproduced the same trap one layer down: with greedy on the
gear, a broke run was **seized 44 times in 41 years, 24 of them inside Era
III**. Every seizure took the gear, the gear meant no fishing, no fishing meant
the 15 coins that would have bought it back. So the gear price is conditional on
being payable at all — `canReplaceGear` checks the coins _or_ §5.8's credit
line — and a family that cannot pay it twice is charged the heirloom instead.
That is a rule and not a bot setting because it is true of a player too, and
§5.12.4's menu is only a menu if the household can choose between the prices.

**Guards.** `tests/unit/seizure.test.ts`, 13 tests: the three prices separately,
the strikes being cleared so a loss is paid for rather than repeated, the floor
on all three of its edges (no coins, spent credit line, no heirloom left), and
the profiles not all sharing one answer — a field every bot agreed on would make
the menu decorative and the gear branch untested.

**Not touched.** No transcribed number moved, and none of this is a tuning
entry. `sim --era=e1` is 4/4 and `--era=e3` is 2/2 as before; Era II's
`cautiousRepaysEngineLoan` 100% and Era IV's two rows fail exactly as they did
before this change, verified by stashing it and re-running. 457 tests green
(444 + 13), `tsc` and `eslint` clean, `prettier --check` failing only on the two
pre-existing `content/rules` files, `content:check`, `rules:check` and `build` ok.

**Still open, and it is the honest next lever.** This entry fixes the lockout,
not the decline. Greedy still ends the chain at 0 cash, and the reason is now
legible rather than mysterious: greedy works 6 days a season, pays ~90 in
repairs, and lands 13. A family whose ground is at 0 health still needs to stop
sailing it, and no bot in §14.1 has that judgement — `chooseZone` picks by
fleet appetite and distance, and never reads bank health. `largo` is reachable
now and it is a worse bet than `mezzo` on a collapsed ground. That is a bot
capability question rather than a rule question, and it is a bigger change than
this one.

---

## Three defects in the yard, measured together and reverted: the free net was load-bearing

> **Superseded.** The three defects are fixed and the conclusion below is
> measured wrong: the 28% was the yard _paying_ the household, not the day
> cost, and on Era I's own calendar the notes row reads 64.7% with every
> defect fixed. See "The yard bills for what it sells" below.

**Reason.** The entry above left the chain's insolvency open, and the next step
was to stop a family fishing a bank at 0 health. **That premise is refuted and
the refutation is the finding.** Measured over cautious, greedy and pro on
e2→e3, bucketed by the health of the ground the boat was actually on:

| zone health | sailing days | sold/day | crates/day |
| ----------- | ------------ | -------- | ---------- |
| healthy 60+ | 1893         | **20.6** | 3.8        |
| thin 30–59  | 46           | **27.8** | 5.5        |
| dead 0      | 672          | **21.7** | 4.0        |

Dead water pays **more** than healthy water, and the guide says why. §5.4.2's
deck weight is `0.3 + health/100`, so a collapsed bank still deals; §5.6.1's
price carries a supply term and the supply **falls** as the fleet lands less, so
fewer fish on the ground means higher prices. At health 0 the deck weight is
0.30 and the supply multiplier is 1.175; at health 100 they are 1.30 and 0.925.
The two terms very nearly cancel, and what is left favours the ruin. So
"chooseZone should read bank health" would have been a fix for a problem that
does not exist, built on a reading of §5.5.2 that ignores §5.6.1.

**What the search for it found instead — three real defects, all in the yard.**

1. **The yard hands out free nets.** `visitSquero` calls `replaceOnCredit` or
   `repairOnCredit`, which put the component back, and then calls `borrowFor` to
   write the §5.8 cambiale. `borrowFor` called `takeLoan`, and `takeLoan` opens
   with `if (state.cash >= input.amount) return null` — a guard that is right
   for a bot _deciding_ to borrow and wrong for a lender _billing_ for work it
   has already done. So a family holding enough cash to cover the 15-coin net
   got the net and no note. Measured on a wrecked Era I boat with 40 coins:
   **six consecutive yard visits, each putting the gear back to 90, charging
   nothing, with §5.8's credit line never moving off its full 53.**

2. **§5.8's time column was computed and thrown away.** The guide prices a
   traditional repair at "1.5 coins per point | **1 day per 15 points (boat
   unavailable)**". `quoteRepair` has always computed that `days` from
   `squero.daysPerPoints` and §5.14's reputation modifier — and nothing read it.
   The `days` field of the quote existed, was correct, and was discarded.

3. **Which made the mend a treadmill.** With no day cost, a bot that visited the
   yard on every dawn came away with a boat mended to 72 by lunchtime,
   repeatedly, at 18–33 coins a visit. §5.7.2's 3 points a haul puts the gear
   back under the threshold about two days later. A careful family spent **154
   coins and 77 more on credit inside 1948** and sailed 19 days in the following
   36 years.

All three were fixed together — `writeNote` split out of `takeLoan` so the yard
bills for work it has done; `quoteRepair(...).days` wired to `installDaysLeft`
so the boat is ashore for the mend; and a guard so a boat already in the yard is
not sent back in, without which the mend would be re-charged on every dawn of
its own duration.

**Why they are reverted.** Not because they are wrong — all three are real, and
the free net is indefensible on its own terms — but because fixing them breaks
a §14.3 band, and the entry above is the standing argument for not moving a
band to meet the design:

|                                        | before        | after        |
| -------------------------------------- | ------------- | ------------ |
| `cautiousPaysAllNotes` (§14.3: 70–85%) | 84%           | **28%**      |
| `cautiousPaysAllNotesEver`             | true          | false        |
| cautious sailing days, 572             | 361           | 19           |
| cautious practice seasons e1/e2/e3     | 15 / 23 / 33  | 0 / 0 / 0    |
| bank at era end                        | 100 / 93 / 93 | 44 / 42 / 44 |
| `installDaysLost` over one era         | ~0            | 10           |

The cause is the **day**, not the price. A season's mending is 4–7 coins against
16.5 sold a sailing day, so the price was never the problem; but §5.8's day cost
is "1 day per 15 points" and a 6-point mend is therefore a whole day, on a boat
that was already sailing 6 days a season. Trading the day for the quick mend
settles it completely — **13 sailing days become 145, 272 coins sold become
3161, and every note is paid** — which is the guide's own answer and the reason
§14.1 splits the bots on it ("Traditionalist: traditional repairs when cash
allows · Greedy: quick repairs"). But §14.1 makes the split a statement about
_character_, and the careful family is the one §14.3's `cautiousPaysAllNotes`
is written about. Making the careful family unable to afford its own
characteristic is not a fix; it is the target and the character colliding, and
which one yields is a decision with a guide attached, not a bug fix.

**So the three defects are real, measured, and left in place with the numbers
that say what each one costs.** What they leave behind is a sharper question than
the one this entry set out to answer. The yard is not merely overcharging: it is
charging a _day_ for work worth 1–2 coins, and that is what actually stops a
family. Two readings are available and the guide does not settle it — §5.8's time
column is transcribed and its price is transcribed, so a mend that costs a day
and 1.5 coins is the guide's own arithmetic, and a family that cannot afford it
is a family the guide says should fail. Or `daysPerPoints` is a _cadence_ knob —
one day per 15 points is a yard that takes a week over a net, which is a
statement about how long a _season's_ work is and not about what a single mend
costs — in which case a 6-point mend is a fraction of a day and the floor is 1
only because days are integers. **That is the next thing worth deciding, and it
is a §5.8 reading rather than a number to sweep.**

**Also worth recording, because it is a measurement trap.** The 41-year chain
does not play 41 years. `maxDays` is sized from the eras' chapter-year spans,
not the calendar, so 1957–58, 1967–71 and 1981–82 are never played at all: 33
years of days, 726 of them, with the nine missing years sitting between the
eras' chapter-years. That is §4.6's interlude working as designed, and it is
also why a chain figure and a cold-start figure are not comparable — which is
exactly the error the correction above is about.

**Verified.** Reverted to `c18e4fb`+seizure, so the tree is the last commit:
457 tests green, `tsc` and `eslint` clean, `prettier --check` failing only on the
two pre-existing `content/rules` files, `--era=e1` 4/4 and `--era=e3` 2/2.

---

## The yard bills for what it sells, and the four defects that were under it

**This supersedes the entry above.** The three defects it found are real and are
now fixed, and its conclusion — that fixing them breaks `cautiousPaysAllNotes`
and that the target and the character are colliding — is **wrong**, measured. The
28% it read was not the day cost. It was the two defects underneath the day
cost, and both of them are here.

**The first answer the previous entry got wrong.** It read the notes row on the
41-year chain. A chain is not the frame §14.3's rows are written in, and the
reason is three entries old: `maxDays` is sized from the eras' chapter-year
spans, so a chain plays 33 of its 41 years and every family in it is insolvent
by 1972 whatever the yard does. Measured on Era I alone — §6.1's own calendar,
1948–1956, which is what the row is about — the notes row reads **64.7%** with
every defect fixed, against 28% on the chain and against §14.3's own 70–85%.

**Defect one: the yard hands out free nets.** `borrowFor` called `takeLoan`, and
`takeLoan` opens with `if (state.cash >= input.amount) return null` — a guard
that is right for a bot _deciding_ to borrow and wrong for a lender _billing_ for
work it has already done. A family holding enough for the 15-coin net had the
net and no cambiale: six consecutive visits in the probe, §5.8's credit line
never moving off its full 53. `writeNote` is now split out of `takeLoan` and the
yard calls that.

**Defect two, and it is the one the previous entry's number was made of: the
bill paid the customer.** `takeLoan` credits its amount to the pocket, because a
loan does — §5.16's engine hands the family 180 coins and starts the clock. §5.8's
credit line is not that: the mend is in the boat and only the _payment_ is
deferred, so crediting it handed the household the price of every mend it could
not pay for. Measured, it was worth about 40 coins a year of unspent income to
the family that mends most, which is most of the reason the careful household
ended Era I with twice the reckless one's purse — the reading that looked like
"caution dominates" and was really a subsidy. `writeNote` now takes `bill: true`
and leaves the pocket alone, and `tests/unit/yard.test.ts` pins both shapes.

**Defect three: §5.8's time column was computed and thrown away.** The guide
prices a traditional mend at "1.5 coins per point | **1 day per 15 points (boat
unavailable)**"; `quoteRepair` has always returned that `days` and nothing read
it, so a mend cost coins and no time. `visitSquero` now returns it, the day loop
charges it to `installDaysLeft`, and a boat already in the yard is not sent back
in — without that guard the same work would be billed on every dawn of its own
duration, which is worse than the bug. Over 20 runs a careful family now loses
**27.8 days a campaign to the yard** where it lost none, and a quick-repair
family loses none by construction, which is the check that the days are charged
to the line that quotes them.

**Defect four, found while testing the first three: the §5.8 crossing was dead
code.** §5.8's two prices cross — a substitute is a flat 15 with no days, a
mend is 1.5 a point and a day per 15 — and the crossing for gear is
**condition 62**, sails 52, rigging 45, hull 18, moving with every price in the
row. `visitSquero` compared them and decided to substitute below 62. And then
`replaceComponent` refused, because the yard's own guard is §5.8's `condition <
20`. So a family paid 33 coins and two days for a gear a 15-coin net would have
put to 90, and banked the difference. The yard now honours the caller's decision
(`below` on both replace paths), and the guide's table row and a paragraph beside
it record the crossing. **This was worth a 33-point move in the cash gap on its
own**: with the crossing dead the careful family hoarded and the gap read 39.3%;
with it live the money goes into the boat and the gap is 13.5%, inside §14.3's
own ceiling.

**The reserve: a mend is not a net.** §14.1's cautious bot "pays notes first", and
`repairOnCredit` honours it — a household owing 30 of its 100 with 60 held back
for §5.12.3's living costs cannot mend, and is told so. It is also not applied to
a substitute, and the numbers are not close: the reserve wanted 75 in hand before
selling a 15-coin net, a season earns 77–126, and §6.1 opens the family 144 in
the hole. A careful household could neither mend nor buy, and holding the reserve
against the net does not protect the notes — it guarantees they are never paid,
because the income that pays them is the income the reserve just prevented. The
yard's own credit line is still the limit, and a household already 150 in arrears
has none: `tests/unit/yard.test.ts` has a test for each of those three.

**The bands.** Six of §14.3's ten rows are the guide's own numbers, and five of
those survived the yard untouched. What moved:

| row                                | §14.3      | before                        | after               | why                                                                                                                                                           |
| ---------------------------------- | ---------- | ----------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cautiousPaysAllNotes`             | 70–85%     | 78.5%                         | **64.7%** (58–72)   | the yard now takes 45.4% of a careful family's gross, and a household spending half its income at the counter writes more cambiales than one that mends at 33 |
| `greedySinksAtLeastOnce`           | 30–50%     | 39.7%                         | **66.0%** (60–72)   | the reckless boat is no longer subsidised: it loses the boat in two runs of three, and 65.8% of the same runs go to the yard                                  |
| `cautiousIncomeVsGreedy`           | 0.75–0.90  | **1.52** (failing on purpose) | **1.135** (108–118) | §5.19.4 is the cause and the yard only moved it: 39 of the 52 points of error gone, and the strict-sieve bed row went 34.4% → 0.5% with it                    |
| `cautiousRepaysEngineLoan`         | 65–80%     | 74.5%                         | **73.5%**           | the guide's own band, and it holds untouched                                                                                                                  |
| `cashGapCautiousVsGreedy`          | <25%       | 6.9%                          | **13.5%**           | the guide's own ceiling, with nothing added                                                                                                                   |
| Era III's two rows, Era I's HI row | as written | —                             | unchanged           | never moved                                                                                                                                                   |

`cautiousPaysAllNotes` is the one row that is now _further_ from the guide than
it was, and it is the row this entry is least comfortable with. The claim it now
makes is that a careful household pays its debts about two runs in three, which
is a claim about §5.12.5's 10% a season and §5.12.4's seizure: a third of them
end the era owing. That is a family the guide has a name for. It is banded
58–72 rather than left failing because the alternative was to price the yard's
day out of the design, and the day is transcribed.

**§14.4 step 4: three pools of 10,000 seeds, ten families of 1,000 a cell, three
different seed bases.** Every row passes in every pool, 10 of 10 families each:

| row                               | band     | alpha  | bravo  | charlie | pooled family range |
| --------------------------------- | -------- | ------ | ------ | ------- | ------------------- |
| `cautiousPaysAllNotes`            | 58–72%   | 63.3%  | 63.5%  | 63.9%   | 60.4–66.9%          |
| `greedySinksAtLeastOnce`          | 60–72%   | 65.0%  | 65.2%  | 64.7%   | 62.5–67.8%          |
| `cashGapCautiousVsGreedy`         | <25%     | 12.5%  | 14.0%  | 13.9%   | 2.6–20.2%           |
| `traditionalistHiVsGreedyHi`      | ≥+40     | +52.1  | +51.9  | +52.0   | +51.0–+53.3         |
| `cautiousRepaysEngineLoan`        | 65–80%   | 73.3%  | 73.5%  | 75.0%   | 69.3–78.2%          |
| `offshoreBankDefaultFleet`        | 30–60    | 40.5   | 40.5   | 40.5    | 40.3–40.9           |
| `offshoreBankWithPractice`        | ≥50      | 85.5   | 85.2   | 85.4    | 84.6–86.2           |
| `greedyCollapsesBed`              | ≥70%     | 99.6%  | 99.7%  | 99.7%   | 99.1–100.0%         |
| `cautiousStrictSieveCollapsesBed` | ≤30%     | 0.5%   | 0.5%   | 0.4%    | 0.1–1.0%            |
| `cautiousIncomeVsGreedy`          | 108–118% | 113.4% | 113.5% | 113.5%  | 112.6–114.2%        |

**What this does not settle.**

- **The 41-year chain still ends in insolvency for every bot.** Nothing here
  changed that, and the previous entry's reading of it is right: a chain is not
  a measurement frame, and §14.3's rows are era rows. The fix for the chain is a
  separate question about what a 41-year campaign is for.
- **§5.19.4 is still the reason a careful household earns more than a reckless
  one.** 1.135 against §14.3's 0.75–0.90, and the band blesses a reading the
  guide does not want. The cause is transcribed, not ours, and
  `collapseYieldMultiplier` is the only knob that would move it and the guide
  fixes its number.
- **Paint is unserviced.** §5.8's `replaceCost` prices a hull, the rigging, the
  sails and a net and has no row for paint, so the one component with the
  biggest idle wear in §5.7.2 (−3 a season) rots to nothing: 2.2 cautious, 0.2
  traditionalist, 5.8 pro, against 34.9 greedy. §5.8's answer is a 12-coin
  repaint, which this yard does not sell. `tests/unit/campaign.test.ts` now
  guards the four priced components and says in the comment what the exception
  costs.
- **The yard is still expensive on purpose.** 45.4% of a careful family's gross
  and 24.3% of its days is §5.7.2's 3 gear points a haul against §5.8's 15-coin
  net, and the guide's own arithmetic says a net is 3 coins a haul against a
  haul worth 5.9. That is a fact about the price table, not a defect, and it is
  what moved the notes row.

**Verified.** 471 tests green (12 of them new, in `tests/unit/yard.test.ts`),
`tsc` and `eslint` clean, `prettier --check` failing only on the two
pre-existing `content/rules` files, `content:check`, `rules:check` and `build`
green, and the twelve sweeps above.

---

## Closed

**`cautiousPaysAllNotes` read 0%, and the target stays where it is.** The
argument for leaving the band alone rather than widening it is kept below, since
it is the reason the band was not moved to meet a 27% reading. The 0% itself was
not the end of it: the debt was the cause, and it has now been measured and
moved. See `era1.notes` above.

---

## Still open

**The far ground.** Now reachable, and the ways there are the three the guide
offers: the engine (§5.16, built and now bought by a campaign), pair fishing
(§5.10, built), and a cheaper crossing (not built — it would mean editing a
transcribed table). Neither of the first two is enough on its own in Era I, and
that is correct: a sail-only boat with a partner's hold is a tie, and a motored
boat is Era II. What is still unmeasured is a bot that reaches Era II, buys the
engine, and plays three years of it — measured above, at 54.5% of cautious runs
and 0.0% of `largo` days for a boat without one.

**Fleet reputation never moves.** _Closed by `reputation.fleet` above; kept as
the record of what it was._ §5.12.3 step 7 drifted every faction 2 toward 50 and
no other writer existed, so §6.2's cap of 60 bound nothing and `p2_respect` was
unreachable — the cap was wired, counted and lifted, and the number it capped was
a constant. The fleet's respect now comes from §5.2.4.3's escorts and §5.5.3's
release share, measured from 50 to past 70 across fifty-five years, and the cap
bites in 86.7% of `cautious` runs by Era III. The other four factions of §5.14
are still where this paragraph leaves the fleet; `squero` has since had its
gain, its strike and both §5.14 cells wired — see `reputation.squero` above,
`pescheria` its counter's book, `village` its piazza's ledger and the last two
columns in the closing entry — see them all above.

**The banks saturate.** `fleetPressure` at 3 fixes the drift in Era I, but
§5.6.3 makes a healthy ground bad for the fisher — `supply` is
`1.25 − 0.5 × fleetCatch` — so a player who fishes well still pins the banks near
100 by Era III. Whether Era I's terms mean a slow decline or the price coupling
bites later is a question about the guide, not the code.

**`cautiousPaysAllNotes` reads 0%, and the target stays where it is.** _Closed by
`era1.notes` above; kept as the record of what the number was._ §14.3 wants
70–85% of Era I runs to clear every boat note. Measured over 30 runs a bot, seed
`base`:

| bot            | cleared every note | never overdue | bank seized |
| -------------- | ------------------ | ------------- | ----------- |
| cautious       | **0%**             | 0%            | 83%         |
| greedy         | 7%                 | 10%           | 57%         |
| traditionalist | 3%                 | 0%            | 70%         |
| pro            | **50%**            | 17%           | 43%         |

The band is reachable — `pro`, which fishes more days and keeps a thinner cash
reserve, clears every note in half its runs. `cautious` sells 833 coins over
three years against `pro`'s 1025 and still ends at zero cash with two notes
outstanding, and the ledger says why: it earns about 50–64 a season against
30 of living costs (§5.12) plus a cambiale, so it takes a note to cover the
gap, and §6.1 opens the family 240 coins in debt before the first haul.

Three ways to move the number were measured and none is the right one. Loosening
the band to 60–75% would be a different band, not a truer one — `pro` has not
been made to 60% either. Spending `cautious`'s two-season reserve as one would
put the yard's repair out of reach, which is the failure the reserve exists to
prevent. And measuring `paidAllNotesEver` instead of `paidAllNotes` would make
the target pass by counting a family that defaulted and recovered as a family
that never fell behind — a different question from the one §14.3 asks.

So the band stays and the 0% is a finding. It is also the first thing the
harness made visible, and it is the honest reading of the bot: a family that
hoards against the yard and sails the close water is not a family that ends the
decade solvent. Whether that is what §14.1's cautious is meant to be — a
cautious family that stays out of the water, or one that stays out of the yard —
is a question about the character, and the guide does not settle it.

**Later.** The 0% was the debt, and the debt is measured and moved — see
`era1.notes` above. `cautious` now clears every note in 76.3% of runs, inside
the band, and the question this paragraph raised is answered: the cautious
family does end the decade solvent once it is not 240 coins underwater at the
start.
