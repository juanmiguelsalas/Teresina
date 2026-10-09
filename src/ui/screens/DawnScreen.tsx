/**
 * Dawn and forecast screen (§4.2, §12.1).
 *
 * Stitch: "Giornale di bordo e terra" — the day's three weather cards, the
 * fleet signal, and the morning decision (sea sortie vs day ashore).
 */

import { DayChoice, useGameStore } from '../../app/store.js'
import { cardView } from '../lab.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import { getFleetSignal, getWeatherText, useTranslation } from '../../i18n/index.js'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  SectionLabel,
} from '../components/kit.js'

const DEFAULT_WIND_STRENGTH = 1

export function DawnScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const forecast = useGameStore((s) => s.forecast)
  const context = useGameStore((s) => s.context)
  const decideDay = useGameStore((s) => s.decideDay)
  const { lang, strings } = useTranslation()

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season
  const topWindCard = forecast?.top3[0] ? cardView(forecast.top3[0]) : null
  const windStrength = topWindCard?.strength ?? DEFAULT_WIND_STRENGTH

  return (
    <div className="stack gap-space-lg">
      <div className="page-grid">
        <div className="stack">
          {/* Day header + forecast */}
          <Card tone={CardTone.Raised}>
            <div className="row mb-space-md">
              <div className="flex items-center gap-space-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-container text-on-primary">
                  <Icon name="wb_twilight" className="text-[28px]" />
                </div>
                <div>
                  <p className="kicker">{strings.dawn.weatherForecast}</p>
                  <h1 className="text-3xl font-bold">{strings.dawn.title}</h1>
                </div>
              </div>
              <Chip tone={ChipTone.Neutral} icon="calendar_today">
                {seasonName} • {strings.common.day} {game.date.day}
              </Chip>
            </div>

            <p className="muted mb-space-md">{strings.dawn.subtitle}</p>

            <div className="grid-cards-3">
              {forecast?.top3.map((cardId) => {
                if (!forecast.revealed.includes(cardId)) {
                  return (
                    <div
                      key={cardId}
                      className="card-dashed flex flex-col items-center justify-center text-center"
                    >
                      <Icon name="visibility_off" className="text-[28px] text-outline" />
                      <span className="muted mt-space-xs">{strings.dawn.unrevealed}</span>
                    </div>
                  )
                }

                const info = cardView(cardId)
                const weatherText = getWeatherText(lang, cardId, info.text)
                const tension = info.tension >= 0 ? `+${info.tension}` : String(info.tension)

                return (
                  <div key={cardId} className="card-raised card-up">
                    <div className="row">
                      <strong className="font-grotesk text-lg capitalize">{info.wind}</strong>
                      <Chip tone={ChipTone.Info}>
                        {strings.dawn.str} {info.strength}
                      </Chip>
                    </div>
                    <p className="muted mt-space-sm">{weatherText}</p>
                    <div className="mt-space-sm">
                      <Chip tone={info.tension > 0 ? ChipTone.Error : ChipTone.Teal}>
                        {strings.dawn.tension} {tension}
                      </Chip>
                    </div>
                  </div>
                )
              })}
            </div>

            {context?.fleet && (
              <div className="card-inset mt-space-md flex items-start gap-space-sm">
                <Icon name="flag" className="text-primary" />
                <div>
                  <p className="section-label">{strings.dawn.fleetSignal}</p>
                  <p className="mt-space-xs italic">
                    “{getFleetSignal(lang, context.fleet.signal.ratio)}”
                  </p>
                </div>
              </div>
            )}
          </Card>

          {/* Morning decision */}
          <section className="stack">
            <h2 className="flex flex-wrap items-baseline gap-space-sm">
              <span className="kicker">{strings.dawn.todaysOrder}</span>
              <span className="text-lg font-semibold">{strings.dawn.orderHint}</span>
            </h2>

            <div className="grid-cards-2">
              <Card className="stack">
                <div className="flex items-center gap-space-md">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-container text-on-primary">
                    <Icon name="sailing" className="text-[26px]" />
                  </div>
                  <h3 className="text-xl font-bold uppercase">{strings.dawn.goToSea}</h3>
                </div>
                <Button
                  size={ButtonSize.Large}
                  icon="arrow_forward"
                  onClick={() => decideDay(DayChoice.Sea)}
                >
                  {strings.dawn.goToSea}
                </Button>
              </Card>

              <Card className="stack">
                <div className="flex items-center gap-space-md">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-tertiary text-on-tertiary">
                    <Icon name="home" className="text-[26px]" />
                  </div>
                  <h3 className="text-xl font-bold uppercase">{strings.dawn.stayAshore}</h3>
                </div>
                <Button
                  variant={ButtonVariant.Secondary}
                  size={ButtonSize.Large}
                  icon="arrow_forward"
                  onClick={() => decideDay(DayChoice.Land)}
                >
                  {strings.dawn.stayAshore}
                </Button>
              </Card>
            </div>
          </section>
        </div>

        <aside className="stack">
          <Card>
            <SectionLabel icon="directions_boat">
              {strings.logbook.boat.conditionTitle}
            </SectionLabel>
            <div className="canvas-viewport">
              <PixiStage
                boat={game.boat}
                sails={game.sail}
                scars={game.scars}
                era={game.era}
                sceneType="dawn"
                windStrength={windStrength}
              />
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}
