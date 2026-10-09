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

const PLACEHOLDER_NET = 14.2
const PLACEHOLDER_GROSS = 68.0
const PLACEHOLDER_HOUSEHOLD = 30.0
const PLACEHOLDER_NOTES = 24.0
const QUAY_SALES = 18.0

export function SettlementScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const report = useGameStore((s) => s.settlementReport)
  const finishSettlement = useGameStore((s) => s.finishSettlement)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

  const { season, year } = game.date
  const seasonName = strings.common.seasons[season] ?? season

  const netIncome = report ? report.net : PLACEHOLDER_NET
  const grossRevenue = report
    ? report.net + report.livingPaid + report.notesPaid
    : PLACEHOLDER_GROSS
  const householdExp = report ? report.livingPaid : PLACEHOLDER_HOUSEHOLD
  const cambialiPaid = report ? report.notesPaid : PLACEHOLDER_NOTES

  const handleAdvanceSeason = (): void => {
    finishSettlement()
    setActiveTab(AppTab.SeaTable)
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
          {strings.settlement.netBalance}: +{netIncome.toFixed(1)} {strings.common.coins}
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
            <div className="row-divided text-sm">
              <span>Vendita al Molo &amp; Cestaiole</span>
              <strong className="num">+{QUAY_SALES.toFixed(1)} M</strong>
            </div>
          </div>

          <div>
            <p className="section-label mb-space-sm">Deduzioni &amp; Oneri Vincolati</p>
            <div className="card">
              <div className="row-divided">
                <div>
                  <p className="font-bold">{strings.settlement.livingPaid}</p>
                  <p className="muted">Legna da faggio, farina, farmacia</p>
                </div>
                <strong className="num text-error">-{householdExp.toFixed(1)} M</strong>
              </div>
              <div className="row-divided">
                <div>
                  <p className="font-bold">{strings.settlement.notesSettled}</p>
                  <p className="muted">Creditore: Mastro Anzolo di Murano</p>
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
                L'Interludio d'Autunno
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
