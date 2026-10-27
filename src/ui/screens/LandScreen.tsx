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
  titleKey: string
  descKey: string
  btnKey: string
  handler: () => void
  disabled?: boolean
  variant?: ButtonVariant
  extraInfo?: React.ReactNode
  namespace?: 'land' | 'charter' | 'nav'
}

function t(
  strings: TranslationDictionary,
  key: string,
  namespace: 'land' | 'charter' | 'nav' = 'land',
): string {
  const ns = strings[namespace] as Record<string, string> | undefined
  return ns?.[key] ?? key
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
    pushLandLog(t(strings, 'restLog'))
  }, [landActionsLeft, restFamily, pushLandLog, strings])

  const handleMend = useCallback((): void => {
    if (landActionsLeft <= 0) return
    mendGear()
    pushLandLog(t(strings, 'mendLog'))
  }, [landActionsLeft, mendGear, pushLandLog, strings])

  const handleVisitFamily = useCallback((): void => {
    if (landActionsLeft <= 0) return
    visitFamily()
    pushLandLog(t(strings, 'visitFamilyLog'))
  }, [landActionsLeft, visitFamily, pushLandLog, strings])

  const handleRepaint = useCallback((): void => {
    if (!canRepaint) return
    repaintBoat()
    pushLandLog(t(strings, 'repaintLog'))
  }, [canRepaint, repaintBoat, pushLandLog, strings])

  const handleNPCSail = useCallback((): void => {
    if (!canNPCSail) return
    visitNPCSail()
    pushLandLog(t(strings, 'npcSailLog'))
  }, [canNPCSail, visitNPCSail, pushLandLog, strings])

  const handleHotelContracts = useCallback((): void => {
    if (!canHotelContracts) return
    manageHotelContracts()
    pushLandLog(t(strings, 'hotelContractsLog'))
  }, [canHotelContracts, manageHotelContracts, pushLandLog, strings])

  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

  // Define all available land actions
  const actions: LandAction[] = [
    {
      id: 'home',
      icon: 'home',
      titleKey: 'homeTitle',
      descKey: 'homeDesc',
      btnKey: 'homeBtn',
      handler: handleRest,
    },
    {
      id: 'quay',
      icon: 'anchor',
      titleKey: 'quayTitle',
      descKey: 'quayDesc',
      btnKey: 'quayBtn',
      handler: handleMend,
    },
    {
      id: 'family',
      icon: 'family_restroom',
      titleKey: 'visitFamilyTitle',
      descKey: 'visitFamilyDesc',
      btnKey: 'visitFamilyBtn',
      handler: handleVisitFamily,
    },
    {
      id: 'squero',
      icon: 'construction',
      titleKey: 'squeroTitle',
      descKey: 'squeroDesc',
      btnKey: 'squero',
      namespace: 'nav',
      handler: () => setActiveTab(AppTab.Squero),
      variant: ButtonVariant.Secondary,
      extraInfo: (
        <p className="num text-xs mb-space-xs">
          {t(strings, 'hullLabel')} {game.boat.condition.hull}% · {t(strings, 'gearLabel')}{' '}
          {game.boat.condition.gear}%
        </p>
      ),
    },
    {
      id: 'repaint',
      icon: 'format_paint',
      titleKey: 'repaintTitle',
      descKey: 'repaintDesc',
      btnKey: 'repaintBtn',
      handler: handleRepaint,
      disabled: !canRepaint,
      extraInfo: (
        <p className="num text-xs mb-space-xs text-primary">
          {t(strings, 'repaintCost')}: {REPAINT_COST} {strings.common.coins}
        </p>
      ),
    },
    {
      id: 'npcSail',
      icon: 'sailing',
      titleKey: 'npcSailTitle',
      descKey: 'npcSailDesc',
      btnKey: 'npcSailBtn',
      handler: handleNPCSail,
      disabled: !canNPCSail,
    },
  ]

  // Conditional actions
  if (charter) {
    actions.push({
      id: 'charter',
      icon: 'groups',
      titleKey: 'title',
      descKey: 'landDesc',
      btnKey: 'landBtn',
      namespace: 'charter',
      handler: () => setActiveTab(AppTab.Charter),
      variant: ButtonVariant.Secondary,
      extraInfo: (
        <p className="num text-xs mb-space-xs">
          {t(strings, 'ridesToday', 'charter')}: {waiting}
        </p>
      ),
    })
  }

  if (canVisitTrattoria) {
    actions.push({
      id: 'trattoria',
      icon: 'restaurant',
      titleKey: 'trattoriaTitle',
      descKey: 'trattoriaDesc',
      btnKey: 'trattoriaBtn',
      handler: () => setActiveTab(AppTab.Harbor), // Trattoria is part of Harbor tab
      variant: ButtonVariant.Secondary,
    })
  }

  if (canHotelContracts) {
    actions.push({
      id: 'hotelContracts',
      icon: 'hotel',
      titleKey: 'hotelContractsTitle',
      descKey: 'hotelContractsDesc',
      btnKey: 'hotelContractsBtn',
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
              <h1 className="heading-2">{t(strings, 'title')}</h1>
              <p className="muted">{t(strings, 'subtitle')}</p>
            </div>
            <div className="flex gap-space-xs">
              <Chip tone={landActionsLeft > 0 ? ChipTone.Teal : ChipTone.Neutral} icon="schedule">
                {landActionsLeft} / 3 {t(strings, 'actionsLogTitle')}
              </Chip>
              <Chip tone={ChipTone.Neutral} icon="calendar_today">
                {t(strings, 'dayLabel')} {seasonName} {game.date.day}
              </Chip>
            </div>
          </div>

          <div className="grid-cards-auto">
            {actions.map((action) => (
              <div key={action.id} className="card stack gap-space-sm">
                <h3 className="flex items-center gap-space-xs font-grotesk font-bold">
                  <Icon name={action.icon} className="text-primary" />
                  {t(strings, action.titleKey, action.namespace)}
                </h3>
                <p className="muted flex-1">{t(strings, action.descKey, action.namespace)}</p>
                {action.extraInfo}
                <Button
                  size={ButtonSize.Small}
                  width={ButtonWidth.Block}
                  variant={action.variant ?? ButtonVariant.Primary}
                  disabled={action.disabled ?? landActionsLeft <= 0}
                  onClick={action.handler}
                >
                  {t(strings, action.btnKey, action.namespace)}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <aside className="stack">
        <Card tone={CardTone.Raised}>
          <SectionLabel icon="checklist">{t(strings, 'actionsLogTitle')}</SectionLabel>

          {game.landLog.length === 0 ? (
            <p className="muted mb-space-md">{t(strings, 'noActivities')}</p>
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
            {t(strings, 'endDayBtn')}
          </Button>
        </Card>
      </aside>
    </div>
  )
}
