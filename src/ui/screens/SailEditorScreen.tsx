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
import {
  fromSailColor,
  fromSailSymbol,
  HERALDIC_EMBLEMS,
  HERALDIC_PALETTE,
  toSailColor,
  toSailSymbol,
} from './squero/heraldic.js'
import type { HeraldicEmblem } from './squero/heraldic.js'
import { HeraldicEmblemArt } from './squero/HeraldicEmblemArt.js'

const SAVED_FLASH_MS = 1200

function Swatches({ value, onPick }: { value: string; onPick: (id: string) => void }): JSX.Element {
  return (
    <div className="grid grid-cols-5 gap-space-sm">
      {HERALDIC_PALETTE.map((c) => (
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
  return HERALDIC_PALETTE.find((c) => c.id === id)?.fill ?? ''
}

export function SailEditorScreen(): JSX.Element {
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const updateSailDesign = useGameStore((s) => s.updateSailDesign)
  const currentSail = useGameStore((s) => s.game.sail)

  const [baseId, setBaseId] = useState<string>(() => fromSailColor(currentSail.baseColor))
  const [stripeId, setStripeId] = useState<string>(() => fromSailColor(currentSail.patternColor))
  const [emblem, setEmblem] = useState<HeraldicEmblem>(() => fromSailSymbol(currentSail.symbol))
  const [saved, setSaved] = useState<boolean>(false)

  const handleApply = (): void => {
    updateSailDesign({
      baseColor: toSailColor(baseId),
      pattern: 'bands_2',
      patternColor: toSailColor(stripeId),
      symbol: toSailSymbol(emblem),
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
            <HeraldicEmblemArt emblem={emblem} x={205} y={230} />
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
          {HERALDIC_EMBLEMS.map((s) => (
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
