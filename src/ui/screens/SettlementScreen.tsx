/**
 * Quarterly season settlement screen (§4.4, §5.12.3, §12.1).
 *
 * Balances the ledger at the close of each season:
 * charges living costs, clears maturing cambiali, updates bank biomass,
 * and reports reputation shifts.
 */

import { Check } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'

export function SettlementScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const settlementReport = useGameStore((s) => s.settlementReport)
  const finishSettlement = useGameStore((s) => s.finishSettlement)
  const { strings } = useTranslation()

  const handleNextSeason = (): void => {
    finishSettlement()
  }

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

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
              <h2 style={{ margin: 0 }}>{strings.settlement.title}</h2>
              <p className="hint" style={{ margin: 0 }}>
                {strings.settlement.subtitle} ({seasonName} {game.date.year})
              </p>
            </div>
          </div>

          {settlementReport ? (
            <div>
              <div
                className="grid"
                style={{
                  gridTemplateColumns: 'repeat(auto-fit, minmax(11rem, 1fr))',
                  gap: '0.75rem',
                  marginBottom: '1.5rem',
                }}
              >
                <div
                  className="panel-surface"
                  style={{ padding: '0.85rem', borderRadius: 'var(--radius-panel)' }}
                >
                  <span className="hint" style={{ fontSize: 'var(--text-xs)' }}>
                    {strings.settlement.livingPaid}
                  </span>
                  <h3 style={{ margin: '0.25rem 0' }}>
                    -{settlementReport.livingPaid} {strings.common.coins}
                  </h3>
                </div>

                <div
                  className="panel-surface"
                  style={{ padding: '0.85rem', borderRadius: 'var(--radius-panel)' }}
                >
                  <span className="hint" style={{ fontSize: 'var(--text-xs)' }}>
                    {strings.settlement.notesSettled}
                  </span>
                  <h3 style={{ margin: '0.25rem 0' }}>
                    -{settlementReport.notesPaid} {strings.common.coins}
                  </h3>
                </div>

                <div
                  className="panel-surface"
                  style={{ padding: '0.85rem', borderRadius: 'var(--radius-panel)' }}
                >
                  <span className="hint" style={{ fontSize: 'var(--text-xs)' }}>
                    {strings.settlement.outstandingNotes}
                  </span>
                  <h3 style={{ margin: '0.25rem 0' }}>
                    {settlementReport.outstandingNotes} {strings.common.cambiali}
                  </h3>
                </div>
              </div>

              <h4>{strings.settlement.ledgerSteps}</h4>
              <div className="flex" style={{ flexDirection: 'column', gap: '0.5rem' }}>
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
                      {step.amount > 0 ? `+${step.amount}` : step.amount} {strings.common.coins}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="hint">{strings.settlement.reconciliationProgress}</p>
          )}
        </section>
      </div>

      <div className="cockpit-sidebar">
        <section className="panel">
          <h3 style={{ margin: '0 0 0.75rem' }}>{strings.settlement.treasury}</h3>

          <div
            className="panel-surface"
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-panel)',
              marginBottom: '1.25rem',
            }}
          >
            <span className="hint" style={{ fontSize: 'var(--text-xs)' }}>
              {strings.settlement.netBalance}
            </span>
            <h2 style={{ margin: '0.25rem 0', color: 'var(--accent)' }}>
              {game.cash} {strings.common.coins}
            </h2>
            <span className="hint" style={{ fontSize: 'var(--text-2xs)' }}>
              {seasonName} {game.date.year}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleNextSeason}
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
            <Check size={18} aria-hidden="true" />
            {strings.settlement.nextSeasonBtn}
          </button>
        </section>
      </div>
    </div>
  )
}
