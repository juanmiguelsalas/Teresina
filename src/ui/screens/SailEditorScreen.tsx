/**
 * Family Sail Editor - Era I: Vela (1952) (§12.5).
 *
 * Implements the Stitch lug sail heraldry customizer:
 * interactive palette for natural Adriatic pigments (terracotta, ochre, pitch black, lime),
 * historical solar wheels and geometric clan emblems (Ruota Solare Scarpa).
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'

interface ColorOption {
  id: string
  name: string
  hex: string
  desc: string
}

const COLOR_PALETTE: ColorOption[] = [
  { id: 'ochre', name: 'Ocra Naturale', hex: '#d9822b', desc: 'Terre della Romagna' },
  { id: 'terracotta', name: 'Rosso Terracotta', hex: '#ba4930', desc: 'Biacca e cocciopesto' },
  { id: 'wood', name: 'Bruno Corteccia', hex: '#6f4733', desc: 'Scorza di pino marino' },
  { id: 'pitch', name: 'Nero Pece', hex: '#1e1b18', desc: 'Pece d’Istria cotta' },
  { id: 'lime', name: 'Bianco Calce', hex: '#efe8da', desc: 'Calce spenta di laguna' },
]

interface SymbolOption {
  id: string
  name: string
  origin: string
}

const HERALDRY_SYMBOLS: SymbolOption[] = [
  { id: 'scarpa-sun', name: 'Ruota Solare Scarpa', origin: 'Pellestrina & Bellaria (1948)' },
  { id: 'star', name: 'Stella dei Sette Mari', origin: 'Tradizione Chioggiotta' },
  { id: 'anchor', name: 'Croce e Ancora', origin: 'Voto dei Marinai' },
  { id: 'stripes', name: 'Frange Geometriche', origin: 'Riconoscimento a Distanza' },
]

export function SailEditorScreen(): JSX.Element {
  const setActiveTab = useGameStore((s) => s.setActiveTab)

  const [topColor, setTopColor] = useState<string>('#d9822b')
  const [stripeColor, setStripeColor] = useState<string>('#ba4930')
  const [selectedSymbol, setSelectedSymbol] = useState<string>('scarpa-sun')
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false)

  const handleApplyHeraldry = (): void => {
    setSavedSuccess(true)
    setTimeout(() => {
      setSavedSuccess(false)
      setActiveTab(AppTab.Squero)
    }, 1200)
  }

  return (
    <div className="w-full flex-1 flex flex-col pt-20 bg-background text-on-surface">
      {/* Top Banner Header */}
      <section className="w-full bg-surface-container border-b border-outline-variant/50 px-4 sm:px-8 py-3 flex items-center justify-between shadow-inner">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[24px]">palette</span>
          </div>
          <div>
            <div className="font-heading text-[11px] uppercase tracking-wider text-primary font-bold">
              ARALDICA MARINARA • ERA I: VELA (1952)
            </div>
            <h1 className="font-heading text-lg font-bold text-on-surface tracking-tight">
              Editor Vele di Famiglia — Vele al Terzo del Bragozzo
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab(AppTab.Squero)}
          className="px-4 py-1.5 bg-surface-container-high hover:bg-surface-container-highest text-on-surface rounded-lg font-heading text-xs font-bold tracking-wider uppercase transition-all border border-outline-variant/50 flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>TORNA ALLO SQUERO</span>
        </button>
      </section>

      {/* Main Studio Workspace */}
      <div className="w-full px-4 sm:px-8 py-6 flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Canvas Preview (7 cols) */}
          <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl p-6 border border-outline-variant/50 shadow-sm flex flex-col items-center justify-between gap-4">
            <div className="w-full flex justify-between items-center text-xs font-heading font-bold text-outline uppercase pb-2 border-b border-outline-variant/30">
              <span>Bozzetto Vela Maestra (Olona di Canapa)</span>
              <span className="text-primary">Stile Tradizionale 1952</span>
            </div>

            {/* SVG Interactive Canvas */}
            <div className="relative w-full flex items-center justify-center py-4 bg-surface-container-low rounded-xl border border-outline-variant/40 shadow-inner">
              <svg
                className="w-full max-w-md h-auto drop-shadow-md select-none"
                viewBox="0 0 400 480"
                fill="none"
              >
                <defs>
                  <linearGradient id="wood-spar-editor" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#3b2214" />
                    <stop offset="50%" stopColor="#643c24" />
                    <stop offset="100%" stopColor="#2e190d" />
                  </linearGradient>
                </defs>

                {/* Yard spar (Antenna) */}
                <line
                  x1="60"
                  y1="90"
                  x2="350"
                  y2="40"
                  stroke="url(#wood-spar-editor)"
                  strokeWidth="8"
                  strokeLinecap="round"
                />

                {/* Main Lug Sail Canvas */}
                <path
                  d="M 68 98 L 342 46 L 318 420 L 100 440 Z"
                  fill={topColor}
                  stroke="#452918"
                  strokeWidth="2"
                />

                {/* Heraldic Stripe Pattern */}
                <path
                  d="M 78 200 L 332 140 L 324 260 L 88 310 Z"
                  fill={stripeColor}
                  opacity="0.95"
                />

                {/* Seams */}
                <g stroke="#3a1e0f" strokeWidth="0.8" opacity="0.3">
                  <line x1="120" y1="88" x2="145" y2="435" />
                  <line x1="180" y1="78" x2="200" y2="430" />
                  <line x1="240" y1="65" x2="255" y2="425" />
                  <line x1="295" y1="52" x2="295" y2="422" />
                </g>

                {/* Clan Symbol */}
                {selectedSymbol === 'scarpa-sun' && (
                  <g id="editor-sun" transform="translate(205, 230)">
                    <circle cx="0" cy="0" r="44" fill="#ffe082" stroke="#7e2411" strokeWidth="3" />
                    <circle
                      cx="0"
                      cy="0"
                      r="30"
                      fill="none"
                      stroke="#7e2411"
                      strokeWidth="1.8"
                      strokeDasharray="5,4"
                    />
                    <circle cx="0" cy="0" r="12" fill="#7e2411" />
                    <circle cx="0" cy="0" r="4" fill="#fff8f4" />
                    <g stroke="#7e2411" strokeWidth="3" strokeLinecap="round">
                      <line x1="0" y1="-44" x2="0" y2="-12" />
                      <line x1="0" y1="12" x2="0" y2="44" />
                      <line x1="-44" y1="0" x2="-12" y2="0" />
                      <line x1="12" y1="0" x2="44" y2="0" />
                      <line x1="-31" y1="-31" x2="-8.5" y2="-8.5" />
                      <line x1="8.5" y1="8.5" x2="31" y2="31" />
                      <line x1="-31" y1="31" x2="-8.5" y2="-8.5" />
                      <line x1="8.5" y1="-8.5" x2="31" y2="-31" />
                    </g>
                  </g>
                )}

                {selectedSymbol === 'star' && (
                  <g id="editor-star" transform="translate(205, 230)">
                    <circle
                      cx="0"
                      cy="0"
                      r="40"
                      fill="#ffe082"
                      stroke="#7e2411"
                      strokeWidth="2.5"
                    />
                    <polygon
                      points="0,-32 9,-10 32,-9 14,7 20,30 0,16 -20,30 -14,7 -32,-9 -9,-10"
                      fill="#7e2411"
                      stroke="#421307"
                      strokeWidth="1.5"
                    />
                  </g>
                )}

                {selectedSymbol === 'anchor' && (
                  <g id="editor-anchor" transform="translate(205, 230)">
                    <circle
                      cx="0"
                      cy="0"
                      r="42"
                      fill="#ffe082"
                      stroke="#7e2411"
                      strokeWidth="2.5"
                    />
                    <circle cx="0" cy="-18" r="8" fill="none" stroke="#7e2411" strokeWidth="3" />
                    <line
                      x1="0"
                      y1="-10"
                      x2="0"
                      y2="28"
                      stroke="#7e2411"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <line
                      x1="-16"
                      y1="-2"
                      x2="16"
                      y2="-2"
                      stroke="#7e2411"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M -24 16 C -18 32 18 32 24 16"
                      fill="none"
                      stroke="#7e2411"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </g>
                )}
              </svg>
            </div>

            {savedSuccess && (
              <div className="w-full p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-700 font-heading text-xs font-bold text-center">
                ✓ ARMO VELE SALVATO CON SUCCESSO!
              </div>
            )}
          </div>

          {/* Right Controls Panel (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Color 1: Base Sail Field */}
            <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/50 shadow-sm space-y-3">
              <div className="font-heading text-xs uppercase font-bold text-primary tracking-wider">
                1. Tinta Base del Telo (Olona)
              </div>
              <div className="grid grid-cols-5 gap-2">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTopColor(c.hex)}
                    className={`h-12 rounded-lg border flex flex-col items-center justify-center transition-transform hover:scale-105 ${topColor === c.hex ? 'border-primary ring-2 ring-primary' : 'border-outline-variant/40'}`}
                    style={{ backgroundColor: c.hex }}
                    title={`${c.name} (${c.desc})`}
                  />
                ))}
              </div>
            </div>

            {/* Color 2: Stripe / Fascia */}
            <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/50 shadow-sm space-y-3">
              <div className="font-heading text-xs uppercase font-bold text-primary tracking-wider">
                2. Colore Fascia Araldica
              </div>
              <div className="grid grid-cols-5 gap-2">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setStripeColor(c.hex)}
                    className={`h-12 rounded-lg border flex flex-col items-center justify-center transition-transform hover:scale-105 ${stripeColor === c.hex ? 'border-primary ring-2 ring-primary' : 'border-outline-variant/40'}`}
                    style={{ backgroundColor: c.hex }}
                    title={`${c.name} (${c.desc})`}
                  />
                ))}
              </div>
            </div>

            {/* Symbol Picker */}
            <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/50 shadow-sm space-y-3">
              <div className="font-heading text-xs uppercase font-bold text-primary tracking-wider">
                3. Emblema e Segno di Famiglia
              </div>
              <div className="space-y-2">
                {HERALDRY_SYMBOLS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSymbol(s.id)}
                    className={`w-full p-3 rounded-lg border text-left flex items-center justify-between transition-colors ${selectedSymbol === s.id ? 'bg-surface-container-lowest border-primary font-bold text-primary shadow-sm' : 'bg-surface hover:bg-surface-container border-outline-variant/40 text-on-surface'}`}
                  >
                    <div>
                      <div className="font-heading text-xs">{s.name}</div>
                      <div className="font-sans text-[11px] text-outline">{s.origin}</div>
                    </div>
                    {selectedSymbol === s.id && (
                      <span className="material-symbols-outlined text-[20px] text-primary">
                        check_circle
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Submit Action */}
            <button
              type="button"
              onClick={handleApplyHeraldry}
              className="w-full py-3.5 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-heading text-xs font-bold uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">brush</span>
              <span>DIPINGI VELE & APPLICA ALLA TERESINA</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
