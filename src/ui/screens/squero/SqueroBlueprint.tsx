/**
 * Squero Blueprint subcomponent.
 * Displays technical SVG line drawing of Teresina with dynamic heraldic sails.
 */

import { useGameStore } from '../../../app/store.js'
import { Card, CardTone, Chip, ChipTone, Icon, MeterRow, MeterTone } from '../../components/kit.js'
import { useTranslation } from '../../../i18n/index.js'
import { fromSailColor, fromSailSymbol } from './heraldic.js'
import { TeresinaBoatSvg } from './TeresinaBoatSvg.js'
import { WindowPortal } from '../../components/WindowPortal.js'

export interface SqueroBlueprintProps {
  activePin: number | null
  onSelectPin: (pin: number) => void
  hullCond: number
  sailCond: number
  riggingCond: number
  gearCond: number
}

/** Pin geometry and colour only; every user-facing word comes from the catalog. */
interface PinPlacement {
  id: number
  left: string
  top: string
  colorClass: string
}

const PIN_PLACEMENTS: readonly PinPlacement[] = [
  { id: 1, left: '50%', top: '82%', colorClass: 'bg-primary-container text-white' },
  { id: 2, left: '31%', top: '25%', colorClass: 'bg-ochre text-surface' },
  { id: 3, left: '14%', top: '76%', colorClass: 'bg-tertiary-container text-white' },
  { id: 4, left: '58%', top: '71%', colorClass: 'bg-tertiary text-white' },
]

export function SqueroBlueprint({
  activePin,
  onSelectPin,
  hullCond,
  sailCond,
  riggingCond,
  gearCond,
}: SqueroBlueprintProps): JSX.Element {
  const game = useGameStore((s) => s.game)
  const { strings, t } = useTranslation()
  const bp = strings.squero.blueprint
  const sa = strings.sailEditor
  const common = strings.common
  const sail = game.sail
  const hi = game.boat.hi

  const pins = [
    {
      ...PIN_PLACEMENTS[0]!,
      title: bp.pin1Title,
      label: bp.pin1Label,
      detail: {
        name: bp.pin1Name,
        material: bp.pin1Material,
        spec: bp.pin1Spec,
        note: bp.pin1Note,
      },
    },
    {
      ...PIN_PLACEMENTS[1]!,
      title: bp.pin2Title,
      label: bp.pin2Label,
      detail: {
        name: bp.pin2Name,
        material: bp.pin2Material,
        spec: bp.pin2Spec,
        note: bp.pin2Note,
      },
    },
    {
      ...PIN_PLACEMENTS[2]!,
      title: bp.pin3Title,
      label: bp.pin3Label,
      detail: {
        name: bp.pin3Name,
        material: bp.pin3Material,
        spec: bp.pin3Spec,
        note: bp.pin3Note,
      },
    },
    {
      ...PIN_PLACEMENTS[3]!,
      title: bp.pin4Title,
      label: bp.pin4Label,
      detail: {
        name: bp.pin4Name,
        material: bp.pin4Material,
        spec: bp.pin4Spec,
        note: bp.pin4Note,
      },
    },
  ]

  const hiHull = hi.hull ?? 100
  const hiSails = hi.sails ?? 100
  const hiRigging = hi.rigging ?? 100

  // Calculate weighted authenticity according to §5.7.4
  const authPct = Math.min(
    100,
    Math.max(0, Math.round(hiHull * 0.45 + hiSails * 0.3 + hiRigging * 0.25)),
  )
  const condAvg = (hullCond + sailCond + riggingCond + gearCond) / 400
  const shipValuation = Math.round(500 + 400 * condAvg * (authPct / 100))

  // The chip names the livery in the active language: the words live in
  // `sailEditor`, keyed by the ids the heraldic module exposes.
  const baseId = fromSailColor(sail.baseColor)
  const stripeId = fromSailColor(sail.patternColor)
  const symbolId = fromSailSymbol(sail.symbol)
  const baseLabel = sa.palette[baseId]?.name ?? baseId
  const stripeLabel = sa.palette[stripeId]?.name ?? stripeId
  const symbolLabel = sa.emblems[symbolId]?.name ?? symbolId
  const sailDescription = t('squero.blueprint.sailSummary', {
    base: baseLabel,
    stripe: stripeLabel,
    symbol: symbolLabel,
  })

  const activePinData = activePin !== null ? pins.find((p) => p.id === activePin) : undefined

  return (
    <div className="stack">
      <Card className="stack">
        <div className="row">
          <Chip tone={ChipTone.Primary} icon="architecture">
            {sailDescription}
          </Chip>
          <Chip tone={ChipTone.Neutral} icon="straighten">
            {bp.scaleLabel}
          </Chip>
        </div>

        <div className="canvas-viewport--flat">
          {/* Blueprint technical SVG with interactive diagnostic hotspots */}
          <div className="relative w-full max-w-4xl aspect-plate">
            <TeresinaBoatSvg sail={sail} activePin={activePin} />
            <WindowPortal shape="rounded-rect" size="lg" position="center" />

            {pins.map((pin) => (
              <button
                key={pin.id}
                type="button"
                className={`hotspot ${pin.colorClass} ${activePin === pin.id ? 'ring-4 ring-primary-fixed-dim scale-110' : ''}`}
                style={{ left: pin.left, top: pin.top }}
                title={pin.title}
                aria-label={pin.title}
                aria-pressed={activePin === pin.id}
                onClick={() => {
                  onSelectPin(pin.id)
                }}
              >
                {pin.id}
              </button>
            ))}
          </div>
        </div>

        {/* Component color legend */}
        <div className="flex flex-wrap items-center justify-between gap-space-xs pt-space-xs border-t border-outline-variant/30 text-xs">
          <div className="flex flex-wrap items-center gap-space-sm">
            {pins.map((pin) => (
              <button
                key={pin.id}
                type="button"
                className={`flex items-center gap-space-xs px-space-xs py-0.5 rounded transition-colors hover:bg-surface-container ${
                  activePin === pin.id ? 'font-bold underline' : 'text-on-surface-variant'
                }`}
                onClick={() => {
                  onSelectPin(pin.id)
                }}
              >
                <span className={`w-3 h-3 rounded-full ${pin.colorClass}`} />
                <span>
                  {pin.id}. {pin.label}
                </span>
              </button>
            ))}
          </div>

          <p className="muted flex items-center gap-space-xs">
            <Icon name="location_on" className="text-[16px]" />
            {bp.yardLocation}
          </p>
        </div>
      </Card>

      {activePinData && (
        <Card tone={CardTone.Plain} className="stack border border-primary-container/40">
          <div className="row items-start">
            <div className="flex items-center gap-space-sm">
              <span
                className={`hotspot !static !translate-x-0 !translate-y-0 ${activePinData.colorClass}`}
              >
                {activePin}
              </span>
              <div>
                <span className="kicker">{bp.appraisalKicker}</span>
                <h4 className="font-grotesk font-bold text-base">{activePinData.detail.name}</h4>
              </div>
            </div>
            <Chip tone={ChipTone.Primary} icon="architecture">
              {t('squero.blueprint.pointLabel', { n: activePin ?? 0 })}
            </Chip>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-space-sm text-xs">
            <div className="p-space-xs rounded bg-surface-container-low">
              <span className="muted block">{bp.materialsHeading}</span>
              <strong className="text-on-surface">{activePinData.detail.material}</strong>
            </div>
            <div className="p-space-xs rounded bg-surface-container-low">
              <span className="muted block">{bp.specsHeading}</span>
              <strong className="text-on-surface">{activePinData.detail.spec}</strong>
            </div>
          </div>

          <p className="quote text-xs text-on-surface-variant">
            &quot;{activePinData.detail.note}&quot;
          </p>
        </Card>
      )}

      <div className="grid-cards-2">
        <Card className="stack">
          <MeterRow label={bp.pin1Label} value={hullCond} tone={MeterTone.Primary} />
          <MeterRow label={bp.pin2Label} value={sailCond} tone={MeterTone.Ochre} />
          <MeterRow label={bp.pin3Label} value={riggingCond} tone={MeterTone.Blue} />
          <MeterRow label={bp.pin4Label} value={gearCond} tone={MeterTone.Teal} />
        </Card>

        <Card tone={CardTone.Inset} className="stack">
          <div className="row">
            <h3 className="section-label">{bp.yardBarometer}</h3>
            <span className="num text-lg font-bold">
              {authPct}% {bp.authenticityLabel}
            </span>
          </div>
          <MeterRow label={bp.authenticityLabel} value={authPct} />
          <div className="row text-xs text-on-surface-variant">
            <span>
              {bp.riskLabel} <strong>{authPct > 70 ? bp.riskMinimal : bp.riskCaution}</strong>
            </span>
            <span className="font-bold">
              {bp.valueLabel} {shipValuation} {common.coins}
            </span>
          </div>
        </Card>
      </div>
    </div>
  )
}
