/**
 * Squero Blueprint subcomponent.
 * Displays technical SVG line drawing of Teresina with dynamic heraldic sails.
 */

import { useGameStore } from '../../../app/store.js'
import { Card, CardTone, Chip, ChipTone, Icon, MeterRow, MeterTone } from '../../components/kit.js'
import { sailColorLabel, sailSymbolLabel } from './heraldic.js'
import { TeresinaBoatSvg } from './TeresinaBoatSvg.js'

export interface SqueroBlueprintProps {
  activePin: number | null
  onSelectPin: (pin: number) => void
  hullCond: number
  sailCond: number
  riggingCond: number
  gearCond: number
}

interface Pin {
  id: number
  left: string
  top: string
  title: string
  colorClass: string
  label: string
}

const PINS: readonly Pin[] = [
  {
    id: 1,
    left: '50%',
    top: '82%',
    title: 'Punto 1: Scafo in Rovere & Fasciame',
    colorClass: 'bg-primary-container text-white',
    label: 'Scafo Legno',
  },
  {
    id: 2,
    left: '31%',
    top: '25%',
    title: 'Punto 2: Vele al Terzo',
    colorClass: 'bg-ochre text-surface',
    label: 'Armo Vele',
  },
  {
    id: 3,
    left: '14%',
    top: '76%',
    title: 'Punto 3: Manovre, Timone & Sartie',
    colorClass: 'bg-tertiary-container text-white',
    label: 'Timone & Cavi',
  },
  {
    id: 4,
    left: '58%',
    top: '71%',
    title: 'Punto 4: Attrezzi & Rete da Pesca',
    colorClass: 'bg-tertiary text-white',
    label: 'Attrezzatura',
  },
]

const ORIGINALITY_PCT = 94

export function SqueroBlueprint({
  activePin,
  onSelectPin,
  hullCond,
  sailCond,
  riggingCond,
  gearCond,
}: SqueroBlueprintProps): JSX.Element {
  const sail = useGameStore((s) => s.game.sail)

  const baseLabel = sailColorLabel(sail.baseColor)
  const stripeLabel = sailColorLabel(sail.patternColor)
  const symbolLabel = sailSymbolLabel(sail.symbol)
  const sailDescription = `Vele al Terzo: ${baseLabel} & ${stripeLabel} • ${symbolLabel}`

  return (
    <div className="stack">
      <Card className="stack">
        <div className="row">
          <Chip tone={ChipTone.Primary} icon="architecture">
            {sailDescription}
          </Chip>
          <Chip tone={ChipTone.Neutral} icon="straighten">
            Scala 1:25
          </Chip>
        </div>

        <div className="canvas-viewport !h-auto flex justify-center p-space-md">
          {/* Blueprint technical SVG with interactive diagnostic hotspots */}
          <div className="relative w-full max-w-4xl aspect-plate">
            <TeresinaBoatSvg sail={sail} />

            {PINS.map((pin) => (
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
            {PINS.map((pin) => (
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
            Squero San Rocco • Chioggia
          </p>
        </div>
      </Card>

      <div className="grid-cards-2">
        <Card className="stack">
          <MeterRow label="Scafo Legno" value={hullCond} tone={MeterTone.Primary} />
          <MeterRow label="Armo Vele" value={sailCond} tone={MeterTone.Ochre} />
          <MeterRow label="Timone & Cavi" value={riggingCond} tone={MeterTone.Blue} />
          <MeterRow label="Attrezzatura" value={gearCond} tone={MeterTone.Teal} />
        </Card>

        <Card tone={CardTone.Inset} className="stack">
          <div className="row">
            <h3 className="section-label">Barometro di Cantiere</h3>
            <span className="num text-lg font-bold">{ORIGINALITY_PCT}% Orig.</span>
          </div>
          <MeterRow label="Autenticità" value={ORIGINALITY_PCT} />
          <div className="row text-xs text-on-surface-variant">
            <span>
              Rischio: <strong>Minimo</strong>
            </span>
            <span className="font-bold">Valore: 850 L.</span>
          </div>
        </Card>
      </div>
    </div>
  )
}
