/**
 * Village land day screen (§4.3, §12.1).
 *
 * Navigator's shore journal: ashore locations for mending nets on the quay,
 * resting the family at home, or inspecting hull timbers at the squero shipyard.
 */

import { useState } from 'react'
import { Anchor, Hammer, Home, Sparkles } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

export function LandScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const finishDay = useGameStore((s) => s.finishDay)
  const [log, setLog] = useState<string[]>([])
  const { strings } = useTranslation()

  const handleRest = (): void => {
    useGameStore.setState({
      game: {
        ...game,
        family: {
          ...game.family,
          morale: Math.min(100, game.family.morale + 5),
        },
      },
    })
    setLog((prev) => [...prev, strings.land.restLog])
  }

  const handleMend = (): void => {
    useGameStore.setState({
      game: {
        ...game,
        boat: {
          ...game.boat,
          condition: {
            ...game.boat.condition,
            gear: Math.min(100, game.boat.condition.gear + 15),
          },
        },
      },
    })
    setLog((prev) => [...prev, strings.land.mendLog])
  }

  const handleComplete = (): void => {
    finishDay()
  }

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

  return (
    <div className="cockpit-grid">
      <div className="cockpit-main">
        {/* Harbor Landscape Backdrop */}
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

        {/* Shore Activities Notice Board */}
        <ParchmentCard variant={ParchmentVariant.Standard}>
          <div className="flex flex-between flex-center margin-bottom-md border-bottom-line padding-bottom-xs">
            <div>
              <h2 className="margin-none font-serif">{strings.land.title}</h2>
              <p className="hint margin-none font-serif text-xs">
                {strings.land.subtitle}
              </p>
            </div>
            <span className="chip-chronometer font-serif text-xs">
              {strings.land.dayLabel}{' '}
              <strong>
                {seasonName} {game.date.day}
              </strong>
            </span>
          </div>

          <div className="card-grid-3col">
            {/* Home Hearth Card */}
            <ParchmentCard variant={ParchmentVariant.Aged} className="card-lift-hover">
              <h4 className="margin-none font-serif flex flex-center gap-xs">
                <Home size={16} aria-hidden="true" />
                {strings.land.homeTitle}
              </h4>
              <p className="hint text-xs margin-top-xs font-cursive text-md">
                {strings.land.homeDesc}
              </p>
              <BrassButton
                variant={BrassButtonVariant.Primary}
                size={BrassButtonSize.Small}
                onClick={handleRest}
                fullWidth
                className="margin-top-sm"
              >
                {strings.land.homeBtn}
              </BrassButton>
            </ParchmentCard>

            {/* Quay Net Mending Card */}
            <ParchmentCard variant={ParchmentVariant.Aged} className="card-lift-hover">
              <h4 className="margin-none font-serif flex flex-center gap-xs">
                <Anchor size={16} aria-hidden="true" />
                {strings.land.quayTitle}
              </h4>
              <p className="hint text-xs margin-top-xs font-cursive text-md">
                {strings.land.quayDesc}
              </p>
              <BrassButton
                variant={BrassButtonVariant.Primary}
                size={BrassButtonSize.Small}
                onClick={handleMend}
                fullWidth
                className="margin-top-sm"
              >
                {strings.land.quayBtn}
              </BrassButton>
            </ParchmentCard>

            {/* Squero Shipyard Card */}
            <ParchmentCard variant={ParchmentVariant.Aged} className="card-lift-hover">
              <h4 className="margin-none font-serif flex flex-center gap-xs">
                <Hammer size={16} aria-hidden="true" />
                {strings.land.squeroTitle}
              </h4>
              <p className="hint text-xs margin-top-xs font-cursive text-md">
                {strings.land.squeroDesc}
              </p>
              <div className="margin-top-sm text-xs font-tabular">
                {strings.land.hullLabel} {game.boat.condition.hull}% · {strings.land.gearLabel}{' '}
                {game.boat.condition.gear}%
              </div>
            </ParchmentCard>
          </div>
        </ParchmentCard>
      </div>

      <div className="cockpit-sidebar">
        {/* Day's Activities Log & Conclusion */}
        <ParchmentCard variant={ParchmentVariant.Standard}>
          <div className="flex flex-between flex-center margin-bottom-sm">
            <h3 className="font-serif margin-none">{strings.land.actionsLogTitle}</h3>
            <WaxSealBadge
              label="LAND"
              color={WaxSealColor.Bronze}
              size={WaxSealSize.Small}
            />
          </div>

          {log.length === 0 ? (
            <p className="hint text-xs font-serif margin-bottom-md">
              {strings.land.noActivities}
            </p>
          ) : (
            <ParchmentCard variant={ParchmentVariant.Dispatch} className="margin-bottom-md">
              {log.map((item, idx) => (
                <div key={idx} className="text-xs font-cursive text-md margin-xs-y">
                  • {item}
                </div>
              ))}
            </ParchmentCard>
          )}

          <BrassButton
            variant={BrassButtonVariant.Primary}
            size={BrassButtonSize.Large}
            icon={<Sparkles size={18} aria-hidden="true" />}
            onClick={handleComplete}
            fullWidth
          >
            {strings.land.endDayBtn}
          </BrassButton>
        </ParchmentCard>
      </div>
    </div>
  )
}
