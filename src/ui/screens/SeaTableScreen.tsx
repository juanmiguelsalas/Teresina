/**
 * Sea Table Screen - Sortie Navigation (§5.3, §12.2).
 *
 * Diegetic nautical desk interface for active voyages:
 * - 8-block daylight track with brass timeline markers
 * - Pixi navigation canvas framed with brass bezel
 * - Analog tension barometer and tactical wind & weather instruments
 * - Fish-well cargo hold with live fish catch triage
 * - Interactive brass helm controls (Tirare la Rete, Ritorno in Porto, Alleggerire Carico).
 */

import { useState } from 'react'
import {
  AlertTriangle,
  Anchor,
  Check,
  Clock,
  Compass,
  Fish,
  Navigation,
  Ship,
  Sun,
  Waves,
  Wind,
} from 'lucide-react'
import { AppTab, useGameStore } from '../../app/store.js'
import { blockClock } from '../lab.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import type { Wind as WindType } from '../../core/types.js'
import { getSpeciesName, useTranslation } from '../../i18n/index.js'
import { AnalogDial, DialType } from '../components/AnalogDial.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

const DAYLIGHT_BLOCKS = [0, 1, 2, 3, 4, 5, 6, 7] as const

export function SeaTableScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const stepSea = useGameStore((s) => s.stepSea)
  const concludeSortie = useGameStore((s) => s.concludeSortie)
  const emitted = useGameStore((s) => s.emitted)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { lang, strings } = useTranslation()

  const sortie = game.sortie
  const [selectedKeeps, setSelectedKeeps] = useState<string[]>([])

  if (!sortie) {
    return (
      <div className="container-centered padding-lg">
        <ParchmentCard
          variant={ParchmentVariant.Standard}
          className="text-center padding-lg max-w-lg"
        >
          <div className="flex flex-center margin-bottom-md">
            <WaxSealBadge
              icon={<Ship size={24} />}
              color={WaxSealColor.Gold}
              size={WaxSealSize.Large}
            />
          </div>
          <h2 className="font-serif margin-none">{strings.sea.noActiveSortie}</h2>
          <p className="hint font-serif text-sm margin-md-y leading-relaxed">
            {strings.sea.sortieTitle} — Il Bragozzo Teresina è ormeggiato nel porto-canale di
            Bellaria.
          </p>
          <div className="flex flex-center gap-sm margin-top-md">
            <BrassButton
              variant={BrassButtonVariant.Secondary}
              size={BrassButtonSize.Medium}
              onClick={() => {
                setActiveTab(AppTab.Squero)
              }}
            >
              {strings.nav.squero}
            </BrassButton>
            <BrassButton
              variant={BrassButtonVariant.Primary}
              size={BrassButtonSize.Medium}
              onClick={() => {
                setActiveTab(AppTab.Harbor)
              }}
            >
              {strings.nav.harbor}
            </BrassButton>
          </div>
        </ParchmentCard>
      </div>
    )
  }

  const currentBlock = sortie.block
  const currentWind: WindType = sortie.prevailingWind
  const holdCount = sortie.hold.length
  const holdMax = game.boat.hold
  const currentHaul = sortie.currentHaul ?? []
  const hasPendingHaul = currentHaul.length > 0
  const isStorm = sortie.tension >= 10 || sortie.pendingStorm !== undefined
  const isStranded = sortie.phase === 'stranded'
  const isSunk = sortie.phase === 'sunk'
  const isTerminated = isStranded || isSunk

  const handleHaul = (): void => {
    stepSea({ type: 'HAUL' })
  }

  const handleReturn = (): void => {
    stepSea({ type: 'RETURN' })
  }

  const handleLighten = (): void => {
    stepSea({ type: 'STORM_CHOICE', lighten: true })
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

  return (
    <div className="cockpit-grid">
      <div className="cockpit-main">
        {/* 1. Daylight Timeline Strip */}
        <ParchmentCard variant={ParchmentVariant.Standard} className="margin-bottom-sm">
          <div className="flex flex-between flex-center margin-bottom-xs">
            <div className="flex flex-center gap-xs font-serif text-sm font-bold">
              <Clock size={16} color="var(--brass-base)" aria-hidden="true" />
              <span>04:00 — 20:00</span>
            </div>
            <WaxSealBadge
              label={`B${currentBlock}`}
              sublabel={blockClock(currentBlock)}
              color={currentBlock >= 6 ? WaxSealColor.Vermilion : WaxSealColor.Gold}
              size={WaxSealSize.Small}
            />
          </div>

          {/* Daylight 8-block track */}
          <div className="flex flex-between gap-xs margin-top-xs">
            {DAYLIGHT_BLOCKS.map((b) => {
              const isPast = b < currentBlock
              const isCurrent = b === currentBlock
              const isSunset = b >= 6

              let blockVariant = ParchmentVariant.Standard
              if (isCurrent) {
                blockVariant = ParchmentVariant.Plaque
              } else if (isPast) {
                blockVariant = ParchmentVariant.Aged
              }

              return (
                <ParchmentCard
                  key={b}
                  variant={blockVariant}
                  className="flex-1 text-center padding-xs"
                >
                  <div className="font-serif text-xs font-bold">
                    {isCurrent ? `B${b}` : `B${b}`}
                  </div>
                  <div className="font-tabular text-2xs opacity-80">{blockClock(b)}</div>
                  <div className="flex flex-center margin-top-2xs">
                    {isPast && <Check size={12} color="var(--wax-emerald-base)" />}
                    {isCurrent && <Navigation size={12} color="var(--brass-light)" />}
                    {isSunset && !isPast && !isCurrent && (
                      <Sun size={12} color="var(--wax-vermilion-base)" />
                    )}
                  </div>
                </ParchmentCard>
              )
            })}
          </div>
        </ParchmentCard>

        {/* 2. Pixi Nautical Navigation Viewport */}
        <div className="canvas-viewport">
          <PixiStage
            boat={game.boat}
            sails={game.sail}
            scars={game.scars}
            era={game.era}
            sceneType="sea"
            tension={sortie.tension}
            windStrength={currentWind.strength}
          />
        </div>

        {/* 3. Haul Catch Triage Panel */}
        {hasPendingHaul && (
          <ParchmentCard variant={ParchmentVariant.Tackle} className="margin-top-sm">
            <div className="flex flex-between flex-center margin-bottom-sm border-bottom-line padding-bottom-xs">
              <div>
                <h3 className="font-serif margin-none flex flex-center gap-xs">
                  <Fish size={18} aria-hidden="true" />
                  {strings.sea.triageTitle}
                </h3>
                <p className="hint margin-none text-xs">{strings.sea.triageHint}</p>
              </div>
              <span className="chip-pouch font-tabular">
                {strings.sea.holdLabel}:{' '}
                <strong>
                  {holdCount + selectedKeeps.length} / {holdMax}
                </strong>
              </span>
            </div>

            <div className="card-grid-3col margin-md-y">
              {currentHaul.map((hauled) => {
                const isSelected = selectedKeeps.includes(hauled.cardId)
                const card = hauled.card
                const isFish = card.kind === 'fish'
                const spName = isFish ? getSpeciesName(lang, card.id) : card.id

                return (
                  <ParchmentCard
                    key={hauled.cardId}
                    variant={isSelected ? ParchmentVariant.Standard : ParchmentVariant.Aged}
                    selected={isSelected}
                    interactive
                    onClick={() => {
                      toggleKeep(hauled.cardId)
                    }}
                    className="cursor-pointer"
                  >
                    <div className="flex flex-between flex-center">
                      <strong className="font-serif text-sm capitalize">{spName}</strong>
                      {isSelected ? (
                        <WaxSealBadge
                          icon={<Check size={12} />}
                          color={WaxSealColor.Emerald}
                          size={WaxSealSize.Small}
                        />
                      ) : (
                        <span className="text-2xs font-tabular">
                          {isFish
                            ? `${strings.sea.sizeLabel} ${card.size}`
                            : strings.sea.specialLabel}
                        </span>
                      )}
                    </div>
                  </ParchmentCard>
                )
              })}
            </div>

            <BrassButton
              variant={BrassButtonVariant.Primary}
              size={BrassButtonSize.Medium}
              fullWidth
              onClick={handleConfirmCatch}
              icon={<Fish size={18} />}
            >
              {strings.sea.stowSelected}
            </BrassButton>
          </ParchmentCard>
        )}
      </div>

      {/* Diegetic Sidebar: Instruments, Helm Orders, Hold & Log */}
      <aside className="cockpit-sidebar">
        {/* Nautical Instruments: Barometer & Wind */}
        <ParchmentCard variant={ParchmentVariant.Standard}>
          <h3 className="font-serif margin-none margin-bottom-sm flex flex-center gap-xs">
            <Compass size={18} aria-hidden="true" />
            {strings.sea.windAndWeather}
          </h3>

          <div className="flex flex-center margin-bottom-sm">
            <AnalogDial
              dialType={DialType.Barometer}
              value={sortie.tension}
              min={0}
              max={10}
              dangerThreshold={7}
              label={strings.sea.seaTension}
              sublabel={isStorm ? strings.sea.stormWarning : `${sortie.tension} / 10`}
              size={120}
            />
          </div>

          <div className="padding-xs border-top-line font-serif text-xs">
            <div className="flex flex-between margin-bottom-2xs">
              <span className="hint">{strings.sea.windAndWeather}:</span>
              <strong className="font-tabular uppercase">
                {currentWind.direction} ({currentWind.strength}B)
              </strong>
            </div>
            <div className="flex flex-between margin-bottom-2xs">
              <span className="hint">{strings.common.phase}:</span>
              <strong className="capitalize">{sortie.phase}</strong>
            </div>
            <div className="flex flex-between">
              <span className="hint">Paranza:</span>
              <strong>L'Assunta</strong>
            </div>
          </div>
        </ParchmentCard>

        {/* Helm Orders & Maneuvers */}
        <ParchmentCard variant={ParchmentVariant.Standard}>
          <h3 className="font-serif margin-none margin-bottom-sm flex flex-center gap-xs">
            <Navigation size={18} aria-hidden="true" />
            {strings.sea.vesselActions}
          </h3>

          <div className="flex flex-col gap-xs">
            {!isTerminated && !hasPendingHaul && (
              <>
                <BrassButton
                  variant={BrassButtonVariant.Primary}
                  size={BrassButtonSize.Medium}
                  fullWidth
                  disabled={currentBlock >= 7}
                  onClick={handleHaul}
                  icon={<Fish size={18} />}
                >
                  {strings.sea.haulNets}
                </BrassButton>

                <BrassButton
                  variant={BrassButtonVariant.Secondary}
                  size={BrassButtonSize.Medium}
                  fullWidth
                  onClick={handleReturn}
                  icon={<Anchor size={18} />}
                >
                  {strings.sea.returnToPort}
                </BrassButton>
              </>
            )}

            {isStorm && (
              <BrassButton
                variant={BrassButtonVariant.Danger}
                size={BrassButtonSize.Medium}
                fullWidth
                onClick={handleLighten}
                icon={<AlertTriangle size={18} />}
              >
                {strings.sea.lightenHold}
              </BrassButton>
            )}

            {isTerminated && (
              <BrassButton
                variant={BrassButtonVariant.Danger}
                size={BrassButtonSize.Large}
                fullWidth
                onClick={handleConclude}
                icon={<Navigation size={18} />}
              >
                {strings.sea.concludeSortie}
              </BrassButton>
            )}
          </div>
        </ParchmentCard>

        {/* Fish-Well Cargo Hold */}
        <ParchmentCard variant={ParchmentVariant.Tackle}>
          <div className="flex flex-between flex-center margin-bottom-xs border-bottom-line padding-bottom-2xs">
            <h4 className="font-serif margin-none text-xs flex flex-center gap-2xs">
              <Waves size={14} aria-hidden="true" />
              {strings.sea.holdLabel}
            </h4>
            <span className="font-tabular text-xs font-bold">
              {holdCount} / {holdMax} {strings.common.crates}
            </span>
          </div>

          {sortie.hold.length === 0 ? (
            <p className="hint font-serif text-xs margin-none text-center padding-sm">
              {strings.market.emptyHold}
            </p>
          ) : (
            <div className="flex flex-col gap-2xs max-h-48 overflow-y-auto">
              {sortie.hold.map((c, i) => (
                <div
                  key={c.cardId ?? i}
                  className="flex flex-between flex-center padding-2xs border-bottom-line text-xs font-serif"
                >
                  <span className="capitalize">{getSpeciesName(lang, c.species)}</span>
                  <span className="font-tabular text-2xs hint">
                    {strings.sea.sizeLabel} {c.size}
                  </span>
                </div>
              ))}
            </div>
          )}
        </ParchmentCard>

        {/* Live Navigation Event Ticker */}
        <ParchmentCard variant={ParchmentVariant.Aged}>
          <h4 className="font-serif margin-none text-xs margin-bottom-2xs flex flex-center gap-2xs">
            <Wind size={14} aria-hidden="true" />
            {strings.sea.logbookTicker}
          </h4>
          <div className="flex flex-col gap-2xs text-xs font-serif max-h-32 overflow-y-auto">
            {emitted.slice(-4).map((e, idx) => (
              <div key={idx} className="padding-2xs border-bottom-line text-2xs">
                {e.type === 'STORM' ? `${strings.sea.stormWarning}: ${e.damage}` : `${e.type}`}
              </div>
            ))}
            {emitted.length === 0 && <span className="hint text-2xs">...</span>}
          </div>
        </ParchmentCard>
      </aside>
    </div>
  )
}
