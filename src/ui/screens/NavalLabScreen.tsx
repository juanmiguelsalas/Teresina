import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { eraEndYear, eraStartYear } from '../../core/balance.js'
import { useTranslation } from '../../i18n/index.js'
import { DangerConfirm } from '../components/DangerConfirm.js'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  ButtonWidth,
  Card,
  CardTone,
  Chip,
  ChipTone,
  MeterRow,
  MeterTone,
} from '../components/kit.js'

interface EraData {
  id: 'e1' | 'e2' | 'e3' | 'e4'
  period: string
  holdCrates: number
  baseSpeedKnots: number
}

/** Era span read from balance.json, so the lab cannot drift from §6's table. */
const eraPeriod = (id: EraData['id']): string => `${eraStartYear(id)} – ${eraEndYear(id, 3)}`

const ERAS_META: EraData[] = [
  { id: 'e1', period: eraPeriod('e1'), holdCrates: 32, baseSpeedKnots: 5.5 },
  { id: 'e2', period: eraPeriod('e2'), holdCrates: 55, baseSpeedKnots: 7.5 },
  { id: 'e3', period: eraPeriod('e3'), holdCrates: 110, baseSpeedKnots: 9.8 },
  { id: 'e4', period: eraPeriod('e4'), holdCrates: 160, baseSpeedKnots: 10.5 },
]

enum Weather {
  Calm = 'calm',
  Scirocco = 'scirocco',
  Bora = 'bora',
}

const WIND_KNOTS: Record<Weather, number> = {
  [Weather.Calm]: 2,
  [Weather.Scirocco]: 16,
  [Weather.Bora]: 32,
}

const MAX_WIND_KNOTS = 40
const BORA_WIND_KNOTS = 32

const NET_YIELD: Record<Weather, string> = {
  [Weather.Calm]: '28%',
  [Weather.Scirocco]: '92%',
  [Weather.Bora]: '40%',
}

export function NavalLabScreen(): JSX.Element {
  const initGame = useGameStore((s) => s.initGame)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const game = useGameStore((s) => s.game)
  const { strings, t } = useTranslation()
  const nl = strings.navalLab
  const activeEraId = game.era

  const weatherLabel: Record<Weather, string> = {
    [Weather.Calm]: nl.weathers.calm,
    [Weather.Scirocco]: nl.weathers.scirocco,
    [Weather.Bora]: nl.weathers.bora,
  }

  const [eraIndex, setEraIndex] = useState<number>(0)
  const [weather, setWeather] = useState<Weather>(Weather.Scirocco)
  /**
   * Launching does not add an era to the campaign: it builds a new one, so it
   * discards the voyage in progress. That is what `DangerConfirm` is for, and
   * why the state lives here: the warning names the era it would replace, so a
   * selection change has to disarm it.
   */
  const [confirmingLaunch, setConfirmingLaunch] = useState<boolean>(false)

  const eraMeta = ERAS_META[eraIndex] ?? ERAS_META[0]!
  const eraText = nl.eras[eraMeta.id]
  const activeEra = ERAS_META.find((e) => e.id === activeEraId)
  const activeEraName = activeEra ? nl.eras[activeEra.id].title : activeEraId
  const windKnots = WIND_KNOTS[weather]
  const isBora = windKnots >= BORA_WIND_KNOTS

  // Hydrodynamic calculations
  const isSailOnly = eraIndex === 0
  const speedCalc = isSailOnly
    ? weather === Weather.Calm
      ? 0.6
      : weather === Weather.Scirocco
        ? 6.4
        : 3.8
    : eraMeta.baseSpeedKnots * (weather === Weather.Bora ? 0.8 : 1.0)

  const driftAngleDeg = isSailOnly
    ? weather === Weather.Bora
      ? 18
      : weather === Weather.Scirocco
        ? 8
        : 2
    : weather === Weather.Bora
      ? 6
      : 3

  const safetyScore = weather === Weather.Bora ? 42 : weather === Weather.Scirocco ? 94 : 85

  const thrustText = (w: Weather, eIdx: number): string => {
    if (w === Weather.Scirocco) {
      return `6.2 (${nl.thrustOptimal})`
    }
    if (w === Weather.Bora) {
      return `3.8 (${nl.thrustRisk})`
    }
    return eIdx === 0 ? `0.5 (${nl.thrustStall})` : '7.0'
  }

  /** Only ever reached from the warning's danger action, never from a card. */
  const handleLaunchEra = (): void => {
    initGame(`teresina-${eraMeta.id}`, eraMeta.id)
    setActiveTab(AppTab.Game)
  }

  const specs: [string, string][] = [
    [nl.propulsionLabel, eraText.propulsion],
    [nl.speedLabel, eraText.speed],
    [nl.holdLabel, eraText.hold],
    [nl.crewLabel, eraText.crew],
    [nl.fuelLabel, eraText.fuel],
    [nl.autonomyLabel, eraText.autonomy],
  ]

  return (
    <div className="stack">
      {/* Era cards overview */}
      <div className="grid-cards-3">
        {ERAS_META.map((e, idx) => {
          const t = nl.eras[e.id]
          return (
            <Card
              key={e.id}
              tone={CardTone.Plain}
              className={`stack !gap-space-xs cursor-pointer transition-shadow hover:shadow-md ${
                idx === eraIndex ? 'ring-2 ring-primary-container bg-surface-container-low' : ''
              }`}
              onClick={() => {
                setEraIndex(idx)
                // The warning names the era it would replace: a selection change
                // must not leave a confirmation armed for a different one.
                setConfirmingLaunch(false)
              }}
            >
              <div className="row items-center justify-between">
                <span className="kicker">{e.period}</span>
                {e.id === activeEraId && <Chip tone={ChipTone.Teal}>OK</Chip>}
                {idx === eraIndex && e.id !== activeEraId && <Chip tone={ChipTone.Primary}>*</Chip>}
              </div>
              <h3 className="heading-4">{t.title}</h3>
              <p className="muted text-xs line-clamp-2">{t.desc}</p>
            </Card>
          )
        })}
      </div>

      <div className="page-grid">
        {/* Technical specs of selected era */}
        <Card className="stack">
          <div className="row items-center justify-between">
            <h2 className="section-heading">
              {eraText.title} ({eraMeta.period})
            </h2>
            <Chip tone={ChipTone.Neutral} icon="speed">
              Base: {eraText.speed}
            </Chip>
          </div>

          <div>
            {specs.map(([label, value]) => (
              <div key={label} className="row-divided text-sm">
                <span className="text-on-surface-variant">{label}</span>
                <strong className="text-right">{value}</strong>
              </div>
            ))}
          </div>

          <Card tone={CardTone.Inset} className="stack !gap-space-xs">
            <span className="section-label">{nl.hydrodynamicsTitle}</span>
            <p className="text-sm">{eraText.desc}</p>
          </Card>

          <DangerConfirm
            armed={confirmingLaunch}
            onArmedChange={setConfirmingLaunch}
            label={nl.launchEraBtn}
            icon="play_arrow"
            // Launching reads as the panel's main action; the danger styling
            // belongs to the confirmation, not to the button that asks for it.
            variant={ButtonVariant.Primary}
            size={ButtonSize.Medium}
            width={ButtonWidth.Block}
            title={nl.resetWarningTitle}
            body={t('navalLab.resetWarningBody', {
              currentEra: activeEraName,
              year: game.date.year,
              targetEra: eraText.title,
            })}
            confirmLabel={nl.resetConfirmBtn}
            cancelLabel={nl.resetCancelBtn}
            onConfirm={handleLaunchEra}
          />
        </Card>

        {/* Hydrodynamic sea simulator */}
        <Card className="stack">
          <div className="row items-center justify-between">
            <h3 className="section-heading">{nl.simulatorTitle}</h3>
            <Chip tone={isBora ? ChipTone.Error : ChipTone.Info} icon="air">
              {WIND_KNOTS[weather]} Kn
            </Chip>
          </div>

          <MeterRow
            label={`${nl.weatherCondition} (${windKnots} Kn)`}
            value={(windKnots / MAX_WIND_KNOTS) * 100}
            tone={isBora ? MeterTone.Warn : MeterTone.Blue}
          />

          <div>
            <span className="field-label">{nl.windHeading}</span>
            <div className="grid grid-cols-3 gap-space-xs">
              {Object.values(Weather).map((w) => (
                <Button
                  key={w}
                  size={ButtonSize.Small}
                  variant={w === weather ? ButtonVariant.Primary : ButtonVariant.Secondary}
                  onClick={() => {
                    setWeather(w)
                  }}
                >
                  {weatherLabel[w]}
                </Button>
              ))}
            </div>
          </div>

          {/* Real-time simulation metrics */}
          <div className="stack !gap-space-xs pt-space-xs border-t border-outline-variant/30">
            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.simulatorDesc}</span>
              <strong>{thrustText(weather, eraIndex)}</strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.speedCalculated}</span>
              <strong className="num text-primary font-bold">{speedCalc.toFixed(1)} Kn</strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.driftAngle}</span>
              <strong>{driftAngleDeg}°</strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.netEfficiency}</span>
              <strong className="num">{NET_YIELD[weather]}</strong>
            </div>
          </div>

          <Card tone={CardTone.Inset} className="stack !gap-space-xs text-xs">
            <div className="row justify-between">
              <span className="section-label">{nl.safetyIndex}</span>
              <strong className={safetyScore < 50 ? 'text-error font-bold' : 'text-primary'}>
                {safetyScore}%
              </strong>
            </div>
            <p className="muted">{eraText.desc}</p>
          </Card>
        </Card>
      </div>
    </div>
  )
}
