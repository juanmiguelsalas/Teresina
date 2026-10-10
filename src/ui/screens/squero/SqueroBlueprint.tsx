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
}

const PINS: readonly Pin[] = [
  { id: 1, left: '50%', top: '82%', title: 'Punto 1: Scafo in Rovere & Fasciame' },
  { id: 2, left: '31%', top: '25%', title: 'Punto 2: Vele al Terzo' },
  { id: 3, left: '14%', top: '76%', title: 'Punto 3: Manovre, Timone & Sartie' },
  { id: 4, left: '58%', top: '71%', title: 'Punto 4: Attrezzi & Rete da Pesca' },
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
                className={`hotspot ${activePin === pin.id ? 'ring-4 ring-primary-fixed-dim' : ''}`}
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

        <p className="muted flex items-center gap-space-xs">
          <Icon name="location_on" className="text-[16px]" />
          Rilevamento: Squero San Rocco • Chioggia
        </p>
      </Card>

      <div className="grid-cards-2">
        <Card className="stack">
          <MeterRow label="Scafo Legno" value={hullCond} />
          <MeterRow label="Timone & Cavi" value={riggingCond} tone={MeterTone.Blue} />
          <MeterRow label="Armo Vele" value={sailCond} tone={MeterTone.Warn} />
          <MeterRow label="Attrezzatura" value={gearCond} tone={MeterTone.Blue} />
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
