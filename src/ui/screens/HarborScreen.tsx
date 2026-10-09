import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

interface Landmark {
  id: string
  name: string
  subtitle: string
  icon: string
  desc: string
  actionLabel: string
  action: () => void
}

export function HarborScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setActiveTab = useGameStore((s) => s.setActiveTab)

  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string>('market')
  const [actionFeedback, setActionFeedback] = useState<string | null>(null)

  const landmarks: Landmark[] = [
    {
      id: 'market',
      name: 'Pescheria Comunale & Asta del Pescato',
      subtitle: 'Banchina Nord del Canale Uso',
      icon: 'storefront',
      desc: 'Le cassette di sarde, canocchie e triglie vengono battute all’asta delle 6:00 del mattino. Prezzi stabili grazie alla cooperativa dei pescatori.',
      actionLabel: 'Consulta Listino Prezzi',
      action: () => {
        setActionFeedback('Listino prezzi aggiornato: Sarde 120 L./kg, Canocchie 320 L./kg.')
      },
    },
    {
      id: 'squero-link',
      name: 'Bottega di Mastro Gigi & Squero',
      subtitle: 'Cantiere dei maestri d’ascia',
      icon: 'carpenter',
      desc: 'Mastro Gigi e i suoi garzoni riparano le costole e stendono pece d’Istria calda sulle imbarcazioni in secca.',
      actionLabel: 'Vai allo Squero',
      action: () => {
        setActiveTab(AppTab.Squero)
      },
    },
    {
      id: 'home',
      name: 'Casa Famiglia Scarpa (Biroccio)',
      subtitle: 'Borgo Marina',
      icon: 'cottage',
      desc: 'Teresina e i figli preparano il desinare e stendono le reti di canapa sul muretto dell’orto per asciugarle.',
      actionLabel: 'Riposo in Famiglia (+10% Morale)',
      action: () => {
        game.reputation.village = Math.min(100, (game.reputation.village ?? 74) + 10)
        setActionFeedback(
          'Hai trascorso il pomeriggio con la famiglia. Morale villaggio salito al ' +
            game.reputation.village +
            '%.',
        )
      },
    },
    {
      id: 'tavern',
      name: 'Osteria del Marinaio',
      subtitle: 'Ritrovo dei capitani e maestri di rete',
      icon: 'local_bar',
      desc: 'Davanti a un bicchiere di Sangiovese si scambiano informazioni sulle secche di Cervia e sui banchi di sgombri in arrivo col garbino.',
      actionLabel: 'Ascolta Notizie di Mare',
      action: () => {
        setActionFeedback(
          'I vecchi pescatori prevedono venti di Scirocco favorevoli per i prossimi due giorni.',
        )
      },
    },
  ]

  const activeLandmark = landmarks.find((l) => l.id === selectedLandmarkId) ?? landmarks[0]!

  return (
    <div className="desk-viewport flex-col padding-md">
      {/* Top Banner */}
      <section className="flex flex-between flex-center padding-bottom-sm border-bottom-line w-full">
        <div className="flex flex-center gap-sm">
          <WaxSealBadge label="TERRA" color={WaxSealColor.Gold} size={WaxSealSize.Medium} />
          <div>
            <span className="hint block text-xs font-serif uppercase">
              VITA DI TERRA • ERA I: VELA (1952)
            </span>
            <h1 className="font-title text-xl margin-none text-ink">
              Borgo & Porto-Canale di Bellaria-Igea Marina
            </h1>
          </div>
        </div>

        <BrassButton
          variant={BrassButtonVariant.Primary}
          size={BrassButtonSize.Medium}
          onClick={() => setActiveTab(AppTab.SeaTable)}
        >
          TORNA ALLA MESA NÁUTICA
        </BrassButton>
      </section>

      {/* Main Content Layout */}
      <div className="w-full max-w-6xl mx-auto padding-md-y flex flex-col gap-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-md items-start">
          {/* Left Panoramic Visual & Nodes (8 cols) */}
          <div className="lg:col-span-8 flex flex-col gap-sm">
            <ParchmentCard
              variant={ParchmentVariant.Standard}
              className="overflow-hidden padding-none"
            >
              {/* Harbor Panoramic Engraving */}
              <div className="canvas-viewport relative w-full h-[400px] overflow-hidden">
                <img
                  src="/assets/illustrations/portocanale_bellaria_1952.webp"
                  alt="Portocanale di Bellaria 1952"
                  className="w-full h-full object-cover block"
                  onError={(e) => {
                    e.currentTarget.src =
                      'https://lh3.googleusercontent.com/aida/AEtjO1WCtObawTXIuV7I-V2X-i-txE4xgyIVOhYpieOBjCFQudelb2PkgFOSHrO5KBfSydjk172EZO2qvPFTwJEKTUGjFUJTP7vVpHcUHAbF1Za2Czw1g3AAWpl3xm8cyYsuYbDwplIIT5BKfDIttP_zUkkIIRWufmmjeFOlH4iOQ-qgJJWLLZkrP1Ga57gTeVRA2ZV-x-h4zj7S7bKc24L9ERWS1ouFcLGHKLFxAYfqd_PogHdOgkMbe5MX0Hx4'
                  }}
                />

                {/* Landmark Pins Overlaid on the Engraving */}
                <button
                  type="button"
                  onClick={() => setSelectedLandmarkId('market')}
                  className="absolute pointer transition-transform hover:scale-110 z-20"
                  style={{ left: '22%', top: '65%' }}
                  title="Pescheria Comunale"
                >
                  <WaxSealBadge label="1" color={WaxSealColor.Vermilion} size={WaxSealSize.Small} />
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedLandmarkId('squero-link')}
                  className="absolute pointer transition-transform hover:scale-110 z-20"
                  style={{ left: '55%', top: '55%' }}
                  title="Squero di Mastro Gigi"
                >
                  <WaxSealBadge label="2" color={WaxSealColor.Prussian} size={WaxSealSize.Small} />
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedLandmarkId('home')}
                  className="absolute pointer transition-transform hover:scale-110 z-20"
                  style={{ left: '78%', top: '48%' }}
                  title="Casa Famiglia Scarpa"
                >
                  <WaxSealBadge label="3" color={WaxSealColor.Gold} size={WaxSealSize.Small} />
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedLandmarkId('tavern')}
                  className="absolute pointer transition-transform hover:scale-110 z-20"
                  style={{ left: '40%', top: '72%' }}
                  title="Osteria del Marinaio"
                >
                  <WaxSealBadge label="4" color={WaxSealColor.Emerald} size={WaxSealSize.Small} />
                </button>
              </div>

              {/* Landmark Buttons Row */}
              <div className="padding-xs border-top-line grid grid-cols-2 sm:grid-cols-4 gap-xs">
                {landmarks.map((l, index) => (
                  <BrassButton
                    key={l.id}
                    variant={
                      selectedLandmarkId === l.id
                        ? BrassButtonVariant.Primary
                        : BrassButtonVariant.Secondary
                    }
                    size={BrassButtonSize.Small}
                    onClick={() => setSelectedLandmarkId(l.id)}
                    className="text-left"
                  >
                    {index + 1}. {l.name.split('&')[0]}
                  </BrassButton>
                ))}
              </div>
            </ParchmentCard>
          </div>

          {/* Right Landmark Details & Actions (4 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-sm">
            <ParchmentCard variant={ParchmentVariant.Aged} className="space-y-sm">
              <div className="flex items-center gap-xs border-bottom-line padding-bottom-xs">
                <WaxSealBadge label="LOC" color={WaxSealColor.Gold} size={WaxSealSize.Small} />
                <div>
                  <h3 className="font-serif text-sm font-bold margin-none">
                    {activeLandmark.name}
                  </h3>
                  <span className="hint text-xs font-serif">{activeLandmark.subtitle}</span>
                </div>
              </div>

              <p className="font-serif text-xs text-soft leading-relaxed margin-none">
                {activeLandmark.desc}
              </p>

              {actionFeedback && (
                <div className="chip-pouch font-serif text-xs w-full">✓ {actionFeedback}</div>
              )}

              <BrassButton
                variant={BrassButtonVariant.Primary}
                size={BrassButtonSize.Medium}
                onClick={activeLandmark.action}
                fullWidth
              >
                {activeLandmark.actionLabel}
              </BrassButton>
            </ParchmentCard>

            {/* Harbor Weather and Basin Telemetry */}
            <ParchmentCard
              variant={ParchmentVariant.Dispatch}
              className="space-y-xs font-serif text-xs"
            >
              <span className="font-bold text-soft uppercase block">Condizioni Canale Uso:</span>
              <div className="flex flex-between">
                <span className="text-soft">Marea:</span>
                <strong className="font-tabular text-ink">Alta Marea (+0.65 m)</strong>
              </div>
              <div className="flex flex-between">
                <span className="text-soft">Accesso alla Barra:</span>
                <strong className="text-sea-green">Aperto e Navigabile</strong>
              </div>
            </ParchmentCard>
          </div>
        </div>
      </div>
    </div>
  )
}
