/**
 * Sail Studio — pick sail colours and a family emblem.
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
  Chip,
  ChipTone,
  Icon,
} from '../components/kit.js'

interface ColorOption {
  id: string
  name: string
  desc: string
  swatch: string
  fill: string
}

const COLOR_PALETTE: ColorOption[] = [
  {
    id: 'ochre',
    name: 'Ocra Naturale',
    desc: 'Terre della Romagna',
    swatch: 'bg-ochre',
    fill: 'fill-ochre',
  },
  {
    id: 'terracotta',
    name: 'Rosso Terracotta',
    desc: 'Biacca e cocciopesto',
    swatch: 'bg-primary-container',
    fill: 'fill-primary-container',
  },
  {
    id: 'wood',
    name: 'Bruno Corteccia',
    desc: 'Scorza di pino marino',
    swatch: 'bg-on-surface-variant',
    fill: 'fill-on-surface-variant',
  },
  {
    id: 'pitch',
    name: 'Nero Pece',
    desc: 'Pece d’Istria cotta',
    swatch: 'bg-on-surface',
    fill: 'fill-on-surface',
  },
  {
    id: 'lime',
    name: 'Bianco Calce',
    desc: 'Calce spenta di laguna',
    swatch: 'bg-surface-container-lowest',
    fill: 'fill-surface-container-lowest',
  },
]

enum Emblem {
  Sun = 'scarpa-sun',
  Star = 'star',
  Anchor = 'anchor',
  Stripes = 'stripes',
}

const EMBLEMS: { id: Emblem; name: string; origin: string }[] = [
  { id: Emblem.Sun, name: 'Ruota Solare Scarpa', origin: 'Pellestrina & Bellaria (1948)' },
  { id: Emblem.Star, name: 'Stella dei Sette Mari', origin: 'Tradizione Chioggiotta' },
  { id: Emblem.Anchor, name: 'Croce e Ancora', origin: 'Voto dei Marinai' },
  { id: Emblem.Stripes, name: 'Frange Geometriche', origin: 'Riconoscimento a Distanza' },
]

const SAVED_FLASH_MS = 1200
const SUN_RAYS = [0, 45, 90, 135, 180, 225, 270, 315]

function EmblemArt({ emblem }: { emblem: Emblem }): JSX.Element | null {
  if (emblem === Emblem.Sun) {
    return (
      <g transform="translate(205, 230)">
        <circle r="44" className="fill-primary-fixed stroke-primary" strokeWidth="3" />
        <circle r="12" className="fill-primary" />
        <g className="stroke-primary" strokeWidth="3" strokeLinecap="round">
          {SUN_RAYS.map((deg) => (
            <line key={deg} x1="0" y1="-44" x2="0" y2="-14" transform={`rotate(${deg})`} />
          ))}
        </g>
      </g>
    )
  }

  if (emblem === Emblem.Star) {
    return (
      <g transform="translate(205, 230)">
        <circle r="40" className="fill-primary-fixed stroke-primary" strokeWidth="2.5" />
        <polygon
          points="0,-32 9,-10 32,-9 14,7 20,30 0,16 -20,30 -14,7 -32,-9 -9,-10"
          className="fill-primary"
        />
      </g>
    )
  }

  if (emblem === Emblem.Anchor) {
    return (
      <g transform="translate(205, 230)">
        <circle r="42" className="fill-primary-fixed stroke-primary" strokeWidth="2.5" />
        <g className="stroke-primary" strokeWidth="4" strokeLinecap="round" fill="none">
          <circle cy="-18" r="8" />
          <line x1="0" y1="-10" x2="0" y2="28" />
          <line x1="-16" y1="-2" x2="16" y2="-2" />
          <path d="M -24 16 C -18 32 18 32 24 16" />
        </g>
      </g>
    )
  }

  return null
}

function Swatches({ value, onPick }: { value: string; onPick: (id: string) => void }): JSX.Element {
  return (
    <div className="grid grid-cols-5 gap-space-sm">
      {COLOR_PALETTE.map((c) => (
        <button
          key={c.id}
          type="button"
          title={`${c.name} (${c.desc})`}
          aria-label={c.name}
          aria-pressed={value === c.id}
          className={`h-10 rounded border border-outline-variant transition-transform hover:scale-105 ${c.swatch} ${
            value === c.id ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface' : ''
          }`}
          onClick={() => {
            onPick(c.id)
          }}
        />
      ))}
    </div>
  )
}

function fillOf(id: string): string {
  return COLOR_PALETTE.find((c) => c.id === id)?.fill ?? ''
}

import type { SailColorName, SailSymbol } from '../../core/types.js'

function toSailColor(id: string): SailColorName {
  if (id === 'terracotta') {
    return 'brick_red'
  }
  if (id === 'pitch') {
    return 'pitch_black'
  }
  if (id === 'lime') {
    return 'salt_white'
  }
  return 'ochre'
}

export function SailEditorScreen(): JSX.Element {
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const updateSailDesign = useGameStore((s) => s.updateSailDesign)

  const [baseId, setBaseId] = useState<string>('ochre')
  const [stripeId, setStripeId] = useState<string>('terracotta')
  const [emblem, setEmblem] = useState<Emblem>(Emblem.Sun)
  const [saved, setSaved] = useState<boolean>(false)

  const handleApply = (): void => {
    let symbol: SailSymbol = 'sun_wheel'
    if (emblem === Emblem.Star) {
      symbol = 'star'
    } else if (emblem === Emblem.Anchor) {
      symbol = 'anchor'
    } else if (emblem === Emblem.Stripes) {
      symbol = 'cross'
    }

    updateSailDesign({
      baseColor: toSailColor(baseId),
      pattern: 'bands_2',
      patternColor: toSailColor(stripeId),
      symbol,
      symbolColor: 'pitch_black',
      symbolPosition: 'center',
    })

    setSaved(true)
    setTimeout(() => {
      setSaved(false)
      setActiveTab(AppTab.Squero)
    }, SAVED_FLASH_MS)
  }

  return (
    <div className="page-grid">
      <Card className="stack">
        <div className="row">
          <h2 className="section-label">Bozzetto Vela Maestra (Olona di Canapa)</h2>
          <Chip tone={ChipTone.Neutral}>Stile Tradizionale 1952</Chip>
        </div>

        <div className="canvas-viewport !h-auto flex justify-center p-space-md">
          <svg
            className="h-auto w-full max-w-md select-none"
            viewBox="0 0 400 480"
            fill="none"
            role="img"
            aria-label="Sail preview"
          >
            <line
              x1="60"
              y1="90"
              x2="350"
              y2="40"
              className="stroke-on-surface-variant"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d="M 68 98 L 342 46 L 318 420 L 100 440 Z"
              className={`${fillOf(baseId)} stroke-on-surface-variant`}
              strokeWidth="2"
            />
            <path
              d="M 78 200 L 332 140 L 324 260 L 88 310 Z"
              className={fillOf(stripeId)}
              opacity="0.95"
            />
            <EmblemArt emblem={emblem} />
          </svg>
        </div>

        {saved && (
          <Chip tone={ChipTone.Teal} icon="check_circle">
            Armo vele salvato con successo
          </Chip>
        )}
      </Card>

      <div className="stack">
        <Card className="stack !gap-space-sm">
          <h3 className="section-label">1. Tinta Base del Telo (Olona)</h3>
          <Swatches value={baseId} onPick={setBaseId} />
        </Card>

        <Card className="stack !gap-space-sm">
          <h3 className="section-label">2. Colore Fascia Araldica</h3>
          <Swatches value={stripeId} onPick={setStripeId} />
        </Card>

        <Card className="stack !gap-space-sm">
          <h3 className="section-label">3. Emblema e Segno di Famiglia</h3>
          {EMBLEMS.map((s) => (
            <Button
              key={s.id}
              variant={emblem === s.id ? ButtonVariant.Primary : ButtonVariant.Secondary}
              size={ButtonSize.Small}
              width={ButtonWidth.Block}
              className="justify-between"
              onClick={() => {
                setEmblem(s.id)
              }}
            >
              <span>
                {s.name} ({s.origin})
              </span>
              {emblem === s.id && <Icon name="check" className="text-[16px]" />}
            </Button>
          ))}
        </Card>

        <Button
          size={ButtonSize.Large}
          width={ButtonWidth.Block}
          icon="brush"
          onClick={handleApply}
        >
          Dipingi vele & applica alla Teresina
        </Button>
      </div>
    </div>
  )
}
