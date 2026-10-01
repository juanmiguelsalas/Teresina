/**
 * Dawn and forecast screen (§4.2, §12.1).
 *
 * Daily hub presenting the seeded weather forecast, fleet signal,
 * and the first strategic dilemma of each morning: go to sea or stay ashore.
 */

import { CloudSun, EyeOff, Home, Ship } from 'lucide-react'
import { DayChoice, useGameStore } from '../../app/store.js'
import { cardView } from '../lab.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import { getFleetSignal, getWeatherText, useTranslation } from '../../i18n/index.js'

export function DawnScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const forecast = useGameStore((s) => s.forecast)
  const context = useGameStore((s) => s.context)
  const decideDay = useGameStore((s) => s.decideDay)
  const { lang, strings } = useTranslation()

  const handleSea = (): void => {
    decideDay(DayChoice.Sea)
  }

  const handleLand = (): void => {
    decideDay(DayChoice.Land)
  }

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

  return (
    <div className="cockpit-grid">
      <div className="cockpit-main">
        <div className="canvas-viewport">
          <PixiStage
            boat={game.boat}
            sails={game.sail}
            scars={game.scars}
            era={game.era}
            sceneType="dawn"
            windStrength={1}
          />
        </div>

        <section className="panel">
          <div className="flex flex-between flex-center margin-bottom-sm">
            <h3 className="margin-none">
              <CloudSun size={18} className="margin-right-xs" style={{ verticalAlign: 'middle' }} />
              {strings.dawn.weatherForecast}
            </h3>
            <span className="hint margin-none">
              {strings.dawn.forecastHint}
            </span>
          </div>

          <div className="card-grid-3col margin-top-sm">
            {forecast?.top3.map((cardId) => {
              const isRevealed = forecast.revealed.includes(cardId)

              if (!isRevealed) {
                return (
                  <div
                    key={cardId}
                    className="weather-card card-back weather-card-unrevealed flex"
                  >
                    <EyeOff size={24} color="var(--ink-soft)" aria-hidden="true" />
                    <span className="margin-top-xs text-xs text-soft">
                      {strings.dawn.unrevealed}
                    </span>
                  </div>
                )
              }

              const info = cardView(cardId)
              const weatherText = getWeatherText(lang, cardId, info.text)

              return (
                <div
                  key={cardId}
                  className="weather-card card-face weather-card-revealed"
                >
                  <div>
                    <div className="flex flex-between flex-center">
                      <strong className="text-capitalize">{info.wind}</strong>
                      <span className="chip chip-sm">
                        {strings.dawn.str} {info.strength}
                      </span>
                    </div>
                    <p className="text-xs margin-top-xs">{weatherText}</p>
                  </div>
                  <div className="text-2xs text-soft">
                    {strings.dawn.tension} {info.tension >= 0 ? `+${info.tension}` : info.tension}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <div className="cockpit-sidebar">
        <section className="panel">
          <div className="flex flex-between flex-center margin-bottom-sm">
            <h2 className="margin-none">{strings.dawn.title}</h2>
            <span className="chip chip-sm">
              {seasonName} ({strings.common.day} {game.date.day})
            </span>
          </div>
          <p className="hint margin-none">
            {strings.dawn.subtitle}
          </p>
        </section>

        {context?.fleet && (
          <section className="panel">
            <h4 className="margin-bottom-xs">{strings.dawn.fleetSignal}</h4>
            <p className="fleet-signal-text">
              "{getFleetSignal(lang, context.fleet.signal.ratio)}"
            </p>
          </section>
        )}

        <section className="panel">
          <h3 className="margin-bottom-xs">{strings.dawn.todaysOrder}</h3>
          <p className="hint margin-bottom-md">
            {strings.dawn.orderHint}
          </p>

          <div className="action-stack">
            <button
              type="button"
              className="btn btn-primary btn-lg btn-icon-text btn-full"
              onClick={handleSea}
            >
              <Ship size={18} aria-hidden="true" />
              {strings.dawn.goToSea}
            </button>

            <button
              type="button"
              className="btn btn-lg btn-icon-text btn-full"
              onClick={handleLand}
            >
              <Home size={18} aria-hidden="true" />
              {strings.dawn.stayAshore}
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
