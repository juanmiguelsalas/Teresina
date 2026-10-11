/**
 * Handover Screen between eras (§5.13.4, §6).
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

export function HandoverScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

  const eraKey = game.era as keyof typeof strings.nav.eras
  const eraTitle = strings.nav.eras[eraKey] ?? game.era.toUpperCase()
  const debtTotal = game.notes.reduce((acc, n) => acc + n.amount, 0)

  const handleStartEra = (): void => {
    setActiveTab(AppTab.Game)
  }

  return (
    <div className="page-grid">
      <div className="stack gap-space-md">
        <div className="row flex-wrap">
          <div>
            <p className="kicker">{strings.handover.kicker}</p>
            <h1 className="heading-1">{eraTitle}</h1>
            <p className="muted mt-space-xs">{strings.handover.subtitle}</p>
          </div>
          <Chip tone={ChipTone.Teal} icon="flag">
            {strings.handover.yearBadge.replace('%{year}', String(game.date.year))}
          </Chip>
        </div>

        <div className="canvas-viewport">
          <img
            src="/assets/illustrations/bragozzo_teresina_chioggia_1952.webp"
            alt={strings.handover.altImage}
            className="plate-img"
            {...PLATE_IMG_PROPS}
          />
        </div>

        <div className="grid-cards-3">
          <Card tone={CardTone.Inset}>
            <SectionLabel icon="payments">{strings.handover.cashDebts}</SectionLabel>
            <p className="num text-xl font-bold">
              {game.cash} {strings.common.coins}
            </p>
            <p className="muted text-xs">
              {strings.handover.inheritedDebt}: {debtTotal} {strings.common.coins} (
              {game.notes.length} {strings.handover.notesCount})
            </p>
          </Card>

          <Card tone={CardTone.Inset}>
            <SectionLabel icon="sailing">{strings.handover.vesselState}</SectionLabel>
            <p className="num text-xl font-bold">{game.boat.condition.hull ?? 100}%</p>
            <p className="muted text-xs">{strings.handover.vesselDesc}</p>
          </Card>

          <Card tone={CardTone.Inset}>
            <SectionLabel icon="favorite">{strings.handover.familyFleet}</SectionLabel>
            <p className="num text-xl font-bold">
              {game.family.morale}% {strings.nav.morale}
            </p>
            <p className="muted text-xs">
              {strings.handover.fleetRep}: {game.reputation.fleet ?? 50}
            </p>
          </Card>
        </div>

        <Button
          size={ButtonSize.Large}
          variant={ButtonVariant.Primary}
          icon="navigation"
          onClick={handleStartEra}
        >
          {strings.handover.sailNewEra}
        </Button>
      </div>
    </div>
  )
}
