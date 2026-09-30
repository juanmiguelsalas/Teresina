/**
 * Sortie preparation screen (§4.1, §12.1).
 *
 * Configures the day's voyage: zone selection with distance/time budget,
 * crew assignment, pair trawling with Tonino, and provisioning.
 */

import { useState } from 'react'
import { AlertTriangle, ArrowLeft, Navigation } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import type { CharacterId, ZoneId } from '../../core/types.js'

interface ZoneMeta {
  id: ZoneId
  name: string
  distance: number
  roundTripBlocks: number
  description: string
  richness: string
}

const ZONES_META: ZoneMeta[] = [
  {
    id: 'sotto_costa',
    name: 'Sotto Costa (Inshore)',
    distance: 1,
    roundTripBlocks: 2,
    description: '1 nautical unit offshore. Safe return in almost any wind.',
    richness: 'Modest sole, mullets and mackerels.',
  },
  {
    id: 'mezzo',
    name: 'Mezzo (Mid-water)',
    distance: 2,
    roundTripBlocks: 4,
    description: '2 units offshore. Balanced return, but garbino can cost 4 blocks.',
    richness: 'Rich seabass, turbot, and schools of sardines.',
  },
  {
    id: 'largo',
    name: 'Largo (Offshore Deep)',
    distance: 3,
    roundTripBlocks: 6,
    description: '3 units offshore. Heavy crossing; severe risk of night stranding.',
    richness: 'Highest value catches and full hold hauls.',
  },
]

export function SortiePrepScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const prepSortie = useGameStore((s) => s.prepSortie)

  const [selectedZone, setSelectedZone] = useState<ZoneId>('sotto_costa')
  const [paired, setPaired] = useState<boolean>(false)
  const [provisions, setProvisions] = useState<'standard' | 'short'>('standard')

  const currentZoneMeta = ZONES_META.find((z) => z.id === selectedZone) ?? ZONES_META[0]!
  const availableBlocks = 8
  const fishingBlocks = Math.max(0, availableBlocks - currentZoneMeta.roundTripBlocks)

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
    <section className="panel">
      <div
        className="flex"
        style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}
      >
        <div>
          <h2>Preparativi — Outbound Sortie Prep</h2>
          <p className="hint">Calculate your day's budget before untying from the quay.</p>
        </div>
        <button
          type="button"
          className="btn"
          onClick={handleBack}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Dawn
        </button>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <h3>1. Select Fishing Grounds</h3>
        <div
          className="grid"
          style={{
            gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))',
            gap: '1rem',
            marginTop: '0.75rem',
          }}
        >
          {ZONES_META.map((zone) => {
            const isSelected = zone.id === selectedZone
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
                  <strong>{zone.name}</strong>
                  <span className="chip" style={{ fontSize: 'var(--text-2xs)' }}>
                    {zone.distance} unit{zone.distance > 1 ? 's' : ''}
                  </span>
                </div>
                <p style={{ fontSize: 'var(--text-xs)', marginTop: '0.5rem', color: 'var(--ink)' }}>
                  {zone.description}
                </p>
                <p
                  style={{
                    fontSize: 'var(--text-2xs)',
                    color: 'var(--ink-soft)',
                    marginTop: '0.25rem',
                  }}
                >
                  {zone.richness}
                </p>
                <div style={{ marginTop: '0.75rem', fontSize: 'var(--text-xs)' }}>
                  Travel cost: <strong>{zone.roundTripBlocks} blocks</strong> round-trip
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div
        className="panel-surface"
        style={{ padding: '1rem', borderRadius: 'var(--radius-panel)', marginBottom: '1.5rem' }}
      >
        <h4 style={{ margin: 0, marginBottom: '0.5rem' }}>Day Timeline Budget (§5.1)</h4>
        <p style={{ margin: 0, fontSize: 'var(--text-sm)' }}>
          Day length: <strong>8 blocks (04:00 – 20:00)</strong>. Travel uses{' '}
          {currentZoneMeta.roundTripBlocks} blocks, leaving <strong>{fishingBlocks} blocks</strong>{' '}
          for hauling nets.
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
            Warning: An offshore squall or adverse wind may force night at sea.
          </p>
        )}
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <h3>2. Crew & Provisions</h3>
        <div className="flex" style={{ gap: '2rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
          <div>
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
                <strong>Pair fish with Tonino (Assunta)</strong> (+3 catch draw, shared hold,
                stamina buffer)
              </span>
            </label>
          </div>

          <div>
            <span style={{ marginRight: '0.75rem' }}>Provisions:</span>
            <label style={{ marginRight: '1rem', cursor: 'pointer' }}>
              <input
                type="radio"
                name="provisions"
                checked={provisions === 'standard'}
                onChange={() => setProvisions('standard')}
              />{' '}
              Standard
            </label>
            <label style={{ cursor: 'pointer' }}>
              <input
                type="radio"
                name="provisions"
                checked={provisions === 'short'}
                onChange={() => setProvisions('short')}
              />{' '}
              Short rations (saves coins, lower stamina)
            </label>
          </div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--line)', paddingTop: '1.25rem' }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleCastOff}
          style={{
            padding: '0.75rem 2rem',
            fontSize: 'var(--text-base)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <Navigation size={18} aria-hidden="true" />
          Cast Off (Partenza)
        </button>
      </div>
    </section>
  )
}
