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
          <div
            className="flex"
            style={{
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.25rem',
            }}
          >
            <div>
              <h2 style={{ margin: 0 }}>{strings.prep.title}</h2>
              <p className="hint" style={{ margin: 0 }}>
                {strings.prep.subtitle}
              </p>
            </div>
            <button
              type="button"
              className="btn"
              onClick={handleBack}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {strings.prep.backToDawn}
            </button>
          </div>

          <h3 style={{ margin: '0 0 0.5rem' }}>{strings.prep.step1Title}</h3>

          <div
            className="grid"
            style={{
              gridTemplateColumns: 'repeat(auto-fit, minmax(13rem, 1fr))',
              gap: '0.75rem',
              marginTop: '0.75rem',
            }}
          >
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
                  className={isSelected ? 'panel-surface' : 'card'}
                  style={{
                    padding: '1rem',
                    cursor: 'pointer',
                    border: isSelected ? '2px solid var(--accent)' : '1px solid var(--line)',
                    borderRadius: 'var(--radius-panel)',
                  }}
                >
                  <div
                    className="flex"
                    style={{ justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <strong>{localizedZone?.name ?? zone.id}</strong>
                    <span className="chip" style={{ fontSize: 'var(--text-2xs)' }}>
                      {zone.distance} {unitLabel}
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: 'var(--text-xs)',
                      marginTop: '0.5rem',
                      color: 'var(--ink)',
                    }}
                  >
                    {localizedZone?.desc ?? ''}
                  </p>
                  <p
                    style={{
                      fontSize: 'var(--text-2xs)',
                      color: 'var(--ink-soft)',
                      marginTop: '0.25rem',
                    }}
                  >
                    {localizedZone?.richness ?? ''}
                  </p>
                  <div style={{ marginTop: '0.75rem', fontSize: 'var(--text-xs)' }}>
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

        <section
          className="panel-surface panel"
          style={{ padding: '1rem', borderRadius: 'var(--radius-panel)' }}
        >
          <h4 style={{ margin: 0, marginBottom: '0.5rem' }}>{strings.prep.timelineTitle}</h4>
          <p style={{ margin: 0, fontSize: 'var(--text-sm)' }}>
            {strings.prep.dayLength} <strong>8 {strings.common.blocks} (04:00 – 20:00)</strong>.{' '}
            {strings.prep.travelUses} {currentZoneConfig.roundTripBlocks} {strings.common.blocks},{' '}
            {strings.prep.leavingFishing}{' '}
            <strong>
              {fishingBlocks} {strings.common.blocks}
            </strong>
            .
          </p>
          {selectedZone === 'largo' && (
            <p
              style={{
                margin: 0,
                marginTop: '0.5rem',
                color: 'var(--warn)',
                fontSize: 'var(--text-xs)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <AlertTriangle size={15} aria-hidden="true" />
              {strings.prep.largoWarning}
            </p>
          )}
        </section>
      </div>

      <div className="cockpit-sidebar">
        <section className="panel">
          <h3 style={{ margin: '0 0 0.75rem' }}>{strings.prep.step2Title}</h3>

          <div className="flex" style={{ flexDirection: 'column', gap: '1rem' }}>
            <label
              className="flex"
              style={{ alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}
            >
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
              <span
                style={{
                  display: 'block',
                  marginBottom: '0.4rem',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--ink-soft)',
                }}
              >
                {strings.prep.provisionsTitle}
              </span>
              <div className="flex" style={{ flexDirection: 'column', gap: '0.5rem' }}>
                <label
                  style={{
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <input
                    type="radio"
                    name="provisions"
                    checked={provisions === 'standard'}
                    onChange={() => setProvisions('standard')}
                  />{' '}
                  {strings.prep.provisionsStandard}
                </label>
                <label
                  style={{
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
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

            <div
              style={{
                borderTop: '1px solid var(--line)',
                paddingTop: '1rem',
                marginTop: '0.5rem',
              }}
            >
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleCastOff}
                style={{
                  padding: '0.85rem 1.5rem',
                  fontSize: 'var(--text-base)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  width: '100%',
                }}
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
