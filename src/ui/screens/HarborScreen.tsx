/**
 * Harbor & Land — Borgo e Canale (Stitch: "Harbor & Land").
 *
 * Engraved map with numbered hotspots, landmark detail with its action,
 * and the state of the boat.
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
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
import { SoundDriver, SoundFx } from '../audio/SoundDriver.js'

interface Landmark {
  id: string
  name: string
  subtitle: string
  icon: string
  desc: string
  actionLabel: string
  /** Hotspot position on the engraving, in percent. */
  x: number
  y: number
  action: () => void
}

export function HarborScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const visitFamily = useGameStore((s) => s.visitFamily)
  const landActionsLeft = useGameStore((s) => s.landActionsLeft)
  const { strings } = useTranslation()

  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string>('market')
  const [actionFeedback, setActionFeedback] = useState<string | null>(null)
  const [showOsteria, setShowOsteria] = useState<boolean>(false)

  const landmarks: Landmark[] = [
    {
      id: 'market',
      name: strings.harbor.landmarks.market.name,
      subtitle: strings.harbor.landmarks.market.subtitle,
      icon: 'storefront',
      desc: strings.harbor.landmarks.market.desc,
      actionLabel: strings.harbor.landmarks.market.action,
      x: 19,
      y: 70,
      action: () => {
        setActionFeedback(strings.harbor.priceFeedback)
      },
    },
    {
      id: 'squero-link',
      name: strings.harbor.landmarks.squero.name,
      subtitle: strings.harbor.landmarks.squero.subtitle,
      icon: 'carpenter',
      desc: strings.harbor.landmarks.squero.desc,
      actionLabel: strings.harbor.landmarks.squero.action,
      x: 67,
      y: 58,
      action: () => {
        setActiveTab(AppTab.Squero)
      },
    },
    {
      id: 'home',
      name: strings.harbor.landmarks.home.name,
      subtitle: strings.harbor.landmarks.home.subtitle,
      icon: 'cottage',
      desc: strings.harbor.landmarks.home.desc,
      actionLabel: strings.harbor.landmarks.home.action,
      x: 83,
      y: 53,
      action: () => {
        if (landActionsLeft <= 0) {
          setActionFeedback(strings.harbor.noLandActions)
          return
        }
        visitFamily()
        setActionFeedback(strings.harbor.familyFeedback)
      },
    },
    {
      id: 'tavern',
      name: strings.harbor.landmarks.tavern.name,
      subtitle: strings.harbor.landmarks.tavern.subtitle,
      icon: 'local_bar',
      desc: strings.harbor.landmarks.tavern.desc,
      actionLabel: strings.harbor.landmarks.tavern.action,
      x: 11,
      y: 54,
      action: () => {
        SoundDriver.get().play(SoundFx.Bell)
        setShowOsteria(true)
      },
    },
  ]

  const activeLandmark = landmarks.find((l) => l.id === selectedLandmarkId) ?? landmarks[0]!
  const condition = game.boat.condition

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
          <Button icon="arrow_forward" onClick={() => setActiveTab(AppTab.Game)}>
            {strings.nav.seaTable}
          </Button>
        </div>

        <figure className="plate m-0 max-w-4xl aspect-plate w-full mx-auto">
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

          {/* Live region stays mounted so each new message is announced. */}
          <div role="status">
            {actionFeedback && (
              <div className="mb-space-md rounded-lg bg-tertiary-fixed p-space-sm text-sm text-on-tertiary-fixed">
                <Icon name="check" className="mr-1 align-middle text-[16px]" />
                {actionFeedback}
              </div>
            )}
          </div>

          <Button width={ButtonWidth.Block} size={ButtonSize.Large} onClick={activeLandmark.action}>
            {activeLandmark.actionLabel}
          </Button>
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
            <strong className="num">{strings.harbor.tideValue}</strong>
          </div>
          <div className="row-divided text-sm">
            <span className="text-on-surface-variant">{strings.harbor.barAccessLabel}</span>
            <strong className="text-tertiary">{strings.harbor.barAccessValue}</strong>
          </div>
        </Card>
      </aside>

      {showOsteria && <OsteriaModal onClose={() => setShowOsteria(false)} />}
    </div>
  )
}
