/**
 * Squero Diagnostics subcomponent.
 * Structural wear cards with traditional vs quick intervention modes,
 * cash vs credit payments, and engine maintenance for later eras.
 */

import { useState } from 'react'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  Meter,
  MeterTone,
} from '../../components/kit.js'
import { netCost, quoteRepair, squeroCreditAvailable } from '../../../core/squero.js'
import type { ComponentId, EraId } from '../../../core/types.js'
import { SqueroPaymentMethod, SqueroWorkMode, useGameStore } from '../../../app/store.js'

type RepairPart = 'hull' | 'sails' | 'rigging' | 'gear'

const REPAIR_POINTS = 10

export interface SqueroDiagnosticsProps {
  activePin: number | null
  hullCond: number
  sailCond: number
  riggingCond: number
  gearCond?: number
  engineCond?: number
  era?: EraId
  squeroRep?: number
  onRepair: (part: RepairPart, costCoins: number) => void
  onSqueroWork?: (input: {
    component: ComponentId
    mode: SqueroWorkMode
    payment: SqueroPaymentMethod
    points?: number
  }) => void
  onInstallEngine?: (mode: SqueroWorkMode) => void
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
  engineCond,
  era = 'e1',
  squeroRep = 50,
  onRepair,
  onSqueroWork,
  onInstallEngine,
  onOpenSailEditor,
}: SqueroDiagnosticsProps): JSX.Element {
  const game = useGameStore((s) => s.game)
  const [payment, setPayment] = useState<SqueroPaymentMethod>(SqueroPaymentMethod.Cash)

  const creditAvail = squeroCreditAvailable(game)
  const isMotorEra = era !== 'prologue' && era !== 'e1'
  const hasEngine = game.boat.hasEngine
  const actualEngineCond = engineCond ?? game.boat.condition.engine ?? 100

  // Quotes for each part
  const hullTrad = quoteRepair(era, 'traditional', 'hull', REPAIR_POINTS, squeroRep)
  const hullQuick = quoteRepair(era, 'quick', 'hull', REPAIR_POINTS, squeroRep)

  const sailTrad = quoteRepair(era, 'traditional', 'sails', REPAIR_POINTS, squeroRep)
  const sailQuick = quoteRepair(era, 'quick', 'sails', REPAIR_POINTS, squeroRep)

  const riggingTrad = quoteRepair(era, 'traditional', 'rigging', REPAIR_POINTS, squeroRep)
  const riggingQuick = quoteRepair(era, 'quick', 'rigging', REPAIR_POINTS, squeroRep)

  const gearTrad = quoteRepair(era, 'traditional', 'gear', REPAIR_POINTS, squeroRep)
  const gearNewCost = netCost(era)

  const handleAction = (part: RepairPart, mode: SqueroWorkMode, cost: number): void => {
    if (onSqueroWork) {
      onSqueroWork({
        component: part,
        mode,
        payment,
        points: REPAIR_POINTS,
      })
      return
    }

    onRepair(part, cost)
  }

  const handleNetReplace = (): void => {
    if (onSqueroWork) {
      onSqueroWork({
        component: 'gear',
        mode: SqueroWorkMode.Traditional,
        payment,
      })
      return
    }

    onRepair('gear', gearNewCost)
  }

  return (
    <div className="stack">
      <div className="row flex-wrap items-center justify-between">
        <h2 className="section-heading">Diagnostica & Servizi di Bottega</h2>

        {/* Payment mode selector: Cash vs Squero Credit */}
        <div className="flex items-center gap-space-xs text-xs">
          <span className="muted">Pagamento:</span>
          <Button
            size={ButtonSize.Small}
            variant={
              payment === SqueroPaymentMethod.Cash ? ButtonVariant.Primary : ButtonVariant.Secondary
            }
            onClick={() => {
              setPayment(SqueroPaymentMethod.Cash)
            }}
          >
            Contanti ({game.cash} M.)
          </Button>
          <Button
            size={ButtonSize.Small}
            variant={
              payment === SqueroPaymentMethod.Credit
                ? ButtonVariant.Primary
                : ButtonVariant.Secondary
            }
            disabled={creditAvail <= 0}
            onClick={() => {
              setPayment(SqueroPaymentMethod.Credit)
            }}
          >
            Fido Squero ({creditAvail} M.)
          </Button>
        </div>
      </div>

      {payment === SqueroPaymentMethod.Credit && (
        <Card
          tone={CardTone.Inset}
          className="row items-center justify-between py-space-xs text-xs"
        >
          <span className="flex items-center gap-space-xs">
            <Icon name="receipt_long" className="text-[18px] text-tertiary" />
            Lavorazioni finanziate tramite Cambiale di Squero con scadenza stagionale.
          </span>
          <Chip tone={ChipTone.Teal}>Fido Attivo</Chip>
        </Card>
      )}

      {/* Punto 1: Scafo */}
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
        <div className="flex flex-wrap items-center gap-space-xs">
          <Button
            size={ButtonSize.Small}
            disabled={hullCond >= 100}
            onClick={() => {
              handleAction('hull', SqueroWorkMode.Traditional, hullTrad.coins)
            }}
          >
            Riparazione ({hullTrad.coins} M. • {hullTrad.days} gg)
          </Button>
          <Button
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            disabled={hullCond >= 100}
            onClick={() => {
              handleAction('hull', SqueroWorkMode.Quick, hullQuick.coins)
            }}
          >
            Rattoppo ({hullQuick.coins} M. • 0 gg)
          </Button>
        </div>
        <span className="text-xs text-on-surface-variant">
          Integrità storica: <strong>{game.boat.hi.hull ?? 100}%</strong>
        </span>
      </PartCard>

      {/* Punto 2: Vele */}
      <PartCard
        pin={2}
        active={activePin === 2}
        title="Vele al Terzo (Olona di Canapa)"
        subtitle="Trattamento terra rossa e scorza di pino"
        value={sailCond}
        note={sailCond < 70 ? 'Usura sensibile' : 'Nessuno strappo'}
        tone={MeterTone.Ochre}
        pinColorClass="bg-ochre text-surface"
      >
        <div className="flex flex-wrap items-center gap-space-xs">
          <Button
            size={ButtonSize.Small}
            disabled={sailCond >= 100}
            onClick={() => {
              handleAction('sails', SqueroWorkMode.Traditional, sailTrad.coins)
            }}
          >
            Ricucitura ({sailTrad.coins} M. • {sailTrad.days} gg)
          </Button>
          <Button
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            disabled={sailCond >= 100}
            onClick={() => {
              handleAction('sails', SqueroWorkMode.Quick, sailQuick.coins)
            }}
          >
            Rattoppo ({sailQuick.coins} M. • 0 gg)
          </Button>
          <Button
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            icon="palette"
            onClick={onOpenSailEditor}
          >
            Araldica Vele
          </Button>
        </div>
        <span className="text-xs text-on-surface-variant">
          Integrità storica: <strong>{game.boat.hi.sails ?? 100}%</strong>
        </span>
      </PartCard>

      {/* Punto 3: Manovre e Timone */}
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
        <div className="flex flex-wrap items-center gap-space-xs">
          <Button
            size={ButtonSize.Small}
            disabled={riggingCond >= 100}
            onClick={() => {
              handleAction('rigging', SqueroWorkMode.Traditional, riggingTrad.coins)
            }}
          >
            Revisione ({riggingTrad.coins} M. • {riggingTrad.days} gg)
          </Button>
          <Button
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            disabled={riggingCond >= 100}
            onClick={() => {
              handleAction('rigging', SqueroWorkMode.Quick, riggingQuick.coins)
            }}
          >
            Trincatura ({riggingQuick.coins} M. • 0 gg)
          </Button>
        </div>
        <span className="text-xs text-on-surface-variant">
          Perno timone: <strong className="text-on-surface">Saldo</strong>
        </span>
      </PartCard>

      {/* Punto 4: Attrezzi e Reti */}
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
        <div className="flex flex-wrap items-center gap-space-xs">
          <Button
            size={ButtonSize.Small}
            disabled={gearCond >= 100}
            onClick={() => {
              handleAction('gear', SqueroWorkMode.Traditional, gearTrad.coins)
            }}
          >
            Rammendo ({gearTrad.coins} M.)
          </Button>
          <Button
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            onClick={handleNetReplace}
          >
            Nuova Rete ({gearNewCost} M.)
          </Button>
        </div>
        <span className="text-xs text-on-surface-variant">
          Rete:{' '}
          <strong className="text-on-surface">
            {gearCond < 62 ? 'Consigliata nuova' : 'In servizio'}
          </strong>
        </span>
      </PartCard>

      {/* Motore Entrobordo (Era II, III, IV) */}
      {isMotorEra && (
        <Card className="stack border border-outline-variant/40">
          <div className="row items-start">
            <div className="flex items-center gap-space-sm">
              <Icon name="engineering" className="text-[28px] text-tertiary" />
              <div>
                <h3 className="font-grotesk text-sm font-bold">
                  Propulsione a Motore Ansaldo Diesel
                </h3>
                <p className="muted">
                  Motorizzazione ausiliaria per calma piatta e rientro controcorrente
                </p>
              </div>
            </div>
            <Chip tone={hasEngine ? ChipTone.Primary : ChipTone.Neutral}>
              {hasEngine ? 'Installato' : 'Non Presente'}
            </Chip>
          </div>

          {hasEngine ? (
            <>
              <Meter value={actualEngineCond} tone={MeterTone.Blue} label="Condizione Motore" />
              <div className="row justify-between text-xs">
                <span className="muted">Stato candele, pompa iniezione e asse elica.</span>
                <Button
                  size={ButtonSize.Small}
                  disabled={actualEngineCond >= 100}
                  onClick={() => {
                    handleAction('hull', SqueroWorkMode.Traditional, 25)
                  }}
                >
                  Manutenzione Motore (25 M.)
                </Button>
              </div>
            </>
          ) : (
            <div className="row flex-wrap items-center justify-between text-xs pt-space-xs">
              <span className="muted">
                Opportunità di ammodernamento: 180 Monete • Taglio madiere e montaggio asse elica.
              </span>
              <Button
                size={ButtonSize.Small}
                onClick={() => {
                  if (onInstallEngine) {
                    onInstallEngine(SqueroWorkMode.Traditional)
                  }
                }}
              >
                Installa Motore (180 M.)
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
