/**
 * Harbor & Land — Borgo e Canale (Stitch: "Harbor & Land").
 *
 * Completely redesigned port interface: landmark map with interactive
 * hotspots, daily actions panel, canal hydrography, boat condition, and
 * market access. All actions flow through the game store; the screen only
 * composes and routes.
 */

import { useState, useMemo } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { getSpeciesName, useTranslation } from '../../i18n/index.js'
import { getCanalHydro } from '../../core/harbor/canalBar.js'
import { getMarketQuotes } from '../../core/harbor/marketQuotes.js'
import {
  AnimatedChip,
  Button,
  ButtonSize,
  ButtonVariant,
  ButtonWidth,
  Card,
  CardGlow,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  MeterRow,
  MeterTone,
  SectionLabel,
} from '../components/kit.js'
import { OsteriaModal } from '../components/OsteriaModal.js'
import { DialogShell } from '../components/DialogShell.js'
import { DialogDismiss } from '../useDialog.js'
import { SoundDriver, SoundFx } from '../audio/SoundDriver.js'
import { GameStageSvg } from '../components/GameStageSvg.js'
import { BarPassageStatus } from '../../core/harbor/canalBar.js'
import { PriceTrend } from '../../core/harbor/marketQuotes.js'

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
  if (status === BarPassageStatus.Navigable) return ChipTone.Teal
  if (status === BarPassageStatus.Caution) return ChipTone.Info
  return ChipTone.Error
}

function getTrendColor(trend: PriceTrend): string {
  if (trend === PriceTrend.Rising) return 'text-emerald-700 font-bold'
  if (trend === PriceTrend.Falling) return 'text-red-700 font-bold'
  return 'text-on-surface-variant'
}

enum FamilyActivity {
  Meal = 'meal',
  Mending = 'mending',
  Community = 'community',
}

export function HarborScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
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

  const hydro = useMemo(() => getCanalHydro(game.date.day), [game.date.day])
  const marketBulletin = useMemo(
    () => getMarketQuotes(game.date.season, game.date.day),
    [game.date.season, game.date.day],
  )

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

  const handleGoToSea = (): void => {
    SoundDriver.get().play(SoundFx.Bell)
    setActiveTab(AppTab.Game)
  }

  return (
    <div className="page-grid">
      <main className="stack gap-space-lg">
        <header className="row flex-wrap items-start justify-between">
          <div className="flex flex-col gap-space-xs">
            <p className="kicker">
              {strings.harbor.lifeKicker} • {strings.nav.eras[game.era] ?? game.era.toUpperCase()}
            </p>
            <h1 className="heading-1">{strings.harbor.title}</h1>
          </div>
          <div className="flex items-center gap-space-xs">
            <AnimatedChip
              tone={landActionsLeft > 0 ? ChipTone.Teal : ChipTone.Neutral}
              icon="schedule"
              className="whitespace-nowrap"
            >
              {landActionsLeft} / 3 {strings.harbor.actionsLeftLabel}
            </AnimatedChip>
            <Button
              icon="arrow_forward"
              size={ButtonSize.Large}
              width={ButtonWidth.Auto}
              onClick={handleGoToSea}
            >
              {strings.nav.seaTable}
            </Button>
          </div>
        </header>

        <section className="grid grid-cols-[1fr_320px] gap-space-lg">
          <div className="stack gap-space-lg">
            <figure className="plate relative overflow-hidden rounded-xl border border-outline-variant/60 bg-surface-container-lowest aspect-plate mx-auto shadow-plate">
              <GameStageSvg scene="harbor" caption={strings.harbor.plateAlt} />
              {landmarks.map((l, index) => (
                <button
                  key={l.id}
                  type="button"
                  className={`hotspot ${selectedLandmarkId === l.id ? 'selected' : ''}`}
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

            <div className="grid grid-cols-2 gap-space-md">
              {landmarks.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`landmark-card card-interactive lift ${
                    selectedLandmarkId === l.id ? 'selected' : ''
                  }`}
                  aria-pressed={selectedLandmarkId === l.id}
                  onClick={() => setSelectedLandmarkId(l.id)}
                >
                  <span className="row items-center gap-space-sm inline-flex">
                    <AnimatedChip tone={ChipTone.Solid} className="shrink-0">
                      {l.icon}
                    </AnimatedChip>
                    <span className="kicker">{l.subtitle}</span>
                  </span>
                  <span className="block mt-space-sm font-grotesk text-lg font-bold">{l.name}</span>
                </button>
              ))}
            </div>
          </div>

          <aside className="stack gap-space-lg">
            <Card tone={CardTone.Raised}>
              <div className="row items-start gap-space-sm border-b border-outline-variant/60 pb-space-sm">
                <Icon name={activeLandmark.icon} className="text-[32px] text-primary" />
                <div className="flex-1">
                  <h2 className="heading-4">{activeLandmark.name}</h2>
                  <span className="muted block text-sm">{activeLandmark.subtitle}</span>
                </div>
              </div>

              <p className="muted my-space-md leading-relaxed">{activeLandmark.desc}</p>

              {actionFeedback && (
                <div className="mb-space-md rounded-lg bg-tertiary-fixed p-space-sm text-sm text-on-tertiary-fixed border border-tertiary/30">
                  <Icon name="check" className="mr-1 align-middle text-[16px]" />
                  {actionFeedback}
                </div>
              )}

              {activeLandmark.id === 'market' && (
                <div className="stack gap-space-sm">
                  <Button
                    width={ButtonWidth.Block}
                    size={ButtonSize.Large}
                    icon="storefront"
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
                  icon="architecture"
                  onClick={() => setActiveTab(AppTab.Squero)}
                >
                  {strings.harbor.landmarks.squero.action}
                </Button>
              )}

              {activeLandmark.id === 'tavern' && (
                <Button
                  width={ButtonWidth.Block}
                  size={ButtonSize.Large}
                  icon="local_bar"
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
                    <p className="muted text-xs mb-space-xs">
                      {strings.harbor.homeOptions.mealDesc}
                    </p>
                    <Button
                      size={ButtonSize.Small}
                      width={ButtonWidth.Block}
                      disabled={landActionsLeft <= 0}
                      icon="restaurant"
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
                      icon="build"
                      onClick={() => handleFamilyAct(FamilyActivity.Mending)}
                    >
                      {strings.harbor.homeOptions.mendingAction}
                    </Button>
                  </div>

                  <div className="rounded border border-outline-variant/60 p-space-sm">
                    <p className="font-grotesk font-bold text-sm">
                      {strings.harbor.homeOptions.walkTitle}
                    </p>
                    <p className="muted text-xs mb-space-xs">
                      {strings.harbor.homeOptions.walkDesc}
                    </p>
                    <Button
                      size={ButtonSize.Small}
                      width={ButtonWidth.Block}
                      disabled={landActionsLeft <= 0}
                      icon="people"
                      onClick={() => handleFamilyAct(FamilyActivity.Community)}
                    >
                      {strings.harbor.homeOptions.walkAction}
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            <CardGlow>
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
                icon="architecture"
                onClick={() => setActiveTab(AppTab.Squero)}
              >
                {strings.nav.squero}
              </Button>
            </CardGlow>

            <Card tone={CardTone.Inset}>
              <p className="section-label mb-space-sm">{strings.harbor.canalConditions}</p>
              <div className="stack gap-space-sm">
                <div className="row-divided text-sm">
                  <span className="text-on-surface-variant">{strings.harbor.tideLabel}</span>
                  <strong className="num">
                    {strings.harbor.tidePhases[hydro.tidePhase]} (
                    {hydro.tideHeightMeters >= 0 ? '+' : ''}
                    {hydro.tideHeightMeters.toFixed(2)} m)
                  </strong>
                </div>
                <div className="row-divided text-sm">
                  <span className="text-on-surface-variant">{strings.harbor.barDepthLabel}</span>
                  <strong className="num">{hydro.barDepthMeters.toFixed(2)} m</strong>
                </div>
                <div className="row-divided text-sm">
                  <span className="text-on-surface-variant">
                    {strings.harbor.keelClearanceLabel}
                  </span>
                  <strong className="num">
                    {hydro.keelClearanceMeters >= 0 ? '+' : ''}
                    {hydro.keelClearanceMeters.toFixed(2)} m
                  </strong>
                </div>
                <div className="row-divided text-sm">
                  <span className="text-on-surface-variant">{strings.harbor.barAccessLabel}</span>
                  <Chip tone={getBarTone(hydro.status)}>
                    {strings.harbor.barStatuses[hydro.status]}
                  </Chip>
                </div>
              </div>
            </Card>
          </aside>
        </section>
      </main>

      {showMarketModal && (
        <DialogShell
          titleId="market-modal-title"
          onClose={() => setShowMarketModal(false)}
          dismiss={DialogDismiss.Allowed}
          className="max-w-2xl"
        >
          <div className="stack gap-space-md p-space-md">
            <div className="row border-b border-outline-variant/60 pb-space-sm">
              <div className="flex items-center gap-space-sm">
                <Icon name="storefront" className="text-primary text-[32px]" />
                <h3 id="market-modal-title" className="heading-3">
                  {strings.harbor.marketModalTitle}
                </h3>
              </div>
              <Button
                size={ButtonSize.Small}
                variant={ButtonVariant.Secondary}
                icon="close"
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
                        {getSpeciesName(useGameStore.getState().language, q.species)}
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
              icon="close"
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
