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
          <div className="flex flex-between flex-center margin-bottom-md">
            <div>
              <h2 className="margin-none">{strings.settlement.title}</h2>
              <p className="hint margin-none">
                {strings.settlement.subtitle} ({seasonName} {game.date.year})
              </p>
            </div>
          </div>

          {settlementReport ? (
            <div>
              <div className="card-grid-3col margin-bottom-md">
                <div className="panel-surface padding-sm radius-panel border-line">
                  <span className="hint text-xs">
                    {strings.settlement.livingPaid}
                  </span>
                  <h3 className="margin-xs-y">
                    -{settlementReport.livingPaid} {strings.common.coins}
                  </h3>
                </div>

                <div className="panel-surface padding-sm radius-panel border-line">
                  <span className="hint text-xs">
                    {strings.settlement.notesSettled}
                  </span>
                  <h3 className="margin-xs-y">
                    -{settlementReport.notesPaid} {strings.common.coins}
                  </h3>
                </div>

                <div className="panel-surface padding-sm radius-panel border-line">
                  <span className="hint text-xs">
                    {strings.settlement.outstandingNotes}
                  </span>
                  <h3 className="margin-xs-y">
                    {settlementReport.outstandingNotes} {strings.common.cambiali}
                  </h3>
                </div>
              </div>

              <h4>{strings.settlement.ledgerSteps}</h4>
              <div className="action-stack gap-xs">
                {settlementReport.steps.map((step, idx) => (
                  <div key={idx} className="flex flex-between padding-xs border-bottom-line text-sm">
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
          <h3 className="margin-bottom-sm">{strings.settlement.treasury}</h3>

          <div className="panel-surface padding-md radius-panel margin-bottom-md">
            <span className="hint text-xs">
              {strings.settlement.netBalance}
            </span>
            <h2 className="margin-xs-y text-accent">
              {game.cash} {strings.common.coins}
            </h2>
            <span className="hint text-2xs">
              {seasonName} {game.date.year}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg btn-icon-text btn-full"
            onClick={handleNextSeason}
          >
            <Check size={18} aria-hidden="true" />
            {strings.settlement.nextSeasonBtn}
          </button>
        </section>
      </div>
    </div>
  )
}
