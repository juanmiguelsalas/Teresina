import { AppTab, useGameStore } from '../../app/store.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

export function PrologueScreen(): JSX.Element {
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const initGame = useGameStore((s) => s.initGame)

  const handleBeginCampaign = (): void => {
    initGame('teresina-1948', 'e1')
    setActiveTab(AppTab.Game)
  }

  return (
    <div className="desk-viewport flex-col padding-md">
      {/* Top Banner Header */}
      <section className="flex flex-between flex-center padding-bottom-sm border-bottom-line w-full">
        <div className="flex flex-center gap-sm">
          <WaxSealBadge label="1948" color={WaxSealColor.Vermilion} size={WaxSealSize.Medium} />
          <div>
            <span className="hint block text-xs font-serif uppercase">
              PROLOGO STORICO • APRILE 1948
            </span>
            <h1 className="font-title text-xl margin-none text-ink">
              Murano 1948: La Nascita del Bragozzo Teresina
            </h1>
          </div>
        </div>

        <BrassButton
          variant={BrassButtonVariant.Primary}
          size={BrassButtonSize.Medium}
          onClick={handleBeginCampaign}
        >
          PRENDI IL COMANDO (1952) →
        </BrassButton>
      </section>

      {/* Main Narrative Stage */}
      <div className="w-full max-w-6xl mx-auto padding-md-y flex flex-col gap-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-md items-stretch">
          {/* Main Visual & Dialogue (8 cols) */}
          <div className="lg:col-span-8 flex flex-col gap-sm">
            <ParchmentCard
              variant={ParchmentVariant.Standard}
              className="overflow-hidden padding-none"
            >
              {/* Visual Viewport with Historical Engraving */}
              <div className="canvas-viewport relative w-full h-[380px] overflow-hidden">
                <img
                  src="/assets/illustrations/squero_murano_1948.webp"
                  alt="Cantiere Navale di Murano – Varo del Bragozzo Teresina, 1948"
                  className="w-full h-full object-cover block"
                  onError={(e) => {
                    e.currentTarget.src =
                      'https://lh3.googleusercontent.com/aida/AEtjO1XY5RXND0wbCIz2UFB43pGb9vqzD94gPKlazKEoB5gxp0zGY-jwBDkjoC07JqGW8Qu-cxSumjU79eNnXHNKZCPxgxXX7J88hOd5ML3GS_S7FYkvJTpw8h8Ob5RuD0M2xS9pXXD_-4iYJut6fyJdneAKgiSDI94acN3hqvzMHVNxfEgjSLSmzJWrq_Ra4C-AkiVgp6U_6cZB6I8Q8s0Rb76Kd8nK9siCAvDpOqCZ3lj51UmPBpESUtXZFuxb'
                  }}
                />
                <div className="absolute top-2 left-2 chip-pouch font-serif text-xs">
                  SCHEDA SCAFO NO. 14 • CANALE DEGLI ANGELI (L.F.T: 11.20 M)
                </div>

                <div className="absolute bottom-2 right-2 chip-captain font-serif text-xs">
                  OCCHIO DI PRUA (APOTROPAICO)
                </div>
              </div>

              {/* Dialogue Vignette */}
              <div className="padding-md border-top-line flex gap-sm items-center">
                <WaxSealBadge label="AZ" color={WaxSealColor.Gold} size={WaxSealSize.Large} />
                <div>
                  <div className="font-serif text-xs font-bold uppercase text-soft">
                    Mastro Anzolo — Maestro d'Ascia a Murano
                  </div>
                  <p className="font-cursive text-md text-ink margin-top-xs margin-bottom-none leading-relaxed">
                    «Questa barca ricorderà ogni colpo di mare e ogni mano che la governerà.
                    Trattala con rispetto, Bepi: il rovere asciutto non perdona l'arroganza.»
                  </p>
                </div>
              </div>
            </ParchmentCard>
          </div>

          {/* Tactical Sidebar: Technical Launch Inspection (4 cols) */}
          <div className="lg:col-span-4 flex flex-col justify-between">
            <ParchmentCard
              variant={ParchmentVariant.Aged}
              className="flex-1 flex flex-col justify-between"
            >
              <div className="space-y-sm">
                <div className="flex flex-between flex-center border-bottom-line padding-bottom-xs">
                  <span className="font-serif text-xs uppercase font-bold text-soft">
                    PERIZIA DI VARO
                  </span>
                  <WaxSealBadge
                    label="CONFORME"
                    color={WaxSealColor.Emerald}
                    size={WaxSealSize.Small}
                  />
                </div>

                {/* Technical Specs */}
                <div className="space-y-xs font-serif text-xs">
                  <div className="flex flex-between padding-xs border-line rounded-sm">
                    <span className="text-soft">Legname Chiglia:</span>
                    <strong>Rovere dell'Alpago</strong>
                  </div>
                  <div className="flex flex-between padding-xs border-line rounded-sm">
                    <span className="text-soft">Fasciame Superiore:</span>
                    <strong>Larice del Cadore</strong>
                  </div>
                  <div className="flex flex-between padding-xs border-line rounded-sm">
                    <span className="text-soft">Pescaggio a Vuoto:</span>
                    <strong>0.42 m (Fondo Piatto)</strong>
                  </div>
                  <div className="flex flex-between padding-xs border-line rounded-sm">
                    <span className="text-soft">Superficie Velica:</span>
                    <strong>58 m² (Vele al Terzo)</strong>
                  </div>
                  <div className="flex flex-between padding-xs border-line rounded-sm">
                    <span className="text-soft">Stiva Pescato:</span>
                    <strong>32 Casse Sarde</strong>
                  </div>
                </div>

                {/* Apotropaic Symbolism */}
                <ParchmentCard variant={ParchmentVariant.Dispatch} className="padding-xs">
                  <span className="font-serif text-xs font-bold uppercase block margin-bottom-xs">
                    SEGNO DEL COSTRUTTORE
                  </span>
                  <p className="font-serif text-xs text-soft margin-none leading-relaxed">
                    Sotto il madiere prodiero, Mastro Anzolo ha martellato una moneta da 10 Lire del
                    1947 raffigurante l'olivo e il pegaso. Segno propiziatorio di ritorno in porto.
                  </p>
                </ParchmentCard>
              </div>

              {/* Ready to Launch Action */}
              <div className="margin-top-md padding-top-sm border-top-line">
                <BrassButton
                  variant={BrassButtonVariant.Primary}
                  size={BrassButtonSize.Large}
                  onClick={handleBeginCampaign}
                  fullWidth
                >
                  ENTRA IN CAMPAGNA (1952)
                </BrassButton>
                <p className="text-center font-serif text-xs hint margin-top-xs margin-bottom-none">
                  Inizia l'avventura generazionale della Teresina.
                </p>
              </div>
            </ParchmentCard>
          </div>
        </div>
      </div>
    </div>
  )
}
