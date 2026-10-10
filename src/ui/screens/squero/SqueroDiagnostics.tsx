/**
 * Squero Diagnostics subcomponent.
 * Structural wear cards with intervention buttons.
 */

import { Button, ButtonSize, ButtonVariant, Card, Meter, MeterTone } from '../../components/kit.js'
import { netCost, quoteRepair } from '../../../core/squero.js'
import type { EraId } from '../../../core/types.js'

type RepairPart = 'hull' | 'sails' | 'rigging' | 'gear'

const REPAIR_POINTS = 10

export interface SqueroDiagnosticsProps {
  activePin: number | null
  hullCond: number
  sailCond: number
  riggingCond: number
  gearCond?: number
  era?: EraId
  squeroRep?: number
  onRepair: (part: RepairPart, costCoins: number) => void
  onOpenSailEditor: () => void
}

interface PartCardProps {
  pin: number
  active: boolean
  title: string
  subtitle: string
  value: number
  note: string
  tone: MeterTone
  pinColorClass: string
  children: React.ReactNode
}

function PartCard({
  pin,
  active,
  title,
  subtitle,
  value,
  note,
  tone,
  pinColorClass,
  children,
}: PartCardProps): JSX.Element {
  return (
    <Card className={`stack ${active ? 'ring-2 ring-primary-container' : ''}`}>
      <div className="row items-start">
        <div className="flex items-center gap-space-sm">
          <span className={`hotspot !static !translate-x-0 !translate-y-0 ${pinColorClass}`}>
            {pin}
          </span>
          <div>
            <h3 className="font-grotesk text-sm font-bold">{title}</h3>
            <p className="muted">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="num text-lg font-bold">{value}%</span>
          <span className="text-xs text-on-surface-variant">{note}</span>
        </div>
      </div>

      <Meter value={value} tone={tone} label={title} />

      <div className="flex flex-wrap items-center justify-between gap-space-sm">{children}</div>
    </Card>
  )
}

export function SqueroDiagnostics({
  activePin,
  hullCond,
  sailCond,
  riggingCond,
  gearCond = 88,
  era = 'e1',
  squeroRep = 50,
  onRepair,
  onOpenSailEditor,
}: SqueroDiagnosticsProps): JSX.Element {
  const hullTradCost = quoteRepair(era, 'traditional', 'hull', REPAIR_POINTS, squeroRep).coins
  const hullQuickCost = quoteRepair(era, 'quick', 'hull', REPAIR_POINTS, squeroRep).coins
  const riggingCost = quoteRepair(era, 'quick', 'rigging', REPAIR_POINTS, squeroRep).coins
  const gearTradCost = quoteRepair(era, 'traditional', 'gear', REPAIR_POINTS, squeroRep).coins
  const gearNetCost = netCost(era)

  return (
    <div className="stack">
      <h2 className="section-heading">Diagnostica & Servizi di Bottega</h2>

      <PartCard
        pin={1}
        active={activePin === 1}
        title="Scafo in Rovere & Fasciame"
        subtitle="Legname di Murano con chiodatura in rame battuto"
        value={hullCond}
        note="Usura: +1.2%/uscita"
        tone={MeterTone.Primary}
        pinColorClass="bg-primary-container text-white"
      >
        <Button
          size={ButtonSize.Small}
          onClick={() => {
            onRepair('hull', hullTradCost)
          }}
        >
          Riparazione ({hullTradCost} Monete)
        </Button>
        <Button
          variant={ButtonVariant.Secondary}
          size={ButtonSize.Small}
          onClick={() => {
            onRepair('hull', hullQuickCost)
          }}
        >
          Rattoppo ({hullQuickCost} Monete)
        </Button>
      </PartCard>

      <PartCard
        pin={2}
        active={activePin === 2}
        title="Vele al Terzo (Olona di Canapa)"
        subtitle="Trattamento terra rossa e scorza di pino"
        value={sailCond}
        note="Nessuno strappo"
        tone={MeterTone.Ochre}
        pinColorClass="bg-ochre text-surface"
      >
        <span className="muted">
          Segno: <strong className="text-on-surface">Ruota Solare Scarpa</strong>
        </span>
        <Button
          variant={ButtonVariant.Secondary}
          size={ButtonSize.Small}
          icon="palette"
          onClick={onOpenSailEditor}
        >
          Araldica Vele
        </Button>
      </PartCard>

      <PartCard
        pin={3}
        active={activePin === 3}
        title="Manovre, Timone & Sartie"
        subtitle="Timone mobile da laguna, canapa ritorta e bozzelli"
        value={riggingCond}
        note="Tensione salda"
        tone={MeterTone.Blue}
        pinColorClass="bg-tertiary-container text-white"
      >
        <span className="muted">
          Perno timone: <strong className="text-on-surface">Saldo</strong>
        </span>
        <Button
          size={ButtonSize.Small}
          onClick={() => {
            onRepair('rigging', riggingCost)
          }}
        >
          Trincatura ({riggingCost} Monete)
        </Button>
      </PartCard>

      <PartCard
        pin={4}
        active={activePin === 4}
        title="Attrezzi & Rete da Pesca"
        subtitle="Rete da posta / Coccia / Rapido"
        value={gearCond}
        note={gearCond < 20 ? 'Compromessa: richiede sostituzione' : 'Usura: 3 pt/calata'}
        tone={gearCond < 20 ? MeterTone.Warn : MeterTone.Teal}
        pinColorClass="bg-tertiary text-white"
      >
        <Button
          size={ButtonSize.Small}
          disabled={gearCond >= 100}
          onClick={() => {
            onRepair('gear', gearTradCost)
          }}
        >
          Rammendo ({gearTradCost} Monete)
        </Button>
        <Button
          variant={ButtonVariant.Secondary}
          size={ButtonSize.Small}
          onClick={() => {
            onRepair('gear', gearNetCost)
          }}
        >
          Nuova Rete ({gearNetCost} Monete)
        </Button>
      </PartCard>
    </div>
  )
}
