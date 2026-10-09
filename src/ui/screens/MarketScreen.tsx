/**
 * Market screen (§5.6, §12.1).
 *
 * Pescheria: crates awaiting sale, sale breakdown per buyer, treasury.
 */

import { useGameStore } from '../../app/store.js'
import { getSpeciesName, useTranslation } from '../../i18n/index.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import {
  Button,
  ButtonSize,
  ButtonWidth,
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  SectionLabel,
} from '../components/kit.js'

export function MarketScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const sellCatch = useGameStore((s) => s.sellCatch)
  const proceedToNight = useGameStore((s) => s.proceedToNight)
  const saleResult = useGameStore((s) => s.saleResult)
  const { lang, strings } = useTranslation()

  const cratesToSell = game.catchStore.filter((c) => !c.sold)

  return (
    <div className="page-grid">
      <div className="stack">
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

        <Card tone={CardTone.Raised}>
          <div className="row mb-space-md border-b border-outline-variant/60 pb-space-sm">
            <div>
              <h1 className="text-2xl font-bold">{strings.market.title}</h1>
              <p className="muted">{strings.market.subtitle}</p>
            </div>
            <Chip tone={ChipTone.Info}>
              {strings.market.unsoldHold} {cratesToSell.length} {strings.common.crates}
            </Chip>
          </div>

          {!saleResult ? (
            <>
              <SectionLabel icon="scale">{strings.market.cratesAwaiting}</SectionLabel>

              {cratesToSell.length === 0 ? (
                <p className="muted">{strings.market.emptyHold}</p>
              ) : (
                <div className="grid-cards-3">
                  {cratesToSell.map((crate, idx) => (
                    <div key={crate.cardId || idx} className="card">
                      <strong className="font-grotesk">
                        {getSpeciesName(lang, crate.species)}
                      </strong>
                      <p className="num mt-space-xs text-xs text-on-surface-variant">
                        {strings.sea.sizeLabel} {crate.size} · {strings.market.valueFactor}{' '}
                        {crate.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="card-inset mb-space-md">
                <h3 className="flex items-center gap-space-xs text-lg font-bold text-tertiary">
                  <Icon name="check_circle" />
                  {strings.market.saleCompleted} +{saleResult.coins} {strings.common.coins}
                </h3>
                <p className="muted mt-space-xs">
                  {strings.market.grossProceeds}{' '}
                  <strong>
                    {game.cash} {strings.common.coins}
                  </strong>
                  .
                </p>
              </div>

              <SectionLabel icon="receipt_long">{strings.market.breakdownTitle}</SectionLabel>
              <div>
                {saleResult.lines.map((line, idx) => (
                  <div key={idx} className="row-divided text-sm">
                    <span>
                      {strings.market.buyerLabel}{' '}
                      <strong className="capitalize">
                        {strings.market.buyers[line.buyer as keyof typeof strings.market.buyers] ??
                          line.buyer}
                      </strong>{' '}
                      ({strings.market.crateLabel} #{line.crateId})
                    </span>
                    <span className="num">
                      <strong>+{line.coins}</strong> {strings.common.coins}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      <aside className="stack">
        <Card tone={CardTone.Raised}>
          <SectionLabel icon="payments">{strings.market.sidebarTitle}</SectionLabel>

          <div className="stat mb-space-md">
            <span className="stat-label">{strings.settlement.treasury}</span>
            <span className="stat-value text-lg">
              {game.cash} {strings.common.coins}
            </span>
          </div>

          {!saleResult ? (
            cratesToSell.length === 0 ? (
              <Button size={ButtonSize.Large} width={ButtonWidth.Block} onClick={proceedToNight}>
                {strings.market.proceedNight}
              </Button>
            ) : (
              <Button
                size={ButtonSize.Large}
                width={ButtonWidth.Block}
                icon="paid"
                onClick={sellCatch}
              >
                {strings.market.sellCatch}
              </Button>
            )
          ) : (
            <Button size={ButtonSize.Large} width={ButtonWidth.Block} onClick={proceedToNight}>
              {strings.market.proceedNight}
            </Button>
          )}
        </Card>
      </aside>
    </div>
  )
}
