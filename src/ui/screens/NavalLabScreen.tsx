/**
 * Naval Lab (§12.1 "Era Simulator"): a bench over the sea table's own rules.
 *
 * Every figure on the right-hand card comes from the core — `travelCost`'s
 * blocks, `haulDrawCount`'s cards, `stormDamage`'s profile, the fleet's read of
 * the sky, and an average haul measured by drawing from the real deck. The
 * screen used to run on numbers written here instead: a top speed per era
 * (5.5 / 7.5 / 9.8 / 10.5 knots), a 40-knot wind scale, a 28/92/40% "trawl
 * efficiency" and a 32/55/110/160-crate hold. The sea loop has never read a
 * knot, and its holds are 10 / 12 / 12 / 12 (§5.3.5). See `src/ui/navalLab.ts`,
 * which is where the connection lives and where it is tested.
 *
 * The bench asks the core the way a day does: pick the card being revealed and
 * the wind the day was already carrying, and the rest — blocks, cards, damage,
 * coins — follows.
 */
import { useMemo, useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import {
  BLOCKS_PER_DAY,
  ENGINE,
  MIN_FISHING_BLOCKS,
  canSail,
  eraEndYear,
  eraStartYear,
  fleetPressure,
  holdCapacity,
} from '../../core/balance.js'
import { SEASON_DECKS, WEATHER_CARDS } from '../../core/sea/weather.js'
import { ZONES, zoneIsAvailable } from '../../core/sea/catch.js'
import { FLEET_SIZE } from '../../core/sea/fleet.js'
import { allBanks } from '../../core/sea/sortie.js'
import { getFleetSignal, getWeatherText, useTranslation } from '../../i18n/index.js'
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
import { WIND_CHOICES, labReadout } from '../navalLab.js'
import type { EraId, WindDirection, ZoneId } from '../../core/types.js'

/** The three fishing grounds of §5.3.2, in the order the prep screen lists them. */
const GROUNDS: ZoneId[] = ['sotto_costa', 'mezzo', 'largo']

/** Era span read from balance.json, so the lab cannot drift from §6's table. */
const eraPeriod = (id: EraId): string => `${eraStartYear(id)} – ${eraEndYear(id, 3)}`

const ERA_IDS = ['e1', 'e2', 'e3', 'e4'] as const

export function NavalLabScreen(): JSX.Element {
  const initGame = useGameStore((s) => s.initGame)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const game = useGameStore((s) => s.game)
  const { strings, lang, t } = useTranslation()
  const nl = strings.navalLab
  const activeEraId = game.era

  const [eraIndex, setEraIndex] = useState<number>(0)
  const [ground, setGround] = useState<ZoneId>('sotto_costa')
  const [cardId, setCardId] = useState<string>('bora_2')
  const [windDirection, setWindDirection] = useState<WindDirection>('bora')
  const [windStrength, setWindStrength] = useState<number>(2)
  const [tension, setTension] = useState<number>(0)
  const [engine, setEngine] = useState<boolean>(false)
  const [paired, setPaired] = useState<boolean>(false)
  // The three conditions the rules read, starting where the boat actually is.
  const [sails, setSails] = useState<number>(() => game.boat.condition.sails ?? 100)
  const [gear, setGear] = useState<number>(() => game.boat.condition.gear ?? 100)
  const [hull, setHull] = useState<number>(() => game.boat.condition.hull ?? 100)
  /**
   * Launching does not add an era to the campaign: it builds a new one, so it
   * discards the voyage in progress. That is what `DangerConfirm` is for, and
   * why the state lives here: the warning names the era it would replace, so a
   * selection change has to disarm it.
   */
  const [confirmingLaunch, setConfirmingLaunch] = useState<boolean>(false)

  const hasEngine = game.boat.hasEngine
  const engineRunning = engine && hasEngine
  const banks = useMemo(() => allBanks(game), [game])
  const season = game.date.season
  const era = ERA_IDS[eraIndex] ?? ERA_IDS[0]!
  const eraGrounds = GROUNDS.filter((z) => zoneIsAvailable(z, era))
  const eraHold = holdCapacity(era, false)

  // The bench reads the SELECTED era: its hold, its grounds and its fleet are
  // what the era cards are for. The live voyage supplies the running state
  // (engine, conditions, bank health), which the caveats above name.
  const readout = useMemo(
    () =>
      labReadout({
        era,
        season,
        zone: ground,
        cardId,
        prevailing: { direction: windDirection, strength: windStrength },
        tension,
        engine: engineRunning,
        paired,
        gear,
        hull,
        sails,
        banks,
      }),
    [
      era,
      season,
      ground,
      cardId,
      windDirection,
      windStrength,
      tension,
      engineRunning,
      paired,
      gear,
      hull,
      sails,
      banks,
    ],
  )

  /** §5.2.2: the season's own deck, and how many of each card it holds. */
  const deck = useMemo(
    () =>
      Object.entries(SEASON_DECKS[season] ?? {})
        .filter(([, count]) => count > 0)
        .map(([id, count]) => ({ id, count })),
    [season],
  )

  /** The catalogs name the four eras; the campaign can also be in a prologue. */
  const eraTitle = (id: string): string =>
    (nl.eras as Record<string, { title: string }>)[id]?.title ?? id
  const groundName = (zone: ZoneId): string =>
    (strings.prep.zones as Record<string, { name: string }>)[zone]?.name ?? ZONES[zone].name

  const cardMeta = WEATHER_CARDS[cardId]
  /** The catalogs name eight winds; the rules use four of them and a calm. */
  const windName = (direction: WindDirection): string =>
    strings.dawn.windDirections[direction] ??
    (direction === 'calm' ? strings.common.calm : direction)

  const cardLabel = (id: string): string => {
    const card = WEATHER_CARDS[id]
    if (card?.wind) {
      return `${windName(card.wind)} ${card.strength ?? 0}`
    }
    return strings.weather[id] ?? id
  }

  /** Only ever reached from the warning's danger action, never from a card. */
  const handleLaunchEra = (): void => {
    initGame(`teresina-${era}`, era)
    setActiveTab(AppTab.Game)
  }

  const specs: Array<[string, string]> = [
    [nl.holdLabel, `${eraHold} ${strings.common.crates}`],
    [nl.daySpecLabel, `${BLOCKS_PER_DAY} ${strings.common.blocks}`],
    [nl.groundsSpecLabel, eraGrounds.map(groundName).join(' · ')],
    [nl.fleetSpecLabel, `${FLEET_SIZE[era] ?? 0} · ${strings.common.unit}`],
    [nl.pressureSpecLabel, `${fleetPressure(era)}`],
  ]

  return (
    <div className="stack">
      {/* Era cards overview */}
      <div className="grid-cards-3">
        {ERA_IDS.map((id, idx) => {
          const text = nl.eras[id]
          return (
            <Card
              key={id}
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
                <span className="kicker">{eraPeriod(id)}</span>
                {id === activeEraId && <Chip tone={ChipTone.Teal}>OK</Chip>}
                {idx === eraIndex && id !== activeEraId && <Chip tone={ChipTone.Primary}>*</Chip>}
              </div>
              <h3 className="heading-4">{text.title}</h3>
              <p className="muted text-xs line-clamp-2">{text.desc}</p>
            </Card>
          )
        })}
      </div>

      <div className="page-grid">
        {/* The era's own numbers, as balance.json and the rules give them */}
        <Card className="stack">
          <div className="row items-center justify-between">
            <h2 className="section-heading">
              {eraTitle(era)} ({eraPeriod(era)})
            </h2>
            <Chip tone={ChipTone.Neutral} icon="inventory_2">
              {eraHold} {strings.common.crates}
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
            <p className="text-sm">{nl.eras[era].desc}</p>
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
              currentEra: eraTitle(activeEraId),
              year: game.date.year,
              targetEra: eraTitle(era),
            })}
            confirmLabel={nl.resetConfirmBtn}
            cancelLabel={nl.resetCancelBtn}
            onConfirm={handleLaunchEra}
          />
        </Card>

        {/* The bench: the sea table's own rules, read one card at a time */}
        <Card className="stack">
          <div className="row items-center justify-between">
            <h3 className="section-heading">{nl.simulatorTitle}</h3>
            <Chip tone={readout.card.storms ? ChipTone.Error : ChipTone.Info} icon="air">
              {readout.card.tension} / {readout.storm.threshold}
            </Chip>
          </div>

          <p className="muted text-xs">{nl.simulatorDesc}</p>

          {/* The wind the day carries into the card */}
          <div>
            <span className="field-label">{nl.windLabel}</span>
            <div className="grid grid-cols-5 gap-space-xs">
              {WIND_CHOICES.map((direction) => (
                <Button
                  key={direction}
                  size={ButtonSize.Small}
                  variant={
                    direction === windDirection ? ButtonVariant.Primary : ButtonVariant.Secondary
                  }
                  onClick={() => {
                    setWindDirection(direction)
                  }}
                >
                  {windName(direction)}
                </Button>
              ))}
            </div>
            <div className="mt-space-xs grid grid-cols-4 gap-space-xs">
              {[0, 1, 2, 3].map((strength) => (
                <Button
                  key={strength}
                  size={ButtonSize.Small}
                  variant={
                    strength === windStrength ? ButtonVariant.Primary : ButtonVariant.Secondary
                  }
                  onClick={() => {
                    setWindStrength(strength)
                  }}
                >
                  {nl.strengthLabel} {strength}
                </Button>
              ))}
            </div>
          </div>

          {/* The card being revealed */}
          <div>
            <span className="field-label">{nl.cardLabel}</span>
            <div className="grid grid-cols-2 gap-space-xs max-h-40 overflow-y-auto pr-space-xs">
              {deck.map(({ id, count }) => (
                <Button
                  key={id}
                  size={ButtonSize.Small}
                  variant={id === cardId ? ButtonVariant.Primary : ButtonVariant.Secondary}
                  className="!justify-between text-xs"
                  onClick={() => {
                    setCardId(id)
                  }}
                >
                  <span className="truncate">{cardLabel(id)}</span>
                  <span className="opacity-70">×{count}</span>
                </Button>
              ))}
            </div>
            <p className="mt-space-xs text-xs text-on-surface-variant">
              {getWeatherText(lang, cardId, cardMeta?.text ?? cardId)}
            </p>
          </div>

          {/* The ground */}
          <div>
            <span className="field-label">{nl.groundLabel}</span>
            <div className="grid grid-cols-3 gap-space-xs">
              {GROUNDS.map((zone) => (
                <Button
                  key={zone}
                  size={ButtonSize.Small}
                  variant={zone === ground ? ButtonVariant.Primary : ButtonVariant.Secondary}
                  onClick={() => {
                    setGround(zone)
                  }}
                >
                  {groundName(zone)}
                </Button>
              ))}
            </div>
          </div>

          {/* Tension carried in, and the three conditions the rules read */}
          <div className="grid grid-cols-4 gap-space-xs">
            <label className="field-label stack !gap-0">
              {nl.tensionLabel}
              <input
                type="number"
                min={0}
                max={20}
                className="field"
                value={tension}
                onChange={(e) => {
                  setTension(Number(e.target.value) || 0)
                }}
              />
            </label>
            <label className="field-label stack !gap-0">
              {nl.sailsLabel}
              <input
                type="number"
                min={0}
                max={100}
                className="field"
                value={sails}
                onChange={(e) => {
                  setSails(Number(e.target.value) || 0)
                }}
              />
            </label>
            <label className="field-label stack !gap-0">
              {nl.gearLabel}
              <input
                type="number"
                min={0}
                max={100}
                className="field"
                value={gear}
                onChange={(e) => {
                  setGear(Number(e.target.value) || 0)
                }}
              />
            </label>
            <label className="field-label stack !gap-0">
              {nl.hullLabel}
              <input
                type="number"
                min={0}
                max={100}
                className="field"
                value={hull}
                onChange={(e) => {
                  setHull(Number(e.target.value) || 0)
                }}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-space-xs">
            <Button
              size={ButtonSize.Small}
              variant={engineRunning ? ButtonVariant.Primary : ButtonVariant.Secondary}
              icon="settings"
              disabled={!hasEngine}
              title={hasEngine ? nl.engineLabel : nl.engineMissing}
              onClick={() => {
                setEngine(!engine)
              }}
            >
              {nl.engineLabel}
            </Button>
            <Button
              size={ButtonSize.Small}
              variant={paired ? ButtonVariant.Primary : ButtonVariant.Secondary}
              icon="group"
              onClick={() => {
                setPaired(!paired)
              }}
            >
              {nl.pairedLabel}
            </Button>
            <Chip tone={canSail(sails) ? ChipTone.Neutral : ChipTone.Error}>
              {nl.sailsLabel} {sails}%
            </Chip>
          </div>

          {!hasEngine && <p className="muted text-xs">{nl.engineMissing}</p>}

          {/* The reads */}
          <div className="stack !gap-space-xs pt-space-xs border-t border-outline-variant/30">
            <MeterRow
              label={`${nl.tensionLabel} (${readout.card.tension} / ${readout.storm.threshold})`}
              value={(readout.card.tension / readout.storm.threshold) * 100}
              tone={readout.card.storms ? MeterTone.Warn : MeterTone.Blue}
            />

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.blocksPerUnitLabel}</span>
              <strong className="num">
                {readout.travel.out} / {readout.travel.back}
              </strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.crossingLabel}</span>
              <strong className="num">
                {readout.crossing.blocks} {strings.common.blocks}
              </strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.fishingLabel}</span>
              <strong className={`num ${readout.crossing.fits ? 'text-primary' : 'text-error'}`}>
                {readout.crossing.fishingBlocks} / {BLOCKS_PER_DAY}
              </strong>
            </div>

            {readout.crossing.stalled && <p className="text-xs text-error">{nl.stalledNote}</p>}
            {!readout.crossing.fits && !readout.crossing.stalled && (
              <p className="text-xs text-error">
                {t('navalLab.noFitNote', { blocks: MIN_FISHING_BLOCKS })}
              </p>
            )}
            <p className="muted text-xs">
              {t('navalLab.reserveNote', { blocks: readout.crossing.reserve })}
            </p>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.haulCardsLabel}</span>
              <strong className="num">{readout.haul.cards}</strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.holdLabel}</span>
              <strong className="num">
                {readout.haul.holdAfterHull} / {readout.haul.hold} {strings.common.crates}
              </strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.haulsToFillLabel}</span>
              <strong className="num">{readout.haul.haulsToFill}</strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.haulValueLabel}</span>
              <strong className="num text-primary">
                {readout.coins.perHaul.toFixed(1)} {strings.common.coins}
              </strong>
            </div>

            <div className="row-divided text-sm">
              <span className="text-on-surface-variant">{nl.fuelLabel}</span>
              <strong className="num">
                {readout.coins.fuel} · ×{ENGINE.fuelPerBlock} / {strings.common.block}
              </strong>
            </div>

            {readout.card.fogPenalty > 0 && <p className="text-xs text-error">{nl.fogNote}</p>}
            {readout.haul.lowHealth && <p className="muted text-xs">{nl.lowHealthNote}</p>}
          </div>

          <Card tone={CardTone.Inset} className="stack !gap-space-xs">
            <div className="row justify-between">
              <span className="section-label">{nl.safetyIndex}</span>
              <strong className={readout.storm.scars ? 'text-error font-bold' : 'text-primary'}>
                {readout.storm.total}
              </strong>
            </div>
            <div className="row-divided text-xs">
              <span className="muted">{nl.stormDamageLabel}</span>
              <strong>
                {Object.entries(readout.storm.byComponent)
                  .map(([component, amount]) => `${component} ${Math.round(amount ?? 0)}`)
                  .join(' · ')}
              </strong>
            </div>
            <p className="text-xs">{readout.storm.scars ? nl.scarNote : nl.noScarNote}</p>
            <p className="text-xs">
              {readout.storm.secondStormSinks ? nl.sinksNote : nl.survivesNote}
            </p>
            <div className="row-divided text-xs">
              <span className="muted">{nl.fleetSignalLabel}</span>
              <strong>{getFleetSignal(lang, readout.fleet.ratio)}</strong>
            </div>
            <div className="row-divided text-xs">
              <span className="muted">{nl.weatherQualityLabel}</span>
              <strong className="num">{Math.round(readout.fleet.quality * 100)}%</strong>
            </div>
          </Card>
        </Card>
      </div>
    </div>
  )
}
