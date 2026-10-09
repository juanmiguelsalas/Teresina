import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

export function SettlementScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const report = useGameStore((s) => s.settlementReport)
  const finishSettlement = useGameStore((s) => s.finishSettlement)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

  const { season, year } = game.date
  const seasonName = strings.common.seasons[season] ?? season

  const netIncome = report ? report.net : 14.2
  const grossRevenue = report ? report.net + report.livingPaid + report.notesPaid : 68.0
  const householdExp = report ? report.livingPaid : 30.0
  const cambialiPaid = report ? report.notesPaid : 24.0

  const handleAdvanceSeason = (): void => {
    finishSettlement()
    setActiveTab(AppTab.SeaTable)
  }

  return (
    <div className="desk-viewport flex-col padding-md">
      {/* Top Banner: Seasonal Closure */}
      <section className="flex flex-between flex-center padding-bottom-sm border-bottom-line w-full flex-wrap gap-sm">
        <div className="flex flex-col">
          <div className="flex flex-center gap-xs">
            <span className="hint text-xs font-serif uppercase">
              REG. NAUTICO ADRIATICO SETTENTRIONALE // CHIUSURA STAGIONALE
            </span>
            <span className="text-soft">•</span>
            <span className="font-serif text-xs font-bold text-ink">CANAL LOMBARDO • BELLARIA</span>
          </div>
          <h1 className="font-title text-xl margin-none text-ink uppercase">
            Bilancio di Chiusura Stagionale • {seasonName} {year}
          </h1>
          <p className="hint text-xs font-serif margin-none margin-top-xs">
            Rammendo delle reti di canapa, saldo delle cambiali e calafatura dello scafo prima delle
            bise invernali.
          </p>
        </div>

        <div className="chip-pouch font-tabular text-sm">
          <span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>
          <span>
            Esito Trimestre: <strong>+{netIncome.toFixed(1)} Monete</strong>
          </span>
          <WaxSealBadge label="SALDO" color={WaxSealColor.Emerald} size={WaxSealSize.Small} />
        </div>
      </section>

      {/* Main Container Grid */}
      <div className="w-full max-w-6xl mx-auto padding-md-y flex flex-col gap-md">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-md items-start">
          {/* Left Panel: Financial Ledger (5 cols) */}
          <div className="xl:col-span-5 flex flex-col gap-sm">
            <ParchmentCard variant={ParchmentVariant.Standard} className="flex flex-col gap-sm">
              <div className="flex flex-between flex-center border-bottom-line padding-bottom-xs">
                <div>
                  <span className="hint text-xs font-serif uppercase block">
                    LIBRO DEI CONTI // CAPITOLO III
                  </span>
                  <h2 className="font-serif text-sm font-bold margin-none uppercase">
                    Estratto Contabile Trimestrale
                  </h2>
                </div>
                <WaxSealBadge label="DOC" color={WaxSealColor.Gold} size={WaxSealSize.Small} />
              </div>

              {/* Revenue */}
              <ParchmentCard variant={ParchmentVariant.Aged} className="space-y-xs padding-xs">
                <div className="flex flex-between font-serif text-xs text-soft font-bold uppercase">
                  <span>Voce Entrata Pescato</span>
                  <span>Provento Lordo</span>
                </div>
                <div className="space-y-xs font-serif text-xs">
                  <div className="flex flex-between padding-xs border-line rounded-sm">
                    <span>Pescheria & Aste del Porto</span>
                    <strong className="font-tabular text-ink">+{grossRevenue.toFixed(1)} M</strong>
                  </div>
                  <div className="flex flex-between padding-xs border-line rounded-sm">
                    <span>Vendita al Molo & Cestaiole</span>
                    <strong className="font-tabular text-ink">+18.0 M</strong>
                  </div>
                </div>
              </ParchmentCard>

              {/* Deductions and Expenses */}
              <div className="space-y-xs">
                <span className="hint text-xs font-serif uppercase font-bold block">
                  Deduzioni & Oneri Vincolati
                </span>
                <ParchmentCard
                  variant={ParchmentVariant.Dispatch}
                  className="space-y-xs padding-xs font-serif text-xs"
                >
                  <div className="flex flex-between items-center padding-xs border-bottom-line">
                    <div>
                      <span className="font-bold block">Casa & Focolare Famiglia</span>
                      <span className="hint text-xs">Legna da faggio, farina, farmacia</span>
                    </div>
                    <strong className="font-tabular text-warn">-{householdExp.toFixed(1)} M</strong>
                  </div>

                  <div className="flex flex-between items-center padding-xs">
                    <div>
                      <span className="font-bold block">Cambiale Chiglia Teresina</span>
                      <span className="hint text-xs">Creditore: Mastro Anzolo di Murano</span>
                    </div>
                    <strong className="font-tabular text-warn">-{cambialiPaid.toFixed(1)} M</strong>
                  </div>
                </ParchmentCard>
              </div>

              {/* Final Balance */}
              <div className="chip-pouch font-tabular flex flex-between flex-center text-xs">
                <span className="uppercase font-bold">Riserva Liquida Disponibile:</span>
                <span className="font-bold text-ink text-sm">{game.cash} Monete</span>
              </div>
            </ParchmentCard>
          </div>

          {/* Right Panel: Net Mending Illustration & Interlude Narrative (7 cols) */}
          <div className="xl:col-span-7 flex flex-col gap-sm">
            <ParchmentCard
              variant={ParchmentVariant.Standard}
              className="overflow-hidden padding-none flex flex-col"
            >
              {/* Illustration Viewport */}
              <div className="canvas-viewport relative w-full h-[300px] overflow-hidden">
                <img
                  src="/assets/illustrations/mending_nets_1952.webp"
                  alt="Rammendo Reti lungo il Canal Lombardo"
                  className="w-full h-full object-cover block"
                  onError={(e) => {
                    e.currentTarget.src =
                      'https://lh3.googleusercontent.com/aida/AEtjO1Xkx817n_JcmMaK4f3qi4nyVgWm7_1rf7QHVmSwr2bXAh4M4kXR3vopSIKFfx84By1lg8Wnml_eikpcOcOzAjU7GvrkN0JDMvRp9bQ0OrIkOqpX-iyvuE9afpw-fUz5FrwE5Fd38Nl84Y8tJpxTk4gBA_7ZP0e6_XkrD2JOyUleTdX45xK4P1hG5Pu38O1sny8otd9zyDNrrbQg91vzUl6MapeUMUyMYLNBAu3KmjPMxBEDBuShP3d8Sm-g'
                  }}
                />
                <div className="absolute bottom-2 left-2 chip-pouch font-serif text-xs">
                  Canal Lombardo • Rammendo e asciugatura delle grandi reti di canapa
                </div>
              </div>

              {/* Interlude Narrative */}
              <div className="padding-md space-y-xs font-serif text-xs text-soft leading-relaxed border-top-line">
                <h3 className="font-title text-sm margin-none text-ink">L'Interludio d'Autunno</h3>
                <p className="margin-none">
                  Con le prime nebbie di Novembre le paranze riposano in banchina. Bepi e i figli
                  ispezionano ogni maglia di canapa, stendendo pece e sugheri nuovi lungo la
                  banchina di pietra.
                </p>
                <p className="font-cursive text-md text-ink margin-top-xs margin-bottom-none">
                  «Il mare dell'Adriatico concede le sue ricchezze solo a chi sa custodire la barca
                  nel silenzio dell'inverno.»
                </p>
              </div>
            </ParchmentCard>

            {/* Advance Button */}
            <BrassButton
              variant={BrassButtonVariant.Primary}
              size={BrassButtonSize.Large}
              onClick={handleAdvanceSeason}
              fullWidth
            >
              CONCLUDI IL TRIMESTRE & AVANZA ALLA PROSSIMA STAGIONE →
            </BrassButton>
          </div>
        </div>
      </div>
    </div>
  )
}
