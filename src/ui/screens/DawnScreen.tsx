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
import { useTranslation } from '../../i18n/index.js'

export function DawnScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const forecast = useGameStore((s) => s.forecast)
  const context = useGameStore((s) => s.context)
  const decideDay = useGameStore((s) => s.decideDay)
  const { strings } = useTranslation()

  const handleSea = (): void => {
    decideDay(DayChoice.Sea)
  }

  const handleLand = (): void => {
    decideDay(DayChoice.Land)
  }

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

  return (
    <section className="panel">
      <div
        className="flex"
        style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}
      >
        <div>
          <h2>{strings.dawn.title}</h2>
          <p className="hint">{strings.dawn.subtitle}</p>
        </div>
        <span className="chip" style={{ fontSize: 'var(--text-sm)', padding: '0.4rem 0.8rem' }}>
          {strings.dawn.seasonBadge} <strong>{seasonName}</strong> ({strings.common.day}{' '}
          {game.date.day})
        </span>
      </div>

      <div
        style={{
          height: '240px',
          width: '100%',
          marginBottom: '1.5rem',
          borderRadius: '4px',
          overflow: 'hidden',
          border: '1px solid var(--border)',
        }}
      >
        <PixiStage
          boat={game.boat}
          sails={game.sail}
          scars={game.scars}
          era={game.era}
          sceneType="dawn"
          windStrength={1}
        />
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <h3>
          <CloudSun size={18} style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
          {strings.dawn.weatherForecast}
        </h3>
        <p className="hint">{strings.dawn.forecastHint}</p>

        <div
          className="cards-strip flex"
          style={{ gap: '1rem', marginTop: '0.75rem', flexWrap: 'wrap' }}
        >
          {forecast?.top3.map((cardId) => {
            const isRevealed = forecast.revealed.includes(cardId)

            if (!isRevealed) {
              return (
                <div
                  key={cardId}
                  className="weather-card card-back flex"
                  style={{
                    width: '10rem',
                    height: '13rem',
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
            const weatherText = strings.weather[cardId] ?? info.text

            return (
              <div
                key={cardId}
                className="weather-card card-face panel-surface"
                style={{
                  width: '10rem',
                  height: '13rem',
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
      </div>

      {context?.fleet && (
        <div
          className="panel-surface"
          style={{
            padding: '0.75rem 1rem',
            marginBottom: '1.5rem',
            borderRadius: 'var(--radius-panel)',
          }}
        >
          <h4 style={{ margin: 0, marginBottom: '0.25rem' }}>{strings.dawn.fleetSignal}</h4>
          <p style={{ margin: 0, fontStyle: 'italic', fontSize: 'var(--text-sm)' }}>
            "{context.fleet.signal.text}"
          </p>
        </div>
      )}

      <div style={{ borderTop: '1px solid var(--line)', paddingTop: '1.25rem' }}>
        <h3>{strings.dawn.todaysOrder}</h3>
        <p className="hint">{strings.dawn.orderHint}</p>
        <div className="flex" style={{ gap: '1rem', marginTop: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSea}
            style={{
              padding: '0.75rem 1.5rem',
              fontSize: 'var(--text-base)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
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
              padding: '0.75rem 1.5rem',
              fontSize: 'var(--text-base)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Home size={18} aria-hidden="true" />
            {strings.dawn.stayAshore}
          </button>
        </div>
      </div>
    </section>
  )
}
