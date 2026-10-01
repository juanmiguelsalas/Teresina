/**
 * Sea table screen (§5.3, §12.2).
 *
 * Production sea screen replacing the debug lab:
 * 8-block daylight track, wind instruments, weather cards,
 * interactive net hauls, keep/release triage, and emergency return.
 */

import { useState } from 'react'
import { AlertOctagon, ArrowDownCircle, Fish, Navigation } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { TensionGauge, WindRose } from '../Instruments.js'
import { blockClock, isNight } from '../lab.js'
import { SPECIES } from '../../core/sea/catch.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import type { Wind } from '../../core/types.js'
import { Language, useTranslation } from '../../i18n/index.js'

export function SeaTableScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const stepSea = useGameStore((s) => s.stepSea)
  const emitted = useGameStore((s) => s.emitted)
  const { lang, strings } = useTranslation()

  const sortie = game.sortie
  const [selectedKeeps, setSelectedKeeps] = useState<string[]>([])

  if (!sortie) {
    return (
      <section className="panel">
        <p>{strings.sea.noActiveSortie}</p>
      </section>
    )
  }

  const currentBlock = sortie.block
  const currentWind: Wind = sortie.prevailingWind

  const holdCount = sortie.hold.length
  const holdMax = game.boat.hold

  const currentHaul = sortie.currentHaul ?? []
  const hasPendingHaul = currentHaul.length > 0
  const isStorm = sortie.tension >= 10 || sortie.pendingStorm !== undefined

  const handleHaul = (): void => {
    stepSea({ type: 'HAUL' })
  }

  const handleReturn = (): void => {
    stepSea({ type: 'RETURN' })
  }

  const handleLighten = (): void => {
    stepSea({ type: 'STORM_CHOICE', lighten: true })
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
        {/* Visual Canvas Backdrop */}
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

        {/* Action Controls or Haul Triage Tray */}
        <section className="panel">
          {hasPendingHaul ? (
            <div>
              <div
                className="flex"
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.75rem',
                }}
              >
                <div>
                  <h3 style={{ margin: 0 }}>{strings.sea.triageTitle}</h3>
                  <p className="hint" style={{ margin: 0 }}>
                    {strings.sea.triageHint}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleConfirmCatch}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <ArrowDownCircle size={16} aria-hidden="true" />
                  {strings.sea.stowSelected}
                </button>
              </div>

              <div
                className="grid"
                style={{
                  gridTemplateColumns: 'repeat(auto-fit, minmax(13rem, 1fr))',
                  gap: '0.75rem',
                }}
              >
                {currentHaul.map(({ cardId, card }) => {
                  if (card.kind !== 'fish') {
                    return (
                      <div
                        key={cardId}
                        className="panel-surface"
                        style={{
                          padding: '0.75rem',
                          borderRadius: 'var(--radius-panel)',
                          border: '1px solid var(--line)',
                        }}
                      >
                        <strong>Special: {card.id}</strong>
                        <p
                          className="hint"
                          style={{ margin: 0, marginTop: '0.25rem', fontSize: 'var(--text-xs)' }}
                        >
                          {strings.sea.specialCardDebris}
                        </p>
                      </div>
                    )
                  }

                  const speciesInfo = SPECIES[card.id]
                  const isSelected = selectedKeeps.includes(cardId)
                  let speciesDisplayName: string = card.id
                  if (speciesInfo) {
                    if (lang === Language.IT) {
                      speciesDisplayName = speciesInfo.nameIt
                    } else if (lang === Language.ES) {
                      speciesDisplayName = strings.species[card.id]?.name ?? speciesInfo.nameIt
                    } else {
                      speciesDisplayName = `${speciesInfo.nameIt} (${speciesInfo.nameEn})`
                    }
                  }

                  return (
                    <div
                      key={cardId}
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleKeep(cardId)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          toggleKeep(cardId)
                        }
                      }}
                      className={isSelected ? 'panel-surface' : 'card'}
                      style={{
                        padding: '0.75rem',
                        cursor: 'pointer',
                        borderRadius: 'var(--radius-panel)',
                        border: isSelected ? '2px solid var(--accent)' : '1px solid var(--line)',
                      }}
                    >
                      <div
                        className="flex"
                        style={{ justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <strong>{speciesDisplayName}</strong>
                        <span className="chip" style={{ fontSize: 'var(--text-2xs)' }}>
                          {strings.sea.sizeLabel} {card.size}
                        </span>
                      </div>
                      <p
                        style={{
                          margin: '0.35rem 0',
                          fontSize: 'var(--text-xs)',
                          color: 'var(--ink-soft)',
                        }}
                      >
                        {strings.sea.groundLabel} {card.bank}
                      </p>
                      <div
                        className="flex"
                        style={{
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: '0.5rem',
                        }}
                      >
                        <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>
                          {isSelected ? strings.sea.keepLabel : strings.sea.releaseLabel}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div>
              <h3 style={{ margin: '0 0 0.5rem' }}>{strings.sea.vesselActions}</h3>
              <p className="hint" style={{ margin: '0 0 1rem' }}>
                {strings.sea.vesselActionsHint}
              </p>

              <div className="flex" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleHaul}
                  disabled={sortie.stamina <= 0 || holdCount >= holdMax}
                  style={{
                    padding: '0.75rem 1.5rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <Fish size={18} aria-hidden="true" />
                  {strings.sea.haulNets}
                </button>

                <button
                  type="button"
                  className="btn"
                  onClick={handleReturn}
                  style={{
                    padding: '0.75rem 1.5rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <Navigation size={18} aria-hidden="true" />
                  {strings.sea.returnToPort} ({sortie.distanceLeft}{' '}
                  {sortie.distanceLeft > 1 ? strings.common.blocks : strings.common.block})
                </button>

                {isStorm && (
                  <button
                    type="button"
                    className="btn"
                    onClick={handleLighten}
                    style={{
                      padding: '0.75rem 1.5rem',
                      color: 'var(--terracotta)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <AlertOctagon size={18} aria-hidden="true" />
                    {strings.sea.lightenHold}
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Emitted event ticker */}
        {emitted.length > 0 && (
          <section className="panel" style={{ maxHeight: '10rem', overflowY: 'auto' }}>
            <h4
              style={{
                margin: 0,
                marginBottom: '0.5rem',
                fontSize: 'var(--text-xs)',
                color: 'var(--ink-soft)',
              }}
            >
              {strings.sea.logbookTicker}
            </h4>
            <div className="flex" style={{ flexDirection: 'column', gap: '0.25rem' }}>
              {emitted.slice(-6).map((e, idx) => (
                <div key={idx} style={{ fontSize: 'var(--text-xs)', color: 'var(--ink)' }}>
                  • {e.type}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="cockpit-sidebar">
        {/* 1. Timeline & Voyage Status */}
        <section className="panel">
          <div
            className="flex"
            style={{
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.75rem',
            }}
          >
            <div>
              <h3 style={{ margin: 0 }}>
                {strings.sea.sortieTitle}{' '}
                <strong>
                  {strings.prep.zones[sortie.zone as keyof typeof strings.prep.zones]?.name ??
                    sortie.zone.replace('_', ' ')}
                </strong>
              </h3>
              <span className="hint" style={{ fontSize: 'var(--text-2xs)' }}>
                {strings.sea.distanceToPort} {sortie.distanceLeft}{' '}
                {sortie.distanceLeft > 1 ? strings.common.units : strings.common.unit} ·{' '}
                {(
                  strings.common.phases[sortie.phase as keyof typeof strings.common.phases] ??
                  sortie.phase
                ).toUpperCase()}
              </span>
            </div>

            <div
              className="flex"
              style={{ gap: '0.5rem', alignItems: 'center', fontSize: 'var(--text-xs)' }}
            >
              <span className="chip" title="Crew stamina">
                {strings.sea.staminaLabel}: <strong>{sortie.stamina}</strong>
              </span>
              <span className="chip" title="Hold crates loaded">
                {strings.sea.holdLabel}:{' '}
                <strong>
                  {holdCount}/{holdMax}
                </strong>
              </span>
            </div>
          </div>

          {/* Daylight block strip */}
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
                  style={{
                    padding: '0.35rem 0.25rem',
                    textAlign: 'center',
                    borderRadius: 'var(--radius-chip)',
                    border: isNow ? '2px solid var(--accent)' : '1px solid var(--line)',
                    background: isNow ? 'var(--surface-raised)' : 'transparent',
                  }}
                >
                  <div style={{ fontSize: 'var(--text-2xs)', fontWeight: 600 }}>B{b - 1}</div>
                  <div
                    style={{
                      fontSize: 'var(--text-2xs)',
                      color: 'var(--ink-soft)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {blockClock(b)}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* 2. Instruments & Tension Bar */}
        <section
          className="panel flex"
          style={{ flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
        >
          <h4 style={{ margin: 0, marginBottom: '0.5rem' }}>{strings.sea.windAndWeather}</h4>
          <WindRose wind={currentWind} />
          <p style={{ marginTop: '0.5rem', marginBottom: 0, fontSize: 'var(--text-xs)' }}>
            <strong>{currentWind.direction.toUpperCase()}</strong> strength {currentWind.strength}
          </p>
        </section>

        <section
          className="panel flex"
          style={{ flexDirection: 'column', justifyContent: 'center' }}
        >
          <div
            className="flex"
            style={{
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.5rem',
            }}
          >
            <h4 style={{ margin: 0 }}>{strings.sea.seaTension}</h4>
            <span
              className="chip"
              style={{
                color: sortie.tension >= 7 ? 'var(--warn)' : 'var(--ink)',
                fontWeight: 600,
              }}
            >
              {sortie.tension} / 10 {sortie.tension >= 10 ? `— ${strings.sea.stormWarning}` : ''}
            </span>
          </div>
          <TensionGauge tension={sortie.tension} />
          <p
            className="hint"
            style={{ marginTop: '0.5rem', marginBottom: 0, fontSize: 'var(--text-xs)' }}
          >
            {strings.sea.tensionHint}
          </p>
        </section>
      </div>
    </div>
  )
}
