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

const PIN_DETAILS: Record<number, { name: string; material: string; spec: string; note: string }> =
  {
    1: {
      name: 'Scafo & Fasciame in Rovere',
      material: 'Rovere di Murano curvato a fuoco, pece d’Istria e stoppa',
      spec: 'Lunghezza 9.80 m • Baglio 2.65 m • Chiglia piatta lagunare',
      note: 'Robusta struttura a costole serrate concepita per resistere alle mareggiate dell’Alto Adriatico.',
    },
    2: {
      name: 'Armo Vele al Terzo (Olona di Canapa)',
      material: 'Olona di canapa tessuta, concia a terra rossa e corteccia di pino',
      spec: 'Superficie 58 m² • Randa e trinchetto • Terzaroli doppi',
      note: 'Manovra veloce adatta a risalire il vento nei canali e farsi riconoscere tra i banchi di nebbia.',
    },
    3: {
      name: 'Timone a Spada, Sartie & Manovre',
      material: 'Pala in olmo massiccio, bozzelli in bosso, cavi canapa ritorta',
      spec: 'Pescaggio variabile 0.45 m - 1.35 m rialzabile a paranco',
      note: 'La pala funge da deriva mobile impedendo lo scarroccio su fondali sabbiosi bassi.',
    },
    4: {
      name: 'Attrezzatura di Coperta & Reti',
      material: 'Reti coccia/posta in canapa, sugheri d’olivo, piombi costieri',
      spec: 'Verricello prodiero a leva • Stiva capienza 35-50 casse',
      note: 'Manutenzione periodica necessaria per evitare che l’attrito dei fondali laceri le maglie.',
    },
  }

export function SqueroBlueprint({
  activePin,
  onSelectPin,
  hullCond,
  sailCond,
  riggingCond,
  gearCond,
}: SqueroBlueprintProps): JSX.Element {
  const game = useGameStore((s) => s.game)
  const sail = game.sail
  const hi = game.boat.hi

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

  const baseLabel = sailColorLabel(sail.baseColor)
  const stripeLabel = sailColorLabel(sail.patternColor)
  const symbolLabel = sailSymbolLabel(sail.symbol)
  const sailDescription = `Vele al Terzo: ${baseLabel} & ${stripeLabel} • ${symbolLabel}`

  const selectedDetail = activePin !== null ? PIN_DETAILS[activePin] : null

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
            <TeresinaBoatSvg sail={sail} activePin={activePin} />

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

      {selectedDetail && (
        <Card tone={CardTone.Plain} className="stack border border-primary-container/40">
          <div className="row items-start">
            <div className="flex items-center gap-space-sm">
              <span
                className={`hotspot !static !translate-x-0 !translate-y-0 ${PINS.find((p) => p.id === activePin)?.colorClass}`}
              >
                {activePin}
              </span>
              <div>
                <span className="kicker">Perizia di Bottega • Mastro Gigi</span>
                <h4 className="font-grotesk font-bold text-base">{selectedDetail.name}</h4>
              </div>
            </div>
            <Chip tone={ChipTone.Primary} icon="architecture">
              Punto {activePin}
            </Chip>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-space-sm text-xs">
            <div className="p-space-xs rounded bg-surface-container-low">
              <span className="muted block">Materiali & Lavorazione:</span>
              <strong className="text-on-surface">{selectedDetail.material}</strong>
            </div>
            <div className="p-space-xs rounded bg-surface-container-low">
              <span className="muted block">Dimensioni & Specifiche:</span>
              <strong className="text-on-surface">{selectedDetail.spec}</strong>
            </div>
          </div>

          <p className="quote text-xs text-on-surface-variant">&quot;{selectedDetail.note}&quot;</p>
        </Card>
      )}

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
            <span className="num text-lg font-bold">{authPct}% Orig.</span>
          </div>
          <MeterRow label="Autenticità" value={authPct} />
          <div className="row text-xs text-on-surface-variant">
            <span>
              Rischio: <strong>{authPct > 70 ? 'Minimo' : 'Attenzione'}</strong>
            </span>
            <span className="font-bold">Valore: {shipValuation} L.</span>
          </div>
        </Card>
      </div>
    </div>
  )
}
