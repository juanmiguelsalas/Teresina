/**
 * Campaign diagnostics.
 *
 * Three views of the same runs, for the questions `sea:sim` cannot answer
 * because they are questions about a campaign rather than a sea table:
 *
 *   tsx tools/probe/campaign.ts banks -v   bank health and money per season
 *   tsx tools/probe/campaign.ts cash pro   every settlement step for one bot
 *   tsx tools/probe/campaign.ts day pro 14  day by day for the first N days
 */
import { playCampaign } from '../../src/core/campaign/campaign.js'
import { BOT_IDS, PROFILES, type BotId } from '../../src/core/campaign/bots.js'

const [command = 'banks', who = 'pro', extra] = process.argv.slice(2)
const asBotId = (s: string): BotId => ((BOT_IDS as string[]).includes(s) ? (s as BotId) : 'pro')
const fmt = (b: Record<string, number>): string =>
  [b.coastal, b.pelagic, b.offshore].map((v) => (v ?? 0).toFixed(0)).join('/')

const run = (bot: BotId, years: number, maxDays?: number) =>
  playCampaign({ seed: 'probe', bot, years, maxDays }, PROFILES[bot])

function banks(): void {
  for (const bot of BOT_IDS) {
    const r = run(bot, 3)
    const last = r.seasons.at(-1)
    console.log(
      bot.padEnd(16),
      'bank',
      fmt(r.finalBank).padEnd(12),
      'cash',
      r.finalCash.toFixed(0).padStart(5),
      'sold',
      String(r.totalGross).padStart(5),
      'outst',
      String(last?.settlement.outstandingNotes ?? 0).padStart(3),
      r.paidAllNotesEver ? 'no-overdue' : 'OVERDUE  ',
      r.aborted ?? '',
    )
    if (command !== 'banks' || extra !== '-v') continue
    for (const s of r.seasons) {
      const step = s.settlement.steps.find((x) => x.step === 'interest')
      console.log(
        '  ',
        `${s.season[0]}${String(s.year).slice(2)}`.padEnd(5),
        'bank',
        fmt(s.bankAfter).padEnd(12),
        'cash',
        s.endingCash.toFixed(0).padStart(5),
        'sold',
        String(s.earnedCoins).padStart(5),
        'spent',
        String(s.spentCoins).padStart(5),
        'out',
        String(s.settlement.outstandingNotes).padStart(3),
        'paid',
        String(s.settlement.notesPaid).padStart(4),
        'int',
        String(Math.round(step?.amount ?? 0)).padStart(4),
      )
    }
  }
}

function cash(bot: BotId): void {
  const r = run(bot, 3)
  for (const s of r.seasons) {
    console.log(
      `${s.season} ${s.year}`.padEnd(12),
      'days',
      String(s.days).padStart(2),
      'sorties',
      String(s.sorties).padStart(2),
      'cash',
      s.endingCash.toFixed(0).padStart(5),
      '|',
      s.settlement.steps.map((x) => `${x.step}=${Math.round(x.amount)}`).join(' '),
    )
  }
  console.log('never overdue:', r.paidAllNotesEver, ' final cash:', r.finalCash.toFixed(0))
}

function day(bot: BotId): void {
  const limit = Number(extra ?? 30)
  const r = run(bot, 1, limit)
  console.log('day  s blk haul sold  rep  cr  fix   ten  end      zone         cash')
  for (const d of r.days) {
    console.log(
      `${d.date.season[0]}${d.date.day}`.padEnd(4),
      d.sailed ? 'Y' : '.',
      String(d.blocks).padStart(2),
      String(d.hauls).padStart(4),
      String(d.soldCoins).padStart(4),
      String(d.repairCoins).padStart(4),
      String(d.repairCredit).padStart(3),
      (d.repaired ?? '-').padStart(4),
      String(d.visibleTension ?? '-').padStart(4),
      d.endedAt.padEnd(9),
      String(d.zone ?? '-').padEnd(11),
      d.cash.toFixed(0).padStart(5),
    )
  }
  console.log('sold', r.totalGross, ' cash', r.finalCash.toFixed(0))
}

if (command === 'banks') banks()
else if (command === 'cash') cash(asBotId(who))
else if (command === 'day') day(asBotId(who))
else console.error(`unknown command: ${command}`)
