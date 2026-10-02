/**
 * Quarterly season settlement screen (§4.4, §5.12.3, §12.1).
 *
 * Balances the ledger at the close of each season:
 * double-entry Italian bookkeeping folio with living costs, maturing cambiali,
 * bank biomass updates, and quarterly wax sealing.
 */

import { Check } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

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
        {/* Harbor Season Close Backdrop */}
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

        {/* Double-Entry Balancing Ledger Folio */}
        <ParchmentCard variant={ParchmentVariant.Standard}>
          <div className="flex flex-between flex-center margin-bottom-md border-bottom-line padding-bottom-xs">
            <div>
              <h2 className="margin-none font-serif">{strings.settlement.title}</h2>
              <p className="hint margin-none font-serif text-xs">
                {strings.settlement.subtitle} ({seasonName} {game.date.year})
              </p>
            </div>
            <WaxSealBadge
              label="SETTLE"
              color={WaxSealColor.Gold}
              size={WaxSealSize.Small}
            />
          </div>

          {settlementReport ? (
            <div>
              <div className="card-grid-3col margin-bottom-md">
                <ParchmentCard variant={ParchmentVariant.Aged}>
                  <span className="hint text-xs font-serif">
                    {strings.settlement.livingPaid}
                  </span>
                  <h3 className="margin-xs-y font-tabular">
                    -{settlementReport.livingPaid} {strings.common.coins}
                  </h3>
                </ParchmentCard>

                <ParchmentCard variant={ParchmentVariant.Aged}>
                  <span className="hint text-xs font-serif">
                    {strings.settlement.notesSettled}
                  </span>
                  <h3 className="margin-xs-y font-tabular">
                    -{settlementReport.notesPaid} {strings.common.coins}
                  </h3>
                </ParchmentCard>

                <ParchmentCard variant={ParchmentVariant.Aged}>
                  <span className="hint text-xs font-serif">
                    {strings.settlement.outstandingNotes}
                  </span>
                  <h3 className="margin-xs-y font-tabular">
                    {settlementReport.outstandingNotes} {strings.common.cambiali}
                  </h3>
                </ParchmentCard>
              </div>

              <h4 className="font-serif">{strings.settlement.ledgerSteps}</h4>
              <div className="action-stack gap-xs">
                {settlementReport.steps.map((step, idx) => (
                  <div key={idx} className="flex flex-between padding-xs border-bottom-line text-sm font-cursive text-md">
                    <span>
                      <strong className="font-serif">{step.step.toUpperCase()}</strong>: {step.detail ?? ''}
                    </span>
                    <span
                      className="font-tabular"
                      style={{
                        color: step.amount < 0 ? 'var(--warn)' : 'var(--sea-green)',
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
            <p className="hint font-cursive text-md">{strings.settlement.reconciliationProgress}</p>
          )}
        </ParchmentCard>
      </div>

      <div className="cockpit-sidebar">
        {/* Treasury Summary & Season Seal */}
        <ParchmentCard variant={ParchmentVariant.Standard}>
          <div className="flex flex-between flex-center margin-bottom-sm">
            <h3 className="font-serif margin-none">{strings.settlement.treasury}</h3>
            <WaxSealBadge
              label="BALANCE"
              color={WaxSealColor.Emerald}
              size={WaxSealSize.Small}
            />
          </div>

          <ParchmentCard variant={ParchmentVariant.Aged} className="margin-bottom-md">
            <span className="hint text-xs font-serif">
              {strings.settlement.netBalance}
            </span>
            <h2 className="margin-xs-y font-tabular text-accent">
              🪙 {game.cash} {strings.common.coins}
            </h2>
            <span className="hint text-2xs font-serif">
              {seasonName} {game.date.year}
            </span>
          </ParchmentCard>

          <BrassButton
            variant={BrassButtonVariant.Primary}
            size={BrassButtonSize.Large}
            icon={<Check size={18} aria-hidden="true" />}
            onClick={handleNextSeason}
            fullWidth
          >
            {strings.settlement.nextSeasonBtn}
          </BrassButton>
        </ParchmentCard>
      </div>
    </div>
  )
}
