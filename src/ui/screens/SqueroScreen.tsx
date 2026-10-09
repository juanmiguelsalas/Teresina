/**
 * The Squero & Boat - Era I: Vela Technical Blueprint Screen (§12.3).
 *
 * Implements the Stitch Cantiere Navale / Squero interface:
 * interactive naval blueprint of Bragozzo Teresina with diagnostic pins,
 * structural wear gauges, shipyard interventions, and authenticity meter.
 */

import { useState } from 'react'
import { AppTab, ShipPart, useGameStore } from '../../app/store.js'

export function SqueroScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const repairPart = useGameStore((s) => s.repairPart)

  const [activePin, setActivePin] = useState<number | null>(null)
  const [selectedIntervention, setSelectedIntervention] = useState<string | null>(null)

  const hullCond = game.boat.condition.hull ?? 92
  const sailCond = game.boat.condition.sails ?? 90
  const riggingCond = game.boat.condition.rigging ?? 85
  const gearCond = game.boat.condition.gear ?? 88

  const handleRepair = (part: 'hull' | 'sails' | 'rigging' | 'gear', costCoins: number): void => {
    const shipPart =
      part === 'hull'
        ? ShipPart.Hull
        : part === 'sails'
          ? ShipPart.Sails
          : part === 'rigging'
            ? ShipPart.Rigging
            : ShipPart.Gear

    const success = repairPart(shipPart, costCoins)
    if (!success) {
      setSelectedIntervention('Fondi insufficienti nel forziere per questa lavorazione.')
      return
    }

    setSelectedIntervention(`Riparazione completata per ${part.toUpperCase()}`)
  }

  return (
    <div className="w-full flex-1 flex flex-col pt-20 bg-background text-on-surface">
      {/* 1. Mastro Gigi Workshop Quote Banner */}
      <section className="w-full bg-surface-container border-b border-outline-variant/50 px-4 sm:px-8 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-inner">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-500/20 text-amber-900 border border-amber-500/30 flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[22px]">carpenter</span>
          </div>
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2 font-heading text-[11px] uppercase tracking-wider text-amber-900 font-bold">
              <span>MASTRO GIGI • MAESTRO D'ASCIA (SQUERO DI BELLARIA)</span>
              <span className="text-outline-variant">•</span>
              <span className="text-outline font-medium">REGISTRO LAVORI N. 104</span>
            </div>
            <p className="font-sans text-xs text-on-surface font-medium leading-relaxed mt-0.5">
              "Il rovere di Murano tiene bene, Bepi. Ma quelle costole dopo il fortunale di Cervia
              chiedono pece fresca prima che il gelo spacchi i comenti."
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-high rounded-md text-on-surface font-heading text-xs font-semibold border border-outline-variant/40">
            <span className="material-symbols-outlined text-tertiary text-[15px]">ac_unit</span>
            <span>
              Stagione fredda a: <strong className="text-primary font-bold">3 turni</strong>
            </span>
          </div>
          <div className="h-4 w-px bg-outline-variant/60 hidden md:block" />
          <button
            type="button"
            onClick={() => setActiveTab(AppTab.SailEditor)}
            className="px-4 py-1.5 bg-primary hover:bg-primary-container text-on-primary rounded-md font-heading text-xs font-bold tracking-wider uppercase transition-all shadow-sm flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[15px]">palette</span>
            <span>EDITOR VELE</span>
          </button>
        </div>
      </section>

      {/* 2. Top Large Visual Banner: Technical Blueprint Stage */}
      <div className="w-full px-4 sm:px-8 py-6 flex flex-col gap-6">
        <section className="w-full bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/60 overflow-hidden flex flex-col">
          {/* Banner Header */}
          <div className="px-6 py-3.5 bg-surface-container-low border-b border-outline-variant/40 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="font-heading text-xs font-bold uppercase tracking-widest text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                TAVOLA COSTRUTTIVA IV
              </span>
              <span className="text-outline-variant">◆</span>
              <h1 className="font-heading text-lg text-on-surface font-bold tracking-tight">
                Bragozzo Tradizionale Chioggiotto{' '}
                <span className="text-primary font-bold">"Teresina"</span>
              </h1>
            </div>
            <div className="flex items-center gap-4 text-xs font-sans text-on-surface-variant font-medium">
              <span>
                Stazza:{' '}
                <strong className="font-heading font-bold text-on-surface">14 Tonnellate</strong>
              </span>
              <span className="text-outline-variant">•</span>
              <span>
                Lunghezza:{' '}
                <strong className="font-heading font-bold text-on-surface">9.80 m f.t.</strong>
              </span>
              <span className="text-outline-variant">•</span>
              <span>
                Impostazione Chiglia:{' '}
                <strong className="font-heading font-bold text-on-surface">Murano (1948)</strong>
              </span>
            </div>
          </div>

          {/* Blueprint Stage */}
          <div className="p-6 flex flex-col gap-6">
            <div
              className="relative w-full rounded-xl bg-surface-container-low border border-outline-variant/50 p-6 overflow-hidden flex flex-col justify-between shadow-inner"
              style={{ minHeight: '620px' }}
            >
              {/* Background Subtle Grid Pattern */}
              <svg className="absolute inset-0 w-full h-full text-outline-variant/20 pointer-events-none">
                <defs>
                  <pattern id="tech-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                    <path
                      d="M 28 0 L 0 0 0 28"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="0.5"
                    />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#tech-grid)" />
              </svg>

              {/* Top Blueprint Controls */}
              <div className="relative z-20 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 bg-surface-container-lowest/95 backdrop-blur px-3.5 py-1.5 rounded-lg shadow-sm border border-outline-variant/40">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary ring-2 ring-primary/20" />
                  <span className="font-heading text-xs font-bold tracking-wide uppercase text-on-surface">
                    Vele al Terzo: Ocra & Rosso Terracotta (Ruota Solare Scarpa)
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 bg-surface-container-lowest/95 backdrop-blur px-3 py-1.5 rounded-lg shadow-sm border border-outline-variant/40">
                    <span className="material-symbols-outlined text-amber-700 text-[18px]">
                      navigation
                    </span>
                    <span className="font-sans text-xs font-semibold text-on-surface">
                      Penèlo Intagliato a Mano
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-surface-container-lowest/95 backdrop-blur px-3 py-1.5 rounded-lg shadow-sm border border-outline-variant/40 font-heading text-xs text-outline font-semibold">
                    <span className="material-symbols-outlined text-[16px] text-tertiary">
                      straighten
                    </span>
                    <span>Scala 1:25</span>
                  </div>
                </div>
              </div>

              {/* SVG Technical Drawing Stage */}
              <div className="relative z-10 w-full my-auto py-4 px-6 flex items-center justify-center">
                <div className="relative w-full flex items-center justify-center max-w-4xl">
                  <svg
                    className="w-full h-auto drop-shadow-md select-none"
                    viewBox="80 40 760 460"
                    fill="none"
                    style={{ height: '540px', maxHeight: '540px' }}
                  >
                    <defs>
                      <linearGradient id="sq-hull-top" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#3e2114" />
                        <stop offset="25%" stopColor="#5a341e" />
                        <stop offset="50%" stopColor="#6b3f25" />
                        <stop offset="75%" stopColor="#5a341e" />
                        <stop offset="100%" stopColor="#361b0f" />
                      </linearGradient>
                      <linearGradient id="sq-hull-bottom" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#7e2411" />
                        <stop offset="40%" stopColor="#9e3b26" />
                        <stop offset="100%" stopColor="#421307" />
                      </linearGradient>
                      <linearGradient id="sq-sail-ochre" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#f3b244" />
                        <stop offset="40%" stopColor="#d9822b" />
                        <stop offset="100%" stopColor="#c87520" />
                      </linearGradient>
                      <linearGradient id="sq-sail-red" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#ba4930" />
                        <stop offset="60%" stopColor="#9e3b26" />
                        <stop offset="100%" stopColor="#802a18" />
                      </linearGradient>
                      <linearGradient id="sq-wood-spar" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#3b2214" />
                        <stop offset="50%" stopColor="#643c24" />
                        <stop offset="100%" stopColor="#2e190d" />
                      </linearGradient>
                      <radialGradient id="sq-sun-glow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#ffe082" />
                        <stop offset="75%" stopColor="#e5a729" />
                        <stop offset="100%" stopColor="#b87910" />
                      </radialGradient>
                    </defs>

                    {/* Rigging lines */}
                    <g stroke="#67514a" strokeWidth="1.5" strokeLinecap="round" opacity="0.65">
                      <line x1="230" y1="390" x2="370" y2="80" />
                      <line x1="430" y1="390" x2="370" y2="80" />
                      <line x1="490" y1="390" x2="640" y2="115" />
                      <line x1="730" y1="395" x2="640" y2="115" />
                      <line x1="370" y1="80" x2="180" y2="390" strokeDasharray="4,3" />
                      <line x1="370" y1="80" x2="640" y2="115" />
                      <line x1="640" y1="115" x2="780" y2="400" />
                    </g>

                    {/* Masts */}
                    <g id="sq-masts">
                      <line
                        x1="370"
                        y1="395"
                        x2="370"
                        y2="65"
                        stroke="url(#sq-wood-spar)"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                      <line
                        x1="600"
                        y1="400"
                        x2="640"
                        y2="95"
                        stroke="url(#sq-wood-spar)"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                      />
                    </g>

                    {/* Mainsail */}
                    <g id="sq-mainsail">
                      <line
                        x1="240"
                        y1="160"
                        x2="435"
                        y2="75"
                        stroke="url(#sq-wood-spar)"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 245 166 L 430 81 L 415 350 L 270 365 Z"
                        fill="url(#sq-sail-ochre)"
                        stroke="#452918"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M 252 235 L 424 172 L 418 248 L 261 292 Z"
                        fill="url(#sq-sail-red)"
                      />
                      {/* Solar symbol */}
                      <g id="sq-sun-main" transform="translate(345, 230)">
                        <circle
                          cx="0"
                          cy="0"
                          r="34"
                          fill="url(#sq-sun-glow)"
                          stroke="#7e2411"
                          strokeWidth="2.5"
                        />
                        <circle
                          cx="0"
                          cy="0"
                          r="24"
                          fill="none"
                          stroke="#7e2411"
                          strokeWidth="1.4"
                          strokeDasharray="4,3"
                        />
                        <circle cx="0" cy="0" r="9" fill="#7e2411" />
                        <circle cx="0" cy="0" r="3.5" fill="#fff8f4" />
                        <g stroke="#7e2411" strokeWidth="2.4" strokeLinecap="round">
                          <line x1="0" y1="-34" x2="0" y2="-9" />
                          <line x1="0" y1="9" x2="0" y2="34" />
                          <line x1="-34" y1="0" x2="-9" y2="0" />
                          <line x1="9" y1="0" x2="34" y2="0" />
                          <line x1="-24" y1="-24" x2="-6.4" y2="-6.4" />
                          <line x1="6.4" y1="6.4" x2="24" y2="24" />
                          <line x1="-24" y1="24" x2="-6.4" y2="6.4" />
                          <line x1="6.4" y1="-6.4" x2="24" y2="-24" />
                        </g>
                      </g>
                    </g>

                    {/* Foremast Trinchetto Sail */}
                    <g id="sq-foresail">
                      <line
                        x1="505"
                        y1="162"
                        x2="710"
                        y2="100"
                        stroke="url(#sq-wood-spar)"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 510 168 L 705 106 L 675 355 L 535 365 Z"
                        fill="url(#sq-sail-ochre)"
                        stroke="#452918"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M 518 238 L 696 172 L 688 238 L 526 288 Z"
                        fill="url(#sq-sail-red)"
                      />
                      <g id="sq-sun-fore" transform="translate(608, 232)">
                        <circle
                          cx="0"
                          cy="0"
                          r="26"
                          fill="url(#sq-sun-glow)"
                          stroke="#7e2411"
                          strokeWidth="2"
                        />
                        <circle cx="0" cy="0" r="6.5" fill="#7e2411" />
                        <g stroke="#7e2411" strokeWidth="1.8" strokeLinecap="round">
                          <line x1="0" y1="-26" x2="0" y2="-6.5" />
                          <line x1="0" y1="6.5" x2="0" y2="26" />
                          <line x1="-26" y1="0" x2="-6.5" y2="0" />
                          <line x1="6.5" y1="0" x2="26" y2="0" />
                        </g>
                      </g>
                    </g>

                    {/* Hull and Mobile Drop Rudder */}
                    <g id="sq-hull">
                      <path
                        d="M 160 388 C 175 435 230 450 350 450 L 640 450 C 730 450 790 424 815 388 Z"
                        fill="url(#sq-hull-bottom)"
                      />
                      <path
                        d="M 148 388 C 158 424 205 440 325 440 L 660 440 C 740 440 795 416 824 388 C 828 380 820 376 805 376 L 155 376 C 145 376 144 380 148 388 Z"
                        fill="url(#sq-hull-top)"
                        stroke="#241209"
                        strokeWidth="2"
                      />
                      {/* Movable drop rudder */}
                      <g id="sq-rudder">
                        <path
                          d="M 146 374 L 122 374 C 114 396 106 448 115 480 C 119 488 133 490 142 482 C 149 458 152 416 154 376 Z"
                          fill="#4a2919"
                          stroke="#241209"
                          strokeWidth="2"
                        />
                        <line
                          x1="144"
                          y1="378"
                          x2="138"
                          y2="478"
                          stroke="#1b0d06"
                          strokeWidth="1.5"
                          opacity="0.7"
                        />
                        <rect x="140" y="388" width="12" height="4" rx="1" fill="#9e3b26" />
                        <rect x="138" y="424" width="12" height="4" rx="1" fill="#9e3b26" />
                      </g>
                      {/* Figurehead Angel on the bow */}
                      <circle
                        cx="813"
                        cy="376"
                        r="4.5"
                        fill="#ffffff"
                        stroke="#7e2411"
                        strokeWidth="1.5"
                      />
                    </g>
                  </svg>

                  {/* Interactive Pins */}
                  <button
                    type="button"
                    onClick={() => setActivePin(1)}
                    className="group absolute cursor-pointer z-30 transition-transform hover:scale-110"
                    style={{ left: '54%', top: '78%' }}
                    title="Punto 1: Scafo in Rovere & Fasciame"
                  >
                    <div className="w-8 h-8 rounded-full bg-primary text-on-primary font-heading font-bold text-xs flex items-center justify-center shadow-lg ring-2 ring-white">
                      1
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePin(2)}
                    className="group absolute cursor-pointer z-30 transition-transform hover:scale-110"
                    style={{ left: '34%', top: '38%' }}
                    title="Punto 2: Vele al Terzo"
                  >
                    <div className="w-8 h-8 rounded-full bg-primary text-on-primary font-heading font-bold text-xs flex items-center justify-center shadow-lg ring-2 ring-white">
                      2
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePin(3)}
                    className="group absolute cursor-pointer z-30 transition-transform hover:scale-110"
                    style={{ left: '8%', top: '80%' }}
                    title="Punto 3: Manovre, Timone & Sartie"
                  >
                    <div className="w-8 h-8 rounded-full bg-tertiary text-on-tertiary font-heading font-bold text-xs flex items-center justify-center shadow-lg ring-2 ring-white">
                      3
                    </div>
                  </button>
                </div>
              </div>

              {/* Bottom Blueprint Technical Annotations */}
              <div className="relative z-20 flex flex-wrap items-center justify-between text-xs text-outline font-medium border-t border-outline-variant/40 pt-3 bg-surface-container-lowest/70 backdrop-blur px-4 py-2 rounded-lg">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5 text-on-surface font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-tertiary" /> Pece di calafatura
                    stesa a caldo su stoppa canapa
                  </span>
                  <span className="text-outline-variant">•</span>
                  <span className="font-sans text-on-surface-variant">
                    Chiodatura battuta a mano in rame di Cipro
                  </span>
                </div>
                <span className="font-heading text-[11px] uppercase tracking-wider text-outline font-bold">
                  Rilevamento Sagome: Cantiere Navale San Rocco • Chioggia
                </span>
              </div>
            </div>

            {/* Bottom Dashboard Strip: Structural Bars & Barometro di Cantiere */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-surface-container-low p-3.5 rounded-xl border border-outline-variant/40 flex flex-col justify-between shadow-sm">
                  <div className="flex items-center justify-between font-heading">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
                      Scafo Legno
                    </span>
                    <span className="text-xs font-bold text-on-surface">{hullCond}%</span>
                  </div>
                  <div className="w-full bg-surface-container-highest h-2 rounded-full mt-2.5 overflow-hidden shadow-inner">
                    <div
                      className="bg-primary h-full rounded-full"
                      style={{ width: `${hullCond}%` }}
                    />
                  </div>
                </div>

                <div className="bg-surface-container-low p-3.5 rounded-xl border border-outline-variant/40 flex flex-col justify-between shadow-sm">
                  <div className="flex items-center justify-between font-heading">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
                      Timone & Manovre
                    </span>
                    <span className="text-xs font-bold text-on-surface">{riggingCond}%</span>
                  </div>
                  <div className="w-full bg-surface-container-highest h-2 rounded-full mt-2.5 overflow-hidden shadow-inner">
                    <div
                      className="bg-tertiary h-full rounded-full"
                      style={{ width: `${riggingCond}%` }}
                    />
                  </div>
                </div>

                <div className="bg-surface-container-low p-3.5 rounded-xl border border-outline-variant/40 flex flex-col justify-between shadow-sm">
                  <div className="flex items-center justify-between font-heading">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
                      Armo Vele
                    </span>
                    <span className="text-xs font-bold text-on-surface">{sailCond}%</span>
                  </div>
                  <div className="w-full bg-surface-container-highest h-2 rounded-full mt-2.5 overflow-hidden shadow-inner">
                    <div
                      className="bg-amber-600 h-full rounded-full"
                      style={{ width: `${sailCond}%` }}
                    />
                  </div>
                </div>

                <div className="bg-surface-container-low p-3.5 rounded-xl border border-outline-variant/40 flex flex-col justify-between shadow-sm">
                  <div className="flex items-center justify-between font-heading">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
                      Attrezzatura
                    </span>
                    <span className="text-xs font-bold text-on-surface">{gearCond}%</span>
                  </div>
                  <div className="w-full bg-surface-container-highest h-2 rounded-full mt-2.5 overflow-hidden shadow-inner">
                    <div
                      className="bg-secondary h-full rounded-full"
                      style={{ width: `${gearCond}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Barometro di Cantiere Banner */}
              <div className="lg:col-span-5 bg-surface-container-low rounded-xl px-4 py-3.5 border border-outline-variant/50 flex flex-col justify-between gap-2.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-[11px] uppercase tracking-widest text-primary font-bold">
                      Barometro di Cantiere
                    </span>
                    <span className="px-2 py-0.5 rounded font-heading text-[10px] uppercase font-bold bg-amber-500/20 text-amber-900 border border-amber-500/30">
                      Autentico 1948
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-heading text-lg font-bold text-primary">94%</span>
                    <span className="font-heading text-[10px] uppercase font-bold text-on-surface-variant">
                      Originale
                    </span>
                  </div>
                </div>
                <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden shadow-inner border border-outline-variant/30">
                  <div
                    className="bg-primary h-full rounded-full transition-all"
                    style={{ width: '94%' }}
                  />
                </div>
                <div className="flex items-center justify-between font-heading text-[11px] text-on-surface-variant pt-1 border-t border-outline-variant/30">
                  <span>
                    Rischio Patrimonio:{' '}
                    <strong className="text-on-surface font-bold">Minimo</strong>
                  </span>
                  <span className="text-primary font-bold">Valore cimelio: 850 L.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Diagnostica & Bottega Interventions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-outline-variant/50 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">build</span>
                <h2 className="font-heading text-base font-bold text-on-surface tracking-tight">
                  DIAGNOSTICA COMPONENTI & SERVIZI DI BOTTEGA
                </h2>
              </div>
              <span className="font-heading text-xs font-bold text-outline uppercase tracking-wider">
                5 Elementi Meccanici Attivi
              </span>
            </div>

            {/* Diagnostic Cards */}
            <div className="flex flex-col gap-3">
              {/* Item 1: Scafo */}
              <div
                className={`bg-surface-container-lowest rounded-xl p-4 border shadow-sm flex flex-col gap-3 transition-colors ${activePin === 1 ? 'border-primary ring-2 ring-primary/20' : 'border-outline-variant/50'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary font-heading font-bold text-xs flex items-center justify-center shrink-0 border border-primary/20">
                      1
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-on-surface">
                        Scafo in Rovere & Fasciame
                      </h3>
                      <p className="font-sans text-xs text-on-surface-variant font-medium">
                        Legname di Murano con chiodatura in rame battuto
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="font-heading text-sm font-bold text-on-surface">
                      {hullCond}%
                    </span>
                    <span className="font-sans text-[11px] font-semibold text-primary">
                      Usura: +1.2%/uscita
                    </span>
                  </div>
                </div>
                <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden shadow-inner">
                  <div
                    className="bg-primary h-full rounded-full"
                    style={{ width: `${hullCond}%` }}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleRepair('hull', 2)}
                    className="flex flex-col text-left p-2.5 rounded-lg bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 transition-all group"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-heading text-xs font-bold text-primary group-hover:underline">
                        Riparazione Tradizionale
                      </span>
                      <span className="font-heading text-xs font-bold text-on-surface">
                        2 Coins (1,000 L.)
                      </span>
                    </div>
                    <span className="font-sans text-[11px] text-outline font-medium mt-0.5">
                      1 giorno sosta • Calafatura con pece
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRepair('hull', 1)}
                    className="flex flex-col text-left p-2.5 rounded-lg bg-surface-container-low hover:bg-red-50 border border-outline-variant/40 transition-all group"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-heading text-xs font-bold text-red-700 group-hover:underline">
                        Rattoppo Rapido
                      </span>
                      <span className="font-heading text-xs font-bold text-on-surface">
                        1 Coin (500 L.)
                      </span>
                    </div>
                    <span className="font-sans text-[11px] text-outline font-medium mt-0.5">
                      Istantaneo sulla banchina
                    </span>
                  </button>
                </div>
              </div>

              {/* Item 2: Vele */}
              <div
                className={`bg-surface-container-lowest rounded-xl p-4 border shadow-sm flex flex-col gap-3 transition-colors ${activePin === 2 ? 'border-primary ring-2 ring-primary/20' : 'border-outline-variant/50'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary font-heading font-bold text-xs flex items-center justify-center shrink-0 border border-primary/20">
                      2
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-on-surface">
                        Vele al Terzo (Olona di Canapa)
                      </h3>
                      <p className="font-sans text-xs text-on-surface-variant font-medium">
                        Trattamento terra rossa e scorza di pino per salsedine
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="font-heading text-sm font-bold text-on-surface">
                      {sailCond}%
                    </span>
                    <span className="font-sans text-[11px] font-medium text-outline">
                      Nessuno strappo
                    </span>
                  </div>
                </div>
                <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden shadow-inner">
                  <div
                    className="bg-amber-600 h-full rounded-full"
                    style={{ width: `${sailCond}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-outline-variant/30 text-xs">
                  <span className="font-sans text-on-surface-variant font-medium">
                    Segno araldico:{' '}
                    <strong className="text-on-surface font-semibold">Ruota Solare Scarpa</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab(AppTab.SailEditor)}
                    className="px-3 py-1 bg-surface-container hover:bg-surface-container-high text-on-surface rounded-md font-heading text-xs font-bold border border-outline-variant/50 flex items-center gap-1.5 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px] text-primary">
                      palette
                    </span>
                    <span>Editor Vele di Famiglia</span>
                  </button>
                </div>
              </div>

              {/* Item 3: Manovre e Timone */}
              <div
                className={`bg-surface-container-lowest rounded-xl p-4 border shadow-sm flex flex-col gap-3 transition-colors ${activePin === 3 ? 'border-primary ring-2 ring-primary/20' : 'border-outline-variant/50'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-tertiary/10 text-tertiary font-heading font-bold text-xs flex items-center justify-center shrink-0 border border-tertiary/20">
                      3
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-on-surface">
                        Manovre, Timone & Sartie
                      </h3>
                      <p className="font-sans text-xs text-on-surface-variant font-medium">
                        Timone a pala mobile da laguna, canapa ritorta e bozzelli
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="font-heading text-sm font-bold text-on-surface">
                      {riggingCond}%
                    </span>
                    <span className="font-sans text-[11px] font-medium text-outline">
                      Tensione ottimale
                    </span>
                  </div>
                </div>
                <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden shadow-inner">
                  <div
                    className="bg-tertiary h-full rounded-full"
                    style={{ width: `${riggingCond}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-outline-variant/30 text-xs">
                  <span className="font-sans text-on-surface-variant font-medium">
                    Ispezione perno timone:{' '}
                    <strong className="text-on-surface font-semibold">Salda</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRepair('rigging', 1)}
                    className="font-heading text-xs text-primary hover:text-primary-container font-bold uppercase tracking-wider transition-colors"
                  >
                    Registra Trincatura (1 Coin)
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN (5 cols): Registro Storico & Interventi */}
          <section className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/50 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-outline-variant/40 pb-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    history_edu
                  </span>
                  <h3 className="font-heading text-sm font-bold text-on-surface uppercase tracking-wider">
                    Registro Lavori Squero
                  </h3>
                </div>
                <span className="font-heading text-xs font-bold text-outline">1948 - 1952</span>
              </div>

              {selectedIntervention && (
                <div className="p-3 bg-primary/10 border border-primary/20 rounded-lg text-primary font-heading text-xs font-semibold">
                  ✓ {selectedIntervention}
                </div>
              )}

              <div className="space-y-3 font-sans text-xs">
                <div className="p-3 bg-surface-container-lowest rounded-lg border border-outline-variant/40 space-y-1">
                  <div className="flex justify-between font-heading text-[11px] font-bold text-primary">
                    <span>OTTOBRE 1952</span>
                    <span>SQUERO BELLARIA</span>
                  </div>
                  <p className="text-on-surface-variant">
                    Ispezione periodica d'autunno: calafatura a caldo della linea di galleggiamento.
                    Pece d'Istria e stoppa.
                  </p>
                </div>

                <div className="p-3 bg-surface-container-lowest rounded-lg border border-outline-variant/40 space-y-1">
                  <div className="flex justify-between font-heading text-[11px] font-bold text-tertiary">
                    <span>APRILE 1948</span>
                    <span>VARO MURANO</span>
                  </div>
                  <p className="text-on-surface-variant">
                    Consegna del Bragozzo Teresina a Bepi Scarpa. Moneta votiva da 10 Lire
                    incastonata sotto il madiere prodiero.
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-outline-variant/30 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(AppTab.SailEditor)
                  }}
                  className="w-full py-2.5 px-3 bg-surface-container-lowest hover:bg-surface-container border border-outline-variant/60 rounded-lg text-xs font-heading font-bold text-on-surface flex items-center justify-between transition-colors shadow-sm"
                >
                  <span className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-primary">
                      palette
                    </span>
                    Personalizza Araldica Vele
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-outline">
                    arrow_forward
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(AppTab.Lab)
                  }}
                  className="w-full py-2.5 px-3 bg-surface-container-lowest hover:bg-surface-container border border-outline-variant/60 rounded-lg text-xs font-heading font-bold text-on-surface flex items-center justify-between transition-colors shadow-sm"
                >
                  <span className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-tertiary">
                      science
                    </span>
                    Laboratorio & Simulatore Navale
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-outline">
                    arrow_forward
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(AppTab.Harbor)
                  }}
                  className="w-full py-2.5 px-3 bg-primary hover:bg-primary-container text-on-primary rounded-lg text-xs font-heading font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <span className="material-symbols-outlined text-[18px]">anchor</span>
                  Torna al Porto Canale
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
