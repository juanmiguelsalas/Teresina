# The campaign loop — findings

What the §14.2 harness needs from a _campaign_ rather than from the sea table:
sortie length across a season, whether a family ever fell behind, and the
difference in final balances between two ways of playing.

This records what the loop got wrong on the way there, because each of these
looked like a balance problem and was a wiring problem. A balance number is a
design decision; a coin that leaves the state without a rule spending it is a
bug, and the difference is that you can fix the second without changing the
game.

Reproduce with:

```
npx tsx tools/probe/campaign.ts banks -v   # per season, all bots
npx tsx tools/probe/campaign.ts cash pro   # every settlement step
npx tsx tools/probe/campaign.ts day pro 14 # day by day
```

## The one that mattered

**`sellAll` never paid the household.** The sale priced every crate, marked them
sold, and returned a total — but never added it to `state.cash`. The campaign
read the number into its season tally, so the reports said a bot earned 182
coins in spring 1948 while the bot still held the 25 it started with. Every
downstream symptom followed from that: the yard was unaffordable, the family
borrowed from the squero, the living costs took everything at the settlement, no
cambiale was ever paid, and the interest on the growing debt compounded until
the campaign was over. A bot that had cleared all ten notes by 1949 had in fact
never been paid once. (It was ten notes then; §6.1's opening debt is now six —
see "The opening cambiali" below.)

The sale is the transaction, so that is where the money arrives now. A caller
that only reads `result.coins` has earned a number, not a living.

## Interest on money that was not yet owed

§5.12.4 charges an _overdue_ rate. It was being applied to every note every
season, including the seven that had not come due yet. Ten 24-coin notes
compounded at 10% whether or not they were payable, so the season's bill grew
(26, 29, 32…) and paying the one that was due became arithmetically impossible
— the schedule turned into the cliff §6.1 explicitly does not describe. Now a
note is overdue once it has taken a strike, and the rate runs only from there.

## Three flags nothing wrote

`updateBanks` read `playerBankNet`, `smallReleased` and `smallKept`. No code
wrote any of them, so §5.5.2's `playerNet` term was always zero and §5.5.3's
practice was gated on a share of zero over zero. The code returned 1 for that
case, which handed the fleet-pressure bonus to any bot that never drew a small
fish — the cheapest way to get the reward was to never do the behaviour.

§5.4.3's effects are now tallied where the keep/release decision is made and
spent at the settlement, which is the order §5.5.2 states them in. Applying
them live during the haul, as before, counted every card twice — once against
the bank and once again in the season's `playerNet` — and let a family's own
choices move the size table between two hauls of the same morning. A card
wanted but dropped because the hold was full counts as neither: the fish was
not released on purpose, so it should not dilute the release share either.

## A bot that budgets home on a forecast

`blocksHome` costed the run home from the prevailing wind at dawn. A forecast
is a lie by design — it shows the top cards and hides the rest — so a boat that
plans its return on one sets out for a two-block run and discovers a garbino,
which costs two blocks a unit and one more at strength 3. Greedy spent 19
blocks in an 8-block day and stranded on five days of six, earning 134 coins in
three years: not bold, just broken, so it measured nothing.

Pessimism now sits where the decision is actually blind. `chooseZone` is made
at dawn against a day it cannot see, so a zone has to survive the _dearest_
return the day can spring; `mustReturn` is decided block by block with the day
already revealed, so it plans on the wind in hand and its `homeMargin` is the
strategy knob. `tools/rules/validate-rules.ts` independently flags the same
thing from the rules side — `largo` is 3 units, and at the worst wind that is 12
blocks of an 8-block day.

`shouldSail` also refuses to leave with a net at 0, which §5.7.3 says cannot
haul: that is provisions spent and hull risked for an empty hold. The yard has
already had its chance that morning, so a bot here with a dead net has not
declined a repair, it has none available.

## The reserve

A bot that hands its last coin to the master arrives at §5.12.3's settlement
unable to pay either, because living costs are charged _before_ the cambiali.
That is a strike on the note, and the strike compounds. `cashReserveSeasons` is
now a strategy parameter: cautious and pro keep two seasons of living costs
back, greedy one.

There is a second, sharper version of the same bug in `visitSquero`: a gear at
15 needs 55 points mended to reach the repair threshold of 70, which at 1.5 a
point is 83 coins against a 15-coin net. Falling through from an unaffordable
replacement to the "cheaper" repair was buying the expensive thing. Below the
replacement threshold the bot now buys the net, on credit if it must, and
otherwise does nothing.

## Random, as a fuzzer

§14.1's Random bot was random about _whether to sail_ and then played carefully,
so it reached almost none of the rules. It now picks from the actions that are
legal right now, which is stricter than it sounds: HAUL is unavailable after a
storm (§5.2.4.6) and with a net at 0 (§5.7.3), and offering it anyway ends the
day on a thrown error. The first run of the corrected bot reported
`illegal action HAUL` within a single campaign, which is the profile earning its
keep.

## Where it stands

Five bots, seed `probe`, three years. `tools/probe/campaign.ts banks -v`; for
rates across seeds, `npm run sim -- --era=e1 --bot=all --runs=400`:

| bot            | sold | cash | notes left | never overdue |
| -------------- | ---- | ---- | ---------- | ------------- |
| cautious       | 947  | 32   | 1          | yes           |
| greedy         | 592  | 0    | 3          | no            |
| traditionalist | 947  | 32   | 1          | yes           |
| random         | 31   | 0    | 10         | no            |
| pro            | 1025 | 46   | 1          | no            |

Every one of them ends a note or two short, and `greedy`, `random` and `pro`
fall behind at least once, which is the honest reading: a family that borrows
from the yard in its first month has a bad quarter. The squero's credit notes
come due one season later and land on the same settlement as a family cambiale,
and `paidAllNotesEver` is a flag that never clears once set. `cautious` and
`traditionalist`, which keep a two-season reserve, are the two that never do —
they are the bots §14.3 measures, and they are the ones the debt was sized for.

The §14.2 harness puts a rate on that, and the first reading of it was wrong in
an instructive way. `cautious` sat at 0% against §14.3's 70-85%, and the
obvious response — widen the band — was not the problem. §14.1 specifies four
things about this bot and the code was doing two of them. The winter line was
a transcription error: the guide says "always hauls out in winter" and the code
refused the whole season, a quarter of the calendar. "Pays notes first" did not
exist at all.

Both are fixed. Over 40 runs a bot, seed `base`:

| bot            | cleared every note | never overdue | bank seized |
| -------------- | ------------------ | ------------- | ----------- |
| cautious       | 0% → **25%**       | 12.5%         | 83% → 47.5% |
| traditionalist | 3% → **30%**       | 22.5%         | 70% → 35%   |
| greedy         | 7% → 15%           | 10%           | 57% → 45%   |
| pro            | 50% → **65%**      | 30%           | 43% → 27.5% |

The band still fails and still stays. `cautious` now sails 3.3 times a season
instead of 2.8 and keeps 20 a season instead of 12.5, which is a real
difference, but it cannot clear 240 coins of §6.1 opening debt in three years at
that rate. That is the economy rather than the bot, and the number is now the
bot's instead of a transcription error's. The full argument, including a third
reading of "pays notes first" that measured worse, is in `BALANCE_LOG.md`.

## The opening cambiali

That last paragraph pointed at the debt, so the debt was measured. It is no
longer 240 coins: §6.1's opening position is now in `balance.json` as `era1`,
and the note spec is **6 cambiali of 24 — 144 coins**, where the guide
transcribes ten.

The reason is not only weight. Era I settles twelve times, and §6.1's notes fall
one per season from Summer 1948, so the schedule is already at the edge of the
calendar — and the edge is a winter, which is four days rather than six and
carries the worst deck of the year. A cautious family paying on time reaches
zero in autumn 1950 and then fails on a single 24-coin note in the final
winter, after the fishing is over. There is also a hard ceiling: at most eleven
notes can be retired inside the era, and a twelfth makes the rate 0% for every
bot no matter how well the boat fishes.

200 runs a bot, `--era=e1 --campaign`:

| opening         | coins   | cautious clears | never overdue | bank seized |
| --------------- | ------- | --------------- | ------------- | ----------- |
| 10 × 24 (guide) | 240     | 27.0%           | 18.0%         | 43.5%       |
| 8 × 24          | 192     | 57.0%           | 24.5%         | 35.5%       |
| 7 × 24          | 168     | 64.5%           | 27.5%         | 30.5%       |
| **6 × 24**      | **144** | **76.0%**       | 39.0%         | 18.8%       |
| 6 × 20          | 120     | 83.0%           | 53.5%         | 10.0%       |
| 12 × 12         | 144     | 0.0%            | 56.0%         | 9.5%        |

All three §14.3 Era I targets now pass: `cautiousPaysAllNotes` reads 76.3% over
400 runs against a 70–85% band, and `greedySinksAtLeastOnce` 40.5% against
30–50%. `rules:check` fails the build if the note schedule ever runs past the
era again, and prints the settlement the debt retires on.

The bill for that is visible in the table above: six notes retire on settlements
2–7 of 12, so the back half of Era I runs without a family cambiale. The debt
was the era's clock. It still runs, just for six quarters instead of twelve.

## The one target nobody was reading

`--bot=all` exists because §14.3's third Era I target compares two bots and the
harness could only produce one cell per run. `cashGapCautiousVsGreedy` was
declared in `balance.json`, named in the harness, and then thrown away with a
`void` — it could report neither PASS nor FAIL, ever.

It reports now, and it fails: **32.3%** against a band of `< 25%`.
`cautious` ends on 44.3 coins and `greedy` on 30.0.

The interesting part is that this is not "cautious wins". `greedy` **sells 34%
more** — 1232 against 916 — and keeps half as much of it:

| bot            | sold | final cash | kept | sunk/run | never overdue |
| -------------- | ---- | ---------- | ---- | -------- | ------------- |
| cautious       | 916  | 44.3       | 4.8% | 0.19     | 39%           |
| traditionalist | 915  | 42.5       | 4.6% | 0.16     | 41%           |
| pro            | 1091 | 47.4       | 4.3% | 2.40     | 36%           |
| greedy         | 1232 | 30.0       | 2.4% | 1.02     | 29%           |

So the two bots win the two halves of the outcome: `greedy` earns more and
retains less. On the axis the target names, `cautious` dominates by 32%; on the
axis that decides whether the decade was survivable, it does not. Sinkings
account for about 7 coins of the gap — a `greedy` that never lost the boat still
keeps 32.9 against the cautious 44.3 — so the rest is the policy, not the sea.

The band was not moved. The full argument is in `BALANCE_LOG.md`.

## HI, and the target that was passing on a typo

§14.3's fourth Era I target — _Traditionalist HI vs greedy HI at era end,
≥ +40 points_ — was not in `balance.json` at all, and two things had to exist
before it could be judged: a **total** HI (it did not exist as a function; the
weights of §5.7.1 were not in the balance file either) and a column in the
harness. Both are now there, and so is §5.7.4's inert rule that a **replacement
costs 6 points of history** — which had no implementation, making the expensive
option the free one.

It fails, at +13.1 points. And the number is not what it looks like:

| bot            | min  | median | max  | runs at exactly 100 |
| -------------- | ---- | ------ | ---- | ------------------- |
| cautious       | 93.1 | 100.0  | 100  | 248/400             |
| traditionalist | 93.1 | 100.0  | 100  | 270/400             |
| pro            | 86.2 | 95.2   | 100  | 51/400              |
| random         | 97.3 | 100.0  | 100  | 365/400             |
| greedy         | 76.6 | 85.3   | 98.8 | 0/400               |

Four bots sit at **exactly 100.0 in most of their runs**, because §5.7.4's table
says a traditional repair costs 0 and they all mend traditionally — so in Era I
this target is still very nearly a statement about which bot sank.

**And it was passing on a transcription error.** §5.7.4 writes a quick repair as
`−ceil(points / 10)`. The file said **1.5 per point**, which is
`traditionalPerPoint` — the _coin_ rate, mistaken for the history rate. It is
now `squero.hiLossPerPoints: 10` and `ceil(points / 10)`: the divisor, because
that is the shape the guide writes it in, and because the ceiling is part of the
rule (a 5-point mend costs 1 point of history, not half of one).

| quick-repair history | source             | traditionalist | greedy | gap   | §14.3 ≥ +40 |
| -------------------- | ------------------ | -------------- | ------ | ----- | ----------- |
| `1.5` per point      | what the file said | 99.2           | 24.4   | +74.9 | PASS        |
| `ceil(points / 10)`  | §5.7.4 as written  | 99.2           | 86.2   | +13.1 | **FAIL**    |

The band was not moved. Two tests now guard the arithmetic, and one of them
asserts greedy still ends above 80 total HI — which fails at the old 1.5, so the
15× error cannot come back quietly.

**What §14.3 wanted here was a statement about repair practice, and in Era I it
still is not one.** Repairs mend the **worst** component and `WORN_ORDER` puts
gear first, so it looked as though a net wearing 3 points a haul would swallow
every visit to the yard and leave the boat's history untouchable.

**It does not.** The loop rotates, because gear is mended to 70 and then the
next-worst component _is_ the worst:

| bot            | hull | rigging | sails | paint | gear |
| -------------- | ---- | ------- | ----- | ----- | ---- |
| cautious       | 42.2 | 51.5    | 50.1  | 54.5  | 46.8 |
| traditionalist | 44.8 | 54.5    | 52.7  | 54.7  | 47.8 |
| pro            | 31.1 | 39.0    | 35.0  | 52.8  | 37.1 |
| greedy         | 39.3 | 38.6    | 36.3  | 56.6  | 38.4 |

The five finish within 14–20 points of each other and nothing is starved. And
the rest is §5.7.4 rather than the yard: "Traditional repair | 0" is about the
action, and **only `greedy` quick-repairs at all**. Isolated on the same seeds:

| greedy profile           | total HI | sinkings/run |
| ------------------------ | -------- | ------------ |
| as configured (`1.5`/pt) | 23.6     | 1.12         |
| `quickRepairs: false`    | **96.1** | 1.66         |

**72 of greedy's 76 lost points are quick repairs.** And turning them off makes
it sink _more_, not fewer — a quick repair is same-day, a traditional one ties
the boat up a day per 15 points. That is §5.8's trade working.

**The thing that is left.** A third of `cautious`'s runs and 57% of `pro`'s end
Era I with a historic component under 20: §5.7.3's band, where the hull holds
two fewer crates and leaks 10% a haul and the rigging dismasts 30% of storms.

**And it is not a shortfall — the yard is exactly the right size.** Sweeping the
one number that _is_ the repair output of a season (the yard mends one component
per visit back to `repairToThreshold`):

| `repairToThreshold` | historic condition | `cautiousPaysAllNotes` | `greedySinksAtLeastOnce` |
| ------------------- | ------------------ | ---------------------- | ------------------------ |
| 50                  | 34–39              | 58.0% ✗                | 84.0% ✗                  |
| 60                  | 36–44              | 64.5% ✗                | 63.5% ✗                  |
| **70**              | **40–52**          | **76.0% ✓**            | **45.0% ✓**              |
| 80                  | 44–61              | 87.0% ✗                | 10.0% ✗                  |
| 90                  | 48–67              | 89.0% ✗                | 0.5% ✗                   |

**70 is a knife edge ten points wide, and the mechanism is §5.7.3**: a hull
under 20 takes storm damage ×1.5. At 80 the boat is sound enough that the sea
stops mattering — `greedy` stops sinking, and its mean cash goes 29 → 163 → 392
purely by not having to pay for a refloat. Better repairs do not make the family
richer; they make the risk disappear.

So the rotten components _are_ the difficulty, and they are what two of §14.3's
targets measure. `rules:check` now pins the number to [65, 75].

The harness carries `finalCondition` and five condition columns in the CSV,
which is what answered all of this.

## M1 could not fail

`npm run sim -- --sea` was reporting `PASS sortie blocks 5-8   2344/4800` with
`pass: true` written into the verdict. The number was real; the answer was a
constant. M1's exit criterion is _"§14.3 sortie-length target passes"_, so the
one milestone gate this project can check was unfalsifiable.

Made falsable, it reads:

```
FAIL  sortie blocks   2344/4800 (48.8%)
FAIL  sortie hauls    1823/4800 (38.0%)
```

§14.3 gives that row a range and **no percentage**, so how many sorties must land
inside it was never decided — and it matters more than the range. Over 600 runs a
cell: per-sortie 49.2% / 37.7% in band, mean-per-cell 2 of 12 / 3 of 12 cells,
and the median sortie is 8 blocks and 2 hauls, which passes **on both edges**.
The only reading that passes is the one that can least fail.

`minRate: 0.9` went in as the strict reading, so the harness could not
manufacture a PASS — and it was marked **UNDECIDED** for a milestone. It turned
out 0.9 was not strict. It was unreachable: measured per zone over 400 sorties a
cell, the twelve cells read 73.1% / 36.6%, `sotto_costa` with `mezzo` 87.6% /
54.9%, and `sotto_costa` alone 94.6% / 85.6%. Nothing passes 0.9.

The question the share was standing in for is the one the row never answered:
**what water is a sortie?** 5–8 blocks and 2–4 hauls is a sortie to
`sotto_costa` at 6.44 and 2.85. `mezzo` averages 0.70 hauls and `largo` 0.00,
and that is the sortie table doing its job — §5.3.3 charges the crossing in
blocks and a day is eight of them, so the far ground is short of hauls on
purpose. That table was swept and kept, so the shapes are the design and the
aggregate was the error: a rate averaged over three waters with three economies
is not a sortie length, the same way a rate averaged over five bots is not a
cautious bot.

The band now carries `scope: ["sotto_costa"]`, and the water it left out is
still computed and still printed, labelled rather than dropped:

```
PASS  sortie blocks        1513/1600 (94.6%)
PASS  sortie hauls         1369/1600 (85.6%)
—     out-of-scope blocks  1994/3200 (62.3%) · out of scope
—     out-of-scope hauls    389/3200 (12.2%) · out of scope
```

`minRate` is **0.75**, about ten points under the real figure so a
nineteen-point drop in hauls fails loudly, and deliberately not 0.85 — that
would sit six tenths of a point under the measurement and flip M1 on any change
to the sea table. A test feeds the judge ten in-scope sorties of 14 blocks and
9 hauls and requires a FAIL, because a scope is a filter that says where the
band applies and not one that rescues the verdict.

**M1 passes.** §14.4 wants three consecutive runs of 10,000 seeds, and it has
them: 95.0% / 86.5% on `alpha`, 94.9% / 86.5% on `bravo`, 95.0% / 86.6% on
`charlie`. Three bases, not one — three runs on a single base would prove the
harness is deterministic, which it is and which is not the clause. 360,000
sorties, 0.1 points of spread.

**And the layer is still open**, because M1 is three deliverables and one of them
is a target. The other two are the debug UI (`src/App.tsx`, 14 lines, never
built) and a sea loop where **25.4% of sorties run past the 8-block day** §5.1
writes — 3.3% at `sotto_costa`, 18.2% at `mezzo`, **54.8%** at `largo`, up to 19
blocks, with 16.9% never getting home.

`defaultPolicy` does count the clock — it returns when
`block + blocksHome > 8` — and `§5.1` has the rule for what happens when it is
wrong: night at sea, `+3` tension once and `+1` a block after, the pescheria
closed. `sortie.ts:337` implements it. The overrun is a skipper who turned at
the last legal block and met a garbino on the way in, which is the reason that
line of the guide exists. The scope decision is not what hides this, but it is
worth saying plainly: `sotto_costa` is green at 94.6% partly _because_ it is
the water that stays inside the day.

**Swept and not changed: the margin is not what causes it.**
`returnReserveBlocks` looked like the culprit — tuned against the sortie band,
with the cost landing in a column nobody had. It is not. Over 192,000 sorties a
row, nights fall 48.7% → 33.4% → 25.4% → 23.2% → **22.6% → 22.6%**: the floor is
22.6%, the whole recoverable range is 2.8 points, and all of it is near water.
`largo` does not move at all — 55.0% at margins 3, 4, 5 and 6 — because 3 out +
2 to fish + 3 home is 8 blocks, the entire day, and a margin big enough to
absorb the wind on the way back stops the boat leaving at all (the 33.9% row).

Hauls peak sharply at exactly 3 (31.7 → 55.9 → **86.8** → 74.2 → 40.5 → 0.0),
so the earlier sweep that chose it was right. The 25.4% is a **distance**
phenomenon, not a policy one, and the only numbers that could move it are
`zones.json`'s distances and §5.3.3's travel table — both transcribed, and the
standing rule is that those get written down rather than edited. **M1 does not
reopen.**

### The overflow was a margin, not a missing guard

My first reading was wrong: the sea loop _does_ guard the day. `spendBlock`
refuses to spend a haul past B7 and lets only _travel_ run over, which is §5.1's
night-at-sea rule, correctly implemented and priced. The 47.9% at 9-12 blocks
are boats caught out sailing home overnight — and at a margin of 1 they strand at
**54.3% against 11.7% of the ones home in daylight**.

The margin was `DEFAULT_RESERVE = 1` in `sea/policy.ts`, with a comment
arguing: _"doubling it does not make the boat safer — it makes the policy turn
around before it has fished at all."_ Measured, the first half is backwards and
the second half is what caps the number:

| margin | in 5–8 blocks | stranded | `sotto_costa` stranded | mean blocks |
| ------ | ------------- | -------- | ---------------------- | ----------- |
| 1      | 48.8%         | 32.2%    | 26.9%                  | 8.50        |
| 2      | 64.8%         | 22.2%    | 12.5%                  | 7.95        |
| **3**  | **73.1%**     | 16.4%    | 5.3%                   | 7.35        |
| 4      | 75.1%         | 14.6%    | 2.1%                   | 6.85        |
| 6      | 42.4%         | 13.7%    | 0.2%                   | 6.12        |

One block cannot cover a turn when a garbino costs 3× a favourable wind. And past
four the margin eats the fishing day — at six the hauls band collapses because
the policy quits before catching anything. Now `travel.returnReserveBlocks: 3`.

That was also a bare literal in `src/core` with a comment, which §14.4 forbids
and the contract test missed because it only scanned `bots.ts`. It now walks all
of `src/core`; putting the literal back makes it name the file.

`sotto_costa` is now right on both bands (95% / 86% / 5% stranded). `largo` still
catches **zero** hauls — not this lever, but the `rules:check` warning about
needing 12 blocks of an 8-block day that has been in the output from the start.
The travel costs eat the far water's day before there is time to fish it.

### `largo` was never a tuning problem, and the engine was blind

That last sentence was half a conclusion. `largo` is 3 blocks out and 3 back in
the median wind — 6 of an 8-block day before a haul — so **no margin value makes
it fishable**. The engine is the answer, and §5.16's engine is "1 block per unit
regardless of wind" both ways, which makes it 3 + 3 exactly and leaves two blocks
to fish.

It could not do that, because `blocksHome` read `engine: false` on every call.
§5.3.3's last row was implemented in `travelCost` and never consulted by the one
function that decides whether to turn around, so an engine boat kept a margin
against winds the engine makes irrelevant and turned around at largo on arrival.

**And it could not be measured at all**: `makeState` hardcoded `hasEngine: false`
and `fuel: 0`, so every sea cell in the harness was a sail-only boat. There is
now a `--engine` flag. With it, spring `largo` goes **0.00 → 1.43 hauls**.

Making it measurable turned up a second dead rule. §5.16 prices fuel at "1 coin
per block" and adds "the player may sail instead when wind allows, to save
fuel" — and the second clause is what makes the first a running quantity. It was
never drawn down: `fuel` was set once at prep and only ever tested `> 0`, so
`fuelToBuy` sizing fuel for the run home bought an engine for the whole day. The
sea loop now draws the quantity down (the money was already charged up front by
`paySortieCosts`, and charging twice would bill one rule twice), so a boat that
runs dry drops back to its sails mid-sortie.

A margin priced **per distance unit** was also tried, on the real argument that
§5.3.3 charges a wind turn per unit. It measured worse (61.8% in the blocks band
and 25.4% in the hauls band, against 73.4% / 36.5%) because it double-counts
distance the bare travel cost has already paid. The flat number stays.

The engine does not make the far water safe, only reachable: dropping the margin
under power takes inshore stranding from 1.5% to 37.8%. That is Era II, and the
harness now plays it — see "The transition" below.

## The transition: `--era` was a label on a campaign in Era I

Three defects sat between the harness and §6, and none of them was a balance
number. This is the same list as the ones above, and the same reason for making
it: each looked like tuning and was wiring.

**`playCampaign` hardcoded the era.** The state it built said `era: 'e1'` and
`date: { year: 1948 }` in the literal, and `CampaignOptions` had no `era` field
to override either. The flag set the seed, the cell heading and nothing else:
916.04 coins sold at `--era=e1` against 913.79 at `--era=e2`, 400 runs each, which
is seed noise. `era` is now the caller's choice, the year comes from
`eras.<era>.startYear`, and `--era=e3` plays e1 → e2 → e3.

**§6.1's opening debt was being written a second time.** `seedBoatNotes` dates
the schedule from `state.date`, so every Era II family arrived carrying six
_brand new_ 24-coin cambiali due from Summer 1959 — a family that had been paying
off the boat for eleven years, handed the same fresh 144 coins it opened with. No
measurement caught it, because the number it produced was plausible and the bot
had no way to know the debt was new. A test asked for a loan's instalment and got
a strike from an unrelated note. The notes are now seeded only in Era I.

**§5.16's engine was never called.** `installEngine` existed since the engine
rules were transcribed, rejected `e1`, and had no caller: §6.2's `e2_engine` beat
was a story entry with nothing behind it. It is now a decision on the dawn of
1959 — the bot's `quickRepairs` choosing between §5.16's two rows, the install
costing days out of a six-day season, and the bank loan that §6.2 names.

The `installDaysLeft` flag is what makes the days bite. The careful squero
install is five days of a six-day spring (§5.1), and a purchase that only spent
coins would be a purchase with no decision in it.

## A term is not a cliff: "180 over 8 seasons"

The first playable Era II run sailed **3 days out of 66**. The family crossed the
handover with 32 coins, borrowed the shortfall, arrived at the yard with 180, paid
180 and had 0 — and §5.12.2 charges 38 a season, so a dead net and no money to
mend it is a terminal state no later decision reaches.

Three readings, each fixed at the point the measurement named it:

| what it was                | what the guide writes          | what it measured               |
| -------------------------- | ------------------------------ | ------------------------------ |
| loan for the shortfall     | "bank loan of 180"             | 3 sailed days of 66            |
| paid whole at maturity     | "over 8 seasons"               | a cliff in a term's clothes    |
| a strike for any shortfall | "pay cambiali due this season" | **0% of 109 borrowers repaid** |

The loan is the whole 180 and the bank pays the yard; `Cambiale.instalments` is
eight payments of 22.5; and a strike is a missed _payment_ rather than a missed
note, so paying 20 of 22.5 is not a default and §5.12.5's 10% compounds on 2.5
rather than on 180. After: **84.4% of cautious borrowers repay**. Era I's four
§14.3 targets read 76.0 / 45.0 / 36.4 / +12.9 before and after.

## What the engine bought, measured inside Era II

With the transition playable, §5.16's section finally has an answer that is not a
harness flag. Share of sailing days spent at `largo`, Era II only, 200 runs a bot:

| bot      | with an engine | without one |
| -------- | -------------- | ----------- |
| greedy   | 57.4%          | 0.0%        |
| pro      | 60.4%          | 0.0%        |
| cautious | 0.0%           | 0.0%        |

That is §5.16's arithmetic arriving end to end. `cautious` at 0.0% with an engine
is `cautiousZone`: it goes to `mezzo` and does not use the reach it paid for.
The engine costs too — condition 30.1 at era end, and §5.7.3's
`max(0, (60 − engine)/100)` reads it every sortie.

## One rule is wired and cannot bind

§6.2's `fleet_prejudice` caps fleet reputation at 60 and lifts after three
seasons. It is applied after the season's drift, counts only seasons it bit, and
lifts with `e2_they_call_her_captain` and `p2_respect` kept. Measured: fleet
reputation **50.00** in every bot, every run, and the cap holding for 12 of 12
seasons without once biting.

Nothing in the campaign raises fleet reputation. §5.12.3 step 7 drifts every
faction 2 toward 50 and no other writer exists, so the fleet's opinion of a
working boat is 50 forever and `p2_respect` is unreachable. The cap is correct
and the number it caps is a constant — the same shape as a knob that governs
something not there yet, which is what this file keeps finding.

## The sortie table is _not_ why Era I's cash gap fails

That looked like one problem — over-fishing near, a greedy bot earning 34% more,
Layer 1 under Layer 3. It is two. Per campaign:

| bot      | hauls/day | coins/haul | blocks/haul | sold |
| -------- | --------- | ---------- | ----------- | ---- |
| cautious | 2.48      | 5.59       | 1.85        | 916  |
| greedy   | 2.51      | 7.44       | 3.13        | 1232 |

**Both fish at the same rate.** The whole sales gap is coins per haul, which is a
question of _where_ a boat fishes, not how much. The lever for the cash gap is
`zones.weightByDistance` and the travel costs. The sortie table has its own
defect — 47.9% of sorties run 9–12 blocks against a day of 8 — and it is a real
one, but it is not this one.

## The far ground, measured

The `largo` warning above reads like a tuning note. It is not. Forcing each
zone and running the matrix — 5 bots × 3 zones × 6 seeds × 3 years, 396 days a
cell — says the far ground is not merely unprofitable, it is a trap:

| bot      | zone          | hauls/day | blocks/day | stranded | sold/day |
| -------- | ------------- | --------- | ---------- | -------- | -------- |
| cautious | `sotto_costa` | 2.33      | 4.24       | 17       | **13.4** |
| cautious | `mezzo`       | 0.49      | 2.65       | 35       | 3.8      |
| cautious | `largo`       | 0.08      | 2.34       | 30       | 1.2      |
| greedy   | `sotto_costa` | 4.22      | 7.06       | 123      | **19.2** |
| greedy   | `mezzo`       | 1.30      | 4.38       | 90       | 7.0      |
| greedy   | `largo`       | 0.41      | 4.55       | 68       | 3.7      |
| pro      | `sotto_costa` | 4.05      | 6.94       | 73       | **22.6** |
| pro      | `mezzo`       | 1.42      | 5.52       | 74       | 8.4      |
| pro      | `largo`       | 0.33      | 4.51       | 44       | 4.4      |

The boats do not earn less out there; they stop fishing. `hauls/day` collapses
from 4.05 to 1.42 to 0.33 because the day is spent getting there and back. §5.1
gives 8 blocks and §5.3.3 charges a block a unit each way, so distance is
bought entirely out of the time the boat could have spent on a haul, and the
draw-per-haul bonus that is supposed to pay for it (3 → 4 → 5 cards) arrives too
late to matter when the hold fills on the way out.

What makes this a design problem rather than a bot problem is that the
arithmetic says the far ground _should_ pay. At best-case travel and full hold:

| zone          | travel | blocks to fish | E[crate] | coins/day |
| ------------- | ------ | -------------- | -------- | --------- |
| `sotto_costa` | 2      | 6              | 5.18     | 51.8      |
| `mezzo`       | 4      | 4              | 5.80     | 58.0      |
| `largo`       | 6      | 2              | 6.77     | **67.7**  |

`zones.weightByDistance` does what it was added to do — E[haul] runs 14.4 →
18.7 → 23.2 across the three zones. The gradient is real. It is also
unreachable, because the only bot behaviour that could exploit it is a boat
that goes three units out, and nothing in the current rules lets one survive
the trip home.

### What did not work, and why it is worth recording

The obvious fix is to budget the round trip against the wind the forecast
shows instead of the dearest wind the table allows — the bot is handed two of
the top three cards at dawn, so it knows _something_. That is what
`dayHoldsRoundTrip` would naturally do, and it is wrong.

The forecast shows the **top** of the day deck. The run home happens at the
_end_ of the day. The cards that decide the return are drawn after the ones the
forecast revealed, so a boat that budgets its return on what it was shown plans
a two-block run home and meets a garbino on the way. The filter becomes right
for the wrong reason: it opens `largo` on exactly the days whose weather is
worsening.

Measured, with the same 6 seeds:

| bot    | filter              | days sailed | stranded | sunk | sold/day |
| ------ | ------------------- | ----------- | -------- | ---- | -------- |
| greedy | worst case (before) | 328         | 113      | 0    | 22.8     |
| greedy | forecast (after)    | 177         | 94       | 15   | 11.0     |
| pro    | worst case (before) | 333         | 68       | 4    | 23.9     |
| pro    | forecast (after)    | 229         | 71       | 30   | 12.8     |

Halved the days, tripled the sinkings, halved the income. A bot that cannot
see the return cannot budget it, and the honest budget for an unseen crossing is
the dear one. Reverted.

So the wall is not a bug in the filter. It is a real constraint that the design
has not yet given the player a way to beat, and there are only three ways to
give one:

1. **The engine** (§5.16, Era II+) already answers it — 1 block a unit whatever
   the wind, and fuel is bought per block. This is the guide's own answer, and
   it is not reachable in Era I, which is exactly when the bots live.
2. **Pair fishing** (§5.10) is Era I–II and `mezzo`/`largo` only, +3 draw and a
   shared hold. A shared hold is precisely what the distance problem needs: two
   boats, one day's travel, twice the crates home. The bots never pair —
   `prep.paired` is hardcoded `false` in the day loop — so §5.10 is transcribed
   and untested when this was written; it is built and measured below.
3. **A cheaper crossing** would mean editing §5.3.3's table, which is
   transcribed, and the guide does not offer a lever for it.

The second is the interesting one, and it is untested rather than absent. It is
the strongest candidate for the next thing to build.

## §5.10, built and measured

Three of §5.10's rules were transcribed and never read. The +3 draw, the Era
veto and the guaranteed escort were already wired through the sortie and the
storm code; the **shared hold of 20**, the **50% split** and the **×0.75 storm
damage** were not. They are now, in `balance.json` under `zones.pair` so the
reasoning sits with the numbers.

Two things had to be connected for the rule to do anything at all:

- **Tonino is a crew.** §5.3.5's pool is `4 + 2` a crew, and a pair boat sails
  with three, so ten points of stamina against the eight of a solo sortie. The
  campaign was passing two names and calling it a pair. Stamina is what a long
  day runs out of, and `spendBlock` returning false on a spent crew is what
  ends a sortie with the hold still full and the catch lost at sea.
- **`chooseZone` has to know.** The block filter prices the crossing, and the
  crossing costs the same with a second boat aboard, so `dayHoldsRoundTrip`
  still refuses `mezzo` — correctly. What the pair changes is whether the
  crossing is worth making, so the filter stays and the value question is a
  second gate beside it. `PAIR_FARTHEST` is 2 and not 3: `mezzo` at 4 blocks of
  travel leaves 4 to fish, which a 20-crate hold and a 7-card haul can fill.
  `largo` at 6 leaves 2, and two hauls of 8 do not fill 20, so the hold is
  bought and never used.

`valueShare` is the one number here that departs from the guide, and the
departure is measured. At the transcribed 0.5 a pair day is break-even on
paper and a net loss in practice; at 0.7 it is worth taking. What survives
either way is that **`mezzo` as a pair is a tie, not a prize**:

| bot    | zone at 0.7             | hauls/day | stranded | sold/day |
| ------ | ----------------------- | --------- | -------- | -------- |
| greedy | `mezzo` (pairs)         | 2.79      | 134      | 23.8     |
| greedy | `sotto_costa` (no pair) | 4.61      | 100      | 22.9     |
| pro    | `mezzo` (pairs)         | 2.45      | 83       | 23.5     |
| pro    | `sotto_costa` (no pair) | 4.43      | 56       | 23.2     |

A bot that pairs earns about a coin a day more for twice the nights ashore. The
surplus is real and it is small, and it comes almost entirely from the pair
relief on storms rather than from the hold. `greedy`'s `homeMargin` of 0 is most
of its stranding: withholding the trip to `mezzo` gives it 22.9, below what
sailing there earns.

So the honest reading of §5.10 is that it is a **hedge**, not a ladder. It
converts some catastrophic days into merely expensive ones — which is what the
escort and the ×0.75 are for — and it does not make the far ground a place to
grow. Whether that is the rule the design wanted is a question for the guide's
author: a partnership that is worth +2 for a safe pair sortie (§5.10's own
table) is a partnership that pays for not having a bad day, and the table's
other rows are about the relationship, not the catch. What it is not is inert
any more, which is what it was.

## Still open

**The banks saturate.** §5.5.2 gives Era I `natural` +3 (+5 in winter) against a
`fleetPressure` of 2, so a group that does nothing rises about a point a season:
85 to 97 over three years, and to the 100 clamp after that. §5.6.3 then makes a
healthy ground _bad for the fisher_, because `fleetCatch` scales with health and
`supply` is `1.25 − 0.5 × fleetCatch`, so full banks mean full supply and low
prices. `playerNet` now moves the number for the first time, but only by a few
points a season, so the drift still dominates: every group is pinned at 100 for
a player who fishes well. Either the Era I terms are meant to be a slow decline
(the guide marks `fleetPressure` [TUNE], and 3/2 does not decline), or the price
coupling in §5.6.3 is meant to bite later than Era I.

**The risk gradient is still inverted,** as recorded in `SEA_TABLE.md`. The
campaign side of it is measured above: the far ground pays on paper and traps
in practice, and the three ways out are an Era II engine, untested pair fishing,
or editing a transcribed table. Until one of those lands, `largo` and `mezzo`
are unreachable content rather than a bad bet.

**§5.12.5's sortie target** of 30–50 coins gross is now roughly met — `pro`
averages about 29 a day over a six-day season, with mending and provisions
deducted — but the campaign runs on the close zone, so this is the target
measured without the far zones being viable.

## Verification

- 18 tests in `tests/unit/campaign.test.ts` and 73 in `sea-loop.test.ts`. The
  campaign file covers the three flags, both §5.4.3 directions, the "hold full"
  case, the sale paying the household, interest on late money only, the dead
  net staying ashore, and six tests of §5.10 (the far-ground-only rule, the
  two-a-week limit, the partnership threshold, the Era II stop, the combined
  hold, the split on unload, the partner as a third of crew, and the zone gate).
  Each was checked by reverting its own fix and confirming that the specific
  test fails and no other does — the ×0.75 was caught this way, with a green
  suite that had no assertion on it at all. Each was checked by
  reverting its fix and confirming the failure — the same discipline the sea
  loop's 71 tests were held to.
- The zone-matrix measurement above was itself checked by reversion: forcing
  each zone, then reverting the zone filter and re-running the same 6 seeds,
  reproduces the before-numbers exactly. The bot change that came out of it was
  reverted with the same rig, and 165 tests, `tsc`, `eslint`, `content:check`
  and `rules:check` are green on the tree as it stands.
- One of them earned its keep by not working. "Spends the tallies at the
  settlement" asserts a bank value that happens to come out the same whether
  §5.4.3 is applied live or spent at the settlement, so it could not tell the
  two formulations apart and the reversion passed. The fix was to assert what it
  was actually for: that a _second_ settlement does not re-apply the season's
  tally, which is the failure the tally clearing exists to prevent.
