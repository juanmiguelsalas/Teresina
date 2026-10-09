/**
 * Historical Naval Laboratory & Multi-Era Simulator (§12.6).
 *
 * Implements the Stitch Naval Lab screen:
 * technical telemetry comparator across the 3 historical eras of the Bragozzo Teresina
 * (Vela 1948–1954, Motoveliero 1955–1965, Motopeschereccio 1966+),
 * with live sea weather simulations (Bora, Scirocco, Garbino, Calma).
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'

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

  return (
    <div className="w-full flex-1 flex flex-col pt-20 bg-background text-on-surface">
      {/* Top Banner Header */}
      <section className="w-full bg-surface-container border-b border-outline-variant/50 px-4 sm:px-8 py-3 flex items-center justify-between shadow-inner">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[24px]">biotech</span>
          </div>
          <div>
            <div className="font-heading text-[11px] uppercase tracking-wider text-primary font-bold">
              ANALISI NAVALE STORICA • 1948 – 2003
            </div>
            <h1 className="font-heading text-lg font-bold text-on-surface tracking-tight">
              Laboratorio Navale & Simulatore delle Tre Ere della Teresina
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleLaunchEra(currentEra.id)}
          className="px-5 py-2 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-heading text-xs font-bold tracking-wider uppercase transition-all shadow-md flex items-center gap-2"
        >
          <span>GIOCA IN QUESTA ERA</span>
          <span className="material-symbols-outlined text-[18px]">play_arrow</span>
        </button>
      </section>

      {/* Main Container */}
      <div className="w-full px-4 sm:px-8 py-6 flex flex-col gap-6 max-w-7xl mx-auto">
        {/* 1. Era Selector Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ERAS.map((era, idx) => (
            <button
              key={era.id}
              type="button"
              onClick={() => setSelectedEraIndex(idx)}
              className={`p-4 rounded-xl border text-left flex flex-col gap-1.5 transition-all ${
                selectedEraIndex === idx
                  ? 'bg-surface-container-lowest border-primary shadow-md ring-2 ring-primary/20'
                  : 'bg-surface-container-low hover:bg-surface-container border-outline-variant/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-heading text-xs uppercase font-bold text-primary tracking-wider">
                  {era.period}
                </span>
                {selectedEraIndex === idx && (
                  <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                )}
              </div>
              <h3 className="font-heading text-sm font-bold text-on-surface">{era.title}</h3>
              <p className="font-sans text-xs text-on-surface-variant line-clamp-2">{era.desc}</p>
            </button>
          ))}
        </div>

        {/* 2. Technical Comparison Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Specs Card (7 cols) */}
          <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl p-6 border border-outline-variant/50 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/30">
              <h2 className="font-heading text-base font-bold text-on-surface">
                {currentEra.title} ({currentEra.period})
              </h2>
              <span className="font-heading text-xs font-bold text-tertiary bg-tertiary/10 px-2.5 py-1 rounded">
                Specifiche Ufficiali
              </span>
            </div>

            <div className="space-y-2.5 font-sans text-xs">
              <div className="p-3 bg-surface rounded-lg border border-outline-variant/30 flex justify-between">
                <span className="text-on-surface-variant font-medium">Propulsione Principale:</span>
                <span className="font-heading font-bold text-on-surface">
                  {currentEra.propulsion}
                </span>
              </div>

              <div className="p-3 bg-surface rounded-lg border border-outline-variant/30 flex justify-between">
                <span className="text-on-surface-variant font-medium">Velocità di Crociera:</span>
                <span className="font-heading font-bold text-primary">{currentEra.speed}</span>
              </div>

              <div className="p-3 bg-surface rounded-lg border border-outline-variant/30 flex justify-between">
                <span className="text-on-surface-variant font-medium">Capacità Stiva Pescato:</span>
                <span className="font-heading font-bold text-on-surface">{currentEra.hold}</span>
              </div>

              <div className="p-3 bg-surface rounded-lg border border-outline-variant/30 flex justify-between">
                <span className="text-on-surface-variant font-medium">Equipaggio a Bordo:</span>
                <span className="font-heading font-bold text-on-surface">{currentEra.crew}</span>
              </div>

              <div className="p-3 bg-surface rounded-lg border border-outline-variant/30 flex justify-between">
                <span className="text-on-surface-variant font-medium">Consumo Carburante:</span>
                <span className="font-heading font-bold text-on-surface">{currentEra.fuel}</span>
              </div>

              <div className="p-3 bg-surface rounded-lg border border-outline-variant/30 flex justify-between">
                <span className="text-on-surface-variant font-medium">Raggio d'Azione Utile:</span>
                <span className="font-heading font-bold text-tertiary">{currentEra.autonomy}</span>
              </div>
            </div>

            <div className="p-4 bg-surface-container-low rounded-lg border border-outline-variant/40 text-xs font-sans leading-relaxed text-on-surface-variant">
              <strong>Nota Storica del Cantiere:</strong> {currentEra.desc}
            </div>
          </div>

          {/* Sea Condition Simulation Card (5 cols) */}
          <div className="lg:col-span-5 bg-surface-container-low rounded-xl p-6 border border-outline-variant/50 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-outline-variant/40">
              <span className="material-symbols-outlined text-primary text-[20px]">air</span>
              <h3 className="font-heading text-sm font-bold text-on-surface uppercase tracking-wider">
                Simulatore Idrodinamico Venti
              </h3>
            </div>

            <div className="space-y-2">
              <span className="font-heading text-xs uppercase font-bold text-outline">
                Condizione Meteo Marina:
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setWeatherSim('calm')}
                  className={`py-2 px-3 rounded-lg border text-xs font-heading font-bold transition-colors ${weatherSim === 'calm' ? 'bg-primary text-on-primary border-primary' : 'bg-surface hover:bg-surface-container border-outline-variant/40'}`}
                >
                  Bonaccia
                </button>
                <button
                  type="button"
                  onClick={() => setWeatherSim('scirocco')}
                  className={`py-2 px-3 rounded-lg border text-xs font-heading font-bold transition-colors ${weatherSim === 'scirocco' ? 'bg-primary text-on-primary border-primary' : 'bg-surface hover:bg-surface-container border-outline-variant/40'}`}
                >
                  Scirocco 4B
                </button>
                <button
                  type="button"
                  onClick={() => setWeatherSim('bora')}
                  className={`py-2 px-3 rounded-lg border text-xs font-heading font-bold transition-colors ${weatherSim === 'bora' ? 'bg-primary text-on-primary border-primary' : 'bg-surface hover:bg-surface-container border-outline-variant/40'}`}
                >
                  Bora Scura 6B
                </button>
              </div>
            </div>

            {/* Simulation Results */}
            <div className="p-4 bg-surface-container-lowest rounded-xl border border-outline-variant/40 space-y-3 font-sans text-xs">
              <div className="flex justify-between items-center">
                <span className="text-on-surface-variant font-medium">Spinta Idrodinamica:</span>
                <span className="font-heading font-bold text-primary">
                  {weatherSim === 'calm'
                    ? selectedEraIndex === 0
                      ? '0.5 Nodi (Stallo)'
                      : '7.0 Nodi'
                    : weatherSim === 'scirocco'
                      ? '6.2 Nodi (Ottimale)'
                      : '3.8 Nodi (Rischio Strappi)'}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-on-surface-variant font-medium">
                  Rischio Scuffia / Rientro:
                </span>
                <span
                  className={`font-heading font-bold ${weatherSim === 'bora' ? 'text-red-700' : 'text-emerald-700'}`}
                >
                  {weatherSim === 'bora' ? 'Alto (Chiusura Canale)' : 'Sicuro'}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-on-surface-variant font-medium">Resa Reti da Posta:</span>
                <span className="font-heading font-bold text-on-surface">
                  {weatherSim === 'calm' ? '28%' : weatherSim === 'scirocco' ? '92%' : '40%'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleLaunchEra(currentEra.id)}
              className="w-full py-3 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-heading text-xs font-bold uppercase tracking-wider transition-all shadow-md text-center"
            >
              CARICA PARTITA IN {currentEra.title.toUpperCase()}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
