/**
 * Market screen (§5.6, §12.1).
 *
 * Pescheria selling floor where the day's catch is converted to cash.
 * Prices reflect freshness, supply curves, species size, and buyer quotas.
 */

import { CheckCircle, Coins } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { getSpeciesName, useTranslation } from '../../i18n/index.js'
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
              <h2 className="margin-none">{strings.market.title}</h2>
              <p className="hint margin-none">
                {strings.market.subtitle}
              </p>
            </div>
            <span className="chip chip-sm">
              {strings.market.unsoldHold}{' '}
              <strong>
                {cratesToSell.length} {strings.common.crates}
              </strong>
            </span>
          </div>

          {!saleResult ? (
            <div>
              <h3 className="margin-bottom-xs">{strings.market.cratesAwaiting}</h3>
              {cratesToSell.length === 0 ? (
                <p className="hint">{strings.market.emptyHold}</p>
              ) : (
                <div className="card-grid-3col margin-top-sm">
                  {cratesToSell.map((crate, idx) => (
                    <div key={crate.cardId || idx} className="panel-surface padding-sm radius-panel border-line">
                      <strong>{getSpeciesName(lang, crate.species)}</strong>
                      <div className="text-xs text-soft margin-top-xs">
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
              <div className="panel-surface padding-md radius-panel margin-bottom-md">
                <h3 className="margin-none flex flex-center gap-xs text-sea-green">
                  <CheckCircle size={20} color="var(--sea-green)" aria-hidden="true" />
                  {strings.market.saleCompleted} +{saleResult.coins} {strings.common.coins}
                </h3>
                <p className="hint margin-top-xs">
                  {strings.market.grossProceeds}{' '}
                  <strong>
                    {game.cash} {strings.common.coins}
                  </strong>
                  .
                </p>
              </div>

              <h4>{strings.market.breakdownTitle}</h4>
              <div className="action-stack gap-xs">
                {saleResult.lines.map((line, idx) => (
                  <div key={idx} className="flex flex-between padding-xs border-bottom-line text-sm">
                    <span>
                      {strings.market.buyerLabel}{' '}
                      <strong className="text-capitalize">
                        {strings.market.buyers[line.buyer as keyof typeof strings.market.buyers] ??
                          line.buyer}
                      </strong>{' '}
                      ({strings.market.crateLabel} #{line.crateId})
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
          <h3 className="margin-bottom-sm">{strings.market.sidebarTitle}</h3>

          <div className="panel-surface padding-md radius-panel margin-bottom-md">
            <div className="flex flex-between flex-center">
              <span className="hint">{strings.settlement.treasury}</span>
              <strong>
                {game.cash} {strings.common.coins}
              </strong>
            </div>
          </div>

          {!saleResult ? (
            <button
              type="button"
              className="btn btn-primary btn-lg btn-icon-text btn-full"
              onClick={handleSell}
            >
              <Coins size={18} aria-hidden="true" />
              {cratesToSell.length === 0 ? strings.market.proceedNight : strings.market.sellCatch}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-lg btn-full"
              onClick={handleProceed}
            >
              {strings.market.proceedNight}
            </button>
          )}
        </section>
      </div>
    </div>
  )
}
