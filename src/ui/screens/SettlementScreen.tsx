/**
 * Season Settlement & Interlude Screen (§12.7).
 *
 * Implements the Stitch Season Settlement layout:
 * - Quarterly financial accounting ledger (Catasto del Pescato, spese casa, cambiali)
 * - Net mending engraving illustration at Canal Lombardo
 * - Family interlude narrative & crew shares
 * - Transition to next season / dawn.
 */

import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'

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
    <div className="w-full flex-1 flex flex-col pt-20 bg-background text-on-surface">
      {/* Top Banner: Seasonal Closure */}
      <section className="w-full bg-surface-container border-b border-outline-variant/50 px-4 sm:px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-inner">
        <div className="flex flex-col space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-heading text-[11px] uppercase tracking-widest text-tertiary font-bold">
              REG. NAUTICO ADRIATICO SETTENTRIONALE // CHIUSURA STAGIONALE
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            <span className="font-heading text-[11px] text-on-surface-variant font-bold">
              CANAL LOMBARDO • BELLARIA
            </span>
          </div>
          <h1 className="font-heading text-xl md:text-2xl font-bold text-on-surface tracking-tight uppercase">
            Bilancio di Chiusura Stagionale <span className="text-primary">•</span> {seasonName}{' '}
            {year}
          </h1>
          <p className="font-sans text-xs text-on-surface-variant">
            Rammendo delle reti di canapa, saldo delle cambiali e calafatura dello scafo prima delle
            bise invernali.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-surface-container-lowest px-4 py-2.5 rounded-xl border border-outline-variant/40 shadow-sm self-start md:self-auto">
          <div className="w-9 h-9 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container">
            <span className="material-symbols-outlined text-[20px]">account_balance_wallet</span>
          </div>
          <div className="flex flex-col">
            <span className="font-heading text-[10px] uppercase text-outline font-semibold">
              Esito Trimestre
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-heading text-sm font-bold text-primary">
                +{netIncome.toFixed(1)} Monete
              </span>
              <span className="font-heading text-[10px] px-1.5 py-0.5 bg-primary/10 text-primary font-bold rounded">
                Saldo Netto
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Container Grid */}
      <div className="w-full px-4 sm:px-8 py-6 flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Financial Ledger (5 cols) */}
          <div className="xl:col-span-5 flex flex-col gap-4">
            {/* Cartographic Archival Ledger Card */}
            <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/50 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-outline-variant/30">
                <div>
                  <span className="font-heading text-[10px] uppercase tracking-wider text-tertiary font-bold">
                    LIBRO DEI CONTI // CAPITOLO III
                  </span>
                  <h2 className="font-heading text-sm font-bold text-on-surface uppercase">
                    Estratto Contabile Trimestrale
                  </h2>
                </div>
                <span className="material-symbols-outlined text-outline text-[22px]">
                  history_edu
                </span>
              </div>

              {/* Revenue */}
              <div className="bg-surface-container-low p-3 rounded-lg space-y-2">
                <div className="flex justify-between items-center font-heading text-[11px] text-outline uppercase font-bold">
                  <span>Voce Entrata Pescato</span>
                  <span>Provento Lordo</span>
                </div>
                <div className="space-y-1.5 font-sans text-xs">
                  <div className="flex justify-between py-1 bg-surface-container-lowest px-2.5 rounded border border-outline-variant/30">
                    <span className="font-medium text-on-surface">Pescheria & Aste del Porto</span>
                    <span className="font-heading font-bold text-on-surface">
                      +{grossRevenue.toFixed(1)} M
                    </span>
                  </div>
                  <div className="flex justify-between py-1 bg-surface-container-lowest px-2.5 rounded border border-outline-variant/30">
                    <span className="font-medium text-on-surface">Vendita al Molo & Cestaiole</span>
                    <span className="font-heading font-bold text-on-surface">+18.0 M</span>
                  </div>
                </div>
              </div>

              {/* Deductions and Expenses */}
              <div className="space-y-2">
                <span className="font-heading text-[11px] tracking-wider text-outline uppercase font-bold">
                  Deduzioni & Oneri Vincolati
                </span>
                <div className="bg-surface-container-low p-3 rounded-lg divide-y divide-outline-variant/30 space-y-2 font-sans text-xs">
                  <div className="pt-1 flex justify-between items-center">
                    <div>
                      <span className="font-medium text-on-surface block">
                        Casa & Focolare Famiglia
                      </span>
                      <span className="text-[11px] text-on-surface-variant">
                        Legna da faggio, farina, farmacia
                      </span>
                    </div>
                    <span className="font-heading font-bold text-primary">
                      -{householdExp.toFixed(1)} M
                    </span>
                  </div>

                  <div className="pt-2 flex justify-between items-center">
                    <div>
                      <span className="font-medium text-on-surface block">
                        Cambiale Chiglia Teresina
                      </span>
                      <span className="text-[11px] text-on-surface-variant">
                        Creditore: Mastro Anzolo di Murano
                      </span>
                    </div>
                    <span className="font-heading font-bold text-primary">
                      -{cambialiPaid.toFixed(1)} M
                    </span>
                  </div>
                </div>
              </div>

              {/* Final Balance */}
              <div className="p-3 bg-surface-container rounded-lg flex justify-between items-center font-heading text-xs">
                <span className="uppercase text-outline font-bold">
                  Riserva Liquida Disponibile:
                </span>
                <span className="font-bold text-primary text-sm">{game.cash} Monete</span>
              </div>
            </div>
          </div>

          {/* Right Panel: Net Mending Illustration & Interlude Narrative (7 cols) */}
          <div className="xl:col-span-7 flex flex-col gap-4">
            <div className="bg-surface-container-low rounded-xl overflow-hidden border border-outline-variant/50 shadow-sm flex flex-col">
              {/* Illustration Viewport */}
              <div className="relative w-full h-[320px] bg-surface-container-high overflow-hidden">
                <img
                  src="/assets/illustrations/mending_nets_1952.webp"
                  alt="Rammendo Reti lungo il Canal Lombardo"
                  className="w-full h-full object-cover object-center"
                  onError={(e) => {
                    e.currentTarget.src =
                      'https://lh3.googleusercontent.com/aida/AEtjO1Xkx817n_JcmMaK4f3qi4nyVgWm7_1rf7QHVmSwr2bXAh4M4kXR3vopSIKFfx84By1lg8Wnml_eikpcOcOzAjU7GvrkN0JDMvRp9bQ0OrIkOqpX-iyvuE9afpw-fUz5FrwE5Fd38Nl84Y8tJpxTk4gBA_7ZP0e6_XkrD2JOyUleTdX45xK4P1hG5Pu38O1sny8otd9zyDNrrbQg91vzUl6MapeUMUyMYLNBAu3KmjPMxBEDBuShP3d8Sm-g'
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-4 text-white font-heading text-xs font-bold drop-shadow">
                  Canal Lombardo • Rammendo e asciugatura delle grandi reti di canapa
                </div>
              </div>

              {/* Interlude Narrative */}
              <div className="p-5 space-y-3 font-sans text-xs text-on-surface-variant leading-relaxed">
                <h3 className="font-heading text-sm font-bold text-on-surface">
                  L'Interludio d'Autunno
                </h3>
                <p>
                  Con le prime nebbie di Novembre le paranze riposano in banchina. Bepi e i figli
                  ispezionano ogni maglia di canapa, stendendo pece e sugheri nuovi lungo la
                  banchina di pietra.
                </p>
                <p className="italic font-serif text-on-surface">
                  «Il mare dell'Adriatico concede le sue ricchezze solo a chi sa custodire la barca
                  nel silenzio dell'inverno.»
                </p>
              </div>
            </div>

            {/* Advance Button */}
            <button
              type="button"
              onClick={handleAdvanceSeason}
              className="w-full py-4 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-heading text-xs font-bold uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2"
            >
              <span>CONCLUDI IL TRIMESTRE & AVANZA ALLA PROSSIMA STAGIONE</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
