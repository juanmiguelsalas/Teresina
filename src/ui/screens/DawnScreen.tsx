/**
 * Dawn and forecast screen (§4.2, §12.1).
 *
 * Daily navigator's hub: cartographic forecast map, brass barometers & wind dial,
 * pinned fleet dispatches, and morning decision stamps (Sea Sortie vs Harbor Day).
 */

import { CloudSun, EyeOff, Home, Ship } from 'lucide-react'
import { DayChoice, useGameStore } from '../../app/store.js'
import { cardView } from '../lab.js'
import { PixiStage } from '../../render/pixi/PixiStage.js'
import { getFleetSignal, getWeatherText, useTranslation } from '../../i18n/index.js'
import { AnalogDial, DialType } from '../components/AnalogDial.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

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
  const topWindCard = forecast?.top3[0] ? cardView(forecast.top3[0]) : null
  const windStrength = topWindCard?.strength ?? 1

  return (
    <div className="cockpit-grid">
      <div className="cockpit-main">
        {/* Cartographic Navigation Backdrop */}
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

        {/* Cartographic Weather Forecast Parchment */}
        <ParchmentCard variant={ParchmentVariant.Standard}>
          <div className="flex flex-between flex-center margin-bottom-sm">
            <h3 className="font-serif margin-none flex flex-center gap-xs">
              <CloudSun size={18} aria-hidden="true" />
              {strings.dawn.weatherForecast}
            </h3>
            <span className="hint margin-none font-serif text-xs">
              {strings.dawn.forecastHint}
            </span>
          </div>

          <div className="card-grid-3col margin-top-sm">
            {forecast?.top3.map((cardId) => {
              const isRevealed = forecast.revealed.includes(cardId)

              if (!isRevealed) {
                return (
                  <ParchmentCard
                    key={cardId}
                    variant={ParchmentVariant.Aged}
                    className="weather-card-unrevealed flex"
                  >
                    <EyeOff size={24} aria-hidden="true" />
                    <span className="margin-top-xs text-xs font-serif">
                      {strings.dawn.unrevealed}
                    </span>
                  </ParchmentCard>
                )
              }

              const info = cardView(cardId)
              const weatherText = getWeatherText(lang, cardId, info.text)

              return (
                <ParchmentCard
                  key={cardId}
                  variant={ParchmentVariant.Standard}
                  className="weather-card-revealed card-lift-hover"
                >
                  <div>
                    <div className="flex flex-between flex-center">
                      <strong className="text-capitalize font-serif">{info.wind}</strong>
                      <span className="chip-pouch font-tabular">
                        {strings.dawn.str} {info.strength}
                      </span>
                    </div>
                    <p className="text-xs margin-top-xs font-cursive text-md">{weatherText}</p>
                  </div>
                  <div className="text-2xs font-tabular">
                    {strings.dawn.tension} {info.tension >= 0 ? `+${info.tension}` : info.tension}
                  </div>
                </ParchmentCard>
              )
            })}
          </div>
        </ParchmentCard>
      </div>

      <div className="cockpit-sidebar">
        {/* Morning Chronometer & Instruments */}
        <ParchmentCard variant={ParchmentVariant.Aged}>
          <div className="flex flex-between flex-center margin-bottom-sm">
            <h2 className="font-serif margin-none">{strings.dawn.title}</h2>
            <WaxSealBadge
              label={`${game.date.day}`}
              sublabel={seasonName}
              color={WaxSealColor.Gold}
              size={WaxSealSize.Small}
            />
          </div>
          <p className="hint margin-none font-serif text-xs">
            {strings.dawn.subtitle}
          </p>

          <div className="flex flex-center gap-md margin-top-md">
            <AnalogDial
              value={windStrength}
              min={0}
              max={5}
              label={topWindCard?.wind ?? 'Wind'}
              unit=" Bft"
              dialType={DialType.Compass}
              size={110}
            />
          </div>
        </ParchmentCard>

        {/* Pinned Fleet Signal Dispatch Note */}
        {context?.fleet && (
          <ParchmentCard variant={ParchmentVariant.Dispatch}>
            <h4 className="margin-bottom-xs font-serif">{strings.dawn.fleetSignal}</h4>
            <p className="fleet-signal-text font-cursive text-md">
              "{getFleetSignal(lang, context.fleet.signal.ratio)}"
            </p>
          </ParchmentCard>
        )}

        {/* Strategic Decision Stamps */}
        <ParchmentCard variant={ParchmentVariant.Standard}>
          <h3 className="font-serif margin-bottom-xs">{strings.dawn.todaysOrder}</h3>
          <p className="hint margin-bottom-md font-serif text-xs">
            {strings.dawn.orderHint}
          </p>

          <div className="action-stack">
            <BrassButton
              variant={BrassButtonVariant.Primary}
              size={BrassButtonSize.Large}
              icon={<Ship size={18} aria-hidden="true" />}
              onClick={handleSea}
              fullWidth
            >
              {strings.dawn.goToSea}
            </BrassButton>

            <BrassButton
              variant={BrassButtonVariant.Secondary}
              size={BrassButtonSize.Large}
              icon={<Home size={18} aria-hidden="true" />}
              onClick={handleLand}
              fullWidth
            >
              {strings.dawn.stayAshore}
            </BrassButton>
          </div>
        </ParchmentCard>
      </div>
    </div>
  )
}
