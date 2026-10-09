/**
 * Squero Blueprint subcomponent.
 * Boat drawing with diagnostic pins and condition gauges.
 */

import { Card, CardTone, Chip, ChipTone, Icon, MeterRow, MeterTone } from '../../components/kit.js'
import { PLATE_IMG_PROPS } from '../../plateProps.js'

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

const BOAT_ELEVATION_IMAGE_SRC = '/assets/illustrations/teresina_elevation_profile.webp'

const PINS: Pin[] = [
  { id: 1, left: '52%', top: '80%', title: 'Punto 1: Scafo in Rovere & Fasciame' },
  { id: 2, left: '35%', top: '38%', title: 'Punto 2: Vele al Terzo' },
  { id: 3, left: '10%', top: '75%', title: 'Punto 3: Manovre, Timone & Sartie' },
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
  return (
    <div className="stack">
      <Card className="stack">
        <div className="row">
          <Chip tone={ChipTone.Primary} icon="architecture">
            Vele al Terzo: Ocra & Rosso Terracotta
          </Chip>
          <Chip tone={ChipTone.Neutral} icon="straighten">
            Scala 1:25
          </Chip>
        </div>

        <div className="canvas-viewport !h-auto flex justify-center p-space-md">
          {/* Elevation profile illustration with interactive diagnostic hotspots */}
          <div className="relative w-full max-w-4xl aspect-plate">
            <img
              src={BOAT_ELEVATION_IMAGE_SRC}
              alt="Profilo di elevazione Bragozzo Teresina"
              className="plate-img"
              {...PLATE_IMG_PROPS}
            />

            {PINS.map((pin) => (
              <button
                key={pin.id}
                type="button"
                className={`hotspot ${activePin === pin.id ? 'ring-4 ring-primary-fixed-dim' : ''}`}
                style={{ left: pin.left, top: pin.top }}
                title={pin.title}
                aria-label={pin.title}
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
