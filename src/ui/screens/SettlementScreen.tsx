/**
 * Quarterly season settlement screen (§4.4, §5.12.3, §12.1).
 *
 * Balances the ledger at the close of each season:
 * charges living costs, clears maturing cambiali, updates bank biomass,
 * and reports reputation shifts.
 */

import { Check } from 'lucide-react'
import { useGameStore } from '../../app/store.js'

export function SettlementScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const settlementReport = useGameStore((s) => s.settlementReport)
  const finishSettlement = useGameStore((s) => s.finishSettlement)

  const handleNextSeason = (): void => {
    finishSettlement()
  }

  return (
    <section className="panel">
      <div
        className="flex"
        style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}
      >
        <div>
          <h2>Bilancio di Stagione — Quarterly Settlement</h2>
          <p className="hint">
            The books close on {game.date.season} {game.date.year}. Debts, provisions, and living
            costs reconcile.
          </p>
        </div>
        <span className="chip" style={{ fontSize: 'var(--text-sm)', padding: '0.4rem 0.8rem' }}>
          Treasury: <strong>{game.cash} coins</strong>
        </span>
      </div>

      {settlementReport ? (
        <div>
          <div
            className="grid"
            style={{
              gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))',
              gap: '1rem',
              marginBottom: '1.5rem',
            }}
          >
            <div
              className="panel-surface"
              style={{ padding: '1rem', borderRadius: 'var(--radius-panel)' }}
            >
              <span className="hint" style={{ fontSize: 'var(--text-xs)' }}>
                Living Costs Paid
              </span>
              <h3 style={{ margin: '0.25rem 0' }}>-{settlementReport.livingPaid} coins</h3>
            </div>

            <div
              className="panel-surface"
              style={{ padding: '1rem', borderRadius: 'var(--radius-panel)' }}
            >
              <span className="hint" style={{ fontSize: 'var(--text-xs)' }}>
                Cambiali Settled
              </span>
              <h3 style={{ margin: '0.25rem 0' }}>-{settlementReport.notesPaid} coins</h3>
            </div>

            <div
              className="panel-surface"
              style={{ padding: '1rem', borderRadius: 'var(--radius-panel)' }}
            >
              <span className="hint" style={{ fontSize: 'var(--text-xs)' }}>
                Outstanding Notes
              </span>
              <h3 style={{ margin: '0.25rem 0' }}>{settlementReport.outstandingNotes} notes</h3>
            </div>
          </div>

          <h4>Settlement Ledger Steps</h4>
          <div
            className="flex"
            style={{ flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}
          >
            {settlementReport.steps.map((step, idx) => (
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
                  <strong>{step.step.toUpperCase()}</strong>: {step.detail ?? ''}
                </span>
                <span
                  style={{
                    color: step.amount < 0 ? 'var(--terracotta)' : 'var(--sea-green)',
                    fontWeight: 600,
                  }}
                >
                  {step.amount > 0 ? `+${step.amount}` : step.amount} coins
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="hint">Settlement reconciliation in progress...</p>
      )}

      <div style={{ borderTop: '1px solid var(--line)', paddingTop: '1.25rem' }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleNextSeason}
          style={{
            padding: '0.75rem 2rem',
            fontSize: 'var(--text-base)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <Check size={18} aria-hidden="true" />
          Begin Next Season
        </button>
      </div>
    </section>
  )
}
