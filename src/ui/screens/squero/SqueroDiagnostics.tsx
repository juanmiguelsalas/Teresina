/**
 * Squero Diagnostics subcomponent.
 * Structural wear cards with intervention buttons.
 */

import { Button, ButtonSize, ButtonVariant, Card, Meter, MeterTone } from '../../components/kit.js'

type RepairPart = 'hull' | 'sails' | 'rigging' | 'gear'

export interface SqueroDiagnosticsProps {
  activePin: number | null
  hullCond: number
  sailCond: number
  riggingCond: number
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
  children,
}: PartCardProps): JSX.Element {
  return (
    <Card className={`stack ${active ? 'ring-2 ring-primary-container' : ''}`}>
      <div className="row items-start">
        <div className="flex items-center gap-space-sm">
          <span className="hotspot !static !translate-x-0 !translate-y-0">{pin}</span>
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
  onRepair,
  onOpenSailEditor,
}: SqueroDiagnosticsProps): JSX.Element {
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
        tone={MeterTone.Warn}
      >
        <Button
          size={ButtonSize.Small}
          onClick={() => {
            onRepair('hull', 2)
          }}
        >
          Riparazione (2 Monete)
        </Button>
        <Button
          variant={ButtonVariant.Secondary}
          size={ButtonSize.Small}
          onClick={() => {
            onRepair('hull', 1)
          }}
        >
          Rattoppo (1 Moneta)
        </Button>
      </PartCard>

      <PartCard
        pin={2}
        active={activePin === 2}
        title="Vele al Terzo (Olona di Canapa)"
        subtitle="Trattamento terra rossa e scorza di pino"
        value={sailCond}
        note="Nessuno strappo"
        tone={MeterTone.Primary}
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
      >
        <span className="muted">
          Perno timone: <strong className="text-on-surface">Saldo</strong>
        </span>
        <Button
          size={ButtonSize.Small}
          onClick={() => {
            onRepair('rigging', 1)
          }}
        >
          Trincatura (1 Moneta)
        </Button>
      </PartCard>
    </div>
  )
}
