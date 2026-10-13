/**
 * Sail Studio — Bottega dei Telai e Araldica Marinara (Chioggia 1952).
 * Procedural heraldry studio with fleet recognition telemetry (§5.9).
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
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
  calcRepaintCost,
  fromSailColor,
  fromSailSymbol,
  HERALDIC_EMBLEMS,
  HERALDIC_PALETTE,
  HERALDIC_PATTERNS,
  HISTORICAL_PRESETS,
  HeraldicEmblem,
  toSailColor,
  toSailSymbol,
} from './squero/heraldic.js'
import type { HistoricalPreset } from './squero/heraldic.js'
import { SailPreviewSvg } from './squero/SailPreviewSvg.js'
import { TeresinaBoatSvg } from './squero/TeresinaBoatSvg.js'
import type { SailDesign, SailPattern } from '../../core/types.js'

const SAVED_FLASH_MS = 1400

enum ViewTab {
  Mainsail = 'mainsail',
  Foresail = 'foresail',
  Boat = 'boat',
}

function Swatches({
  value,
  onPick,
  palette,
}: {
  value: string
  onPick: (id: string) => void
  palette: Record<string, { name: string; desc: string }>
}): JSX.Element {
  return (
    <div className="grid grid-cols-5 gap-space-xs">
      {HERALDIC_PALETTE.map((c) => {
        const isPicked = value === c.id
        const { name, desc } = palette[c.id] ?? { name: c.id, desc: '' }

        return (
          <button
            key={c.id}
            type="button"
            title={`${name} (${desc})`}
            aria-label={name}
            aria-pressed={isPicked}
            className={`h-9 rounded border border-outline-variant transition-transform hover:scale-105 ${c.swatch} ${
              isPicked ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface' : ''
            }`}
            onClick={() => {
              onPick(c.id)
            }}
          />
        )
      })}
    </div>
  )
}

function isDesignEqual(a: SailDesign, b: SailDesign): boolean {
  if (a.baseColor !== b.baseColor) {
    return false
  }
  if (a.pattern !== b.pattern) {
    return false
  }
  if (a.patternColor !== b.patternColor) {
    return false
  }
  if (a.symbol !== b.symbol) {
    return false
  }
  if (a.symbolPosition !== b.symbolPosition) {
    return false
  }
  if (a.symbolColor !== b.symbolColor) {
    return false
  }
  if ((a.symbol === 'initials' || b.symbol === 'initials') && a.monogram !== b.monogram) {
    return false
  }

  return true
}

export function SailEditorScreen(): JSX.Element {
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const updateSailDesign = useGameStore((s) => s.updateSailDesign)
  const currentSail = useGameStore((s) => s.game.sail)
  const cash = useGameStore((s) => s.game.cash)
  const era = useGameStore((s) => s.game.era)
  const recognition = useGameStore((s) => s.game.recognition)
  const { strings } = useTranslation()
  const se = strings.sailEditor
  const common = strings.common

  const [baseId, setBaseId] = useState<string>(() => fromSailColor(currentSail.baseColor))
  const [patternId, setPatternId] = useState<SailPattern>(() => currentSail.pattern ?? 'bands_2')
  const [stripeId, setStripeId] = useState<string>(() => fromSailColor(currentSail.patternColor))
  const [emblem, setEmblem] = useState<HeraldicEmblem>(() => fromSailSymbol(currentSail.symbol))
  const [symbolColorId, setSymbolColorId] = useState<string>(() =>
    fromSailColor(currentSail.symbolColor ?? 'pitch_black'),
  )
  const [symbolPos, setSymbolPos] = useState<'upper' | 'center' | 'lower'>(
    () => currentSail.symbolPosition ?? 'center',
  )
  const [monogram, setMonogram] = useState<string>(() => currentSail.monogram ?? 'TS')
  const [viewTab, setViewTab] = useState<ViewTab>(ViewTab.Mainsail)
  const [saved, setSaved] = useState<boolean>(false)

  const activeEmblemMeta = se.emblems[emblem]

  const previewSail: SailDesign = {
    baseColor: toSailColor(baseId),
    pattern: patternId,
    patternColor: toSailColor(stripeId),
    symbol: toSailSymbol(emblem),
    symbolColor: toSailColor(symbolColorId),
    symbolPosition: symbolPos,
    monogram: emblem === HeraldicEmblem.Initials ? monogram : undefined,
  }

  const isUnchanged = isDesignEqual(previewSail, currentSail)
  const repaintCost = isUnchanged ? 0 : calcRepaintCost(era)
  const canAfford = cash >= repaintCost
  const escortMultiplier = (0.5 + recognition / 200).toFixed(2)

  const handleApplyPreset = (p: HistoricalPreset): void => {
    setBaseId(p.baseColor)
    setPatternId(p.pattern)
    setStripeId(p.patternColor)
    setEmblem(p.symbol)
    setSymbolColorId(p.symbolColor)
    setSymbolPos(p.symbolPosition)
  }

  const handleApply = (): void => {
    if (!canAfford) {
      return
    }

    updateSailDesign(previewSail, repaintCost)

    setSaved(true)
    setTimeout(() => {
      setSaved(false)
      setActiveTab(AppTab.Squero)
    }, SAVED_FLASH_MS)
  }

  return (
    <div className="page-grid">
      {/* Left Column: Canvas Preview & Fleet Telemetry */}
      <div className="stack">
        <Card className="stack">
          <div className="row items-center justify-between">
            <div>
              <span className="kicker">{se.kicker}</span>
              <h2 className="section-label">{se.title}</h2>
            </div>
            <div className="flex gap-space-xs">
              <Button
                size={ButtonSize.Small}
                variant={
                  viewTab === ViewTab.Mainsail ? ButtonVariant.Primary : ButtonVariant.Secondary
                }
                onClick={() => {
                  setViewTab(ViewTab.Mainsail)
                }}
              >
                {se.viewSail}
              </Button>
              <Button
                size={ButtonSize.Small}
                variant={
                  viewTab === ViewTab.Foresail ? ButtonVariant.Primary : ButtonVariant.Secondary
                }
                onClick={() => {
                  setViewTab(ViewTab.Foresail)
                }}
              >
                {se.viewForesail}
              </Button>
              <Button
                size={ButtonSize.Small}
                variant={viewTab === ViewTab.Boat ? ButtonVariant.Primary : ButtonVariant.Secondary}
                onClick={() => {
                  setViewTab(ViewTab.Boat)
                }}
              >
                {se.viewBoat}
              </Button>
            </div>
          </div>

          <div className="canvas-viewport--flat">
            {viewTab === ViewTab.Boat ? (
              <div className="relative w-full max-w-xl aspect-plate">
                <TeresinaBoatSvg sail={previewSail} />
              </div>
            ) : (
              <SailPreviewSvg
                sail={previewSail}
                ariaLabel={se.svgAriaLabel}
                isForesail={viewTab === ViewTab.Foresail}
                monogram={monogram}
              />
            )}
          </div>

          {saved && (
            <Chip tone={ChipTone.Teal} icon="check_circle">
              {se.savedToast}
            </Chip>
          )}

          {activeEmblemMeta && (
            <Card tone={CardTone.Inset} className="stack !gap-space-xs text-xs">
              <div className="row justify-between">
                <span className="section-label font-bold">
                  {se.familyLabel} {activeEmblemMeta.name}
                </span>
                <span className="kicker">
                  {se.rootLabel} {activeEmblemMeta.origin}
                </span>
              </div>
              <p className="muted">{se.mineralNote}</p>
            </Card>
          )}
        </Card>

        {/* Fleet Recognition Telemetry (§5.9) */}
        <Card tone={CardTone.Inset} className="stack !gap-space-sm text-xs">
          <div className="row items-center justify-between">
            <span className="section-label flex items-center gap-space-xs">
              <Icon name="visibility" className="text-[16px]" />
              {se.recognitionTitle}
            </span>
            <Chip tone={ChipTone.Primary}>
              {recognition} {se.pointsUnit}
            </Chip>
          </div>
          <div className="grid grid-cols-2 gap-space-sm">
            <div className="bg-surface p-space-xs rounded border border-outline-variant">
              <span className="muted block">{se.recognitionMultiplier}</span>
              <strong className="text-sm font-mono text-primary">×{escortMultiplier}</strong>
            </div>
            <div className="bg-surface p-space-xs rounded border border-outline-variant">
              <span className="muted block">{se.recognitionDecay}</span>
              <strong className="text-sm font-mono">{se.recognitionDecayValue}</strong>
            </div>
          </div>
        </Card>

        {/* Historical Presets Quick Bar */}
        <Card className="stack !gap-space-xs">
          <span className="kicker">{se.presetsTitle}</span>
          <div className="grid grid-cols-2 gap-space-xs">
            {HISTORICAL_PRESETS.map((p) => (
              <Button
                key={p.id}
                size={ButtonSize.Small}
                variant={ButtonVariant.Secondary}
                className="text-left !justify-start"
                onClick={() => {
                  handleApplyPreset(p)
                }}
              >
                <div className="stack !gap-0">
                  <span className="font-semibold text-xs">{se.presets[p.id]?.name ?? p.id}</span>
                  <span className="text-xs muted">{se.presets[p.id]?.family ?? ''}</span>
                </div>
              </Button>
            ))}
          </div>
        </Card>
      </div>

      {/* Right Column: Customizer Controls */}
      <div className="stack">
        {/* Step 1: Base Cloth */}
        <Card className="stack !gap-space-sm">
          <h3 className="section-label">{se.step1Title}</h3>
          <Swatches value={baseId} onPick={setBaseId} palette={se.palette} />
        </Card>

        {/* Step 2: Geometric Pattern & Stripe */}
        <Card className="stack !gap-space-sm">
          <h3 className="section-label">{se.step2Title}</h3>
          <div className="grid grid-cols-2 gap-space-xs">
            {HERALDIC_PATTERNS.map((p) => {
              const isSelected = patternId === p.id

              return (
                <Button
                  key={p.id}
                  size={ButtonSize.Small}
                  variant={isSelected ? ButtonVariant.Primary : ButtonVariant.Secondary}
                  className="!justify-start text-xs"
                  onClick={() => {
                    setPatternId(p.id)
                  }}
                >
                  {se.patterns[p.id]?.name ?? p.id}
                </Button>
              )
            })}
          </div>
          <span className="kicker pt-space-xs">{se.patternColorKicker}</span>
          <Swatches value={stripeId} onPick={setStripeId} palette={se.palette} />
        </Card>

        {/* Step 3: Emblem & Charge */}
        <Card className="stack !gap-space-sm">
          <h3 className="section-label">{se.step3Title}</h3>
          <div className="grid grid-cols-2 gap-space-xs max-h-48 overflow-y-auto pr-space-xs">
            {HERALDIC_EMBLEMS.map((s) => {
              const isSelected = emblem === s.id

              return (
                <Button
                  key={s.id}
                  variant={isSelected ? ButtonVariant.Primary : ButtonVariant.Secondary}
                  size={ButtonSize.Small}
                  width={ButtonWidth.Block}
                  className="!justify-between text-xs"
                  onClick={() => {
                    setEmblem(s.id)
                  }}
                >
                  <span className="truncate">{se.emblems[s.id]?.name ?? s.id}</span>
                  {isSelected && <Icon name="check" className="text-[14px]" />}
                </Button>
              )
            })}
          </div>
          <span className="kicker pt-space-xs">{se.symbolColorKicker}</span>
          <Swatches value={symbolColorId} onPick={setSymbolColorId} palette={se.palette} />
        </Card>

        {/* Step 4: Placement & Monogram */}
        <Card className="stack !gap-space-sm">
          <h3 className="section-label">{se.step4Title}</h3>
          <div className="row items-center justify-between">
            <span className="text-xs muted">{se.positionTitle}</span>
            <div className="flex gap-space-xs">
              <Button
                size={ButtonSize.Small}
                variant={symbolPos === 'upper' ? ButtonVariant.Primary : ButtonVariant.Secondary}
                onClick={() => {
                  setSymbolPos('upper')
                }}
              >
                {se.posUpper}
              </Button>
              <Button
                size={ButtonSize.Small}
                variant={symbolPos === 'center' ? ButtonVariant.Primary : ButtonVariant.Secondary}
                onClick={() => {
                  setSymbolPos('center')
                }}
              >
                {se.posCenter}
              </Button>
              <Button
                size={ButtonSize.Small}
                variant={symbolPos === 'lower' ? ButtonVariant.Primary : ButtonVariant.Secondary}
                onClick={() => {
                  setSymbolPos('lower')
                }}
              >
                {se.posLower}
              </Button>
            </div>
          </div>

          {emblem === HeraldicEmblem.Initials && (
            <div className="row items-center justify-between pt-space-xs">
              <span className="text-xs muted">{se.initialsLabel}</span>
              <input
                type="text"
                maxLength={2}
                value={monogram}
                onChange={(e) => {
                  setMonogram(e.target.value.toUpperCase())
                }}
                className="w-16 px-space-xs py-space-xs text-center font-bold font-serif rounded border border-outline bg-surface text-on-surface uppercase"
              />
            </div>
          )}
        </Card>

        {/* Squero Cost & Confirmation */}
        <Card tone={CardTone.Inset} className="stack !gap-space-xs text-xs">
          <div className="row items-center justify-between">
            <span className="muted">{se.workshopCost}</span>
            {repaintCost === 0 ? (
              <span className="text-teal font-semibold">{se.freePainting}</span>
            ) : (
              <span className="font-bold text-sm text-primary">
                {repaintCost} {common.coins}
              </span>
            )}
          </div>
          {!canAfford && <span className="text-error font-medium">{se.notEnoughCoins}</span>}
        </Card>

        <div className="grid grid-cols-2 gap-space-xs">
          <Button
            size={ButtonSize.Large}
            variant={ButtonVariant.Secondary}
            width={ButtonWidth.Block}
            onClick={() => {
              setActiveTab(AppTab.Squero)
            }}
          >
            {common.back}
          </Button>
          <Button
            size={ButtonSize.Large}
            width={ButtonWidth.Block}
            icon="brush"
            disabled={!canAfford}
            onClick={handleApply}
          >
            {se.applyBtn}
          </Button>
        </div>
      </div>
    </div>
  )
}
