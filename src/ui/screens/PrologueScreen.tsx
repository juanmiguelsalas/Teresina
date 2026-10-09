/**
 * Prologue: Murano 1948 - Birth of the Teresina (§12.2).
 *
 * Implements the Stitch prologue screen:
 * historical narrative of the 1948 boatyard launch in Murano,
 * Mastro Anzolo dialogue, technical launch specs, and transition to active play.
 */

import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'

export function PrologueScreen(): JSX.Element {
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const initGame = useGameStore((s) => s.initGame)
  const { strings } = useTranslation()

  const handleBeginCampaign = (): void => {
    initGame('teresina-1948', 'e1')
    setActiveTab(AppTab.Game)
  }

  return (
    <div className="w-full flex-1 flex flex-col pt-20 bg-background text-on-surface">
      {/* Top Banner Header */}
      <section className="w-full bg-surface-container border-b border-outline-variant/50 px-4 sm:px-8 py-3 flex items-center justify-between shadow-inner">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[24px]">history</span>
          </div>
          <div>
            <div className="font-heading text-[11px] uppercase tracking-wider text-primary font-bold">
              PROLOGO STORICO • APRILE 1948
            </div>
            <h1 className="font-heading text-lg font-bold text-on-surface tracking-tight">
              Murano 1948: La Nascita del Bragozzo Teresina
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={handleBeginCampaign}
          className="px-5 py-2 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-heading text-xs font-bold tracking-wider uppercase transition-all shadow-md flex items-center gap-2"
        >
          <span>PRENDI IL COMANDO (1952)</span>
          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
        </button>
      </section>

      {/* Main Narrative Stage */}
      <div className="w-full px-4 sm:px-8 py-6 flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Main Visual & Dialogue (8 cols) */}
          <div className="lg:col-span-8 flex flex-col bg-surface-container-low rounded-xl shadow-sm border border-outline-variant/50 overflow-hidden">
            {/* Visual Viewport with Historical Engraving */}
            <div className="relative w-full h-[420px] bg-surface-container-high flex items-center justify-center overflow-hidden">
              <img
                src="/assets/illustrations/squero_murano_1948.webp"
                alt="Cantiere Navale di Murano – Varo del Bragozzo Teresina, 1948"
                className="w-full h-full object-cover object-center block"
                onError={(e) => {
                  e.currentTarget.src =
                    'https://lh3.googleusercontent.com/aida/AEtjO1XY5RXND0wbCIz2UFB43pGb9vqzD94gPKlazKEoB5gxp0zGY-jwBDkjoC07JqGW8Qu-cxSumjU79eNnXHNKZCPxgxXX7J88hOd5ML3GS_S7FYkvJTpw8h8Ob5RuD0M2xS9pXXD_-4iYJut6fyJdneAKgiSDI94acN3hqvzMHVNxfEgjSLSmzJWrq_Ra4C-AkiVgp6U_6cZB6I8Q8s0Rb76Kd8nK9siCAvDpOqCZ3lj51UmPBpESUtXZFuxb'
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

              <div className="absolute top-4 left-4 flex flex-col gap-1 z-10">
                <span className="font-heading text-[11px] uppercase bg-surface/95 text-on-surface px-2.5 py-1 rounded shadow-sm tracking-widest font-bold">
                  SCHEDA SCAFO NO. 14 • CANALE DEGLI ANGELI
                </span>
                <span className="font-sans text-[11px] bg-surface-container-highest/90 text-on-surface-variant px-2.5 py-0.5 rounded">
                  L.F.T: 11.20 M • BAGLIO: 3.15 M
                </span>
              </div>

              <div className="absolute bottom-4 right-4 z-10 bg-surface/95 p-3 rounded-lg shadow-md flex items-center gap-3 backdrop-blur-md border border-outline-variant/40">
                <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
                <div className="flex flex-col">
                  <span className="font-heading text-[11px] uppercase text-primary font-bold">
                    OCCHIO DI PRUA (APOTROPAICO)
                  </span>
                  <span className="font-sans text-xs text-on-surface-variant">
                    Protezione dai banchi di sabbia della laguna
                  </span>
                </div>
              </div>
            </div>

            {/* Dialogue Vignette */}
            <div className="p-6 bg-surface flex flex-col sm:flex-row gap-4 items-start sm:items-center border-t border-outline-variant/40">
              <div className="w-14 h-14 shrink-0 rounded-xl bg-primary flex items-center justify-center text-on-primary shadow-sm">
                <span className="material-symbols-outlined text-[32px]">anchor</span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-heading text-xs uppercase tracking-wider text-secondary font-bold">
                  <span className="text-on-surface">Mastro Anzolo</span>
                  <span>— Maestro d'Ascia a Murano</span>
                </div>
                <p className="font-serif text-sm text-on-surface italic leading-relaxed">
                  «Questa barca ricorderà ogni colpo di mare e ogni mano che la governerà. Trattala con rispetto, Bepi: il rovere asciutto non perdona l'arroganza.»
                </p>
              </div>
            </div>
          </div>

          {/* Tactical Sidebar: Technical Launch Inspection (4 cols) */}
          <div className="lg:col-span-4 flex flex-col justify-between bg-surface-container-low p-6 rounded-xl border border-outline-variant/50 shadow-sm gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-outline-variant/40">
                <span className="font-heading text-xs uppercase tracking-widest text-tertiary font-bold">
                  PERIZIA DI VARO
                </span>
                <span className="font-heading text-[11px] bg-secondary text-on-secondary px-2 py-0.5 rounded font-bold">
                  CONFORME
                </span>
              </div>

              {/* Technical Specs */}
              <div className="space-y-1.5 font-sans text-xs">
                <div className="flex justify-between py-1.5 bg-surface px-3 rounded border border-outline-variant/30">
                  <span className="text-on-surface-variant">Legname Chiglia</span>
                  <span className="text-on-surface font-semibold">Rovere dell'Alpago</span>
                </div>
                <div className="flex justify-between py-1.5 bg-surface px-3 rounded border border-outline-variant/30">
                  <span className="text-on-surface-variant">Fasciame Superiore</span>
                  <span className="text-on-surface font-semibold">Larice del Cadore</span>
                </div>
                <div className="flex justify-between py-1.5 bg-surface px-3 rounded border border-outline-variant/30">
                  <span className="text-on-surface-variant">Pescaggio a Vuoto</span>
                  <span className="text-on-surface font-semibold">0.42 m (Fondo Piatto)</span>
                </div>
                <div className="flex justify-between py-1.5 bg-surface px-3 rounded border border-outline-variant/30">
                  <span className="text-on-surface-variant">Superficie Velica</span>
                  <span className="text-on-surface font-semibold">58 m² (Vele al Terzo)</span>
                </div>
                <div className="flex justify-between py-1.5 bg-surface px-3 rounded border border-outline-variant/30">
                  <span className="text-on-surface-variant">Stiva Pescato</span>
                  <span className="text-on-surface font-semibold">32 Casse Sarde</span>
                </div>
              </div>

              {/* Apotropaic Symbolism */}
              <div className="p-3.5 bg-surface rounded-lg shadow-sm border border-outline-variant/40 space-y-1">
                <div className="font-heading text-[11px] uppercase text-primary font-bold">
                  SEGNO DEL COSTRUTTORE
                </div>
                <p className="font-sans text-xs text-on-surface-variant leading-relaxed">
                  Sotto il madiere prodiero, Mastro Anzolo ha martellato una moneta da 10 Lire del 1947 raffigurante l'olivo e il pegaso. Segno propiziatorio di ritorno in porto.
                </p>
              </div>
            </div>

            {/* Ready to Launch Action */}
            <div className="pt-4 border-t border-outline-variant/40 space-y-2">
              <button
                type="button"
                onClick={handleBeginCampaign}
                className="w-full py-3 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-heading text-xs font-bold uppercase tracking-wider transition-all shadow-md text-center"
              >
                ENTRA IN CAMPAGNA (1952)
              </button>
              <p className="text-center font-sans text-[11px] text-outline">
                Inizia l'avventura generazionale della Teresina.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
