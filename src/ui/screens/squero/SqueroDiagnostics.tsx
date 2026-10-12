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
import { ENGINE } from '../../../core/balance.js'
import type { ComponentId, EraId } from '../../../core/types.js'
import { SqueroPaymentMethod, SqueroWorkMode, useGameStore } from '../../../app/store.js'
import { useTranslation } from '../../../i18n/index.js'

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
  const { strings } = useTranslation()
  const sq = strings.squero.diagnostics
  const common = strings.common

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

  // The label and the charge must read the same quote: the store recomputes the
  // engine price from `quoteRepair`, so a hardcoded label would drift from it.
  const engineMaint = quoteRepair(era, 'traditional', 'engine', REPAIR_POINTS, squeroRep)

  const handleAction = (part: ComponentId, mode: SqueroWorkMode, cost: number): void => {
    if (onSqueroWork) {
      onSqueroWork({
        component: part,
        mode,
        payment,
        points: REPAIR_POINTS,
      })
      return
    }

    if (part !== 'engine' && part !== 'paint') {
      onRepair(part, cost)
    }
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
        <h2 className="section-heading">{sq.title}</h2>

        {/* Payment mode selector: Cash vs Squero Credit */}
        <div className="flex items-center gap-space-xs text-xs">
          <span className="muted">{sq.paymentLabel}</span>
          <Button
            size={ButtonSize.Small}
            variant={
              payment === SqueroPaymentMethod.Cash ? ButtonVariant.Primary : ButtonVariant.Secondary
            }
            onClick={() => {
              setPayment(SqueroPaymentMethod.Cash)
            }}
          >
            {sq.cashLabel} ({game.cash} {common.coins})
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
            {sq.creditLabel} ({creditAvail} {common.coins})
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
            {sq.creditNote}
          </span>
          <Chip tone={ChipTone.Teal}>{sq.creditActive}</Chip>
        </Card>
      )}

      {/* Point 1: Hull */}
      <PartCard
        pin={1}
        active={activePin === 1}
        title={sq.hullTitle}
        subtitle={sq.hullSubtitle}
        value={hullCond}
        note={sq.wearRate}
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
            {sq.repairBtn} ({hullTrad.coins} {common.coins} • {hullTrad.days} {sq.daysShort})
          </Button>
          <Button
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            disabled={hullCond >= 100}
            onClick={() => {
              handleAction('hull', SqueroWorkMode.Quick, hullQuick.coins)
            }}
          >
            {sq.patchBtn} ({hullQuick.coins} {common.coins} • 0 {sq.daysShort})
          </Button>
        </div>
        <span className="text-xs text-on-surface-variant">
          {sq.historicalIntegrity} <strong>{game.boat.hi.hull ?? 100}%</strong>
        </span>
      </PartCard>

      {/* Point 2: Sails */}
      <PartCard
        pin={2}
        active={activePin === 2}
        title={sq.sailsTitle}
        subtitle={sq.sailsSubtitle}
        value={sailCond}
        note={sailCond < 70 ? sq.sailsNoteWorn : sq.sailsNoteOk}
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
            {sq.rethreadBtn} ({sailTrad.coins} {common.coins} • {sailTrad.days} {sq.daysShort})
          </Button>
          <Button
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            disabled={sailCond >= 100}
            onClick={() => {
              handleAction('sails', SqueroWorkMode.Quick, sailQuick.coins)
            }}
          >
            {sq.patchBtn} ({sailQuick.coins} {common.coins} • 0 {sq.daysShort})
          </Button>
          <Button
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            icon="palette"
            onClick={onOpenSailEditor}
          >
            {strings.squero.log.customizeSails}
          </Button>
        </div>
        <span className="text-xs text-on-surface-variant">
          {sq.historicalIntegrity} <strong>{game.boat.hi.sails ?? 100}%</strong>
        </span>
      </PartCard>

      {/* Point 3: Rigging and rudder */}
      <PartCard
        pin={3}
        active={activePin === 3}
        title={sq.riggingTitle}
        subtitle={sq.riggingSubtitle}
        value={riggingCond}
        note={sq.riggingNote}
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
            {sq.overhaulBtn} ({riggingTrad.coins} {common.coins} • {riggingTrad.days} {sq.daysShort}
            )
          </Button>
          <Button
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            disabled={riggingCond >= 100}
            onClick={() => {
              handleAction('rigging', SqueroWorkMode.Quick, riggingQuick.coins)
            }}
          >
            {sq.bindBtn} ({riggingQuick.coins} {common.coins} • 0 {sq.daysShort})
          </Button>
        </div>
        <span className="text-xs text-on-surface-variant">
          {sq.rudderPin} <strong className="text-on-surface">{sq.rudderFirm}</strong>
        </span>
      </PartCard>

      {/* Point 4: Gear and nets */}
      <PartCard
        pin={4}
        active={activePin === 4}
        title={sq.gearTitle}
        subtitle={sq.gearSubtitle}
        value={gearCond}
        note={gearCond < 20 ? sq.gearNoteBad : sq.gearNoteOk}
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
            {sq.mendingBtn} ({gearTrad.coins} {common.coins})
          </Button>
          <Button
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            onClick={handleNetReplace}
          >
            {sq.newNetBtn} ({gearNewCost} {common.coins})
          </Button>
        </div>
        <span className="text-xs text-on-surface-variant">
          {sq.netLabel}{' '}
          <strong className="text-on-surface">{gearCond < 62 ? sq.netWarn : sq.netGood}</strong>
        </span>
      </PartCard>

      {/* Motore Entrobordo (Era II, III, IV) */}
      {isMotorEra && (
        <Card className="stack border border-outline-variant/40">
          <div className="row items-start">
            <div className="flex items-center gap-space-sm">
              <Icon name="engineering" className="text-[28px] text-tertiary" />
              <div>
                <h3 className="font-grotesk text-sm font-bold">{sq.engineTitle}</h3>
                <p className="muted">{sq.engineDesc}</p>
              </div>
            </div>
            <Chip tone={hasEngine ? ChipTone.Primary : ChipTone.Neutral}>
              {hasEngine ? sq.engineInstalled : sq.engineNone}
            </Chip>
          </div>

          {hasEngine ? (
            <>
              <Meter value={actualEngineCond} tone={MeterTone.Blue} label={sq.engineCond} />
              <div className="row justify-between text-xs">
                <span className="muted">{sq.enginePartsNote}</span>
                <Button
                  size={ButtonSize.Small}
                  disabled={actualEngineCond >= 100}
                  onClick={() => {
                    handleAction('engine', SqueroWorkMode.Traditional, engineMaint.coins)
                  }}
                >
                  {sq.engineMaintBtn} ({engineMaint.coins} {common.coins})
                </Button>
              </div>
            </>
          ) : (
            <div className="row flex-wrap items-center justify-between text-xs pt-space-xs">
              <span className="muted">{sq.engineModernizeNote}</span>
              <Button
                size={ButtonSize.Small}
                onClick={() => {
                  if (onInstallEngine) {
                    onInstallEngine(SqueroWorkMode.Traditional)
                  }
                }}
              >
                {sq.engineInstallBtn} ({ENGINE.installCost} {common.coins})
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
