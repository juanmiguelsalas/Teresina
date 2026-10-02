/**
 * Night screen (§4.1, §12.1).
 *
 * Evening conclusion: candlelit journal spread with cursive narrative log,
 * family morale audit, treasury summary, and wax-sealed day conclusion.
 */

import { Moon, Sparkles } from 'lucide-react'
import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

export function NightScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const finishDay = useGameStore((s) => s.finishDay)
  const { strings } = useTranslation()

  const handleNextDay = (): void => {
    finishDay()
  }

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

  return (
    <div className="container-centered padding-md">
      <ParchmentCard variant={ParchmentVariant.Standard} className="text-center padding-lg">
        <div className="canvas-viewport margin-bottom-md">
          <PixiStage
            boat={game.boat}
            sails={game.sail}
            scars={game.scars}
            era={game.era}
            sceneType="harbor"
            windStrength={0}
          />
        </div>

        <div className="flex flex-center gap-xs margin-bottom-xs">
          <Moon size={32} color="var(--brass-base)" aria-hidden="true" />
          <h2 className="margin-none font-serif">{strings.night.title}</h2>
        </div>
        <p className="hint font-serif text-sm">{strings.night.subtitle}</p>

        {/* Candlelit Journal Entry */}
        <ParchmentCard variant={ParchmentVariant.Aged} className="margin-md-y text-left">
          <div className="flex flex-between flex-center margin-bottom-xs border-bottom-line padding-bottom-xs">
            <span className="font-serif text-sm font-bold">{strings.night.currentDate}</span>
            <WaxSealBadge
              label={`${game.date.day}`}
              sublabel={seasonName}
              color={WaxSealColor.Gold}
              size={WaxSealSize.Small}
            />
          </div>

          <div className="font-cursive text-md margin-top-xs">
            <div className="flex flex-between margin-bottom-xs">
              <span>{strings.night.treasuryNightfall}</span>
              <strong className="font-tabular">
                🪙 {game.cash} {strings.common.coins}
              </strong>
            </div>
            <div className="flex flex-between margin-bottom-xs">
              <span>{strings.night.householdMorale}</span>
              <strong className="font-tabular">❤️ {game.family.morale} / 100</strong>
            </div>
            <div className="flex flex-between">
              <span>{strings.common.day}</span>
              <span>
                {seasonName} {strings.common.day} {game.date.day}, {game.date.year}
              </span>
            </div>
          </div>
        </ParchmentCard>

        <BrassButton
          variant={BrassButtonVariant.Primary}
          size={BrassButtonSize.Large}
          icon={<Sparkles size={18} aria-hidden="true" />}
          onClick={handleNextDay}
        >
          {strings.night.sleepBtn}
        </BrassButton>
      </ParchmentCard>
    </div>
  )
}
