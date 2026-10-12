/**
 * Sortie preparation screen (§4.1, §12.1).
 *
 * Zone assignment, voyage time budget, provisions and cast-off.
 */

import { useState } from 'react'
import { useGameStore } from '../../app/store.js'
import type { CharacterId, ZoneId } from '../../core/types.js'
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
  RegisterCard,
  SectionLabel,
  Stamp,
  StampTone,
} from '../components/kit.js'
import { travelCost } from '../../core/sea/weather.js'
import { BLOCKS_PER_DAY } from '../../core/balance.js'

const BOAT_PREP_SOLO_IMAGES = [
  '/assets/illustrations/uscita_alba_portocanale_1952.webp',
  '/assets/illustrations/bragozzo_teresina_chioggia_1952.webp',
] as const
const BOAT_PAIRED_IMAGES = [
  '/assets/illustrations/pesca_a_coccia_assunta_1952.webp',
  '/assets/illustrations/pesca_a_coccia_manovra_1952.webp',
] as const

import { ZONES } from '../../core/sea/catch.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

/** Worst-case round-trip block cost for a zone, sail-only.
 *
 * This is the dearest return the day can spring (garbino back at strength 3 =
 * 3 blocks a unit home), plus the cheap outbound (1 a unit, §5.3.3 median).
 * It is the same pessimism the bot's zone filter uses in `dayHoldsRoundTrip`,
 * so the prep screen shows the crossing as the rules may actually charge it,
 * not the cheapest direction.
 *
 * Under power this is cheaper (1 a unit both ways); the screen is sail-only
 * because `fuel` is set by the caller and the trip budget is the thing the
 * player is deciding before they know the wind.
 */
function worstCaseRoundTripBlocks(zone: ZoneId): number {
  const distance = ZONES[zone]?.distance ?? 1
  const out = 1 // cheapest outbound, §5.3.3 median
  const back = travelCost({ direction: 'garbino' as const, strength: 3 } as never, 'back', {
    engine: false,
    sailing: true,
    sailPenaltyBlocks: 0,
  }).blocks // dearest return, sail-only
  return distance * out + distance * back
}

const BASE_ZONES: Array<{ id: ZoneId; distance: number }> = [
  { id: 'sotto_costa', distance: 1 },
  { id: 'mezzo', distance: 2 },
  { id: 'largo', distance: 3 },
]

const CLAM_BED_ZONES: Array<{ id: ZoneId; distance: number }> = [
  { id: 'bed_uso', distance: 1 },
  { id: 'bed_cagnona', distance: 1 },
  { id: 'bed_torre', distance: 2 },
  { id: 'bed_fondo', distance: 3 },
]

export function SortiePrepScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const prepSortie = useGameStore((s) => s.prepSortie)
  const backToDawn = useGameStore((s) => s.backToDawn)
  const { strings } = useTranslation()

  const availableZones = game.era === 'e4' ? [...BASE_ZONES, ...CLAM_BED_ZONES] : BASE_ZONES
  const [selectedZone, setSelectedZone] = useState<ZoneId>('sotto_costa')
  const [paired, setPaired] = useState<boolean>(false)
  const [provisions, setProvisions] = useState<'standard' | 'short'>('standard')

  const currentZone = availableZones.find((z) => z.id === selectedZone) ?? availableZones[0]!
  const availableBlocks = BLOCKS_PER_DAY
  const roundTripBlocks = worstCaseRoundTripBlocks(currentZone.id)
  const fishingBlocks = Math.max(0, availableBlocks - roundTripBlocks)

  const isPairAllowed = currentZone.distance >= 2 && (game.era === 'e1' || game.era === 'e2')
  const totalSortieCost = provisions === 'standard' ? 2 : 0
  const canAfford = game.cash >= totalSortieCost

  const handleZoneSelect = (zoneId: ZoneId): void => {
    setSelectedZone(zoneId)
    const targetZone = availableZones.find((z) => z.id === zoneId)
    if (targetZone && targetZone.distance < 2 && paired) {
      setPaired(false)
    }
  }

  const handleCastOff = (): void => {
    if (!canAfford) {
      return
    }
    const crew: CharacterId[] = paired ? ['bepi', 'nina', 'tonino'] : ['bepi', 'nina']
    prepSortie({
      zone: selectedZone,
      crew,
      paired,
      provisions,
      fuel: 0,
    })
  }

  const handleBack = (): void => {
    backToDawn()
  }

  return (
    <div className="page-grid">
      <div className="stack">
        <div className="row">
          <div>
            <p className="kicker">{strings.prep.step1Title}</p>
            <h1 className="heading-1">{strings.prep.title}</h1>
            <p className="muted">{strings.prep.subtitle}</p>
          </div>
          <Button
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            icon="arrow_back"
            onClick={handleBack}
          >
            {strings.prep.backToDawn}
          </Button>
        </div>

        <div className="grid-cards-3">
          {availableZones.map((zone) => {
            const isSelected = zone.id === selectedZone
            const localizedZone = strings.prep.zones[zone.id as keyof typeof strings.prep.zones]
            const unitLabel = zone.distance > 1 ? strings.common.units : strings.common.unit
            const zoneName = localizedZone?.name ?? ZONES[zone.id]?.name ?? zone.id
            const zoneDesc = localizedZone?.desc ?? ZONES[zone.id]?.text ?? ''

            return (
              <button
                key={zone.id}
                type="button"
                className="card-interactive"
                aria-pressed={isSelected}
                onClick={() => handleZoneSelect(zone.id)}
              >
                <span className="row">
                  <strong className="font-grotesk text-lg">{zoneName}</strong>
                  <Chip tone={isSelected ? ChipTone.Solid : ChipTone.Neutral}>
                    {zone.distance} {unitLabel}
                  </Chip>
                </span>
                <span className="block muted mt-space-sm">{zoneDesc}</span>
                {localizedZone?.richness && (
                  <span className="block mt-space-xs text-xs text-outline">
                    {localizedZone.richness}
                  </span>
                )}
                <span className="block num mt-space-sm text-xs">
                  {strings.prep.travelCost}{' '}
                  <strong>
                    {worstCaseRoundTripBlocks(zone.id)} {strings.common.blocks}
                  </strong>
                </span>
              </button>
            )
          })}
        </div>

        <Card tone={CardTone.Inset}>
          <SectionLabel icon="schedule">{strings.prep.timelineTitle}</SectionLabel>
          <p>
            {strings.prep.dayLength}{' '}
            <strong>
              {BLOCKS_PER_DAY} {strings.common.blocks} (04:00 – 20:00)
            </strong>
            . {strings.prep.travelUses} {roundTripBlocks} {strings.common.blocks},{' '}
            {strings.prep.leavingFishing}{' '}
            <strong>
              {fishingBlocks} {strings.common.blocks}
            </strong>
            .
          </p>
          {currentZone.distance >= 3 && (
            <p className="mt-space-sm flex items-center gap-space-xs rounded-lg bg-error-container p-space-sm text-sm text-on-error-container">
              <Icon name="warning" className="text-[18px]" />
              {strings.prep.largoWarning}
            </p>
          )}
        </Card>
      </div>

      <aside className="stack">
        <div className="canvas-viewport">
          <img
            src={
              paired
                ? (BOAT_PAIRED_IMAGES[Math.abs(game.date.day - 1) % BOAT_PAIRED_IMAGES.length] ??
                  BOAT_PAIRED_IMAGES[0])
                : (BOAT_PREP_SOLO_IMAGES[
                    Math.abs(game.date.day - 1) % BOAT_PREP_SOLO_IMAGES.length
                  ] ?? BOAT_PREP_SOLO_IMAGES[0])
            }
            alt={paired ? strings.art.alts.prepPaired : strings.art.alts.prepSailing}
            className="plate-img"
            {...PLATE_IMG_PROPS}
          />
        </div>

        <RegisterCard
          regTitle={strings.prep.crewRegisterTitle}
          regCode={strings.prep.crewRegisterCode}
          icon="inventory_2"
        >
          <div className="stack">
            {/* Crew Roster */}
            <div className="card-inset">
              <div className="row mb-space-xs text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                <span>{strings.prep.crewRegisterTitle}</span>
                <Stamp tone={StampTone.Ochre}>OK</Stamp>
              </div>
              <div className="stack gap-space-xs">
                {(['bepi', 'nina', 'tonino'] as const)
                  .filter((id) => (id === 'tonino' ? paired : true))
                  .map((id) => {
                    const member = strings.prep.crewRoster[id]
                    return (
                      <div
                        key={id}
                        className="flex flex-col gap-0.5 rounded border border-outline-variant/60 bg-surface-container-lowest p-space-xs text-xs"
                      >
                        <div className="row">
                          <span className="flex items-center gap-space-xs font-bold text-on-surface">
                            <Icon name="person" className="text-[14px] text-primary" />
                            <span>{member.name}</span>
                          </span>
                          <span className="font-mono text-outline">{member.role}</span>
                        </div>
                        <span className="text-on-surface-variant opacity-80">{member.trait}</span>
                      </div>
                    )
                  })}
              </div>
            </div>

            <label
              className={`card-inset flex items-center gap-space-sm ${
                !isPairAllowed ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
              }`}
            >
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary"
                checked={paired}
                disabled={!isPairAllowed}
                onChange={(e) => {
                  if (isPairAllowed) {
                    setPaired(e.target.checked)
                  }
                }}
              />
              <strong>{strings.prep.pairFishingTitle}</strong>
            </label>

            <fieldset className="stack gap-space-xs border-0 p-0">
              <legend className="field-label">{strings.prep.provisionsTitle}</legend>
              <label className="flex cursor-pointer items-center gap-space-sm text-sm">
                <input
                  type="radio"
                  name="provisions"
                  className="accent-primary"
                  checked={provisions === 'standard'}
                  onChange={() => setProvisions('standard')}
                />
                {strings.prep.provisionsStandard}
              </label>
              <label className="flex cursor-pointer items-center gap-space-sm text-sm">
                <input
                  type="radio"
                  name="provisions"
                  className="accent-primary"
                  checked={provisions === 'short'}
                  onChange={() => setProvisions('short')}
                />
                {strings.prep.provisionsShort}
              </label>
            </fieldset>

            {!canAfford && (
              <p className="text-xs text-error">
                {strings.common.coins}: {game.cash} / {totalSortieCost}
              </p>
            )}

            <Button
              size={ButtonSize.Large}
              width={ButtonWidth.Block}
              icon="navigation"
              disabled={!canAfford}
              onClick={handleCastOff}
            >
              {strings.prep.castOff} ({totalSortieCost} {strings.common.coins})
            </Button>
          </div>
        </RegisterCard>
      </aside>
    </div>
  )
}
