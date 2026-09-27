# Balance log

§14.4 step 3: _"Keep a `BALANCE_LOG.md` with each change, reason and result."_
Every entry is one edit to `balance.json`, with the measurement that justified
it and what the measurement said afterwards.

Reproducing any line below:

```bash
npm run sim -- --era=e1 --bot=<bot> --runs=2000 --seed=base
npm run sim -- --sea --runs=200
```

§14.4 step 4 closes a layer only when its targets pass three consecutive runs of
10,000 seeds. **No layer is closed.** Every entry here is a single measurement.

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

## Still open

**The far ground.** `mezzo` and `largo` pay on paper and trap in practice. Three
ways out, none built: the Era II engine (§5.16, already the guide's own answer),
pair fishing (built, and not enough on its own), or editing §5.3.3's table,
which is transcribed.

**The banks saturate.** `fleetPressure` at 3 fixes the drift in Era I, but
§5.6.3 makes a healthy ground bad for the fisher — `supply` is
`1.25 − 0.5 × fleetCatch` — so a player who fishes well still pins the banks near
100 by Era III. Whether Era I's terms mean a slow decline or the price coupling
bites later is a question about the guide, not the code.

**`cautiousPaysAllNotes` reads 0%.** The §14.3 target wants 70–85% of Era I runs
to clear every boat note, and no run in 40 does. The family starts in debt (ten
cambiali of 24 against 25 in cash, §6.1) and `paidAllNotesEver` is a flag that
never clears once set, so one bad season is a permanent fail. Whether that is
the target §14.3 means — a family that recovers, or one that never falls behind
— is a design question, and it is the first one the harness makes visible.
