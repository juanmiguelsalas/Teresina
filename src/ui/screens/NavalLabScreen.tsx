/**
 * Naval Lab — compare the four eras and simulate hydrodynamic sea conditions.
 * Rendered as a Squero sub-view (shared TopNav + sub-nav above).
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  ButtonWidth,
  Card,
  CardTone,
  Chip,
  ChipTone,
  MeterRow,
  MeterTone,
} from '../components/kit.js'

interface EraData {
  id: 'e1' | 'e2' | 'e3' | 'e4'
  title: string
  period: string
  propulsion: string
  speed: string
  hold: string
  crew: string
  fuel: string
  autonomy: string
  desc: string
  holdCrates: number
  baseSpeedKnots: number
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
    holdCrates: 32,
    baseSpeedKnots: 5.5,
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
    holdCrates: 55,
    baseSpeedKnots: 7.5,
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
    holdCrates: 110,
    baseSpeedKnots: 9.8,
  },
  {
    id: 'e4',
    title: 'Era IV: Draga Idraulica (Turbosoffiante)',
    period: '1975 – 2003',
    propulsion: 'Turbo Diesel 220 CV + Turbosoffiante e vaglio vibrante',
    speed: '10.5 Nodi',
    hold: '160 Sacchi Vongole',
    crew: '3 Marinai (Pilota, Vaglio, Coperta)',
    fuel: '24 L / ora',
    autonomy: '150 Miglia Nautiche',
    desc: 'Pesca intensiva di molluschi bivalvi su banchi sabbiosi costieri. Pressione ecologica e gestione delle quote.',
    holdCrates: 160,
    baseSpeedKnots: 10.5,
  },
]

enum Weather {
  Calm = 'calm',
  Scirocco = 'scirocco',
  Bora = 'bora',
}

const WEATHER_LABEL: Record<Weather, string> = {
  [Weather.Calm]: 'Bonaccia',
  [Weather.Scirocco]: 'Scirocco',
  [Weather.Bora]: 'Bora 6B',
}

const WIND_KNOTS: Record<Weather, number> = {
  [Weather.Calm]: 2,
  [Weather.Scirocco]: 16,
  [Weather.Bora]: 32,
}

const MAX_WIND_KNOTS = 40
const BORA_WIND_KNOTS = 32

const NET_YIELD: Record<Weather, string> = {
  [Weather.Calm]: '28%',
  [Weather.Scirocco]: '92%',
  [Weather.Bora]: '40%',
}

/** Thrust text for the weather; calm depends on whether the boat is sail-only. */
function thrustText(weather: Weather, eraIndex: number): string {
  if (weather === Weather.Scirocco) {
    return '6.2 Nodi (Ottimale)'
  }

  if (weather === Weather.Bora) {
    return '3.8 Nodi (Rischio Strappi)'
  }

  return eraIndex === 0 ? '0.5 Nodi (Stallo)' : '7.0 Nodi'
}

export function NavalLabScreen(): JSX.Element {
  const initGame = useGameStore((s) => (s.game ? s.initGame : () => {}))
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const activeEraId = useGameStore((s) => s.game.era)

  const [eraIndex, setEraIndex] = useState<number>(0)
  const [weather, setWeather] = useState<Weather>(Weather.Scirocco)

  const era = ERAS[eraIndex] ?? ERAS[0]!
  const windKnots = WIND_KNOTS[weather]
  const isBora = windKnots >= BORA_WIND_KNOTS

  // Hydrodynamic calculations
  const isSailOnly = eraIndex === 0
  const speedCalc = isSailOnly
    ? weather === Weather.Calm
      ? 0.6
      : weather === Weather.Scirocco
        ? 6.4
        : 3.8
    : era.baseSpeedKnots * (weather === Weather.Bora ? 0.8 : 1.0)

  const driftAngleDeg = isSailOnly
    ? weather === Weather.Bora
      ? 18
      : weather === Weather.Scirocco
        ? 8
        : 2
    : weather === Weather.Bora
      ? 6
      : 3

  const safetyScore = weather === Weather.Bora ? 42 : weather === Weather.Scirocco ? 94 : 85

  const handleLaunchEra = (): void => {
    if (window.confirm('Reset current game and start new campaign in this era?')) {
      initGame(`teresina-${era.id}`, era.id)
      setActiveTab(AppTab.Game)
    }
  }

  const specs: [string, string][] = [
    ['Propulsione Principale', era.propulsion],
    ['Velocità di Crociera', era.speed],
    ['Capacità Stiva Pescato', era.hold],
    ['Equipaggio a Bordo', era.crew],
    ['Consumo Carburante', era.fuel],
    ["Raggio d'Azione Utile", era.autonomy],
  ]

  return (
    <div className="stack">
      {/* Era cards overview */}
      <div className="grid-cards-3">
        {ERAS.map((e, idx) => (
          <Card
            key={e.id}
            tone={CardTone.Plain}
            className={`stack !gap-space-xs cursor-pointer transition-shadow hover:shadow-md ${
              idx === eraIndex ? 'ring-2 ring-primary-container bg-surface-container-low' : ''
            }`}
            onClick={() => {
              setEraIndex(idx)
            }}
          >
            <div className="row items-center justify-between">
              <span className="kicker">{e.period}</span>
              {e.id === activeEraId && <Chip tone={ChipTone.Teal}>Campagna Attiva</Chip>}
              {idx === eraIndex && e.id !== activeEraId && (
                <Chip tone={ChipTone.Primary}>Selezionata</Chip>
              )}
            </div>
            <h3 className="heading-4">{e.title}</h3>
            <p className="muted text-xs line-clamp-2">{e.desc}</p>
          </Card>
        ))}
      </div>

      <div className="page-grid">
        {/* Technical specs of selected era */}
        <Card className="stack">
          <div className="row items-center justify-between">
            <h2 className="section-heading">
              {era.title} ({era.period})
            </h2>
            <Chip tone={ChipTone.Neutral} icon="speed">
              Base: {era.speed}
            </Chip>
          </div>

          <div>
            {specs.map(([label, value]) => (
              <div key={label} className="row-divided text-sm">
                <span className="text-on-surface-variant">{label}</span>
                <strong className="text-right">{value}</strong>
              </div>
            ))}
          </div>

          <Card tone={CardTone.Inset} className="stack !gap-space-xs">
            <span className="section-label">Nota Storica del Cantiere</span>
            <p className="text-sm">{era.desc}</p>
          </Card>

          <Button width={ButtonWidth.Block} icon="play_arrow" onClick={handleLaunchEra}>
            Gioca in questa era
          </Button>
        </Card>

        {/* Hydrodynamic sea simulator */}
        <Card className="stack">
          <div className="row items-center justify-between">
            <h3 className="section-heading">Simulatore Idrodinamico Venti</h3>
            <Chip tone={isBora ? ChipTone.Error : ChipTone.Info} icon="air">
              {WIND_KNOTS[weather]} Nodi
            </Chip>
          </div>

          <MeterRow
            label={`Intensità Vento (${windKnots} Nodi)`}
            value={(windKnots / MAX_WIND_KNOTS) * 100}
            tone={isBora ? MeterTone.Warn : MeterTone.Blue}
          />

          <div>
            <span className="field-label">Regime Meteo Marino</span>
            <div className="grid grid-cols-3 gap-space-xs">
              {Object.values(Weather).map((w) => (
                <Button
                  key={w}
                  size={ButtonSize.Small}
                  variant={w === weather ? ButtonVariant.Primary : ButtonVariant.Secondary}
                  onClick={() => {
                    setWeather(w)
                  }}
                >
                  {WEATHER_LABEL[w]}
                </Button>
              ))}
            </div>
          </div>

          {/* Real-time simulation metrics */}
          <div className="stack !gap-space-xs pt-space-xs border-t border-outline-variant/30">
            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">Spinta Idrodinamica</span>
              <strong>{thrustText(weather, eraIndex)}</strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">Velocità di Avanzamento Calcolata</span>
              <strong className="num text-primary font-bold">{speedCalc.toFixed(1)} Nodi</strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">
                Angolo di Scarroccio (Deriva fondo piatto)
              </span>
              <strong>{driftAngleDeg}° sottovento</strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">Rischio Scuffia / Rientro</span>
              <strong className={isBora ? 'text-error' : 'text-tertiary'}>
                {isBora ? 'Alto (Chiusura Canale)' : 'Sicuro'}
              </strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">Resa Reti da Posta</span>
              <strong className="num">{NET_YIELD[weather]}</strong>
            </div>
          </div>

          <Card tone={CardTone.Inset} className="stack !gap-space-xs text-xs">
            <div className="row justify-between">
              <span className="section-label">Indice di Sicurezza Marina:</span>
              <strong className={safetyScore < 50 ? 'text-error font-bold' : 'text-primary'}>
                {safetyScore}%
              </strong>
            </div>
            <p className="muted">
              {isSailOnly && weather === Weather.Calm
                ? 'In bonaccia senza motore ausiliario, la paranza rischia lo stallo e il ritardo all’asta del pesce.'
                : isBora
                  ? 'Con Bora 6B da Nord-Est le raffiche laterali mettono alla prova le sartie e i comenti del fasciame.'
                  : 'Lo Scirocco fornisce spinta costante ottimale per le vele al terzo senza sovraccaricare il timone.'}
            </p>
          </Card>
        </Card>
      </div>
    </div>
  )
}
