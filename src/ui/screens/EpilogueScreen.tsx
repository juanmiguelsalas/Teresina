/**
 * Epilogue Screen at campaign conclusion (§7, §12.1).
 */

import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  Card,
  CardTone,
  Chip,
  ChipTone,
  SectionLabel,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

export function EpilogueScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

  const debtTotal = game.notes.reduce((acc, n) => acc + n.amount, 0)
  const notesCleared = game.notes.length === 0

  const handleReturnTitle = (): void => {
    setActiveTab(AppTab.Title)
  }

  return (
    <div className="page-grid">
      <div className="stack gap-space-md">
        <div className="row flex-wrap">
          <div>
            <p className="kicker">{strings.epilogue.kicker}</p>
            <h1 className="heading-1">{strings.epilogue.title}</h1>
            <p className="muted mt-space-xs">{strings.epilogue.subtitle}</p>
          </div>
          <Chip tone={ChipTone.Teal} icon="emoji_events">
            {strings.epilogue.completedBadge}
          </Chip>
        </div>

        <div className="canvas-viewport">
          <img
            src="/assets/illustrations/portocanale_bellaria_1952.webp"
            alt={strings.epilogue.altImage}
            className="plate-img"
            {...PLATE_IMG_PROPS}
          />
        </div>

        <div className="grid-cards-3">
          <Card tone={CardTone.Inset}>
            <SectionLabel icon="payments">{strings.epilogue.legacyEconomic}</SectionLabel>
            <p className="num text-xl font-bold">
              {game.cash} {strings.common.coins}
            </p>
            <p className="muted text-xs">
              {notesCleared
                ? strings.epilogue.debtsHonored
                : `${strings.epilogue.debtsRemaining}: ${debtTotal} ${strings.common.coins}`}
            </p>
          </Card>

          <Card tone={CardTone.Inset}>
            <SectionLabel icon="sailing">{strings.epilogue.vesselTitle}</SectionLabel>
            <p className="num text-xl font-bold">{game.boat.condition.hull ?? 100}%</p>
            <p className="muted text-xs">{strings.epilogue.vesselDesc}</p>
          </Card>

          <Card tone={CardTone.Inset}>
            <SectionLabel icon="favorite">{strings.epilogue.communityTitle}</SectionLabel>
            <p className="num text-xl font-bold">
              {game.family.morale}% {strings.nav.morale}
            </p>
            <p className="muted text-xs">
              {strings.epilogue.fleetHonor}: {game.reputation.fleet ?? 50} pt.
            </p>
          </Card>
        </div>

        <Button
          size={ButtonSize.Large}
          variant={ButtonVariant.Primary}
          icon="home"
          onClick={handleReturnTitle}
        >
          {strings.epilogue.returnTitleBtn}
        </Button>
      </div>
    </div>
  )
}
