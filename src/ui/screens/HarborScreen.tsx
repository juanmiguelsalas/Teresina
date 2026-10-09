/**
 * Harbor & Land Screen - Borgo e Canale (1952) (§12.4).
 *
 * Implements the Stitch Harbor screen:
 * historical panoramic illustration of the Portocanale of Bellaria-Igea Marina,
 * interactive village landmarks (Pescheria, Bottega Calafato, Casa Scarpa, Osteria),
 * and shore activity actions (net mending, crew morale, market trade).
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'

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
    <div className="w-full flex-1 flex flex-col pt-20 bg-background text-on-surface">
      {/* Top Banner */}
      <section className="w-full bg-surface-container border-b border-outline-variant/50 px-4 sm:px-8 py-3 flex items-center justify-between shadow-inner">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[24px]">location_city</span>
          </div>
          <div>
            <div className="font-heading text-[11px] uppercase tracking-wider text-primary font-bold">
              VITA DI TERRA • ERA I: VELA (1952)
            </div>
            <h1 className="font-heading text-lg font-bold text-on-surface tracking-tight">
              Borgo & Porto-Canale di Bellaria-Igea Marina
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab(AppTab.SeaTable)}
          className="px-5 py-2 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-heading text-xs font-bold tracking-wider uppercase transition-all shadow-md flex items-center gap-2"
        >
          <span>TORNA ALLA MESA NÁUTICA</span>
          <span className="material-symbols-outlined text-[18px]">sailing</span>
        </button>
      </section>

      {/* Main Content Layout */}
      <div className="w-full px-4 sm:px-8 py-6 flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panoramic Visual & Nodes (8 cols) */}
          <div className="lg:col-span-8 flex flex-col bg-surface-container-low rounded-xl shadow-sm border border-outline-variant/50 overflow-hidden">
            {/* Harbor Panoramic Engraving */}
            <div className="relative w-full h-[440px] bg-surface-container-high flex items-center justify-center overflow-hidden">
              <img
                src="/assets/illustrations/portocanale_bellaria_1952.webp"
                alt="Portocanale di Bellaria 1952"
                className="w-full h-full object-cover object-center block"
                onError={(e) => {
                  e.currentTarget.src =
                    'https://lh3.googleusercontent.com/aida/AEtjO1WCtObawTXIuV7I-V2X-i-txE4xgyIVOhYpieOBjCFQudelb2PkgFOSHrO5KBfSydjk172EZO2qvPFTwJEKTUGjFUJTP7vVpHcUHAbF1Za2Czw1g3AAWpl3xm8cyYsuYbDwplIIT5BKfDIttP_zUkkIIRWufmmjeFOlH4iOQ-qgJJWLLZkrP1Ga57gTeVRA2ZV-x-h4zj7S7bKc24L9ERWS1ouFcLGHKLFxAYfqd_PogHdOgkMbe5MX0Hx4'
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

              {/* Landmark Pins Overlaid on the Engraving */}
              <button
                type="button"
                onClick={() => setSelectedLandmarkId('market')}
                className="group absolute cursor-pointer z-30 transition-transform hover:scale-110"
                style={{ left: '22%', top: '65%' }}
                title="Pescheria Comunale"
              >
                <div className="w-8 h-8 rounded-full bg-primary text-on-primary font-heading font-bold text-xs flex items-center justify-center shadow-lg ring-2 ring-white">
                  1
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedLandmarkId('squero-link')}
                className="group absolute cursor-pointer z-30 transition-transform hover:scale-110"
                style={{ left: '55%', top: '55%' }}
                title="Squero di Mastro Gigi"
              >
                <div className="w-8 h-8 rounded-full bg-tertiary text-on-tertiary font-heading font-bold text-xs flex items-center justify-center shadow-lg ring-2 ring-white">
                  2
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedLandmarkId('home')}
                className="group absolute cursor-pointer z-30 transition-transform hover:scale-110"
                style={{ left: '78%', top: '48%' }}
                title="Casa Famiglia Scarpa"
              >
                <div className="w-8 h-8 rounded-full bg-amber-700 text-white font-heading font-bold text-xs flex items-center justify-center shadow-lg ring-2 ring-white">
                  3
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedLandmarkId('tavern')}
                className="group absolute cursor-pointer z-30 transition-transform hover:scale-110"
                style={{ left: '40%', top: '72%' }}
                title="Osteria del Marinaio"
              >
                <div className="w-8 h-8 rounded-full bg-secondary text-on-secondary font-heading font-bold text-xs flex items-center justify-center shadow-lg ring-2 ring-white">
                  4
                </div>
              </button>
            </div>

            {/* Landmark Buttons Row */}
            <div className="p-4 bg-surface grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-outline-variant/40">
              {landmarks.map((l, index) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLandmarkId(l.id)}
                  className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition-all ${
                    selectedLandmarkId === l.id
                      ? 'bg-primary/10 border-primary text-primary font-bold shadow-sm'
                      : 'bg-surface-container-low hover:bg-surface-container border-outline-variant/40 text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-heading text-xs">
                    <span className="w-4 h-4 rounded-full bg-primary text-on-primary text-[10px] flex items-center justify-center font-bold">
                      {index + 1}
                    </span>
                    <span className="truncate">{l.name.split('&')[0]}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Landmark Details & Actions (4 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-surface-container-low rounded-xl p-6 border border-outline-variant/50 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-3 pb-3 border-b border-outline-variant/40">
                <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">
                    {activeLandmark.icon}
                  </span>
                </div>
                <div>
                  <h3 className="font-heading text-sm font-bold text-on-surface leading-tight">
                    {activeLandmark.name}
                  </h3>
                  <span className="font-sans text-xs text-outline">{activeLandmark.subtitle}</span>
                </div>
              </div>

              <p className="font-sans text-xs text-on-surface-variant leading-relaxed">
                {activeLandmark.desc}
              </p>

              {actionFeedback && (
                <div className="p-3 bg-primary/10 border border-primary/20 rounded-lg text-primary font-sans text-xs font-medium">
                  {actionFeedback}
                </div>
              )}

              <button
                type="button"
                onClick={activeLandmark.action}
                className="w-full py-3 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-heading text-xs font-bold uppercase tracking-wider transition-all shadow-md text-center flex items-center justify-center gap-2"
              >
                <span>{activeLandmark.actionLabel}</span>
              </button>
            </div>

            {/* Harbor Weather and Basin Telemetry */}
            <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/40 shadow-sm space-y-2 font-sans text-xs">
              <div className="font-heading text-[11px] uppercase font-bold text-outline">
                Condizioni Canale Uso:
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Marea:</span>
                <span className="font-heading font-bold text-on-surface">Alta Marea (+0.65 m)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Accesso alla Barra:</span>
                <span className="font-heading font-bold text-emerald-700">Aperto e Navigabile</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
