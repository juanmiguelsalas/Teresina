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
  CardTone,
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
import { TeresinaBoatSvg } from './squero/TeresinaBoatSvg.js'
import type { SailDesign } from '../../core/types.js'

const SAVED_FLASH_MS = 1200

enum PreviewMode {
  Detail = 'detail',
  Boat = 'boat',
}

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
  const [previewMode, setPreviewMode] = useState<PreviewMode>(PreviewMode.Detail)
  const [saved, setSaved] = useState<boolean>(false)

  const activeEmblemMeta = HERALDIC_EMBLEMS.find((e) => e.id === emblem)

  const previewSail: SailDesign = {
    baseColor: toSailColor(baseId),
    pattern: 'bands_2',
    patternColor: toSailColor(stripeId),
    symbol: toSailSymbol(emblem),
    symbolColor: 'pitch_black',
    symbolPosition: 'center',
  }

  const handleApply = (): void => {
    updateSailDesign(previewSail)

    setSaved(true)
    setTimeout(() => {
      setSaved(false)
      setActiveTab(AppTab.Squero)
    }, SAVED_FLASH_MS)
  }

  return (
    <div className="page-grid">
      <Card className="stack">
        <div className="row items-center justify-between">
          <div>
            <span className="kicker">Studio d&apos;Arte Marinaia • Chioggia 1952</span>
            <h2 className="section-label">Bozzetto e Araldica Vele al Terzo</h2>
          </div>
          <div className="flex gap-space-xs">
            <Button
              size={ButtonSize.Small}
              variant={
                previewMode === PreviewMode.Detail ? ButtonVariant.Primary : ButtonVariant.Secondary
              }
              onClick={() => {
                setPreviewMode(PreviewMode.Detail)
              }}
            >
              Vela
            </Button>
            <Button
              size={ButtonSize.Small}
              variant={
                previewMode === PreviewMode.Boat ? ButtonVariant.Primary : ButtonVariant.Secondary
              }
              onClick={() => {
                setPreviewMode(PreviewMode.Boat)
              }}
            >
              Barca
            </Button>
          </div>
        </div>

        <div className="canvas-viewport !h-auto flex justify-center p-space-md">
          {previewMode === PreviewMode.Detail ? (
            <svg
              className="h-auto w-full max-w-md select-none"
              viewBox="0 0 400 480"
              fill="none"
              role="img"
              aria-label="Sail preview"
            >
              {/* Antenna superiore (Yard) */}
              <line
                x1="60"
                y1="90"
                x2="350"
                y2="40"
                className="stroke-on-surface-variant"
                strokeWidth="8"
                strokeLinecap="round"
              />
              {/* Ferzo base di olona */}
              <path
                d="M 68 98 L 342 46 L 318 420 L 100 440 Z"
                className={`${fillOf(baseId)} stroke-on-surface-variant`}
                strokeWidth="2"
              />
              {/* Cuciture verticali dei ferzi di canapa */}
              <line
                x1="125"
                y1="90"
                x2="150"
                y2="435"
                stroke="currentColor"
                strokeOpacity="0.15"
                strokeWidth="1"
                strokeDasharray="4 2"
              />
              <line
                x1="185"
                y1="78"
                x2="205"
                y2="430"
                stroke="currentColor"
                strokeOpacity="0.15"
                strokeWidth="1"
                strokeDasharray="4 2"
              />
              <line
                x1="245"
                y1="66"
                x2="260"
                y2="425"
                stroke="currentColor"
                strokeOpacity="0.15"
                strokeWidth="1"
                strokeDasharray="4 2"
              />
              <line
                x1="300"
                y1="54"
                x2="305"
                y2="420"
                stroke="currentColor"
                strokeOpacity="0.15"
                strokeWidth="1"
                strokeDasharray="4 2"
              />

              {/* Fascia araldica */}
              <path
                d="M 78 200 L 332 140 L 324 260 L 88 310 Z"
                className={fillOf(stripeId)}
                opacity="0.95"
              />

              {/* Matafioni di terzaroli (Reef points) */}
              <line
                x1="90"
                y1="360"
                x2="320"
                y2="340"
                stroke="currentColor"
                strokeOpacity="0.3"
                strokeWidth="1"
                strokeDasharray="2 6"
              />

              {/* Emblema di famiglia */}
              <HeraldicEmblemArt emblem={emblem} x={205} y={230} />
            </svg>
          ) : (
            <div className="relative w-full max-w-xl aspect-plate">
              <TeresinaBoatSvg sail={previewSail} />
            </div>
          )}
        </div>

        {saved && (
          <Chip tone={ChipTone.Teal} icon="check_circle">
            Armo vele dipinto e applicato alla Teresina con successo!
          </Chip>
        )}

        {activeEmblemMeta && (
          <Card tone={CardTone.Inset} className="stack !gap-space-xs text-xs">
            <div className="row justify-between">
              <span className="section-label">Famiglia: {activeEmblemMeta.name}</span>
              <span className="kicker">Radice: {activeEmblemMeta.origin}</span>
            </div>
            <p className="muted">
              I colori minerali (terre d&apos;Istria e ocra) proteggono le fibre di canapa dalle
              intemperie marine e consentono il riconoscimento a grande distanza durante la paranza
              costiera.
            </p>
          </Card>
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
          <div className="grid grid-cols-1 gap-space-xs max-h-56 overflow-y-auto pr-space-xs">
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
          </div>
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
