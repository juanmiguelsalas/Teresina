/**
 * Market screen (§5.6, §12.1).
 *
 * Pescheria selling floor: chalkboard price matrix, brass weighing scale receipts,
 * buyer quota ledgers, and coin purse settlement.
 */

import { CheckCircle, Coins, Scale } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { getSpeciesName, useTranslation } from '../../i18n/index.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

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
        {/* Harbor Selling Floor Backdrop */}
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

        {/* Chalkboard Price Board & Fish Crates */}
        <ParchmentCard variant={ParchmentVariant.Chalkboard}>
          <div className="flex flex-between flex-center margin-bottom-md border-bottom-line padding-bottom-xs">
            <div>
              <h2 className="margin-none font-serif">{strings.market.title}</h2>
              <p className="hint margin-none text-xs">
                {strings.market.subtitle}
              </p>
            </div>
            <span className="chip-pouch font-tabular">
              {strings.market.unsoldHold}{' '}
              <strong>
                {cratesToSell.length} {strings.common.crates}
              </strong>
            </span>
          </div>

          {!saleResult ? (
            <div>
              <h3 className="margin-bottom-xs font-serif flex flex-center gap-xs">
                <Scale size={18} aria-hidden="true" />
                {strings.market.cratesAwaiting}
              </h3>
              {cratesToSell.length === 0 ? (
                <p className="hint font-cursive text-md">{strings.market.emptyHold}</p>
              ) : (
                <div className="card-grid-3col margin-top-sm">
                  {cratesToSell.map((crate, idx) => (
                    <ParchmentCard key={crate.cardId || idx} variant={ParchmentVariant.Aged}>
                      <strong className="font-serif">{getSpeciesName(lang, crate.species)}</strong>
                      <div className="text-xs font-tabular margin-top-xs">
                        {strings.sea.sizeLabel} {crate.size} · {strings.market.valueFactor}{' '}
                        {crate.value}
                      </div>
                    </ParchmentCard>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <ParchmentCard variant={ParchmentVariant.Standard} className="margin-bottom-md">
                <h3 className="margin-none flex flex-center gap-xs font-serif text-sea-green">
                  <CheckCircle size={20} color="var(--sea-green)" aria-hidden="true" />
                  {strings.market.saleCompleted} +{saleResult.coins} {strings.common.coins}
                </h3>
                <p className="hint margin-top-xs font-cursive text-md">
                  {strings.market.grossProceeds}{' '}
                  <strong>
                    {game.cash} {strings.common.coins}
                  </strong>
                  .
                </p>
              </ParchmentCard>

              <h4 className="font-serif">{strings.market.breakdownTitle}</h4>
              <div className="action-stack gap-xs">
                {saleResult.lines.map((line, idx) => (
                  <div key={idx} className="flex flex-between padding-xs border-bottom-line text-sm font-cursive text-md">
                    <span>
                      {strings.market.buyerLabel}{' '}
                      <strong className="text-capitalize font-serif">
                        {strings.market.buyers[line.buyer as keyof typeof strings.market.buyers] ??
                          line.buyer}
                      </strong>{' '}
                      ({strings.market.crateLabel} #{line.crateId})
                    </span>
                    <span className="font-tabular">
                      <strong>+{line.coins}</strong> {strings.common.coins}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ParchmentCard>
      </div>

      <div className="cockpit-sidebar">
        {/* Treasury Coin Pouch & Settlement Seal */}
        <ParchmentCard variant={ParchmentVariant.Standard}>
          <div className="flex flex-between flex-center margin-bottom-sm">
            <h3 className="margin-none font-serif">{strings.market.sidebarTitle}</h3>
            <WaxSealBadge
              label="COIN"
              color={WaxSealColor.Gold}
              size={WaxSealSize.Small}
            />
          </div>

          <ParchmentCard variant={ParchmentVariant.Aged} className="margin-bottom-md">
            <div className="flex flex-between flex-center">
              <span className="hint font-serif text-xs">{strings.settlement.treasury}</span>
              <strong className="font-tabular text-md">
                🪙 {game.cash} {strings.common.coins}
              </strong>
            </div>
          </ParchmentCard>

          {!saleResult ? (
            <BrassButton
              variant={BrassButtonVariant.Primary}
              size={BrassButtonSize.Large}
              icon={<Coins size={18} aria-hidden="true" />}
              onClick={handleSell}
              fullWidth
            >
              {cratesToSell.length === 0 ? strings.market.proceedNight : strings.market.sellCatch}
            </BrassButton>
          ) : (
            <BrassButton
              variant={BrassButtonVariant.Primary}
              size={BrassButtonSize.Large}
              onClick={handleProceed}
              fullWidth
            >
              {strings.market.proceedNight}
            </BrassButton>
          )}
        </ParchmentCard>
      </div>
    </div>
  )
}
