/**
 * Squero Blueprint subcomponent.
 * Renders technical drawing, diagnostic pins, and hull integrity gauges.
 */

import React from 'react'
import { ParchmentCard, ParchmentVariant } from '../../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../../components/WaxSealBadge.js'

export interface SqueroBlueprintProps {
  activePin: number | null
  onSelectPin: (pin: number) => void
  hullCond: number
  sailCond: number
  riggingCond: number
  gearCond: number
}

export function SqueroBlueprint({
  activePin,
  onSelectPin,
  hullCond,
  sailCond,
  riggingCond,
  gearCond,
}: SqueroBlueprintProps): JSX.Element {
  return (
    <ParchmentCard variant={ParchmentVariant.Standard} className="p-6 flex flex-col gap-6">
      {/* Blueprint Drawing Container */}
      <div
        className="relative w-full rounded-lg border border-[var(--ink-faded)]/30 p-6 overflow-hidden flex flex-col justify-between"
        style={{
          minHeight: '600px',
          background:
            'linear-gradient(180deg, rgba(238, 226, 204, 0.6) 0%, rgba(226, 212, 187, 0.85) 100%)',
        }}
      >
        {/* Technical Grid Pattern */}
        <svg className="absolute inset-0 w-full h-full text-[var(--ink-faded)]/15 pointer-events-none">
          <defs>
            <pattern id="tech-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke="currentColor" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#tech-grid)" />
        </svg>

        {/* Blueprint Top Header Badge */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 bg-[var(--parchment-aged)] px-3.5 py-1.5 rounded border border-[var(--ink-faded)]/30 shadow-sm">
            <WaxSealBadge size={WaxSealSize.Small} color={WaxSealColor.Vermilion} />
            <span className="font-serif text-xs font-bold uppercase tracking-wider text-[var(--ink-dark)]">
              Vele al Terzo: Ocra & Rosso Terracotta (Ruota Solare Scarpa)
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-[var(--parchment-aged)] px-3 py-1.5 rounded border border-[var(--ink-faded)]/30 shadow-sm font-serif text-xs text-[var(--ink-dark)] font-bold">
              <span className="material-symbols-outlined text-[16px] text-[var(--brass-edge)]">
                straighten
              </span>
              <span>Scala 1:25</span>
            </div>
          </div>
        </div>

        {/* SVG Technical Drawing */}
        <div className="relative z-10 w-full my-auto py-4 px-6 flex items-center justify-center">
          <div className="relative w-full flex items-center justify-center max-w-4xl">
            <svg
              className="w-full h-auto drop-shadow-md select-none"
              viewBox="80 40 760 460"
              fill="none"
              style={{ height: '520px', maxHeight: '520px' }}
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
                <path d="M 252 235 L 424 172 L 418 248 L 261 292 Z" fill="url(#sq-sail-red)" />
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
                <path d="M 518 238 L 696 172 L 688 238 L 526 288 Z" fill="url(#sq-sail-red)" />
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
              onClick={() => {
                onSelectPin(1)
              }}
              className="absolute cursor-pointer z-30 transition-transform hover:scale-110"
              style={{ left: '54%', top: '78%' }}
              title="Punto 1: Scafo in Rovere & Fasciame"
            >
              <div
                className={`w-8 h-8 rounded-full font-serif font-bold text-xs flex items-center justify-center shadow-lg ring-2 ring-amber-950 ${
                  activePin === 1
                    ? 'bg-amber-600 text-amber-50 ring-4 ring-amber-400'
                    : 'bg-[var(--brass-surface)] text-[var(--ink-dark)]'
                }`}
              >
                1
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectPin(2)
              }}
              className="absolute cursor-pointer z-30 transition-transform hover:scale-110"
              style={{ left: '34%', top: '38%' }}
              title="Punto 2: Vele al Terzo"
            >
              <div
                className={`w-8 h-8 rounded-full font-serif font-bold text-xs flex items-center justify-center shadow-lg ring-2 ring-amber-950 ${
                  activePin === 2
                    ? 'bg-amber-600 text-amber-50 ring-4 ring-amber-400'
                    : 'bg-[var(--brass-surface)] text-[var(--ink-dark)]'
                }`}
              >
                2
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectPin(3)
              }}
              className="absolute cursor-pointer z-30 transition-transform hover:scale-110"
              style={{ left: '8%', top: '80%' }}
              title="Punto 3: Manovre, Timone & Sartie"
            >
              <div
                className={`w-8 h-8 rounded-full font-serif font-bold text-xs flex items-center justify-center shadow-lg ring-2 ring-amber-950 ${
                  activePin === 3
                    ? 'bg-amber-600 text-amber-50 ring-4 ring-amber-400'
                    : 'bg-[var(--brass-surface)] text-[var(--ink-dark)]'
                }`}
              >
                3
              </div>
            </button>
          </div>
        </div>

        {/* Blueprint Footnote */}
        <div className="relative z-20 flex flex-wrap items-center justify-between text-xs text-[var(--ink-faded)] font-serif border-t border-[var(--ink-faded)]/30 pt-3 bg-[var(--parchment-aged)]/80 backdrop-blur px-4 py-2 rounded">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-[var(--ink-dark)] font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-700" /> Pece di calafatura stesa a
              caldo su canapa
            </span>
            <span>•</span>
            <span>Chiodatura in rame di Cipro</span>
          </div>
          <span className="uppercase tracking-wider font-bold">
            Rilevamento: Squero San Rocco • Chioggia
          </span>
        </div>
      </div>

      {/* Structural Condition Gauges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <ParchmentCard
            variant={ParchmentVariant.Aged}
            className="p-3.5 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between font-serif">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-faded)]">
                Scafo Legno
              </span>
              <span className="text-xs font-bold text-[var(--ink-dark)]">{hullCond}%</span>
            </div>
            <div className="w-full bg-[var(--parchment)] h-2 rounded-full mt-2.5 overflow-hidden border border-[var(--ink-faded)]/30">
              <div
                className="bg-amber-800 h-full rounded-full transition-all"
                style={{ width: `${hullCond}%` }}
              />
            </div>
          </ParchmentCard>

          <ParchmentCard
            variant={ParchmentVariant.Aged}
            className="p-3.5 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between font-serif">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-faded)]">
                Timone & Cavi
              </span>
              <span className="text-xs font-bold text-[var(--ink-dark)]">{riggingCond}%</span>
            </div>
            <div className="w-full bg-[var(--parchment)] h-2 rounded-full mt-2.5 overflow-hidden border border-[var(--ink-faded)]/30">
              <div
                className="bg-amber-700 h-full rounded-full transition-all"
                style={{ width: `${riggingCond}%` }}
              />
            </div>
          </ParchmentCard>

          <ParchmentCard
            variant={ParchmentVariant.Aged}
            className="p-3.5 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between font-serif">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-faded)]">
                Armo Vele
              </span>
              <span className="text-xs font-bold text-[var(--ink-dark)]">{sailCond}%</span>
            </div>
            <div className="w-full bg-[var(--parchment)] h-2 rounded-full mt-2.5 overflow-hidden border border-[var(--ink-faded)]/30">
              <div
                className="bg-orange-700 h-full rounded-full transition-all"
                style={{ width: `${sailCond}%` }}
              />
            </div>
          </ParchmentCard>

          <ParchmentCard
            variant={ParchmentVariant.Aged}
            className="p-3.5 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between font-serif">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-faded)]">
                Attrezzatura
              </span>
              <span className="text-xs font-bold text-[var(--ink-dark)]">{gearCond}%</span>
            </div>
            <div className="w-full bg-[var(--parchment)] h-2 rounded-full mt-2.5 overflow-hidden border border-[var(--ink-faded)]/30">
              <div
                className="bg-yellow-800 h-full rounded-full transition-all"
                style={{ width: `${gearCond}%` }}
              />
            </div>
          </ParchmentCard>
        </div>

        {/* Authenticity Barometer */}
        <ParchmentCard
          variant={ParchmentVariant.Dispatch}
          className="lg:col-span-4 p-3.5 flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between font-serif">
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-widest text-[var(--ink-dark)] font-bold">
                Barometro di Cantiere
              </span>
              <WaxSealBadge size={WaxSealSize.Small} color={WaxSealColor.Gold} />
            </div>
            <span className="text-sm font-bold text-[var(--ink-dark)]">94% Orig.</span>
          </div>

          <div className="w-full bg-[var(--parchment)] h-2 rounded-full overflow-hidden border border-[var(--ink-faded)]/30">
            <div
              className="bg-amber-700 h-full rounded-full transition-all"
              style={{ width: '94%' }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-serif text-[var(--ink-faded)] pt-1 border-t border-[var(--ink-faded)]/20">
            <span>
              Rischio: <strong>Minimo</strong>
            </span>
            <span className="font-bold text-[var(--ink-dark)]">Valore: 850 L.</span>
          </div>
        </ParchmentCard>
      </div>
    </ParchmentCard>
  )
}
