/**
 * Village land day screen (§4.3, §12.1).
 *
 * Ashore: rest the family at home, mend nets on the quay, inspect the squero.
 */

import { useState } from 'react'
import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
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

export function LandScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const finishDay = useGameStore((s) => s.finishDay)
  const restFamily = useGameStore((s) => s.restFamily)
  const mendGear = useGameStore((s) => s.mendGear)
  const [log, setLog] = useState<string[]>([])
  const { strings } = useTranslation()

  const handleRest = (): void => {
    restFamily()
    setLog((prev) => [...prev, strings.land.restLog])
  }

  const handleMend = (): void => {
    mendGear()
    setLog((prev) => [...prev, strings.land.mendLog])
  }

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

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
              <h1 className="text-2xl font-bold">{strings.land.title}</h1>
              <p className="muted">{strings.land.subtitle}</p>
            </div>
            <Chip tone={ChipTone.Neutral} icon="calendar_today">
              {strings.land.dayLabel} {seasonName} {game.date.day}
            </Chip>
          </div>

          <div className="grid-cards-3">
            <div className="card stack gap-space-sm">
              <h3 className="flex items-center gap-space-xs font-grotesk font-bold">
                <Icon name="home" className="text-primary" />
                {strings.land.homeTitle}
              </h3>
              <p className="muted flex-1">{strings.land.homeDesc}</p>
              <Button size={ButtonSize.Small} width={ButtonWidth.Block} onClick={handleRest}>
                {strings.land.homeBtn}
              </Button>
            </div>

            <div className="card stack gap-space-sm">
              <h3 className="flex items-center gap-space-xs font-grotesk font-bold">
                <Icon name="anchor" className="text-primary" />
                {strings.land.quayTitle}
              </h3>
              <p className="muted flex-1">{strings.land.quayDesc}</p>
              <Button size={ButtonSize.Small} width={ButtonWidth.Block} onClick={handleMend}>
                {strings.land.quayBtn}
              </Button>
            </div>

            <div className="card stack gap-space-sm">
              <h3 className="flex items-center gap-space-xs font-grotesk font-bold">
                <Icon name="construction" className="text-primary" />
                {strings.land.squeroTitle}
              </h3>
              <p className="muted flex-1">{strings.land.squeroDesc}</p>
              <p className="num text-xs">
                {strings.land.hullLabel} {game.boat.condition.hull}% · {strings.land.gearLabel}{' '}
                {game.boat.condition.gear}%
              </p>
            </div>
          </div>
        </Card>
      </div>

      <aside className="stack">
        <Card tone={CardTone.Raised}>
          <SectionLabel icon="checklist">{strings.land.actionsLogTitle}</SectionLabel>

          {log.length === 0 ? (
            <p className="muted mb-space-md">{strings.land.noActivities}</p>
          ) : (
            <div className="card-inset mb-space-md">
              {log.map((item, idx) => (
                <p key={idx} className="log-row py-1 text-sm">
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
