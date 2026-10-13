/**
 * Village land day screen (§4.3, §12.1).
 *
 * Ashore: rest the family at home, mend nets on the quay, inspect the squero.
 */

import { useCallback } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { charterOpen, charterSlate } from '../../core/harbor/passengers.js'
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
  SectionLabel,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

const HARBOR_IMAGE_SRC = '/assets/illustrations/portocanale_bellaria_1952.webp'

export function LandScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const finishDay = useGameStore((s) => s.finishDay)
  const restFamily = useGameStore((s) => s.restFamily)
  const mendGear = useGameStore((s) => s.mendGear)
  const landActionsLeft = useGameStore((s) => s.landActionsLeft)
  const charterTaken = useGameStore((s) => s.charterTaken)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const pushLandLog = useGameStore((s) => s.pushLandLog)
  const { strings } = useTranslation()

  // §5.17's quay: the desk is only in the day's list once the summer visitors
  // have found the village, and it shows what is still waiting there.
  const charter = charterOpen(game)
  const waiting = charter
    ? charterSlate(game.date).filter((id) => !charterTaken.some((ride) => ride.id === id)).length
    : 0

  const handleRest = useCallback((): void => {
    if (landActionsLeft <= 0) {
      return
    }
    restFamily()
    pushLandLog(strings.land.restLog)
  }, [landActionsLeft, restFamily, pushLandLog, strings.land.restLog])

  const handleMend = useCallback((): void => {
    if (landActionsLeft <= 0) {
      return
    }
    mendGear()
    pushLandLog(strings.land.mendLog)
  }, [landActionsLeft, mendGear, pushLandLog, strings.land.mendLog])

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

  return (
    <div className="page-grid">
      <div className="stack">
        <div className="canvas-viewport">
          <img
            src={HARBOR_IMAGE_SRC}
            alt={strings.art.alts.harbor}
            className="plate-img"
            {...PLATE_IMG_PROPS}
          />
        </div>

        <Card tone={CardTone.Raised}>
          <div className="row mb-space-md border-b border-outline-variant/60 pb-space-sm">
            <div>
              <h1 className="heading-2">{strings.land.title}</h1>
              <p className="muted">{strings.land.subtitle}</p>
            </div>
            <div className="flex gap-space-xs">
              <Chip tone={landActionsLeft > 0 ? ChipTone.Teal : ChipTone.Neutral} icon="schedule">
                {landActionsLeft} / 3 {strings.land.actionsLogTitle}
              </Chip>
              <Chip tone={ChipTone.Neutral} icon="calendar_today">
                {strings.land.dayLabel} {seasonName} {game.date.day}
              </Chip>
            </div>
          </div>

          <div className={charter ? 'grid-cards-2' : 'grid-cards-3'}>
            <div className="card stack gap-space-sm">
              <h3 className="flex items-center gap-space-xs font-grotesk font-bold">
                <Icon name="home" className="text-primary" />
                {strings.land.homeTitle}
              </h3>
              <p className="muted flex-1">{strings.land.homeDesc}</p>
              <Button
                size={ButtonSize.Small}
                width={ButtonWidth.Block}
                disabled={landActionsLeft <= 0}
                onClick={handleRest}
              >
                {strings.land.homeBtn}
              </Button>
            </div>

            <div className="card stack gap-space-sm">
              <h3 className="flex items-center gap-space-xs font-grotesk font-bold">
                <Icon name="anchor" className="text-primary" />
                {strings.land.quayTitle}
              </h3>
              <p className="muted flex-1">{strings.land.quayDesc}</p>
              <Button
                size={ButtonSize.Small}
                width={ButtonWidth.Block}
                disabled={landActionsLeft <= 0}
                onClick={handleMend}
              >
                {strings.land.quayBtn}
              </Button>
            </div>

            <div className="card stack gap-space-sm">
              <h3 className="flex items-center gap-space-xs font-grotesk font-bold">
                <Icon name="construction" className="text-primary" />
                {strings.land.squeroTitle}
              </h3>
              <p className="muted flex-1">{strings.land.squeroDesc}</p>
              <p className="num text-xs mb-space-xs">
                {strings.land.hullLabel} {game.boat.condition.hull}% · {strings.land.gearLabel}{' '}
                {game.boat.condition.gear}%
              </p>
              <Button
                size={ButtonSize.Small}
                width={ButtonWidth.Block}
                variant={ButtonVariant.Secondary}
                onClick={() => setActiveTab(AppTab.Squero)}
              >
                {strings.nav.squero}
              </Button>
            </div>

            {charter && (
              <div className="card stack gap-space-sm">
                <h3 className="flex items-center gap-space-xs font-grotesk font-bold">
                  <Icon name="groups" className="text-primary" />
                  {strings.charter.title}
                </h3>
                <p className="muted flex-1">{strings.charter.landDesc}</p>
                <p className="num text-xs mb-space-xs">
                  {strings.charter.ridesToday}: {waiting}
                </p>
                <Button
                  size={ButtonSize.Small}
                  width={ButtonWidth.Block}
                  variant={ButtonVariant.Secondary}
                  disabled={landActionsLeft <= 0 || waiting === 0}
                  onClick={() => setActiveTab(AppTab.Charter)}
                >
                  {strings.charter.landBtn}
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>

      <aside className="stack">
        <Card tone={CardTone.Raised}>
          <SectionLabel icon="checklist">{strings.land.actionsLogTitle}</SectionLabel>

          {game.landLog.length === 0 ? (
            <p className="muted mb-space-md">{strings.land.noActivities}</p>
          ) : (
            <div className="card-inset mb-space-md">
              {game.landLog.map((item, idx) => (
                <p key={idx} className="log-row py-space-xs text-sm">
                  • {item}
                </p>
              ))}
            </div>
          )}

          <Button
            size={ButtonSize.Large}
            width={ButtonWidth.Block}
            icon="bedtime"
            onClick={finishDay}
          >
            {strings.land.endDayBtn}
          </Button>
        </Card>
      </aside>
    </div>
  )
}
