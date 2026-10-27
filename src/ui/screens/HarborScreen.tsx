/**
 * Harbor & Land — Borgo e Canale (Stitch: "Harbor & Land").
 *
 * Engraved map with numbered hotspots, active landmark details,
 * live hydrography for Canal Uso bar passage, and interactive shore actions.
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { getSpeciesName, useTranslation } from '../../i18n/index.js'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  ButtonWidth,
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  MeterRow,
  MeterTone,
  SectionLabel,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'
import { OsteriaModal } from '../components/OsteriaModal.js'
import { DialogShell } from '../components/DialogShell.js'
import { DialogDismiss } from '../useDialog.js'
import { SoundDriver, SoundFx } from '../audio/SoundDriver.js'
import {
  BarPassageStatus,
  getCanalHydro,
  type CanalHydrography,
} from '../../core/harbor/canalBar.js'
import { getMarketQuotes, PriceTrend, type MarketBulletin } from '../../core/harbor/marketQuotes.js'
import { PixiCanvas } from '../pixi/PixiCanvas.js'
import { PixiGameSync } from '../pixi/sync/GameStateSync.js'

interface Landmark {
  readonly id: string
  readonly name: string
  readonly subtitle: string
  readonly icon: string
  readonly desc: string
  readonly x: number
  readonly y: number
}

function getBarTone(status: BarPassageStatus): ChipTone {
  if (status === BarPassageStatus.Navigable) {
    return ChipTone.Teal
  }

  if (status === BarPassageStatus.Caution) {
    return ChipTone.Info
  }

  return ChipTone.Error
}

function getTrendColor(trend: PriceTrend): string {
  if (trend === PriceTrend.Rising) {
    return 'text-emerald-700 font-bold'
  }

  if (trend === PriceTrend.Falling) {
    return 'text-red-700 font-bold'
  }

  return 'text-on-surface-variant'
}

/** The household activity chosen at home, handled inline below. */
enum FamilyActivity {
  Meal = 'meal',
  Mending = 'mending',
  Community = 'community',
}

export function HarborScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const language = useGameStore((s) => s.language)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const visitFamily = useGameStore((s) => s.visitFamily)
  const restFamily = useGameStore((s) => s.restFamily)
  const mendGear = useGameStore((s) => s.mendGear)
  const landActionsLeft = useGameStore((s) => s.landActionsLeft)
  const { strings } = useTranslation()

  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string>('market')
  const [actionFeedback, setActionFeedback] = useState<string | null>(null)
  const [showOsteria, setShowOsteria] = useState<boolean>(false)
  const [showMarketModal, setShowMarketModal] = useState<boolean>(false)

  const hydro: CanalHydrography = getCanalHydro(game.date.day)
  const marketBulletin: MarketBulletin = getMarketQuotes(game.date.season, game.date.day)

  const landmarks: readonly Landmark[] = [
    {
      id: 'market',
      name: strings.harbor.landmarks.market.name,
      subtitle: strings.harbor.landmarks.market.subtitle,
      icon: 'storefront',
      desc: strings.harbor.landmarks.market.desc,
      x: 19,
      y: 70,
    },
    {
      id: 'squero-link',
      name: strings.harbor.landmarks.squero.name,
      subtitle: strings.harbor.landmarks.squero.subtitle,
      icon: 'carpenter',
      desc: strings.harbor.landmarks.squero.desc,
      x: 67,
      y: 58,
    },
    {
      id: 'home',
      name: strings.harbor.landmarks.home.name,
      subtitle: strings.harbor.landmarks.home.subtitle,
      icon: 'cottage',
      desc: strings.harbor.landmarks.home.desc,
      x: 83,
      y: 53,
    },
    {
      id: 'tavern',
      name: strings.harbor.landmarks.tavern.name,
      subtitle: strings.harbor.landmarks.tavern.subtitle,
      icon: 'local_bar',
      desc: strings.harbor.landmarks.tavern.desc,
      x: 11,
      y: 54,
    },
  ]

  const activeLandmark = landmarks.find((l) => l.id === selectedLandmarkId) ?? landmarks[0]!
  const condition = game.boat.condition

  const handleFamilyAct = (act: FamilyActivity): void => {
    if (landActionsLeft <= 0) {
      setActionFeedback(strings.harbor.noLandActions)
      return
    }

    if (act === FamilyActivity.Meal) {
      restFamily()
      setActionFeedback(strings.harbor.homeFeedbacks.meal)
      SoundDriver.get().play(SoundFx.Bell)
      return
    }

    if (act === FamilyActivity.Mending) {
      mendGear()
      setActionFeedback(strings.harbor.homeFeedbacks.mending)
      SoundDriver.get().play(SoundFx.Bell)
      return
    }

    visitFamily()
    setActionFeedback(strings.harbor.homeFeedbacks.walk)
    SoundDriver.get().play(SoundFx.Bell)
  }

  return (
    <div className="page-grid">
      <div className="stack">
        <div className="row flex-wrap">
          <div>
            <p className="kicker">
              {strings.harbor.lifeKicker} • {strings.nav.eras[game.era] ?? game.era.toUpperCase()}
            </p>
            <h1 className="heading-1">{strings.harbor.title}</h1>
          </div>
          <div className="flex items-center gap-space-sm">
            <Chip tone={landActionsLeft > 0 ? ChipTone.Teal : ChipTone.Neutral} icon="schedule">
              {landActionsLeft} / 3 {strings.harbor.actionsLeftLabel}
            </Chip>
            <Button icon="arrow_forward" onClick={() => setActiveTab(AppTab.Game)}>
              {strings.nav.seaTable}
            </Button>
          </div>
        </div>

        <div className="canvas-viewport relative">
          <PixiCanvas className="absolute inset-0" priority />
          <figure className="plate m-0 max-w-4xl aspect-plate w-full mx-auto relative z-10">
            <img
              src="/assets/illustrations/portocanale_bellaria_1952.webp"
              alt={strings.harbor.plateAlt}
              className="plate-img"
              {...PLATE_IMG_PROPS}
            />
            {landmarks.map((l, index) => (
              <button
                key={l.id}
                type="button"
                className="hotspot"
                style={{ left: `${l.x}%`, top: `${l.y}%` }}
                aria-pressed={selectedLandmarkId === l.id}
                title={l.name}
                aria-label={l.name}
                onClick={() => setSelectedLandmarkId(l.id)}
              >
                {index + 1}
              </button>
            ))}
            <figcaption className="plate-caption">{strings.harbor.plateCaption}</figcaption>
          </figure>
        </div>

        <PixiGameSync />

        <div className="grid-cards-2">
          {landmarks.map((l, index) => (
            <button
              key={l.id}
              type="button"
              className="card-interactive"
              aria-pressed={selectedLandmarkId === l.id}
              onClick={() => setSelectedLandmarkId(l.id)}
            >
              <span className="row">
                <span className="flex items-center gap-space-xs">
                  <span className="chip-solid">{index + 1}</span>
                  <span className="kicker">{l.subtitle}</span>
                </span>
                <Icon name={l.icon} className="text-primary" />
              </span>
              <span className="block mt-space-sm font-grotesk text-lg font-bold">{l.name}</span>
            </button>
          ))}
        </div>
      </div>

      <aside className="stack">
        <Card tone={CardTone.Raised}>
          <div className="flex items-start gap-space-sm border-b border-outline-variant/60 pb-space-sm">
            <Icon name={activeLandmark.icon} className="text-[28px] text-primary" />
            <div>
              <h2 className="heading-4">{activeLandmark.name}</h2>
              <span className="muted">{activeLandmark.subtitle}</span>
            </div>
          </div>

          <p className="muted my-space-md">{activeLandmark.desc}</p>

          <div role="status">
            {actionFeedback && (
              <div className="mb-space-md rounded-lg bg-tertiary-fixed p-space-sm text-sm text-on-tertiary-fixed">
                <Icon name="check" className="mr-1 align-middle text-[16px]" />
                {actionFeedback}
              </div>
            )}
          </div>

          {activeLandmark.id === 'market' && (
            <div className="stack gap-space-sm">
              <Button
                width={ButtonWidth.Block}
                size={ButtonSize.Large}
                onClick={() => {
                  SoundDriver.get().play(SoundFx.Bell)
                  setShowMarketModal(true)
                }}
              >
                {strings.harbor.landmarks.market.action}
              </Button>
            </div>
          )}

          {activeLandmark.id === 'squero-link' && (
            <Button
              width={ButtonWidth.Block}
              size={ButtonSize.Large}
              onClick={() => setActiveTab(AppTab.Squero)}
            >
              {strings.harbor.landmarks.squero.action}
            </Button>
          )}

          {activeLandmark.id === 'tavern' && (
            <Button
              width={ButtonWidth.Block}
              size={ButtonSize.Large}
              onClick={() => {
                SoundDriver.get().play(SoundFx.Bell)
                setShowOsteria(true)
              }}
            >
              {strings.harbor.landmarks.tavern.action}
            </Button>
          )}

          {activeLandmark.id === 'home' && (
            <div className="stack gap-space-sm">
              <div className="rounded border border-outline-variant/60 p-space-sm">
                <p className="font-grotesk font-bold text-sm">
                  {strings.harbor.homeOptions.mealTitle}
                </p>
                <p className="muted text-xs mb-space-xs">{strings.harbor.homeOptions.mealDesc}</p>
                <Button
                  size={ButtonSize.Small}
                  width={ButtonWidth.Block}
                  disabled={landActionsLeft <= 0}
                  onClick={() => handleFamilyAct(FamilyActivity.Meal)}
                >
                  {strings.harbor.homeOptions.mealAction}
                </Button>
              </div>

              <div className="rounded border border-outline-variant/60 p-space-sm">
                <p className="font-grotesk font-bold text-sm">
                  {strings.harbor.homeOptions.mendingTitle}
                </p>
                <p className="muted text-xs mb-space-xs">
                  {strings.harbor.homeOptions.mendingDesc}
                </p>
                <Button
                  size={ButtonSize.Small}
                  width={ButtonWidth.Block}
                  disabled={landActionsLeft <= 0}
                  onClick={() => handleFamilyAct(FamilyActivity.Mending)}
                >
                  {strings.harbor.homeOptions.mendingAction}
                </Button>
              </div>

              <div className="rounded border border-outline-variant/60 p-space-sm">
                <p className="font-grotesk font-bold text-sm">
                  {strings.harbor.homeOptions.walkTitle}
                </p>
                <p className="muted text-xs mb-space-xs">{strings.harbor.homeOptions.walkDesc}</p>
                <Button
                  size={ButtonSize.Small}
                  width={ButtonWidth.Block}
                  disabled={landActionsLeft <= 0}
                  onClick={() => handleFamilyAct(FamilyActivity.Community)}
                >
                  {strings.harbor.homeOptions.walkAction}
                </Button>
              </div>
            </div>
          )}
        </Card>

        <Card>
          <SectionLabel
            icon="directions_boat"
            aside={<Chip tone={ChipTone.Primary}>{game.era}</Chip>}
          >
            {strings.logbook.boat.conditionTitle}
          </SectionLabel>
          <div className="stack gap-space-sm">
            <MeterRow label={strings.logbook.boat.hull} value={condition.hull} />
            <MeterRow label={strings.logbook.boat.rigging} value={condition.rigging} />
            <MeterRow
              label={strings.logbook.boat.sails}
              value={condition.sails}
              tone={MeterTone.Blue}
            />
            <MeterRow
              label={strings.logbook.boat.gear}
              value={condition.gear}
              tone={MeterTone.Blue}
            />
          </div>
          <Button
            className="mt-space-md"
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            width={ButtonWidth.Block}
            onClick={() => setActiveTab(AppTab.Squero)}
          >
            {strings.nav.squero}
          </Button>
        </Card>

        <Card tone={CardTone.Inset}>
          <p className="section-label mb-space-sm">{strings.harbor.canalConditions}</p>
          <div className="row-divided text-sm">
            <span className="text-on-surface-variant">{strings.harbor.tideLabel}</span>
            <strong className="num">
              {strings.harbor.tidePhases[hydro.tidePhase]} ({hydro.tideHeightMeters >= 0 ? '+' : ''}
              {hydro.tideHeightMeters.toFixed(2)} m)
            </strong>
          </div>
          <div className="row-divided text-sm">
            <span className="text-on-surface-variant">{strings.harbor.barDepthLabel}</span>
            <strong className="num">{hydro.barDepthMeters.toFixed(2)} m</strong>
          </div>
          <div className="row-divided text-sm">
            <span className="text-on-surface-variant">{strings.harbor.keelClearanceLabel}</span>
            <strong className="num">
              {hydro.keelClearanceMeters >= 0 ? '+' : ''}
              {hydro.keelClearanceMeters.toFixed(2)} m
            </strong>
          </div>
          <div className="row-divided text-sm">
            <span className="text-on-surface-variant">{strings.harbor.barAccessLabel}</span>
            <Chip tone={getBarTone(hydro.status)}>{strings.harbor.barStatuses[hydro.status]}</Chip>
          </div>
        </Card>
      </aside>

      {showMarketModal && (
        <DialogShell
          titleId="market-modal-title"
          onClose={() => setShowMarketModal(false)}
          dismiss={DialogDismiss.Allowed}
          className="max-w-xl"
        >
          <div className="stack gap-space-md p-space-md">
            <div className="row border-b border-outline-variant/60 pb-space-sm">
              <div className="flex items-center gap-space-sm">
                <Icon name="storefront" className="text-primary text-[28px]" />
                <h3 id="market-modal-title" className="heading-3">
                  {strings.harbor.marketModalTitle}
                </h3>
              </div>
              <Button
                size={ButtonSize.Small}
                variant={ButtonVariant.Secondary}
                onClick={() => setShowMarketModal(false)}
              >
                {strings.harbor.closeMarketBtn}
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-outline-variant text-on-surface-variant text-xs">
                    <th className="py-space-xs px-space-xs">
                      {strings.harbor.marketSpeciesHeader}
                    </th>
                    <th className="py-space-xs px-space-xs text-right">
                      {strings.harbor.marketBaseHeader}
                    </th>
                    <th className="py-space-xs px-space-xs text-right">
                      {strings.harbor.marketPriceHeader}
                    </th>
                    <th className="py-space-xs px-space-xs text-right">
                      {strings.harbor.marketTrendHeader}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {marketBulletin.quotes.map((q) => (
                    <tr key={q.species} className="border-b border-outline-variant/30">
                      <td className="py-space-xs px-space-xs font-semibold">
                        {getSpeciesName(language, q.species)}
                      </td>
                      <td className="py-space-xs px-space-xs text-right num text-on-surface-variant">
                        {q.basePriceCoins}
                      </td>
                      <td className="py-space-xs px-space-xs text-right num font-bold">
                        {q.todayPriceCoins}
                      </td>
                      <td
                        className={`py-space-xs px-space-xs text-right text-xs ${getTrendColor(q.trend)}`}
                      >
                        {strings.harbor.trends[q.trend]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Button
              width={ButtonWidth.Block}
              variant={ButtonVariant.Secondary}
              onClick={() => setShowMarketModal(false)}
            >
              {strings.harbor.closeModal}
            </Button>
          </div>
        </DialogShell>
      )}

      {showOsteria && <OsteriaModal onClose={() => setShowOsteria(false)} />}
    </div>
  )
}
