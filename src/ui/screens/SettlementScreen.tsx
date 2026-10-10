/**
 * Season settlement (Stitch: "Season Settlement & Interlude").
 *
 * Quarterly ledger, deductions, and the interlude narrative.
 */

import { AppTab, useGameStore } from '../../app/store.js'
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
  const grossRevenue = report
    ? report.net + report.livingPaid + report.notesPaid
    : 0
  const householdExp = report ? report.livingPaid : 0
  const cambialiPaid = report ? report.notesPaid : 0
  const creditorName = game.notes[0]?.creditor
    ? `Creditore: ${game.notes[0].creditor}`
    : 'Nessun debito scaduto'

  const handleAdvanceSeason = (): void => {
    finishSettlement()
  }

  return (
    <div className="stack gap-space-lg">
      <div className="row flex-wrap">
        <div>
          <p className="kicker">Reg. Nautico Adriatico Settentrionale // Chiusura stagionale</p>
          <h1 className="heading-1">
            {strings.settlement.title} • {seasonName} {year}
          </h1>
          <p className="muted mt-space-xs">{strings.settlement.subtitle}</p>
        </div>
        <Chip tone={ChipTone.Teal} icon="account_balance_wallet">
          {strings.settlement.netBalance}: {netIncome >= 0 ? '+' : ''}{netIncome.toFixed(1)} {strings.common.coins}
        </Chip>
      </div>

      <div className="grid gap-space-lg xl:grid-cols-[5fr_7fr]">
        <Card tone={CardTone.Raised} className="stack">
          <SectionLabel icon="menu_book">{strings.settlement.ledgerSteps}</SectionLabel>

          <div className="card-inset">
            <div className="row section-label mb-space-sm">
              <span>Voce Entrata Pescato</span>
              <span>Provento Lordo</span>
            </div>
            <div className="row-divided text-sm">
              <span>Pescheria &amp; Aste del Porto</span>
              <strong className="num">+{grossRevenue.toFixed(1)} M</strong>
            </div>
          </div>

          <div>
            <p className="section-label mb-space-sm">Deduzioni &amp; Oneri Vincolati</p>
            <div className="card">
              <div className="row-divided">
                <div>
                  <p className="font-bold">{strings.settlement.livingPaid}</p>
                  <p className="muted">Spese quotidiane del focolare</p>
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
                alt="Rammendo Reti lungo il Canal Lombardo"
                className="plate-img rounded-none"
                {...PLATE_IMG_PROPS}
              />
              <figcaption className="plate-caption">
                Canal Lombardo • Rammendo e asciugatura delle grandi reti di canapa
              </figcaption>
            </figure>

            <div className="stack gap-space-sm p-space-lg">
              <h2 className="heading-3 flex items-center gap-space-xs">
                <Icon name="ac_unit" className="text-tertiary" />
                Interludio di {seasonName}
              </h2>
              <p className="lead">
                Con le prime nebbie di Novembre le paranze riposano in banchina. Bepi e i figli
                ispezionano ogni maglia di canapa, stendendo pece e sugheri nuovi lungo la banchina
                di pietra.
              </p>
              <blockquote className="quote m-0">
                «Il mare dell'Adriatico concede le sue ricchezze solo a chi sa custodire la barca
                nel silenzio dell'inverno.»
              </blockquote>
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
