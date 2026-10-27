/**
 * Village land day screen (§4.3, §12.1).
 *
 * Ashore: rest the family at home, mend nets on the quay, inspect the squero,
 * repaint the boat, visit the trattoria, encounter NPC sails, manage hotel contracts.
 */

import { useCallback } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import type { TranslationDictionary } from '../../i18n/types.js'
import { charterOpen, charterSlate } from '../../core/harbor/passengers.js'
import { BALANCE } from '../../core/balance.js'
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
  SectionLabel,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

const HARBOR_IMAGE_SRC = '/assets/illustrations/portocanale_bellaria_1952.webp'

const REPAINT_COST = BALANCE.squero.repaintCost ?? 10

interface LandAction {
  id: string
  icon: string
  title: string
  desc: string
  btnLabel: string
  handler: () => void
  disabled?: boolean
  variant?: ButtonVariant
  extraInfo?: React.ReactNode
}

export function LandScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const finishDay = useGameStore((s) => s.finishDay)
  const restFamily = useGameStore((s) => s.restFamily)
  const mendGear = useGameStore((s) => s.mendGear)
  const visitFamily = useGameStore((s) => s.visitFamily)
  const repaintBoat = useGameStore((s) => s.repaintBoat)
  const visitNPCSail = useGameStore((s) => s.visitNPCSail)
  const manageHotelContracts = useGameStore((s) => s.manageHotelContracts)
  const landActionsLeft = useGameStore((s) => s.landActionsLeft)
  const charterTaken = useGameStore((s) => s.charterTaken)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const pushLandLog = useGameStore((s) => s.pushLandLog)
  const { strings } = useTranslation()

  // §5.17's quay: the desk is only in the day's list once the summer visitors
  // have found the village, and it shows what is still waiting there.
  const charter = charterOpen(game)
  const waiting = charter
    ? charterSlate(game.date).filter((id) => !charterTaken.some((ride) => ride.id === id)).length
    : 0

  const canRepaint = landActionsLeft > 0 && game.cash >= REPAINT_COST
  const canVisitTrattoria = landActionsLeft > 0 && game.reputation.village >= 40
  const canHotelContracts = landActionsLeft > 0 && game.era !== 'prologue' && game.era !== 'e1'
  const canNPCSail = landActionsLeft > 0

  const handleRest = useCallback((): void => {
    if (landActionsLeft <= 0) return
    restFamily()
    pushLandLog(strings.land.restLog)
  }, [landActionsLeft, restFamily, pushLandLog, strings.land.restLog])

  const handleMend = useCallback((): void => {
    if (landActionsLeft <= 0) return
    mendGear()
    pushLandLog(strings.land.mendLog)
  }, [landActionsLeft, mendGear, pushLandLog, strings.land.mendLog])

  const handleVisitFamily = useCallback((): void => {
    if (landActionsLeft <= 0) return
    visitFamily()
    pushLandLog(strings.land.visitFamilyLog)
  }, [landActionsLeft, visitFamily, pushLandLog, strings.land.visitFamilyLog])

  const handleRepaint = useCallback((): void => {
    if (!canRepaint) return
    repaintBoat()
    pushLandLog(strings.land.repaintLog)
  }, [canRepaint, repaintBoat, pushLandLog, strings.land.repaintLog])

  const handleNPCSail = useCallback((): void => {
    if (!canNPCSail) return
    visitNPCSail()
    pushLandLog(strings.land.npcSailLog)
  }, [canNPCSail, visitNPCSail, pushLandLog, strings.land.npcSailLog])

  const handleHotelContracts = useCallback((): void => {
    if (!canHotelContracts) return
    manageHotelContracts()
    pushLandLog(strings.land.hotelContractsLog)
  }, [canHotelContracts, manageHotelContracts, pushLandLog, strings.land.hotelContractsLog])

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

  // Define all available land actions
  const actions: LandAction[] = [
    {
      id: 'home',
      icon: 'home',
      title: strings.land.homeTitle,
      desc: strings.land.homeDesc,
      btnLabel: strings.land.homeBtn,
      handler: handleRest,
    },
    {
      id: 'quay',
      icon: 'anchor',
      title: strings.land.quayTitle,
      desc: strings.land.quayDesc,
      btnLabel: strings.land.quayBtn,
      handler: handleMend,
    },
    {
      id: 'family',
      icon: 'family_restroom',
      title: strings.land.visitFamilyTitle,
      desc: strings.land.visitFamilyDesc,
      btnLabel: strings.land.visitFamilyBtn,
      handler: handleVisitFamily,
    },
    {
      id: 'squero',
      icon: 'construction',
      title: strings.land.squeroTitle,
      desc: strings.land.squeroDesc,
      btnLabel: strings.nav.squero,
      handler: () => setActiveTab(AppTab.Squero),
      variant: ButtonVariant.Secondary,
      extraInfo: (
        <p className="num text-xs mb-space-xs">
          {strings.land.hullLabel} {game.boat.condition.hull}% · {strings.land.gearLabel}{' '}
          {game.boat.condition.gear}%
        </p>
      ),
    },
    {
      id: 'repaint',
      icon: 'format_paint',
      title: strings.land.repaintTitle,
      desc: strings.land.repaintDesc,
      btnLabel: strings.land.repaintBtn,
      handler: handleRepaint,
      disabled: !canRepaint,
      extraInfo: (
        <p className="num text-xs mb-space-xs text-primary">
          {strings.land.repaintCost}: {REPAINT_COST} {strings.common.coins}
        </p>
      ),
    },
    {
      id: 'npcSail',
      icon: 'sailing',
      title: strings.land.npcSailTitle,
      desc: strings.land.npcSailDesc,
      btnLabel: strings.land.npcSailBtn,
      handler: handleNPCSail,
      disabled: !canNPCSail,
    },
  ]

  // Conditional actions
  if (charter) {
    actions.push({
      id: 'charter',
      icon: 'groups',
      title: strings.charter.title,
      desc: strings.charter.landDesc,
      btnLabel: strings.charter.landBtn,
      handler: () => setActiveTab(AppTab.Charter),
      variant: ButtonVariant.Secondary,
      extraInfo: (
        <p className="num text-xs mb-space-xs">
          {strings.charter.ridesToday}: {waiting}
        </p>
      ),
    })
  }

  if (canVisitTrattoria) {
    actions.push({
      id: 'trattoria',
      icon: 'restaurant',
      title: strings.land.trattoriaTitle,
      desc: strings.land.trattoriaDesc,
      btnLabel: strings.land.trattoriaBtn,
      handler: () => setActiveTab(AppTab.Harbor),
      variant: ButtonVariant.Secondary,
    })
  }

  if (canHotelContracts) {
    actions.push({
      id: 'hotelContracts',
      icon: 'hotel',
      title: strings.land.hotelContractsTitle,
      desc: strings.land.hotelContractsDesc,
      btnLabel: strings.land.hotelContractsBtn,
      handler: handleHotelContracts,
      disabled: !canHotelContracts,
    })
  }

  return (
    <div className="page-grid">
      <div className="stack">
        <div className="canvas-viewport">
          <img
            src={HARBOR_IMAGE_SRC}
            alt={strings.art.alts.harbor}
            className="plate-img"
            {...PLATE_IMG_PROPS}
          />
        </div>

        <Card tone={CardTone.Raised}>
          <div className="row mb-space-md border-b border-outline-variant/60 pb-space-sm">
            <div>
              <h1 className="heading-2">{strings.land.title}</h1>
              <p className="muted">{strings.land.subtitle}</p>
            </div>
            <div className="flex gap-space-xs">
              <Chip tone={landActionsLeft > 0 ? ChipTone.Teal : ChipTone.Neutral} icon="schedule">
                {landActionsLeft} / 3 {strings.land.actionsLogTitle}
              </Chip>
              <Chip tone={ChipTone.Neutral} icon="calendar_today">
                {strings.land.dayLabel} {seasonName} {game.date.day}
              </Chip>
            </div>
          </div>

          <div className="grid-cards-auto">
            {actions.map((action) => (
              <div key={action.id} className="card stack gap-space-sm">
                <h3 className="flex items-center gap-space-xs font-grotesk font-bold">
                  <Icon name={action.icon} className="text-primary" />
                  {action.title}
                </h3>
                <p className="muted flex-1">{action.desc}</p>
                {action.extraInfo}
                <Button
                  size={ButtonSize.Small}
                  width={ButtonWidth.Block}
                  variant={action.variant ?? ButtonVariant.Primary}
                  disabled={action.disabled ?? landActionsLeft <= 0}
                  onClick={action.handler}
                >
                  {action.btnLabel}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <aside className="stack">
        <Card tone={CardTone.Raised}>
          <SectionLabel icon="checklist">{strings.land.actionsLogTitle}</SectionLabel>

          {game.landLog.length === 0 ? (
            <p className="muted mb-space-md">{strings.land.noActivities}</p>
          ) : (
            <div className="card-inset mb-space-md">
              {game.landLog.map((item, idx) => (
                <p key={idx} className="log-row py-space-xs text-sm">
                  • {item}
                </p>
              ))}
            </div>
          )}

          <Button
            size={ButtonSize.Large}
            width={ButtonWidth.Block}
            icon="bedtime"
            onClick={finishDay}
          >
            {strings.land.endDayBtn}
          </Button>
        </Card>
      </aside>
    </div>
  )
}
