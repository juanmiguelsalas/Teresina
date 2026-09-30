/**
 * Market screen (§5.6, §12.1).
 *
 * Pescheria selling floor where the day's catch is converted to cash.
 * Prices reflect freshness, supply curves, species size, and buyer quotas.
 */

import { CheckCircle, Coins } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { SPECIES } from '../../core/sea/catch.js'

export function MarketScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const sellCatch = useGameStore((s) => s.sellCatch)
  const saleResult = useGameStore((s) => s.saleResult)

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

  return (
    <section className="panel">
      <div
        className="flex"
        style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}
      >
        <div>
          <h2>La Pescheria — The Fish Market</h2>
          <p className="hint">
            The auction tables at the canal mouth. Crates are inspected and priced by species, size
            and freshness.
          </p>
        </div>
        <span className="chip" style={{ fontSize: 'var(--text-sm)', padding: '0.4rem 0.8rem' }}>
          Unsold hold: <strong>{cratesToSell.length} crates</strong>
        </span>
      </div>

      {!saleResult ? (
        <div>
          <h3>Crates Awaiting Sale</h3>
          {cratesToSell.length === 0 ? (
            <p className="hint">The hold was empty on arrival.</p>
          ) : (
            <div
              className="grid"
              style={{
                gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))',
                gap: '0.75rem',
                margin: '1rem 0',
              }}
            >
              {cratesToSell.map((crate, idx) => {
                const spec = SPECIES[crate.species]
                return (
                  <div
                    key={crate.cardId || idx}
                    className="panel-surface"
                    style={{ padding: '0.75rem', borderRadius: 'var(--radius-panel)' }}
                  >
                    <strong>{spec ? `${spec.nameIt} (${spec.nameEn})` : crate.species}</strong>
                    <div
                      style={{
                        fontSize: 'var(--text-xs)',
                        color: 'var(--ink-soft)',
                        marginTop: '0.25rem',
                      }}
                    >
                      Size: {crate.size} · Value factor: {crate.value}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--line)', paddingTop: '1.25rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSell}
              disabled={cratesToSell.length === 0}
              style={{
                padding: '0.75rem 2rem',
                fontSize: 'var(--text-base)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <Coins size={18} aria-hidden="true" />
              Sell Catch at Market Rates
            </button>
          </div>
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
              Sale Completed: +{saleResult.coins} Coins
            </h3>
            <p className="hint" style={{ marginTop: '0.25rem' }}>
              Gross proceeds credited to family treasury. Total cash now:{' '}
              <strong>{game.cash} coins</strong>.
            </p>
          </div>

          <h4>Sales Ledger Breakdown</h4>
          <div
            className="flex"
            style={{ flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}
          >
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
                  Buyer: <strong style={{ textTransform: 'capitalize' }}>{line.buyer}</strong>{' '}
                  (crate #{line.crateId})
                </span>
                <span>
                  <strong>+{line.coins}</strong> coins
                </span>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--line)', paddingTop: '1.25rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleProceed}
              style={{ padding: '0.75rem 2rem', fontSize: 'var(--text-base)' }}
            >
              Proceed to Night & Logbook
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
