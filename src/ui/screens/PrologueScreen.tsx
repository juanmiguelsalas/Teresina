/**
 * Prologue — Murano 1948 (Stitch: "Prologo: Murano 1948").
 *
 * Launch survey of the Teresina and the hand-over to the 1952 campaign.
 */

import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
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
import { PLATE_IMG_PROPS } from '../plateProps.js'

export function PrologueScreen(): JSX.Element {
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const initGame = useGameStore((s) => s.initGame)
  const { strings } = useTranslation()
  const p = strings.prologue

  // Survey specifications for the 1948 hull
  const specs: Array<[string, string]> = [
    [p.specs.keel, p.specs.keelVal],
    [p.specs.planking, p.specs.plankingVal],
    [p.specs.draft, p.specs.draftVal],
    [p.specs.sailArea, p.specs.sailAreaVal],
    [p.specs.hold, p.specs.holdVal],
  ]

  const handleBeginCampaign = (): void => {
    initGame('teresina-1948', 'e1')
    setActiveTab(AppTab.Game)
  }

  return (
    <div className="stack gap-space-lg">
      <div className="row flex-wrap">
        <div>
          <p className="kicker">{p.kicker}</p>
          <h1 className="heading-1">{p.title}</h1>
        </div>
        <Button size={ButtonSize.Large} icon="arrow_forward" onClick={handleBeginCampaign}>
          {p.takeCommand}
        </Button>
      </div>

      <div className="page-grid">
        <Card tone={CardTone.Raised} className="overflow-hidden p-0">
          <figure className="plate m-0 max-w-4xl aspect-plate w-full mx-auto rounded-none border-0">
            <img
              src="/assets/illustrations/squero_murano_1948.webp"
              alt={p.plateAlt}
              className="plate-img rounded-none"
              {...PLATE_IMG_PROPS}
            />
            <figcaption className="plate-caption">{p.plateCaption}</figcaption>
          </figure>

          <div className="flex items-center gap-space-md p-space-lg">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-container font-grotesk font-bold text-on-primary">
              AZ
            </div>
            <div>
              <p className="section-label">{p.masterTitle}</p>
              <blockquote className="quote mt-space-xs">{p.masterQuote}</blockquote>
            </div>
          </div>
        </Card>

        <aside className="stack">
          <Card>
            <SectionLabel icon="fact_check" aside={<Chip tone={ChipTone.Teal}>OK</Chip>}>
              {p.specsTitle}
            </SectionLabel>

            <div>
              {specs.map(([label, value]) => (
                <div key={label} className="row-divided text-sm">
                  <span className="text-on-surface-variant">{label}</span>
                  <strong className="text-right">{value}</strong>
                </div>
              ))}
            </div>

            <div className="card-inset mt-space-md">
              <p className="section-label mb-space-xs flex items-center gap-space-xs">
                <Icon name="stars" className="text-[16px] text-primary" />
                {p.builderMark}
              </p>
              <p className="muted">{p.builderDesc}</p>
            </div>

            <Button
              className="mt-space-lg"
              size={ButtonSize.Large}
              width={ButtonWidth.Block}
              onClick={handleBeginCampaign}
            >
              {p.enterCampaign}
            </Button>
            <p className="muted mt-space-xs text-center">{p.startPrompt}</p>
          </Card>
        </aside>
      </div>
    </div>
  )
}
