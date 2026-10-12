/**
 * Night screen (§4.1, §12.1).
 *
 * End-of-day summary: treasury, household morale and the way to the next dawn.
 */

import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import {
  Button,
  ButtonSize,
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  MeterRow,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

const NIGHT_HARBOR_IMAGES = [
  '/assets/illustrations/portocanale_bellaria_notte_1952.webp',
  '/assets/illustrations/portocanale_bellaria_notte_ormeggio_1952.webp',
  '/assets/illustrations/portocanale_bellaria_notte_luna_1952.webp',
] as const

export function NightScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const finishDay = useGameStore((s) => s.finishDay)
  const { strings } = useTranslation()

  // Alternates night plates across calendar days to prevent visual repetition.
  const plateIndex = Math.abs(game.date.day - 1) % NIGHT_HARBOR_IMAGES.length
  const nightImageSrc = NIGHT_HARBOR_IMAGES[plateIndex] ?? NIGHT_HARBOR_IMAGES[0]

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

  return (
    <div className="mx-auto max-w-3xl stack">
      <div className="canvas-viewport">
        <img
          src={nightImageSrc}
          alt={strings.art.alts.night}
          className="plate-img"
          {...PLATE_IMG_PROPS}
        />
      </div>

      <Card tone={CardTone.Raised}>
        <div className="row mb-space-md border-b border-outline-variant/60 pb-space-sm">
          <div className="flex items-center gap-space-md">
            <Icon name="bedtime" className="text-[32px] text-primary" />
            <div>
              <h1 className="heading-2">{strings.night.title}</h1>
              <p className="muted">{strings.night.subtitle}</p>
            </div>
          </div>
          <Chip tone={ChipTone.Neutral}>
            {strings.night.currentDate} · {seasonName} {game.date.day}
          </Chip>
        </div>

        <div className="stat-grid">
          <div className="stat">
            <span className="stat-label">{strings.night.treasuryNightfall}</span>
            <span className="stat-value text-lg">
              {game.cash} {strings.common.coins}
            </span>
          </div>
          <div className="stat">
            <span className="stat-label">{strings.common.day}</span>
            <span className="stat-value text-lg">
              {seasonName} {game.date.day}, {game.date.year}
            </span>
          </div>
        </div>

        <div className="mt-space-md">
          <MeterRow label={strings.night.householdMorale} value={game.family.morale} />
        </div>

        <Button
          className="mt-space-lg"
          size={ButtonSize.Large}
          icon="wb_twilight"
          onClick={finishDay}
        >
          {strings.night.sleepBtn}
        </Button>
      </Card>
    </div>
  )
}
