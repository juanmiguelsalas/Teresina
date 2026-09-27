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
never been paid once.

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

Five bots, seed `probe`, three years:

| bot            | sold | cash | notes left | never overdue |
| -------------- | ---- | ---- | ---------- | ------------- |
| cautious       | 813  | 0    | 1          | no            |
| greedy         | 808  | 0    | 7          | no            |
| traditionalist | 813  | 0    | 1          | no            |
| random         | 15   | 0    | 13         | no            |
| pro            | 1048 | 30   | 0          | no            |

Every one of them falls behind at least once, which is the honest reading: a
family that borrows from the yard in its first month has a bad quarter. `pro`
ends with no debt at all, having taken two strikes on its way — the squero's
credit notes come due one season later and land on the same settlement as a
family cambiale, and `paidAllNotesEver` is a flag that never clears once set.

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
