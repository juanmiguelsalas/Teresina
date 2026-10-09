import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

interface ColorOption {
  id: string
  name: string
  hex: string
  desc: string
}

const COLOR_PALETTE: ColorOption[] = [
  { id: 'ochre', name: 'Ocra Naturale', hex: '#c8902e', desc: 'Terre della Romagna' },
  { id: 'terracotta', name: 'Rosso Terracotta', hex: '#9e3b26', desc: 'Biacca e cocciopesto' },
  { id: 'wood', name: 'Bruno Corteccia', hex: '#8a5a34', desc: 'Scorza di pino marino' },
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

  const [topColor, setTopColor] = useState<string>('#c8902e')
  const [stripeColor, setStripeColor] = useState<string>('#9e3b26')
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
    <div className="desk-viewport flex-col padding-md">
      {/* Top Banner Header */}
      <section className="flex flex-between flex-center padding-bottom-sm border-bottom-line w-full">
        <div className="flex flex-center gap-sm">
          <WaxSealBadge label="ARAL" color={WaxSealColor.Gold} size={WaxSealSize.Medium} />
          <div>
            <span className="hint block text-xs font-serif uppercase">
              ARALDICA MARINARA • ERA I: VELA (1952)
            </span>
            <h1 className="font-title text-xl margin-none text-ink">
              Editor Vele di Famiglia — Vele al Terzo del Bragozzo
            </h1>
          </div>
        </div>

        <BrassButton
          variant={BrassButtonVariant.Secondary}
          size={BrassButtonSize.Medium}
          onClick={() => setActiveTab(AppTab.Squero)}
        >
          ← TORNA ALLO SQUERO
        </BrassButton>
      </section>

      {/* Main Studio Workspace */}
      <div className="w-full max-w-6xl mx-auto padding-md-y flex flex-col gap-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-md items-start">
          {/* Left Canvas Preview (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-sm">
            <ParchmentCard variant={ParchmentVariant.Standard} className="flex flex-col gap-sm">
              <div className="flex flex-between flex-center font-serif text-xs font-bold text-soft uppercase border-bottom-line padding-bottom-xs">
                <span>Bozzetto Vela Maestra (Olona di Canapa)</span>
                <span className="text-ink">Stile Tradizionale 1952</span>
              </div>

              {/* SVG Interactive Canvas */}
              <div className="canvas-viewport relative w-full flex flex-center padding-sm bg-surface rounded-md border-line">
                <svg
                  className="w-full max-w-md h-auto select-none"
                  viewBox="0 0 400 480"
                  fill="none"
                >
                  <defs>
                    <linearGradient id="wood-spar-editor" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#4a2e16" />
                      <stop offset="50%" stopColor="#8a5a34" />
                      <stop offset="100%" stopColor="#4a2e16" />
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
                      <circle
                        cx="0"
                        cy="0"
                        r="44"
                        fill="#fef08a"
                        stroke="#9e3b26"
                        strokeWidth="3"
                      />
                      <circle
                        cx="0"
                        cy="0"
                        r="30"
                        fill="none"
                        stroke="#9e3b26"
                        strokeWidth="1.8"
                        strokeDasharray="5,4"
                      />
                      <circle cx="0" cy="0" r="12" fill="#9e3b26" />
                      <circle cx="0" cy="0" r="4" fill="#efe8da" />
                      <g stroke="#9e3b26" strokeWidth="3" strokeLinecap="round">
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
                        fill="#fef08a"
                        stroke="#9e3b26"
                        strokeWidth="2.5"
                      />
                      <polygon
                        points="0,-32 9,-10 32,-9 14,7 20,30 0,16 -20,30 -14,7 -32,-9 -9,-10"
                        fill="#9e3b26"
                        stroke="#4a2e16"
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
                        fill="#fef08a"
                        stroke="#9e3b26"
                        strokeWidth="2.5"
                      />
                      <circle cx="0" cy="-18" r="8" fill="none" stroke="#9e3b26" strokeWidth="3" />
                      <line
                        x1="0"
                        y1="-10"
                        x2="0"
                        y2="28"
                        stroke="#9e3b26"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                      <line
                        x1="-16"
                        y1="-2"
                        x2="16"
                        y2="-2"
                        stroke="#9e3b26"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                      <path
                        d="M -24 16 C -18 32 18 32 24 16"
                        fill="none"
                        stroke="#9e3b26"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </g>
                  )}
                </svg>
              </div>

              {savedSuccess && (
                <div className="chip-pouch font-serif text-xs text-center">
                  ✓ ARMO VELE SALVATO CON SUCCESSO!
                </div>
              )}
            </ParchmentCard>
          </div>

          {/* Right Controls Panel (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-sm">
            {/* Color 1: Base Sail Field */}
            <ParchmentCard variant={ParchmentVariant.Aged} className="space-y-xs">
              <span className="font-serif text-xs uppercase font-bold text-ink block">
                1. Tinta Base del Telo (Olona)
              </span>
              <div className="grid grid-cols-5 gap-xs">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTopColor(c.hex)}
                    className="h-10 rounded-sm border flex flex-col flex-center pointer transition-transform hover:scale-105"
                    style={{
                      backgroundColor: c.hex,
                      outline: topColor === c.hex ? '2px solid var(--brass-light)' : 'none',
                    }}
                    title={`${c.name} (${c.desc})`}
                  />
                ))}
              </div>
            </ParchmentCard>

            {/* Color 2: Stripe / Fascia */}
            <ParchmentCard variant={ParchmentVariant.Aged} className="space-y-xs">
              <span className="font-serif text-xs uppercase font-bold text-ink block">
                2. Colore Fascia Araldica
              </span>
              <div className="grid grid-cols-5 gap-xs">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setStripeColor(c.hex)}
                    className="h-10 rounded-sm border flex flex-col flex-center pointer transition-transform hover:scale-105"
                    style={{
                      backgroundColor: c.hex,
                      outline: stripeColor === c.hex ? '2px solid var(--brass-light)' : 'none',
                    }}
                    title={`${c.name} (${c.desc})`}
                  />
                ))}
              </div>
            </ParchmentCard>

            {/* Symbol Picker */}
            <ParchmentCard variant={ParchmentVariant.Aged} className="space-y-xs">
              <span className="font-serif text-xs uppercase font-bold text-ink block">
                3. Emblema e Segno di Famiglia
              </span>
              <div className="space-y-xs">
                {HERALDRY_SYMBOLS.map((s) => (
                  <BrassButton
                    key={s.id}
                    variant={
                      selectedSymbol === s.id
                        ? BrassButtonVariant.Primary
                        : BrassButtonVariant.Secondary
                    }
                    size={BrassButtonSize.Small}
                    onClick={() => setSelectedSymbol(s.id)}
                    fullWidth
                    className="text-left flex flex-between"
                  >
                    <span>
                      {s.name} ({s.origin})
                    </span>
                    {selectedSymbol === s.id && <span>✓</span>}
                  </BrassButton>
                ))}
              </div>
            </ParchmentCard>

            {/* Submit Action */}
            <BrassButton
              variant={BrassButtonVariant.Primary}
              size={BrassButtonSize.Large}
              onClick={handleApplyHeraldry}
              fullWidth
            >
              🖌️ DIPINGI VELE & APPLICA ALLA TERESINA
            </BrassButton>
          </div>
        </div>
      </div>
    </div>
  )
}
