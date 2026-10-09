import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'
import { AnalogDial, DialType } from '../components/AnalogDial.js'

interface EraData {
  id: string
  title: string
  period: string
  propulsion: string
  speed: string
  hold: string
  crew: string
  fuel: string
  autonomy: string
  desc: string
}

const ERAS: EraData[] = [
  {
    id: 'e1',
    title: 'Era I: Vela Tradizionale',
    period: '1948 – 1954',
    propulsion: 'Vele al Terzo (Olona di Canapa 58 m²)',
    speed: '4.5 - 6.5 Nodi',
    hold: '32 Casse Sarde',
    crew: '2 - 3 Marinai (Padre e Figlio)',
    fuel: '0 L / Zero consumo fossile',
    autonomy: '18 Miglia Nautiche (Diurna)',
    desc: 'Pesca a coppia (paranza) col bragozzo gemello. Dipendenza totale dai regimi dei venti costieri.',
  },
  {
    id: 'e2',
    title: 'Era II: Motoveliero',
    period: '1955 – 1965',
    propulsion: 'Motore Diesel Ansaldo 24 CV + Vela Maestra ausiliaria',
    speed: '7.5 Nodi',
    hold: '55 Casse Sarde',
    crew: '3 - 4 Marinai',
    fuel: '6.5 L / ora di nafta',
    autonomy: '45 Miglia Nautiche',
    desc: 'Installazione dell’albero motore nel pozzetto. Ritorno garantito in porto anche con calma piatta o corrente contraria.',
  },
  {
    id: 'e3',
    title: 'Era III: Motopeschereccio Moderno',
    period: '1966 – 2003',
    propulsion: 'Diesel Marino Turbo 120 CV + Verricello idraulico',
    speed: '9.8 Nodi',
    hold: '110 Casse + Cella Frigorifera',
    crew: '4 Marinai specializzati',
    fuel: '18 L / ora',
    autonomy: '120 Miglia (Alto Adriatico / Fosse di Pomo)',
    desc: 'Strumentazione ecoscandaglio a carta e cella frigorifera. Trasformazione definitiva della pesca costiera.',
  },
]

export function NavalLabScreen(): JSX.Element {
  const initGame = useGameStore((s) => s.initGame)
  const setActiveTab = useGameStore((s) => s.setActiveTab)

  const [selectedEraIndex, setSelectedEraIndex] = useState<number>(0)
  const [weatherSim, setWeatherSim] = useState<'calm' | 'bora' | 'scirocco'>('scirocco')

  const currentEra = ERAS[selectedEraIndex] ?? ERAS[0]!

  const handleLaunchEra = (eraId: string): void => {
    initGame(`teresina-${eraId}`, eraId as 'e1' | 'e2' | 'e3')
    setActiveTab(AppTab.Game)
  }

  const windKnots = weatherSim === 'calm' ? 2 : weatherSim === 'scirocco' ? 16 : 32

  return (
    <div className="desk-viewport flex-col padding-md">
      {/* Top Banner Header */}
      <section className="flex flex-between flex-center padding-bottom-sm border-bottom-line w-full">
        <div className="flex flex-center gap-sm">
          <WaxSealBadge label="LAB" color={WaxSealColor.Prussian} size={WaxSealSize.Medium} />
          <div>
            <span className="hint block text-xs font-serif uppercase">
              ANALISI NAVALE STORICA • 1948 – 2003
            </span>
            <h1 className="font-title text-xl margin-none text-ink">
              Laboratorio Navale & Simulatore delle Tre Ere della Teresina
            </h1>
          </div>
        </div>

        <BrassButton
          variant={BrassButtonVariant.Primary}
          size={BrassButtonSize.Medium}
          onClick={() => handleLaunchEra(currentEra.id)}
        >
          GIOCA IN QUESTA ERA →
        </BrassButton>
      </section>

      {/* Main Container */}
      <div className="w-full max-w-6xl mx-auto padding-md-y flex flex-col gap-md">
        {/* 1. Era Selector Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-sm">
          {ERAS.map((era, idx) => (
            <ParchmentCard
              key={era.id}
              variant={selectedEraIndex === idx ? ParchmentVariant.Standard : ParchmentVariant.Aged}
              className={`pointer flex flex-col gap-xs ${selectedEraIndex === idx ? 'parchment-selected' : ''}`}
              onClick={() => setSelectedEraIndex(idx)}
            >
              <div className="flex flex-between flex-center">
                <span className="font-serif text-xs uppercase font-bold text-ink">
                  {era.period}
                </span>
                {selectedEraIndex === idx && (
                  <WaxSealBadge label="ATTIVA" color={WaxSealColor.Gold} size={WaxSealSize.Small} />
                )}
              </div>
              <h3 className="font-serif text-sm font-bold margin-none text-ink">{era.title}</h3>
              <p className="hint text-xs font-serif margin-none leading-relaxed">{era.desc}</p>
            </ParchmentCard>
          ))}
        </div>

        {/* 2. Technical Comparison Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-md items-start">
          {/* Main Specs Card (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-sm">
            <ParchmentCard variant={ParchmentVariant.Standard} className="space-y-sm">
              <div className="flex flex-between flex-center border-bottom-line padding-bottom-xs">
                <h2 className="font-serif text-base font-bold margin-none text-ink">
                  {currentEra.title} ({currentEra.period})
                </h2>
                <WaxSealBadge label="SPEC" color={WaxSealColor.Emerald} size={WaxSealSize.Small} />
              </div>

              <div className="space-y-xs font-serif text-xs">
                <div className="flex flex-between padding-xs border-line rounded-sm">
                  <span className="text-soft">Propulsione Principale:</span>
                  <strong className="text-ink">{currentEra.propulsion}</strong>
                </div>

                <div className="flex flex-between padding-xs border-line rounded-sm">
                  <span className="text-soft">Velocità di Crociera:</span>
                  <strong className="text-ink">{currentEra.speed}</strong>
                </div>

                <div className="flex flex-between padding-xs border-line rounded-sm">
                  <span className="text-soft">Capacità Stiva Pescato:</span>
                  <strong className="text-ink">{currentEra.hold}</strong>
                </div>

                <div className="flex flex-between padding-xs border-line rounded-sm">
                  <span className="text-soft">Equipaggio a Bordo:</span>
                  <strong className="text-ink">{currentEra.crew}</strong>
                </div>

                <div className="flex flex-between padding-xs border-line rounded-sm">
                  <span className="text-soft">Consumo Carburante:</span>
                  <strong className="text-ink">{currentEra.fuel}</strong>
                </div>

                <div className="flex flex-between padding-xs border-line rounded-sm">
                  <span className="text-soft">Raggio d'Azione Utile:</span>
                  <strong className="text-ink">{currentEra.autonomy}</strong>
                </div>
              </div>

              <ParchmentCard variant={ParchmentVariant.Dispatch} className="padding-xs">
                <strong className="font-serif text-xs uppercase block margin-bottom-xs">
                  Nota Storica del Cantiere:
                </strong>
                <p className="font-serif text-xs text-soft margin-none leading-relaxed">
                  {currentEra.desc}
                </p>
              </ParchmentCard>
            </ParchmentCard>
          </div>

          {/* Sea Condition Simulation Card (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-sm">
            <ParchmentCard variant={ParchmentVariant.Chalkboard} className="space-y-sm">
              <div className="flex items-center gap-xs border-bottom-line padding-bottom-xs">
                <span className="material-symbols-outlined text-[20px]">air</span>
                <h3 className="font-serif text-sm font-bold margin-none uppercase">
                  Simulatore Idrodinamico Venti
                </h3>
              </div>

              <div className="flex flex-center margin-xs-y">
                <AnalogDial
                  value={windKnots}
                  min={0}
                  max={40}
                  unit="Nodi"
                  label="Intensità Vento"
                  dialType={DialType.Gauge}
                />
              </div>

              <div className="space-y-xs">
                <span className="hint text-xs font-serif uppercase font-bold block">
                  Regime Meteo Marino:
                </span>
                <div className="grid grid-cols-3 gap-xs">
                  <BrassButton
                    variant={
                      weatherSim === 'calm'
                        ? BrassButtonVariant.Primary
                        : BrassButtonVariant.Secondary
                    }
                    size={BrassButtonSize.Small}
                    onClick={() => setWeatherSim('calm')}
                  >
                    Bonaccia
                  </BrassButton>
                  <BrassButton
                    variant={
                      weatherSim === 'scirocco'
                        ? BrassButtonVariant.Primary
                        : BrassButtonVariant.Secondary
                    }
                    size={BrassButtonSize.Small}
                    onClick={() => setWeatherSim('scirocco')}
                  >
                    Scirocco
                  </BrassButton>
                  <BrassButton
                    variant={
                      weatherSim === 'bora'
                        ? BrassButtonVariant.Primary
                        : BrassButtonVariant.Secondary
                    }
                    size={BrassButtonSize.Small}
                    onClick={() => setWeatherSim('bora')}
                  >
                    Bora 6B
                  </BrassButton>
                </div>
              </div>

              {/* Simulation Results */}
              <div className="space-y-xs font-serif text-xs padding-top-xs border-top-line">
                <div className="flex flex-between">
                  <span className="text-soft">Spinta Idrodinamica:</span>
                  <strong>
                    {weatherSim === 'calm'
                      ? selectedEraIndex === 0
                        ? '0.5 Nodi (Stallo)'
                        : '7.0 Nodi'
                      : weatherSim === 'scirocco'
                        ? '6.2 Nodi (Ottimale)'
                        : '3.8 Nodi (Rischio Strappi)'}
                  </strong>
                </div>

                <div className="flex flex-between">
                  <span className="text-soft">Rischio Scuffia / Rientro:</span>
                  <strong className={weatherSim === 'bora' ? 'text-warn' : 'text-sea-green'}>
                    {weatherSim === 'bora' ? 'Alto (Chiusura Canale)' : 'Sicuro'}
                  </strong>
                </div>

                <div className="flex flex-between">
                  <span className="text-soft">Resa Reti da Posta:</span>
                  <strong className="font-tabular">
                    {weatherSim === 'calm' ? '28%' : weatherSim === 'scirocco' ? '92%' : '40%'}
                  </strong>
                </div>
              </div>

              <BrassButton
                variant={BrassButtonVariant.Primary}
                size={BrassButtonSize.Medium}
                onClick={() => handleLaunchEra(currentEra.id)}
                fullWidth
              >
                CARICA PARTITA IN {currentEra.title.toUpperCase()}
              </BrassButton>
            </ParchmentCard>
          </div>
        </div>
      </div>
    </div>
  )
}
