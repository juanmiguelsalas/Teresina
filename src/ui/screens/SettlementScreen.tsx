/**
 * Season settlement (Stitch: "Season Settlement & Interlude").
 *
 * Quarterly ledger, deductions, and the interlude narrative.
 */

import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import {
  Button,
  ButtonSize,
  ButtonWidth,
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  SectionLabel,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

export function SettlementScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const report = useGameStore((s) => s.settlementReport)
  const finishSettlement = useGameStore((s) => s.finishSettlement)
  const { strings } = useTranslation()

  const { season, year } = game.date
  const seasonName = strings.common.seasons[season] ?? season

  const netIncome = report ? report.net : 0
  const grossRevenue = report ? report.net + report.livingPaid + report.notesPaid : 0
  const householdExp = report ? report.livingPaid : 0
  const cambialiPaid = report ? report.notesPaid : 0
  const creditorName = game.notes[0]?.creditor
    ? `${strings.settlement.creditorLabel} ${game.notes[0].creditor}`
    : strings.settlement.noDueDebt

  const seasonalNarrative =
    strings.settlement.seasonalInterludes[season] ?? strings.settlement.seasonalInterludes.winter

  const handleAdvanceSeason = (): void => {
    finishSettlement()
  }

  return (
    <div className="stack gap-space-lg">
      <div className="row flex-wrap">
        <div>
          <p className="kicker">{strings.settlement.adRegKicker}</p>
          <h1 className="heading-1">
            {strings.settlement.title} • {seasonName} {year}
          </h1>
          <p className="muted mt-space-xs">{strings.settlement.subtitle}</p>
        </div>
        <Chip tone={ChipTone.Teal} icon="account_balance_wallet">
          {strings.settlement.netBalance}: {netIncome >= 0 ? '+' : ''}
          {netIncome.toFixed(1)} {strings.common.coins}
        </Chip>
      </div>

      <div className="grid gap-space-lg xl:grid-cols-[5fr_7fr]">
        <Card tone={CardTone.Raised} className="stack">
          <SectionLabel icon="menu_book">{strings.settlement.ledgerSteps}</SectionLabel>

          <div className="card-inset">
            <div className="row section-label mb-space-sm">
              <span>{strings.settlement.catchRevenue}</span>
              <span>{strings.settlement.grossProceeds}</span>
            </div>
            <div className="row-divided text-sm">
              <span>{strings.settlement.marketQuay}</span>
              <strong className="num">+{grossRevenue.toFixed(1)} M</strong>
            </div>
          </div>

          <div>
            <p className="section-label mb-space-sm">{strings.settlement.deductionsTitle}</p>
            <div className="card">
              <div className="row-divided">
                <div>
                  <p className="font-bold">{strings.settlement.livingPaid}</p>
                  <p className="muted">{strings.settlement.householdLiving}</p>
                </div>
                <strong className="num text-error">-{householdExp.toFixed(1)} M</strong>
              </div>
              <div className="row-divided">
                <div>
                  <p className="font-bold">{strings.settlement.notesSettled}</p>
                  <p className="muted">{creditorName}</p>
                </div>
                <strong className="num text-error">-{cambialiPaid.toFixed(1)} M</strong>
              </div>
            </div>
          </div>

          <div className="row rounded-lg bg-surface-container p-space-md">
            <span className="section-label">{strings.settlement.treasury}</span>
            <span className="num text-lg font-bold">
              {game.cash} {strings.common.coins}
            </span>
          </div>
        </Card>

        <div className="stack">
          <Card tone={CardTone.Raised} className="overflow-hidden p-0">
            <figure className="plate m-0 max-w-4xl aspect-plate w-full mx-auto rounded-none border-0">
              <img
                src="/assets/illustrations/mending_nets_1952.webp"
                alt={strings.settlement.interludePlateAlt}
                className="plate-img rounded-none"
                {...PLATE_IMG_PROPS}
              />
              <figcaption className="plate-caption">
                {strings.settlement.interludePlateCaption}
              </figcaption>
            </figure>

            <div className="stack gap-space-sm p-space-lg">
              <h2 className="heading-3 flex items-center gap-space-xs">
                <Icon name="ac_unit" className="text-tertiary" />
                {strings.settlement.interludeTitle.replace('%{season}', seasonName)}
              </h2>
              <p className="lead">{seasonalNarrative.text}</p>
              <blockquote className="quote m-0">{seasonalNarrative.quote}</blockquote>
            </div>
          </Card>

          <Button
            size={ButtonSize.Large}
            width={ButtonWidth.Block}
            icon="arrow_forward"
            onClick={handleAdvanceSeason}
          >
            {strings.settlement.nextSeasonBtn}
          </Button>
        </div>
      </div>
    </div>
  )
}
