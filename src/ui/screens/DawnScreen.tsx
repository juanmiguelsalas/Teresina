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
          <div
            className="flex"
            style={{
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.75rem',
            }}
          >
            <h3 style={{ margin: 0 }}>
              <CloudSun size={18} style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
              {strings.dawn.weatherForecast}
            </h3>
            <span className="hint" style={{ margin: 0 }}>
              {strings.dawn.forecastHint}
            </span>
          </div>

          <div
            className="grid"
            style={{
              gridTemplateColumns: 'repeat(auto-fit, minmax(9.5rem, 1fr))',
              gap: '0.75rem',
              marginTop: '0.75rem',
            }}
          >
            {forecast?.top3.map((cardId) => {
              const isRevealed = forecast.revealed.includes(cardId)

              if (!isRevealed) {
                return (
                  <div
                    key={cardId}
                    className="weather-card card-back flex"
                    style={{
                      height: '11rem',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      alignItems: 'center',
                      border: '1px dashed var(--line)',
                      background: 'var(--night-wash-panel)',
                      borderRadius: 'var(--radius-panel)',
                    }}
                  >
                    <EyeOff size={24} color="var(--ink-soft)" aria-hidden="true" />
                    <span
                      style={{
                        marginTop: '0.5rem',
                        fontSize: 'var(--text-xs)',
                        color: 'var(--ink-soft)',
                      }}
                    >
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
                  className="weather-card card-face panel-surface"
                  style={{
                    height: '11rem',
                    padding: '0.75rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    borderRadius: 'var(--radius-panel)',
                    border: '1px solid var(--line)',
                  }}
                >
                  <div>
                    <div
                      className="flex"
                      style={{ justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <strong style={{ textTransform: 'capitalize' }}>{info.wind}</strong>
                      <span
                        className="chip"
                        style={{ padding: '0.1rem 0.3rem', fontSize: 'var(--text-2xs)' }}
                      >
                        {strings.dawn.str} {info.strength}
                      </span>
                    </div>
                    <p style={{ fontSize: 'var(--text-xs)', marginTop: '0.5rem' }}>{weatherText}</p>
                  </div>
                  <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--ink-soft)' }}>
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
          <div
            className="flex"
            style={{
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.75rem',
            }}
          >
            <h2 style={{ margin: 0 }}>{strings.dawn.title}</h2>
            <span className="chip" style={{ fontSize: 'var(--text-xs)', padding: '0.3rem 0.6rem' }}>
              {seasonName} ({strings.common.day} {game.date.day})
            </span>
          </div>
          <p className="hint" style={{ margin: 0 }}>
            {strings.dawn.subtitle}
          </p>
        </section>

        {context?.fleet && (
          <section className="panel">
            <h4 style={{ margin: '0 0 0.4rem' }}>{strings.dawn.fleetSignal}</h4>
            <p
              style={{
                margin: 0,
                fontStyle: 'italic',
                fontSize: 'var(--text-sm)',
                color: 'var(--info)',
              }}
            >
              "{getFleetSignal(lang, context.fleet.signal.ratio)}"
            </p>
          </section>
        )}

        <section className="panel">
          <h3 style={{ margin: '0 0 0.5rem' }}>{strings.dawn.todaysOrder}</h3>
          <p className="hint" style={{ margin: '0 0 1rem' }}>
            {strings.dawn.orderHint}
          </p>

          <div className="flex" style={{ flexDirection: 'column', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSea}
              style={{
                padding: '0.85rem 1.5rem',
                fontSize: 'var(--text-base)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                width: '100%',
              }}
            >
              <Ship size={18} aria-hidden="true" />
              {strings.dawn.goToSea}
            </button>

            <button
              type="button"
              className="btn"
              onClick={handleLand}
              style={{
                padding: '0.85rem 1.5rem',
                fontSize: 'var(--text-base)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                width: '100%',
              }}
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
