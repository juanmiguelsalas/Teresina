/**
 * Sea table screen (§5.3, §12.2).
 *
 * Production navigator's sea table:
 * 8-block daylight track, brass analog tension gauge & wind rose,
 * interactive net hauls in a slatted fish-well tray, keep/release triage,
 * and emergency return throttle.
 */

import { useState } from 'react'
import { AlertOctagon, ArrowDownCircle, Fish, Navigation } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { WindRose } from '../Instruments.js'
import { blockClock, isNight } from '../lab.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import type { Wind } from '../../core/types.js'
import { getSpeciesName, useTranslation } from '../../i18n/index.js'
import { AnalogDial, DialType } from '../components/AnalogDial.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

export function SeaTableScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const stepSea = useGameStore((s) => s.stepSea)
  const concludeSortie = useGameStore((s) => s.concludeSortie)
  const emitted = useGameStore((s) => s.emitted)
  const { lang, strings } = useTranslation()

  const sortie = game.sortie
  const [selectedKeeps, setSelectedKeeps] = useState<string[]>([])

  if (!sortie) {
    return (
      <ParchmentCard variant={ParchmentVariant.Aged}>
        <p className="font-serif">{strings.sea.noActiveSortie}</p>
      </ParchmentCard>
    )
  }

  const currentBlock = sortie.block
  const currentWind: Wind = sortie.prevailingWind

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
        {/* Brass Bezel Navigation Canvas */}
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

        {/* Slatted Fish-Well / Action Controls */}
        <ParchmentCard variant={ParchmentVariant.Standard}>
          {hasPendingHaul ? (
            <div>
              <div className="flex flex-between flex-center margin-bottom-sm">
                <div>
                  <h3 className="margin-none font-serif">{strings.sea.triageTitle}</h3>
                  <p className="hint margin-none font-serif text-xs">{strings.sea.triageHint}</p>
                </div>
                <BrassButton
                  variant={BrassButtonVariant.Primary}
                  size={BrassButtonSize.Small}
                  icon={<ArrowDownCircle size={16} aria-hidden="true" />}
                  onClick={handleConfirmCatch}
                >
                  {strings.sea.stowSelected}
                </BrassButton>
              </div>

              <div className="card-grid-3col">
                {currentHaul.map(({ cardId, card }) => {
                  if (card.kind !== 'fish') {
                    return (
                      <ParchmentCard key={cardId} variant={ParchmentVariant.Aged}>
                        <strong className="font-serif">
                          {strings.sea.specialLabel}: {card.id}
                        </strong>
                        <p className="hint margin-none margin-top-xs text-xs font-serif">
                          {strings.sea.specialCardDebris}
                        </p>
                      </ParchmentCard>
                    )
                  }

                  const isSelected = selectedKeeps.includes(cardId)
                  const speciesDisplayName = getSpeciesName(lang, card.id)

                  return (
                    <ParchmentCard
                      key={cardId}
                      variant={isSelected ? ParchmentVariant.Standard : ParchmentVariant.Aged}
                      interactive
                      selected={isSelected}
                      onClick={() => toggleKeep(cardId)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          toggleKeep(cardId)
                        }
                      }}
                      className="card-lift-hover"
                    >
                      <div className="flex flex-between flex-center">
                        <strong className="font-serif">{speciesDisplayName}</strong>
                        <span className="chip-pouch font-tabular">
                          {strings.sea.sizeLabel} {card.size}
                        </span>
                      </div>
                      <p className="margin-xs-y text-xs text-soft font-serif">
                        {strings.sea.groundLabel} {card.bank}
                      </p>
                      <div className="flex flex-between flex-center margin-top-xs">
                        <span className="text-xs font-bold font-serif">
                          {isSelected
                            ? `✓ ${strings.sea.keepLabel}`
                            : `✕ ${strings.sea.releaseLabel}`}
                        </span>
                      </div>
                    </ParchmentCard>
                  )
                })}
              </div>
            </div>
          ) : isTerminated ? (
            <div className="terminated-banner">
              <h3 className="margin-bottom-xs flex flex-center gap-xs text-warn font-serif">
                <AlertOctagon size={20} aria-hidden="true" />
                {isStranded ? strings.sea.strandedTitle : strings.sea.sunkTitle}
              </h3>
              <p className="hint margin-bottom-md font-serif text-xs">
                {isStranded ? strings.sea.strandedHint : strings.sea.sunkHint}
              </p>

              <BrassButton
                variant={BrassButtonVariant.Danger}
                size={BrassButtonSize.Medium}
                onClick={handleConclude}
              >
                {strings.sea.concludeSortie}
              </BrassButton>
            </div>
          ) : (
            <div>
              <h3 className="margin-bottom-xs font-serif">{strings.sea.vesselActions}</h3>
              <p className="hint margin-bottom-md font-serif text-xs">
                {strings.sea.vesselActionsHint}
              </p>

              <div className="flex gap-sm flex-wrap">
                <BrassButton
                  variant={BrassButtonVariant.Primary}
                  size={BrassButtonSize.Medium}
                  icon={<Fish size={18} aria-hidden="true" />}
                  onClick={handleHaul}
                  disabled={sortie.stamina <= 0 || holdCount >= holdMax}
                >
                  {strings.sea.haulNets}
                </BrassButton>

                <BrassButton
                  variant={BrassButtonVariant.Secondary}
                  size={BrassButtonSize.Medium}
                  icon={<Navigation size={18} aria-hidden="true" />}
                  onClick={handleReturn}
                >
                  {strings.sea.returnToPort} ({sortie.distanceLeft}{' '}
                  {sortie.distanceLeft > 1 ? strings.common.blocks : strings.common.block})
                </BrassButton>

                {isStorm && (
                  <BrassButton
                    variant={BrassButtonVariant.Danger}
                    size={BrassButtonSize.Medium}
                    icon={<AlertOctagon size={18} aria-hidden="true" />}
                    onClick={handleLighten}
                  >
                    {strings.sea.lightenHold}
                  </BrassButton>
                )}
              </div>
            </div>
          )}
        </ParchmentCard>

        {/* Emitted Event Ticker */}
        {emitted.length > 0 && (
          <ParchmentCard
            variant={ParchmentVariant.Dispatch}
            className="margin-top-sm logbook-ticker-box"
          >
            <h4 className="margin-none margin-bottom-xs text-xs font-serif">
              {strings.sea.logbookTicker}
            </h4>
            <div className="action-stack gap-xs">
              {emitted.slice(-6).map((e, idx) => (
                <div key={idx} className="text-xs font-cursive text-md">
                  • {e.type}
                </div>
              ))}
            </div>
          </ParchmentCard>
        )}
      </div>

      <div className="cockpit-sidebar">
        {/* 1. Timeline & Voyage Status */}
        <ParchmentCard variant={ParchmentVariant.Aged}>
          <div className="flex flex-between flex-center margin-bottom-sm">
            <div>
              <h3 className="margin-none font-serif">
                {strings.sea.sortieTitle}{' '}
                <strong>
                  {strings.prep.zones[sortie.zone as keyof typeof strings.prep.zones]?.name ??
                    sortie.zone.replace('_', ' ')}
                </strong>
              </h3>
              <span className="hint text-2xs font-serif">
                {strings.sea.distanceToPort} {sortie.distanceLeft}{' '}
                {sortie.distanceLeft > 1 ? strings.common.units : strings.common.unit} ·{' '}
                {(
                  strings.common.phases[sortie.phase as keyof typeof strings.common.phases] ??
                  sortie.phase
                ).toUpperCase()}
              </span>
            </div>

            <div className="flex flex-center gap-xs text-xs">
              <span className="chip-pouch font-tabular" title={strings.sea.staminaTooltip}>
                ⚡ {sortie.stamina}
              </span>
              <span className="chip-chronometer font-tabular" title={strings.sea.holdTooltip}>
                🐟 {holdCount}/{holdMax}
              </span>
            </div>
          </div>

          {/* Chronometer Daylight Block Strip */}
          <div className="blocks sea-blocks-strip">
            {Array.from({ length: 8 }, (_, i) => i + 1).map((b) => {
              const isPast = b < currentBlock
              const isNow = b === currentBlock
              const night = isNight(b)
              return (
                <div
                  key={b}
                  className={[
                    'block',
                    night ? 'block-night' : '',
                    isNow ? 'block-now' : '',
                    isPast ? 'block-past' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div className="block-id font-tabular">B{b - 1}</div>
                  <div className="block-clock font-tabular">{blockClock(b)}</div>
                </div>
              )
            })}
          </div>
        </ParchmentCard>

        {/* 2. Analog Wind Rose & Tension Barometer */}
        <ParchmentCard
          variant={ParchmentVariant.Standard}
          className="flex flex-center"
          style={{ flexDirection: 'column' }}
        >
          <h4 className="margin-none margin-bottom-xs font-serif">{strings.sea.windAndWeather}</h4>
          <WindRose wind={currentWind} />
          <p className="margin-none margin-top-xs text-xs font-serif">
            <strong className="font-serif">{currentWind.direction.toUpperCase()}</strong>{' '}
            {strings.sea.strengthLabel} <span className="font-tabular">{currentWind.strength}</span>
          </p>
        </ParchmentCard>

        <ParchmentCard
          variant={ParchmentVariant.Standard}
          className="flex"
          style={{ flexDirection: 'column', justifyContent: 'center' }}
        >
          <div className="flex flex-between flex-center margin-bottom-xs">
            <h4 className="margin-none font-serif">{strings.sea.seaTension}</h4>
            <WaxSealBadge
              label={`${sortie.tension}/10`}
              color={sortie.tension >= 7 ? WaxSealColor.Vermilion : WaxSealColor.Prussian}
              size={WaxSealSize.Small}
            />
          </div>
          <AnalogDial
            value={sortie.tension}
            min={0}
            max={10}
            label={sortie.tension >= 10 ? strings.sea.stormWarning : strings.sea.seaTension}
            dialType={DialType.Tension}
            dangerThreshold={7}
            size={110}
          />
          <p className="hint margin-none margin-top-xs text-xs font-serif">
            {strings.sea.tensionHint}
          </p>
        </ParchmentCard>
      </div>
    </div>
  )
}
