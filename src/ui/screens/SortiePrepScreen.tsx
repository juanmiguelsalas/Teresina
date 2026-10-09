/**
 * Sortie preparation screen (§4.1, §12.1).
 *
 * Navigator's outfitting desk: baize-lined tackle box for zone assignment,
 * voyage time budget calculator, provisions ledger, and cast-off throttle.
 */

import { useState } from 'react'
import { AlertTriangle, ArrowLeft, Navigation } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import type { CharacterId, ZoneId } from '../../core/types.js'
import { useTranslation } from '../../i18n/index.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'
import { travelCost } from '../../core/sea/weather.js'
import { BLOCKS_PER_DAY } from '../../core/balance.js'
import { ZONES } from '../../core/sea/catch.js'

/** Worst-case round-trip block cost for a zone, sail-only.
 *
 * This is the dearest return the day can spring (garbino back at strength 3 =
 * 3 blocks a unit home), plus the cheap outbound (1 a unit, §5.3.3 median).
 * It is the same pessimism the bot's zone filter uses in `dayHoldsRoundTrip`,
 * so the prep screen shows the crossing as the rules may actually charge it,
 * not the cheapest direction.
 *
 * Under power this is cheaper (1 a unit both ways); the screen is sail-only
 * because `fuel` is set by the caller and the trip budget is the thing the
 * player is deciding before they know the wind.
 */
function worstCaseRoundTripBlocks(zone: ZoneId): number {
  const distance = ZONES[zone]?.distance ?? 1
  const out = 1 // cheapest outbound, §5.3.3 median
  const back = travelCost({ direction: 'garbino' as const, strength: 3 } as never, 'back', {
    engine: false,
    sailing: true,
    sailPenaltyBlocks: 0,
  }).blocks // dearest return, sail-only
  return distance * out + distance * back
}

const ZONES_CONFIG: Array<{ id: ZoneId; distance: number }> = [
  { id: 'sotto_costa', distance: 1 },
  { id: 'mezzo', distance: 2 },
  { id: 'largo', distance: 3 },
]

export function SortiePrepScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const prepSortie = useGameStore((s) => s.prepSortie)
  const { strings } = useTranslation()

  const [selectedZone, setSelectedZone] = useState<ZoneId>('sotto_costa')
  const [paired, setPaired] = useState<boolean>(false)
  const [provisions, setProvisions] = useState<'standard' | 'short'>('standard')

  const currentZone = ZONES_CONFIG.find((z) => z.id === selectedZone) ?? ZONES_CONFIG[0]!
  const availableBlocks = BLOCKS_PER_DAY
  const roundTripBlocks = worstCaseRoundTripBlocks(currentZone.id)
  const fishingBlocks = Math.max(0, availableBlocks - roundTripBlocks)

  const handleCastOff = (): void => {
    const crew: CharacterId[] = paired ? ['bepi', 'nina', 'tonino'] : ['bepi', 'nina']
    prepSortie({
      zone: selectedZone,
      crew,
      paired,
      provisions,
      fuel: 0,
    })
  }

  const handleBack = (): void => {
    useGameStore.setState({
      game: { ...game, phase: 'dawn' },
    })
  }

  return (
    <div className="cockpit-grid">
      <div className="cockpit-main">
        {/* Visual Outfitting Stage */}
        <div className="canvas-viewport">
          <PixiStage
            boat={game.boat}
            sails={game.sail}
            scars={game.scars}
            era={game.era}
            sceneType="dawn"
            windStrength={1}
          />
        </div>

        {/* Baize-Lined Tackle Box for Zone Navigation */}
        <ParchmentCard variant={ParchmentVariant.Tackle}>
          <div className="flex flex-between flex-center margin-bottom-md">
            <div>
              <h2 className="margin-none font-serif">{strings.prep.title}</h2>
              <p className="hint margin-none font-serif text-xs">{strings.prep.subtitle}</p>
            </div>
            <BrassButton
              variant={BrassButtonVariant.Secondary}
              size={BrassButtonSize.Small}
              icon={<ArrowLeft size={14} aria-hidden="true" />}
              onClick={handleBack}
            >
              {strings.prep.backToDawn}
            </BrassButton>
          </div>

          <h3 className="margin-bottom-xs font-serif">{strings.prep.step1Title}</h3>

          <div className="card-grid-3col margin-top-sm">
            {ZONES_CONFIG.map((zone) => {
              const isSelected = zone.id === selectedZone
              const localizedZone = strings.prep.zones[zone.id as keyof typeof strings.prep.zones]
              const unitLabel = zone.distance > 1 ? strings.common.units : strings.common.unit

              return (
                <ParchmentCard
                  key={zone.id}
                  variant={isSelected ? ParchmentVariant.Standard : ParchmentVariant.Aged}
                  interactive
                  selected={isSelected}
                  onClick={() => setSelectedZone(zone.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setSelectedZone(zone.id)
                    }
                  }}
                  className="card-lift-hover"
                >
                  <div className="flex flex-between flex-center">
                    <strong className="font-serif">{localizedZone?.name ?? zone.id}</strong>
                    <span className="chip-pouch font-tabular">
                      {zone.distance} {unitLabel}
                    </span>
                  </div>
                  <p className="text-xs margin-top-xs font-cursive text-md">
                    {localizedZone?.desc ?? ''}
                  </p>
                  <p className="text-2xs text-soft margin-top-xs">
                    {localizedZone?.richness ?? ''}
                  </p>
                  <div className="margin-top-sm text-xs font-tabular">
                    {strings.prep.travelCost}{' '}
                    <strong>
                      {worstCaseRoundTripBlocks(zone.id)} {strings.common.blocks}
                    </strong>
                  </div>
                </ParchmentCard>
              )
            })}
          </div>
        </ParchmentCard>

        {/* Pinned Voyage Budget Checklist */}
        <ParchmentCard variant={ParchmentVariant.Dispatch} className="margin-top-sm">
          <h4 className="margin-none margin-bottom-xs font-serif">{strings.prep.timelineTitle}</h4>
          <p className="margin-none text-sm font-serif">
            {strings.prep.dayLength}{' '}
            <strong>
              {BLOCKS_PER_DAY} {strings.common.blocks} (04:00 – 20:00)
            </strong>
            . {strings.prep.travelUses} {roundTripBlocks} {strings.common.blocks},{' '}
            {strings.prep.leavingFishing}{' '}
            <strong>
              {fishingBlocks} {strings.common.blocks}
            </strong>
            .
          </p>
          {currentZone.distance >= 3 && (
            <p className="warning-banner font-serif">
              <AlertTriangle size={15} aria-hidden="true" />
              {strings.prep.largoWarning}
            </p>
          )}
        </ParchmentCard>
      </div>

      <div className="cockpit-sidebar">
        {/* Outfitting Provisions & Crew Ledger */}
        <ParchmentCard variant={ParchmentVariant.Standard}>
          <div className="flex flex-between flex-center margin-bottom-sm">
            <h3 className="font-serif margin-none">{strings.prep.step2Title}</h3>
            <WaxSealBadge label="PREP" color={WaxSealColor.Emerald} size={WaxSealSize.Small} />
          </div>

          <div className="action-stack">
            <label className="checkbox-label font-serif">
              <input
                type="checkbox"
                checked={paired}
                onChange={(e) => setPaired(e.target.checked)}
              />
              <span>
                <strong>{strings.prep.pairFishingTitle}</strong>
              </span>
            </label>

            <div>
              <span className="form-label font-serif margin-bottom-xs">
                {strings.prep.provisionsTitle}
              </span>
              <div className="action-stack gap-xs">
                <label className="radio-label font-serif">
                  <input
                    type="radio"
                    name="provisions"
                    checked={provisions === 'standard'}
                    onChange={() => setProvisions('standard')}
                  />{' '}
                  {strings.prep.provisionsStandard}
                </label>
                <label className="radio-label font-serif">
                  <input
                    type="radio"
                    name="provisions"
                    checked={provisions === 'short'}
                    onChange={() => setProvisions('short')}
                  />{' '}
                  {strings.prep.provisionsShort}
                </label>
              </div>
            </div>

            <div className="divider-top">
              <BrassButton
                variant={BrassButtonVariant.Primary}
                size={BrassButtonSize.Large}
                icon={<Navigation size={18} aria-hidden="true" />}
                onClick={handleCastOff}
                fullWidth
              >
                {strings.prep.castOff}
              </BrassButton>
            </div>
          </div>
        </ParchmentCard>
      </div>
    </div>
  )
}
