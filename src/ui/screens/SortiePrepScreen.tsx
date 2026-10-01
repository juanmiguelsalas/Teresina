/**
 * Sortie preparation screen (§4.1, §12.1).
 *
 * Configures the day's voyage: zone selection with distance/time budget,
 * crew assignment, pair trawling with Tonino, and provisioning.
 */ import { useState } from 'react'
import { AlertTriangle, ArrowLeft, Navigation } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import type { CharacterId, ZoneId } from '../../core/types.js'
import { useTranslation } from '../../i18n/index.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'

interface ZoneMetaConfig {
  id: ZoneId
  distance: number
  roundTripBlocks: number
}

const ZONES_CONFIG: ZoneMetaConfig[] = [
  { id: 'sotto_costa', distance: 1, roundTripBlocks: 2 },
  { id: 'mezzo', distance: 2, roundTripBlocks: 4 },
  { id: 'largo', distance: 3, roundTripBlocks: 6 },
]

export function SortiePrepScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const prepSortie = useGameStore((s) => s.prepSortie)
  const { strings } = useTranslation()

  const [selectedZone, setSelectedZone] = useState<ZoneId>('sotto_costa')
  const [paired, setPaired] = useState<boolean>(false)
  const [provisions, setProvisions] = useState<'standard' | 'short'>('standard')

  const currentZoneConfig = ZONES_CONFIG.find((z) => z.id === selectedZone) ?? ZONES_CONFIG[0]!
  const availableBlocks = 8
  const fishingBlocks = Math.max(0, availableBlocks - currentZoneConfig.roundTripBlocks)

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

        <section className="panel">
          <div className="flex flex-between flex-center margin-bottom-md">
            <div>
              <h2 className="margin-none">{strings.prep.title}</h2>
              <p className="hint margin-none">
                {strings.prep.subtitle}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-icon-text"
              onClick={handleBack}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {strings.prep.backToDawn}
            </button>
          </div>

          <h3 className="margin-bottom-xs">{strings.prep.step1Title}</h3>

          <div className="card-grid-3col margin-top-sm">
            {ZONES_CONFIG.map((zone) => {
              const isSelected = zone.id === selectedZone
              const localizedZone = strings.prep.zones[zone.id as keyof typeof strings.prep.zones]
              const unitLabel = zone.distance > 1 ? strings.common.units : strings.common.unit

              return (
                <div
                  key={zone.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedZone(zone.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setSelectedZone(zone.id)
                    }
                  }}
                  className={isSelected ? 'zone-card-selected' : 'zone-card'}
                >
                  <div className="flex flex-between flex-center">
                    <strong>{localizedZone?.name ?? zone.id}</strong>
                    <span className="chip chip-sm">
                      {zone.distance} {unitLabel}
                    </span>
                  </div>
                  <p className="text-xs margin-top-xs">
                    {localizedZone?.desc ?? ''}
                  </p>
                  <p className="text-2xs text-soft margin-top-xs">
                    {localizedZone?.richness ?? ''}
                  </p>
                  <div className="margin-top-sm text-xs">
                    {strings.prep.travelCost}{' '}
                    <strong>
                      {zone.roundTripBlocks} {strings.common.blocks}
                    </strong>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="panel-surface panel">
          <h4 className="margin-none margin-bottom-xs">{strings.prep.timelineTitle}</h4>
          <p className="margin-none text-sm">
            {strings.prep.dayLength} <strong>8 {strings.common.blocks} (04:00 – 20:00)</strong>.{' '}
            {strings.prep.travelUses} {currentZoneConfig.roundTripBlocks} {strings.common.blocks},{' '}
            {strings.prep.leavingFishing}{' '}
            <strong>
              {fishingBlocks} {strings.common.blocks}
            </strong>
            .
          </p>
          {selectedZone === 'largo' && (
            <p className="warning-banner">
              <AlertTriangle size={15} aria-hidden="true" />
              {strings.prep.largoWarning}
            </p>
          )}
        </section>
      </div>

      <div className="cockpit-sidebar">
        <section className="panel">
          <h3 className="margin-bottom-sm">{strings.prep.step2Title}</h3>

          <div className="action-stack">
            <label className="checkbox-label">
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
              <span className="form-label margin-bottom-xs">
                {strings.prep.provisionsTitle}
              </span>
              <div className="action-stack gap-xs">
                <label className="radio-label">
                  <input
                    type="radio"
                    name="provisions"
                    checked={provisions === 'standard'}
                    onChange={() => setProvisions('standard')}
                  />{' '}
                  {strings.prep.provisionsStandard}
                </label>
                <label className="radio-label">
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
              <button
                type="button"
                className="btn btn-primary btn-lg btn-icon-text btn-full"
                onClick={handleCastOff}
              >
                <Navigation size={18} aria-hidden="true" />
                {strings.prep.castOff}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
