/**
 * Sea Table — sortie navigation (§5.3, §12.2).
 *
 * Stitch: daylight timeline, tension barometer, wind and weather, hold,
 * haul triage and helm orders.
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { blockClock } from '../lab.js'
import type { SailTrim, TackHeading, Wind as WindType } from '../../core/types.js'
import { formatLogEvent, getSpeciesName, useTranslation } from '../../i18n/index.js'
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
  RegisterCard,
  SectionLabel,
  Stamp,
  StampTone,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'
import { FishArtSvg, FishSvgSize } from '../components/svg/FishArtSvg.js'
import { NauticalCompassSvg } from '../components/svg/NauticalCompassSvg.js'
import { BarometerSvg } from '../components/svg/BarometerSvg.js'
import { PixiCanvas } from '../pixi/PixiCanvas.js'
import { PixiGameSync } from '../pixi/sync/GameStateSync.js'

enum TrawlDepth {
  Surface = 'surface',
  Midwater = 'midwater',
  Bottom = 'bottom',
}

interface TrawlOption<T> {
  id: T
  label: string
}

const DEPTH_OPTIONS: readonly TrawlOption<TrawlDepth>[] = [
  { id: TrawlDepth.Surface, label: 'Superficie' },
  { id: TrawlDepth.Midwater, label: 'Mezzo' },
  { id: TrawlDepth.Bottom, label: 'Fondo' },
]

const HEADING_OPTIONS: readonly TrawlOption<TackHeading>[] = [
  { id: 'bow', label: 'Bolina' },
  { id: 'beam', label: 'Traverso' },
  { id: 'quarter', label: 'Poppa' },
]

const TRIM_OPTIONS: readonly TrawlOption<SailTrim>[] = [
  { id: 'reefed', label: 'Rizzati' },
  { id: 'balanced', label: 'Equilibrato' },
  { id: 'full', label: 'Vela Piena' },
]

const DAYLIGHT_BLOCKS = [0, 1, 2, 3, 4, 5, 6, 7] as const
const SUNSET_BLOCK = 6
const LAST_HAUL_BLOCK = 7
const TENSION_MAX = 10
const TENSION_DANGER = 7
const BOAT_SAILING_IMAGES = [
  '/assets/illustrations/bragozzo_teresina_pesca_mare_1952.webp',
  '/assets/illustrations/bragozzo_teresina_chioggia_1952.webp',
] as const
const BOAT_STORM_IMAGE_SRC = '/assets/illustrations/burrasca_di_bora_1952.webp'
const BOAT_PAIRED_IMAGES = [
  '/assets/illustrations/pesca_a_coccia_assunta_1952.webp',
  '/assets/illustrations/pesca_a_coccia_manovra_1952.webp',
] as const

export function SeaTableScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const stepSea = useGameStore((s) => s.stepSea)
  const concludeSortie = useGameStore((s) => s.concludeSortie)
  const emitted = useGameStore((s) => s.emitted)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { lang, strings } = useTranslation()

  const sortie = game.sortie
  const [selectedKeeps, setSelectedKeeps] = useState<string[]>([])
  const [trawlDepth, setTrawlDepth] = useState<TrawlDepth>(TrawlDepth.Midwater)

  const currentTrim: SailTrim = sortie?.sailTrim ?? 'balanced'
  const currentHeading: TackHeading = sortie?.tackHeading ?? 'beam'

  const handleUpdateTrim = (newTrim: SailTrim): void => {
    stepSea({
      type: 'SET_SAIL_TRIM',
      trim: newTrim,
      heading: currentHeading,
    })
  }

  const handleUpdateHeading = (newHeading: TackHeading): void => {
    stepSea({
      type: 'SET_SAIL_TRIM',
      trim: currentTrim,
      heading: newHeading,
    })
  }

  if (!sortie) {
    return (
      <Card tone={CardTone.Raised} className="mx-auto max-w-lg text-center">
        <Icon name="directions_boat" className="text-[40px] text-primary" />
        <h2 className="heading-3 mt-space-sm">{strings.sea.noActiveSortie}</h2>
        <p className="muted my-space-md">
          {strings.sea.sortieTitle} — Il Bragozzo Teresina è ormeggiato nel porto-canale di
          Bellaria.
        </p>
        <div className="flex justify-center gap-space-sm">
          <Button variant={ButtonVariant.Secondary} onClick={() => setActiveTab(AppTab.Squero)}>
            {strings.nav.squero}
          </Button>
          <Button onClick={() => setActiveTab(AppTab.Harbor)}>{strings.nav.harbor}</Button>
        </div>
      </Card>
    )
  }

  const currentBlock = sortie.block
  const currentWind: WindType = sortie.prevailingWind
  const holdCount = sortie.hold.length
  const holdMax = game.boat.hold
  const currentHaul = sortie.currentHaul ?? []
  const hasPendingHaul = currentHaul.length > 0
  const hasPendingStorm = sortie.pendingStorm !== undefined
  const hasPendingSieve = sortie.pendingSieve !== undefined
  const isStorm = sortie.tension >= TENSION_DANGER || hasPendingStorm
  const isStranded = sortie.phase === 'stranded'
  const isSunk = sortie.phase === 'sunk'
  const isTerminated = isStranded || isSunk

  const canHaul =
    sortie.phase === 'fishing' &&
    !sortie.noMoreHauls &&
    !hasPendingStorm &&
    !hasPendingSieve &&
    (game.boat.condition.gear ?? 0) > 0 &&
    currentBlock < LAST_HAUL_BLOCK

  const canReturn =
    !hasPendingStorm &&
    !hasPendingSieve &&
    !isTerminated &&
    sortie.phase !== 'return' &&
    sortie.phase !== 'arrived'

  const handleHaul = (): void => {
    stepSea({ type: 'HAUL' })
  }

  const handleReturn = (): void => {
    stepSea({ type: 'RETURN' })
  }

  const handleLighten = (): void => {
    stepSea({ type: 'STORM_CHOICE', lighten: true })
  }

  const handleHoldStorm = (): void => {
    stepSea({ type: 'STORM_CHOICE', lighten: false })
  }

  const handleSieveStrict = (): void => {
    stepSea({ type: 'SIEVE', choice: 'strict' })
  }

  const handleSieveLoose = (): void => {
    stepSea({ type: 'SIEVE', choice: 'loose' })
  }

  const handleConclude = (): void => {
    concludeSortie()
  }

  const handleConfirmCatch = (): void => {
    stepSea({
      type: 'SELECT_CATCH',
      keep: selectedKeeps,
    })
    setSelectedKeeps([])
  }

  const toggleKeep = (cardId: string): void => {
    if (selectedKeeps.includes(cardId)) {
      setSelectedKeeps(selectedKeeps.filter((id) => id !== cardId))
      return
    }
    setSelectedKeeps([...selectedKeeps, cardId])
  }

  // Toggles selection of all fish cards in haul (§5.4)
  const fishCardIds = currentHaul.filter((h) => h.card.kind === 'fish').map((h) => h.cardId)

  const allFishSelected =
    fishCardIds.length > 0 && fishCardIds.every((id) => selectedKeeps.includes(id))

  const toggleSelectAll = (): void => {
    if (allFishSelected) {
      setSelectedKeeps([])
      return
    }

    setSelectedKeeps(fishCardIds)
  }

  const tensionSegments = Array.from({ length: TENSION_MAX }, (_, i) => i + 1)

  /* Select illustration matching sea conditions */
  const soloPlateIndex = Math.abs(game.date.day - 1) % BOAT_SAILING_IMAGES.length
  let seaPlateSrc: string = BOAT_SAILING_IMAGES[soloPlateIndex] ?? BOAT_SAILING_IMAGES[0]
  let seaPlateAlt = strings.art.alts.seaSailing

  if (isStorm) {
    seaPlateSrc = BOAT_STORM_IMAGE_SRC
    seaPlateAlt = strings.art.alts.seaStorm
  } else if (sortie.paired) {
    const pairedPlateIndex = Math.abs(game.date.day - 1) % BOAT_PAIRED_IMAGES.length
    seaPlateSrc = BOAT_PAIRED_IMAGES[pairedPlateIndex] ?? BOAT_PAIRED_IMAGES[0]
    seaPlateAlt = strings.art.alts.seaPaired
  }

  return (
    <div className="page-grid">
      <div className="stack">
        {/* Daylight timeline */}
        <RegisterCard
          regTitle={strings.sea.routePlanTitle}
          regCode={strings.sea.routePlanCode}
          icon="explore"
        >
          <SectionLabel
            icon="schedule"
            aside={
              <Chip tone={currentBlock >= SUNSET_BLOCK ? ChipTone.Error : ChipTone.Solid}>
                B{currentBlock} · {blockClock(currentBlock)}
              </Chip>
            }
          >
            04:00 — 20:00
          </SectionLabel>

          <div className="grid grid-cols-4 gap-space-sm md:grid-cols-8">
            {DAYLIGHT_BLOCKS.map((b) => {
              const isPast = b < currentBlock
              const isCurrent = b === currentBlock
              const isSunset = b >= SUNSET_BLOCK

              let tone = 'border border-outline-variant/60 bg-surface-container-lowest'
              if (isCurrent) {
                tone =
                  'bg-primary-container text-on-primary shadow-button ring-1 ring-primary-container'
              } else if (isPast) {
                tone = 'border border-outline-variant/40 bg-surface-container'
              }

              return (
                <div
                  key={b}
                  className={`flex flex-col items-center rounded-lg p-space-sm text-center transition-colors ${tone}`}
                >
                  <span className="font-grotesk text-sm font-bold">B{b}</span>
                  <span className="num text-xs opacity-80">{blockClock(b)}</span>
                  <Icon
                    name={
                      isPast
                        ? 'check'
                        : isCurrent
                          ? 'navigation'
                          : isSunset
                            ? 'wb_twilight'
                            : 'radio_button_unchecked'
                    }
                    className="mt-space-xs text-[16px]"
                  />
                </div>
              )
            })}
          </div>
        </RegisterCard>

        <div className="canvas-viewport relative">
          <PixiCanvas className="absolute inset-0" priority />
          <img
            src={seaPlateSrc}
            alt={seaPlateAlt}
            className="plate-img relative z-10"
            {...PLATE_IMG_PROPS}
          />
        </div>

        <PixiGameSync />

        {/* Haul triage */}
        {hasPendingHaul && (
          <Card tone={CardTone.Raised}>
            <div className="row mb-space-md border-b border-outline-variant/60 pb-space-sm">
              <div>
                <h3 className="heading-4 flex items-center gap-space-xs">
                  <Icon name="set_meal" className="text-primary" />
                  {strings.sea.triageTitle}
                </h3>
                <p className="muted">{strings.sea.triageHint}</p>
              </div>

              <div className="flex items-center gap-space-sm">
                {fishCardIds.length > 0 && (
                  <Button
                    variant={ButtonVariant.Secondary}
                    size={ButtonSize.Small}
                    icon={allFishSelected ? 'remove_done' : 'done_all'}
                    onClick={toggleSelectAll}
                  >
                    {allFishSelected ? strings.sea.deselectAll : strings.sea.selectAll}
                  </Button>
                )}
                <Chip tone={ChipTone.Info}>
                  {strings.sea.holdLabel}: {holdCount + selectedKeeps.length} / {holdMax}
                </Chip>
              </div>
            </div>

            <div className="grid-cards-3">
              {currentHaul.map((hauled) => {
                const isSelected = selectedKeeps.includes(hauled.cardId)
                const card = hauled.card
                const isFish = card.kind === 'fish'
                const spName = isFish ? getSpeciesName(lang, card.id) : card.id

                return (
                  <button
                    key={hauled.cardId}
                    type="button"
                    className="card-interactive"
                    aria-pressed={isSelected}
                    onClick={() => toggleKeep(hauled.cardId)}
                  >
                    <span className="flex flex-col items-center gap-space-xs text-center">
                      {isFish && (
                        <FishArtSvg
                          speciesId={card.id}
                          size={FishSvgSize.Medium}
                          className="my-space-xs text-primary"
                        />
                      )}
                      <strong className="font-grotesk capitalize">{spName}</strong>
                      {isSelected ? (
                        <Icon name="check_circle" className="text-primary" />
                      ) : (
                        <span className="num text-xs text-outline">
                          {isFish
                            ? `${strings.sea.sizeLabel} ${card.size}`
                            : strings.sea.specialLabel}
                        </span>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>

            <Button
              className="mt-space-md"
              width={ButtonWidth.Block}
              icon="set_meal"
              onClick={handleConfirmCatch}
            >
              {strings.sea.stowSelected}
            </Button>
          </Card>
        )}
      </div>

      <aside className="stack">
        {/* Tension barometer + wind */}
        <Card>
          <SectionLabel
            icon="speed"
            aside={
              <Chip tone={isStorm ? ChipTone.Error : ChipTone.Neutral}>
                {isStorm ? strings.sea.stormWarning : `${sortie.tension} / ${TENSION_MAX}`}
              </Chip>
            }
          >
            {strings.sea.seaTension}
          </SectionLabel>

          {/* Nautical Instruments Dial Display */}
          <div className="my-space-sm flex items-center justify-around rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-space-xs">
            <BarometerSvg tension={sortie.tension} maxTension={TENSION_MAX} size={110} />
            <NauticalCompassSvg
              direction={currentWind.direction}
              strength={currentWind.strength}
              size={110}
            />
          </div>

          <div className="segments mb-space-md" aria-label={strings.sea.seaTension}>
            {tensionSegments.map((n) => {
              let tone = ''
              if (n <= sortie.tension) {
                tone = n >= TENSION_DANGER ? 'is-hot' : 'is-on'
              }

              return <div key={n} className={`segment ${tone}`} />
            })}
          </div>

          <div className="stat-grid">
            <div className="stat">
              <span className="stat-label">{strings.sea.windAndWeather}</span>
              <span className="stat-value uppercase">
                {currentWind.direction} ({currentWind.strength}B)
              </span>
            </div>
            <div className="stat">
              <span className="stat-label">{strings.common.phase}</span>
              <span className="stat-value capitalize">{sortie.phase}</span>
            </div>
          </div>
        </Card>

        {/* Helm orders */}
        <Card tone={CardTone.Raised}>
          <SectionLabel icon="navigation">{strings.sea.vesselActions}</SectionLabel>

          <div className="stack gap-space-sm">
            {hasPendingStorm && (
              <>
                <Button
                  variant={ButtonVariant.Danger}
                  size={ButtonSize.Large}
                  width={ButtonWidth.Block}
                  icon="warning"
                  onClick={handleLighten}
                >
                  {strings.sea.lightenHold}
                </Button>

                <Button
                  variant={ButtonVariant.Secondary}
                  size={ButtonSize.Large}
                  width={ButtonWidth.Block}
                  icon="shield"
                  onClick={handleHoldStorm}
                >
                  {strings.sea.holdStorm}
                </Button>
              </>
            )}

            {hasPendingSieve && (
              <>
                <Button
                  size={ButtonSize.Large}
                  width={ButtonWidth.Block}
                  icon="filter_alt"
                  onClick={handleSieveStrict}
                >
                  {strings.sea.sieveStrict}
                </Button>

                <Button
                  variant={ButtonVariant.Secondary}
                  size={ButtonSize.Large}
                  width={ButtonWidth.Block}
                  icon="waves"
                  onClick={handleSieveLoose}
                >
                  {strings.sea.sieveLoose}
                </Button>
              </>
            )}

            {!isTerminated && !hasPendingHaul && !hasPendingStorm && !hasPendingSieve && (
              <>
                {canHaul && (
                  <div className="card-inset mb-space-sm">
                    <div className="row mb-space-xs font-serif text-sm font-semibold text-on-surface-variant">
                      <span>{strings.sea.tacticTitle}</span>
                      <Stamp tone={StampTone.Ochre}>{strings.sea.tacticStamp}</Stamp>
                    </div>

                    <div className="mb-space-xs">
                      <span className="text-xs font-medium text-outline">
                        {strings.sea.sailTrimLabel}
                      </span>
                      <div className="mt-space-xs grid grid-cols-3 gap-space-xs">
                        {TRIM_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`rounded border px-space-xs py-space-xs text-center font-grotesk text-xs transition-colors ${
                              currentTrim === opt.id
                                ? 'border-primary bg-primary-container font-bold text-on-primary'
                                : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                            }`}
                            onClick={() => handleUpdateTrim(opt.id)}
                          >
                            <span>{strings.sea.trims[opt.id]}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mb-space-xs">
                      <span className="text-xs font-medium text-outline">
                        {strings.sea.windHeading}:
                      </span>
                      <div className="mt-space-xs grid grid-cols-3 gap-space-xs">
                        {HEADING_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`rounded border px-space-xs py-space-xs text-center font-grotesk text-xs transition-colors ${
                              currentHeading === opt.id
                                ? 'border-primary bg-primary-container font-bold text-on-primary'
                                : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                            }`}
                            onClick={() => handleUpdateHeading(opt.id)}
                          >
                            <span>{strings.sea.headings[opt.id]}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mb-space-xs">
                      <span className="text-xs font-medium text-outline">
                        {strings.sea.netDepth}:
                      </span>
                      <div className="mt-space-xs grid grid-cols-3 gap-space-xs">
                        {DEPTH_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`rounded border px-space-xs py-space-xs text-center font-grotesk text-xs transition-colors ${
                              trawlDepth === opt.id
                                ? 'border-primary bg-primary-container font-bold text-on-primary'
                                : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                            }`}
                            onClick={() => setTrawlDepth(opt.id)}
                          >
                            <span>{strings.sea.depths[opt.id]}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-space-xs rounded border border-outline-variant/60 bg-surface-container-lowest p-space-xs text-xs text-on-surface-variant">
                      <div className="flex justify-between font-mono">
                        <span>{strings.sea.targetLabel}:</span>
                        <strong className="text-on-surface">
                          {strings.sea.depthSummaries[trawlDepth]}
                        </strong>
                      </div>
                      <div className="mt-space-xs flex justify-between font-mono">
                        <span>{strings.sea.windHeading}:</span>
                        <strong className="text-on-surface">
                          {strings.sea.headingSummaries[currentHeading]}
                        </strong>
                      </div>
                      <div className="mt-space-xs flex justify-between font-mono">
                        <span>{strings.sea.sailTrimLabel}</span>
                        <strong className="text-on-surface">
                          {strings.sea.trimSummaries[currentTrim]}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                <Button
                  size={ButtonSize.Large}
                  width={ButtonWidth.Block}
                  disabled={!canHaul}
                  icon="set_meal"
                  onClick={handleHaul}
                >
                  {strings.sea.haulNets}
                </Button>

                <Button
                  variant={ButtonVariant.Secondary}
                  size={ButtonSize.Large}
                  width={ButtonWidth.Block}
                  disabled={!canReturn}
                  icon="anchor"
                  onClick={handleReturn}
                >
                  {strings.sea.returnToPort}
                </Button>
              </>
            )}

            {isTerminated && (
              <Button
                variant={ButtonVariant.Danger}
                size={ButtonSize.Large}
                width={ButtonWidth.Block}
                icon="navigation"
                onClick={handleConclude}
              >
                {strings.sea.concludeSortie}
              </Button>
            )}
          </div>
        </Card>

        {/* Hold */}
        <Card>
          <SectionLabel
            icon="inventory_2"
            aside={
              <span className="num text-xs font-bold">
                {holdCount} / {holdMax} {strings.common.crates}
              </span>
            }
          >
            {strings.sea.holdLabel}
          </SectionLabel>

          {sortie.hold.length === 0 ? (
            <p className="muted text-center">{strings.market.emptyHold}</p>
          ) : (
            <div className="max-h-48 overflow-y-auto">
              {sortie.hold.map((c, i) => (
                <div key={c.cardId ?? i} className="row-divided text-sm">
                  <span className="capitalize">{getSpeciesName(lang, c.species)}</span>
                  <span className="num text-xs text-outline">
                    {strings.sea.sizeLabel} {c.size}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Ticker */}
        <Card tone={CardTone.Inset}>
          <SectionLabel icon="air">{strings.sea.logbookTicker}</SectionLabel>
          <div className="max-h-32 overflow-y-auto text-xs">
            {emitted.slice(-4).map((e, idx) => (
              <div key={idx} className="row-divided log-row">
                {formatLogEvent(lang, e)}
              </div>
            ))}
            {emitted.length === 0 && <span className="text-outline">...</span>}
          </div>
        </Card>
      </aside>
    </div>
  )
}
