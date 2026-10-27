/**
 * Market screen (§5.6, §12.1).
 *
 * Pescheria: crates awaiting sale, sale breakdown per buyer, treasury.
 */

import { useGameStore } from '../../app/store.js'
import type { SaleLine } from '../../core/market.js'
import type { StoredCrate } from '../../core/types.js'
import { getSpeciesName, useTranslation, type Language } from '../../i18n/index.js'
import {
  Button,
  ButtonSize,
  ButtonWidth,
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  RegisterCard,
  SectionLabel,
  Stamp,
  StampTone,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'
import { FishArtSvg, FishSvgSize } from '../components/svg/FishArtSvg.js'
import { PixiCanvas } from '../pixi/PixiCanvas.js'
import { PixiGameSync } from '../pixi/sync/GameStateSync.js'

const MARKET_IMAGES = [
  '/assets/illustrations/pescheria_asta_banchina_1952.webp',
  '/assets/illustrations/pescheria_scarico_autunno_1952.webp',
] as const

interface MarketBuyerSpec {
  name: string
  demand: string
  quota: string
  multiplier: string
  icon: string
}

// Formats friendly auction label. E.g. "(caja #1: Sardina, M)".
function crateDesc(
  idx: number,
  line: SaleLine,
  store: readonly StoredCrate[],
  lang: Language,
  label: string,
): string {
  const num = idx + 1
  const species = line.species ?? store.find((c) => c.cardId === line.crateId)?.species
  const size = line.size ?? store.find((c) => c.cardId === line.crateId)?.size

  if (!species) {
    return `(${label} #${num})`
  }

  const name = getSpeciesName(lang, species)
  const sizeSuffix = size ? `, ${size}` : ''

  return `(${label} #${num}: ${name}${sizeSuffix})`
}

export function MarketScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const sellCatch = useGameStore((s) => s.sellCatch)
  const proceedToNight = useGameStore((s) => s.proceedToNight)
  const saleResult = useGameStore((s) => s.saleResult)
  const { lang, strings } = useTranslation()

  // Alternates pescheria plates across calendar days to prevent visual repetition.
  const plateIndex = Math.abs(game.date.day - 1) % MARKET_IMAGES.length
  const marketImageSrc = MARKET_IMAGES[plateIndex] ?? MARKET_IMAGES[0]

  const marketBuyers: readonly MarketBuyerSpec[] = [
    {
      name: strings.market.buyerSpecs.chioggia.name,
      demand: strings.market.buyerSpecs.chioggia.demand,
      quota: strings.market.buyerSpecs.chioggia.quota,
      multiplier: strings.market.buyerSpecs.chioggia.multiplier,
      icon: 'factory',
    },
    {
      name: strings.market.buyerSpecs.bellaria.name,
      demand: strings.market.buyerSpecs.bellaria.demand,
      quota: strings.market.buyerSpecs.bellaria.quota,
      multiplier: strings.market.buyerSpecs.bellaria.multiplier,
      icon: 'restaurant',
    },
    {
      name: strings.market.buyerSpecs.molo.name,
      demand: strings.market.buyerSpecs.molo.demand,
      quota: strings.market.buyerSpecs.molo.quota,
      multiplier: strings.market.buyerSpecs.molo.multiplier,
      icon: 'groups',
    },
  ]

  const cratesToSell = game.catchStore.filter((c) => !c.sold)

  return (
    <div className="page-grid">
      <div className="stack">
        <div className="canvas-viewport relative">
          <PixiCanvas className="absolute inset-0" priority />
          <img
            src={marketImageSrc}
            alt={strings.market.title}
            className="plate-img relative z-10"
            {...PLATE_IMG_PROPS}
          />
        </div>

        <PixiGameSync />

        <RegisterCard
          regTitle={strings.market.title}
          regCode="REG. ASTA // N. 204"
          icon="storefront"
        >
          <div className="row mb-space-md border-b border-outline-variant/60 pb-space-sm">
            <div>
              <h1 className="heading-2">{strings.market.title}</h1>
              <p className="muted">{strings.market.subtitle}</p>
            </div>
            <Chip tone={ChipTone.Info}>
              {strings.market.unsoldHold} {cratesToSell.length} {strings.common.crates}
            </Chip>
          </div>

          {!saleResult ? (
            <>
              {/* Pescheria Quotation Board */}
              <div className="card-inset mb-space-md">
                <div className="row mb-space-xs font-serif text-sm font-semibold text-on-surface-variant">
                  <span>{strings.market.quotationBoard}</span>
                  <Stamp tone={StampTone.Primary}>{strings.market.officialListStamp}</Stamp>
                </div>
                <div className="grid grid-cols-1 gap-space-sm md:grid-cols-3">
                  {marketBuyers.map((buyer) => (
                    <div
                      key={buyer.name}
                      className="rounded border border-outline-variant/60 bg-surface-container-lowest p-space-sm"
                    >
                      <div className="row text-xs font-bold">
                        <span className="flex items-center gap-space-xs">
                          <Icon name={buyer.icon} className="text-[14px] text-primary" />
                          <span className="truncate">{buyer.name}</span>
                        </span>
                      </div>
                      <p className="mt-space-xs text-xs text-on-surface-variant">{buyer.demand}</p>
                      <div className="mt-space-xs row text-xs font-mono">
                        <span className="text-outline">{buyer.quota}</span>
                        <strong className="text-primary">{buyer.multiplier}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <SectionLabel icon="scale">{strings.market.cratesAwaiting}</SectionLabel>

              {cratesToSell.length === 0 ? (
                <p className="muted">{strings.market.emptyHold}</p>
              ) : (
                <div className="grid-cards-3">
                  {cratesToSell.map((crate, idx) => (
                    <div
                      key={crate.cardId || idx}
                      className="card flex flex-col items-center justify-between text-center p-space-sm"
                    >
                      <FishArtSvg
                        speciesId={crate.species}
                        size={FishSvgSize.Medium}
                        className="my-space-xs text-primary"
                      />
                      <strong className="font-grotesk capitalize">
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
                <div className="row">
                  <h3 className="heading-4 flex items-center gap-space-xs text-tertiary">
                    <Icon name="check_circle" />
                    {strings.market.saleCompleted} +{saleResult.coins} {strings.common.coins}
                  </h3>
                  <Stamp tone={StampTone.Primary} icon="verified">
                    COOP. CHIOGGIA
                  </Stamp>
                </div>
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
                      {crateDesc(idx, line, game.catchStore, lang, strings.market.crateLabel)}
                    </span>
                    <span className="num">
                      <strong>+{line.coins}</strong> {strings.common.coins}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </RegisterCard>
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
