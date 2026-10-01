/**
 * Market screen (§5.6, §12.1).
 *
 * Pescheria selling floor where the day's catch is converted to cash.
 * Prices reflect freshness, supply curves, species size, and buyer quotas.
 */

import { CheckCircle, Coins } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { SPECIES } from '../../core/sea/catch.js'
import type { SpeciesId } from '../../core/types.js'
import { Language, useTranslation } from '../../i18n/index.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'

export function MarketScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const sellCatch = useGameStore((s) => s.sellCatch)
  const saleResult = useGameStore((s) => s.saleResult)
  const { lang, strings } = useTranslation()

  const catchStore = game.catchStore
  const cratesToSell = catchStore.filter((c) => !c.sold)

  const handleSell = (): void => {
    sellCatch()
  }

  const handleProceed = (): void => {
    useGameStore.setState({
      game: { ...game, phase: 'night' },
    })
  }

  const getSpeciesLabel = (speciesId: string): string => {
    const spec = (SPECIES as Record<string, (typeof SPECIES)[SpeciesId]>)[speciesId]
    if (!spec) {
      return speciesId
    }
    if (lang === Language.IT) {
      return spec.nameIt
    }
    if (lang === Language.ES) {
      return strings.species[speciesId]?.name ?? spec.nameIt
    }
    return `${spec.nameIt} (${spec.nameEn})`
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
            sceneType="harbor"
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
              <h2 style={{ margin: 0 }}>{strings.market.title}</h2>
              <p className="hint" style={{ margin: 0 }}>
                {strings.market.subtitle}
              </p>
            </div>
            <span className="chip" style={{ fontSize: 'var(--text-sm)', padding: '0.4rem 0.8rem' }}>
              {strings.market.unsoldHold}{' '}
              <strong>
                {cratesToSell.length} {strings.common.crates}
              </strong>
            </span>
          </div>

          {!saleResult ? (
            <div>
              <h3 style={{ margin: '0 0 0.5rem' }}>{strings.market.cratesAwaiting}</h3>
              {cratesToSell.length === 0 ? (
                <p className="hint">{strings.market.emptyHold}</p>
              ) : (
                <div
                  className="grid"
                  style={{
                    gridTemplateColumns: 'repeat(auto-fit, minmax(13rem, 1fr))',
                    gap: '0.75rem',
                    margin: '1rem 0',
                  }}
                >
                  {cratesToSell.map((crate, idx) => (
                    <div
                      key={crate.cardId || idx}
                      className="panel-surface"
                      style={{ padding: '0.85rem', borderRadius: 'var(--radius-panel)' }}
                    >
                      <strong>{getSpeciesLabel(crate.species)}</strong>
                      <div
                        style={{
                          fontSize: 'var(--text-xs)',
                          color: 'var(--ink-soft)',
                          marginTop: '0.25rem',
                        }}
                      >
                        {strings.sea.sizeLabel} {crate.size} · {strings.market.valueFactor}{' '}
                        {crate.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div
                className="panel-surface"
                style={{
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-panel)',
                  marginBottom: '1.5rem',
                }}
              >
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle size={20} color="var(--sea-green)" aria-hidden="true" />
                  {strings.market.saleCompleted} +{saleResult.coins} {strings.common.coins}
                </h3>
                <p className="hint" style={{ marginTop: '0.25rem' }}>
                  {strings.market.grossProceeds}{' '}
                  <strong>
                    {game.cash} {strings.common.coins}
                  </strong>
                  .
                </p>
              </div>

              <h4>{strings.market.breakdownTitle}</h4>
              <div className="flex" style={{ flexDirection: 'column', gap: '0.5rem' }}>
                {saleResult.lines.map((line, idx) => (
                  <div
                    key={idx}
                    className="flex"
                    style={{
                      justifyContent: 'space-between',
                      padding: '0.4rem 0.6rem',
                      borderBottom: '1px solid var(--line)',
                      fontSize: 'var(--text-sm)',
                    }}
                  >
                    <span>
                      {strings.market.buyerLabel}{' '}
                      <strong style={{ textTransform: 'capitalize' }}>{line.buyer}</strong> (
                      {strings.market.crateLabel} #{line.crateId})
                    </span>
                    <span>
                      <strong>+{line.coins}</strong> {strings.common.coins}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <div className="cockpit-sidebar">
        <section className="panel">
          <h3 style={{ margin: '0 0 0.75rem' }}>Pescheria</h3>

          <div
            className="panel-surface"
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-panel)',
              marginBottom: '1.25rem',
            }}
          >
            <div className="flex" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="hint">{strings.settlement.treasury}</span>
              <strong>
                {game.cash} {strings.common.coins}
              </strong>
            </div>
          </div>

          {!saleResult ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSell}
              disabled={cratesToSell.length === 0}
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
              <Coins size={18} aria-hidden="true" />
              {strings.market.sellCatch}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleProceed}
              style={{
                padding: '0.85rem 1.5rem',
                fontSize: 'var(--text-base)',
                width: '100%',
              }}
            >
              {strings.market.proceedNight}
            </button>
          )}
        </section>
      </div>
    </div>
  )
}
