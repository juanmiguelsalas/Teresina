/**
 * §5.17 — the charter quay: the tourist rides, and the deck of ten passenger
 * cards §9.5 writes.
 *
 * Two things live on this screen and they are the two halves of the rule. The
 * **slate** is the day's work: the cards `core/harbor/passengers` puts on the
 * quay today, each with its prompt and the two calls its content file writes;
 * taking one spends §4.3's action and leaves the ride's receipt behind. The
 * **deck** is the reference underneath — all ten cards, both calls each, what a
 * call is worth, and how often the family has carried that visitor. It is drawn
 * whether or not the quay is open, because it is the guide's own table: a card's
 * prompt is worth reading before the summer that asks for it.
 *
 * The screen composes and decides nothing. The fare, the slate, the gate and the
 * effects are the core module's and `balance.tourism`'s; the words are the
 * catalog's, delivered in the active language. The ten cards' own lines are
 * `strings.passengers` — which makes this screen the reader that ends the
 * passenger namespace's run as a reservation.
 */

import { useCallback, useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import {
  Language,
  formatOutcome,
  getCatalog,
  useTranslation,
  type TranslationDictionary,
} from '../../i18n/index.js'
import {
  PASSENGER_IDS,
  PASSENGER_VERDICTS,
  TOURIST_TALES_ID,
  charterOpen,
  charterSlate,
  passengerCard,
  passengerCarried,
  passengerDecision,
  passengerSatisfaction,
  rideFareCoins,
  rideSatisfaction,
  touristRides,
  type PassengerDecision,
  type PassengerId,
  type PassengerVerdict,
} from '../../core/harbor/passengers.js'
import type { Faction } from '../../core/types.js'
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

/** A card's four lines as the catalog carries them. */
type PassengerLines = TranslationDictionary['passengers'][string]

/**
 * A card's lines in the active language, English as the fallback.
 *
 * `passengers` is a `Record<string, …>` — its keys belong to
 * `content/rules/passengers.json`, which is the point of the namespace — so the
 * compiler cannot promise a hit the way it can for a typed space. Falling back
 * to the English catalog is what `catalog-completeness` already proves is a real
 * line: all ten cards exist in all three languages. A card whose line somehow
 * went missing thus reads in English rather than as a blank card.
 */
function passengerLines(lang: Language, id: PassengerId): PassengerLines {
  const catalog = getCatalog(lang)

  return (
    catalog.passengers[id] ??
    getCatalog(Language.EN).passengers[id] ?? {
      title: id,
      prompt: '',
      goodChoice: '',
      badChoice: '',
    }
  )
}

/** One line of a ride's receipt: what it did, and by how much. */
interface RideLine {
  readonly key: string
  readonly label: string
  readonly value: number
}

/**
 * The effects a call left behind, as the receipt reads them.
 *
 * Built from the content's own decision rather than from the applied effects,
 * which is what keeps the receipt a description of the card: `recognition: 0` on
 * a bad call is not a line, and satisfaction is the card's score rather than one
 * of §13.4's effects, so the caller adds it separately. A faction's label is the
 * logbook's, so the standings are named the same way everywhere.
 */
function decisionLines(
  decision: PassengerDecision,
  labels: {
    cash: string
    morale: string
    recognition: string
    faction: (faction: Faction) => string
  },
): RideLine[] {
  const receipt: RideLine[] = []

  if (decision.cash) {
    receipt.push({ key: 'cash', label: labels.cash, value: decision.cash })
  }

  if (decision.morale) {
    receipt.push({ key: 'morale', label: labels.morale, value: decision.morale })
  }

  if (decision.recognition) {
    receipt.push({ key: 'recognition', label: labels.recognition, value: decision.recognition })
  }

  for (const [faction, delta] of Object.entries(decision.rep ?? {})) {
    if (delta) {
      receipt.push({
        key: `rep-${faction}`,
        label: labels.faction(faction as Faction),
        value: delta,
      })
    }
  }

  return receipt
}

export function CharterScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const landActionsLeft = useGameStore((s) => s.landActionsLeft)
  const charterTaken = useGameStore((s) => s.charterTaken)
  const takeCharterRide = useGameStore((s) => s.takeCharterRide)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { lang, strings, t } = useTranslation()
  const [feedback, setFeedback] = useState<string | null>(null)

  const charter = strings.charter
  const open = charterOpen(game)
  const slate = charterSlate(game.date)
  const fare = rideFareCoins(game.era)
  const rides = touristRides(game.flags)
  const satisfaction = passengerSatisfaction(game.flags)
  const carried = passengerCarried(game.flags)
  const knowsTales = game.knowledge.owner.includes(TOURIST_TALES_ID)
  const seasonName = strings.common.seasons[game.date.season] ?? game.date.season

  /** The call this card already got today, or null while it is still waiting. */
  const verdictOf = (id: PassengerId): PassengerVerdict | null =>
    charterTaken.find((ride) => ride.id === id)?.verdict ?? null

  const handleRide = useCallback(
    (id: PassengerId, verdict: PassengerVerdict): void => {
      const outcome = takeCharterRide(id, verdict)
      const title = passengerLines(lang, id).title

      setFeedback(`${title} — ${formatOutcome(lang, outcome)}`)
    },
    [lang, takeCharterRide],
  )

  return (
    <div className="hud-drawer">
      <div className="page-grid">
        <div className="stack">
          <Card tone={CardTone.Raised}>
            <div className="row mb-space-md border-b border-outline-variant/60 pb-space-sm">
              <div>
                <h1 className="heading-2">{charter.title}</h1>
                <p className="muted">{charter.subtitle}</p>
              </div>
              <div className="flex flex-wrap gap-space-xs">
                {open && (
                  <Chip
                    tone={landActionsLeft > 0 ? ChipTone.Teal : ChipTone.Neutral}
                    icon="schedule"
                  >
                    {landActionsLeft} · {charter.ridesToday}
                  </Chip>
                )}
                <Chip tone={ChipTone.Neutral} icon="directions_boat">
                  {charter.ridesLabel}: {rides}
                </Chip>
                <Chip tone={ChipTone.Neutral} icon="favorite">
                  {charter.satisfactionLabel}: {satisfaction}
                </Chip>
                <Chip tone={ChipTone.Neutral} icon="calendar_today">
                  {seasonName} {game.date.day}, {game.date.year}
                </Chip>
              </div>
            </div>

            {!open ? (
              <div className="card-inset stack gap-space-xs">
                <h3 className="flex items-center gap-space-xs font-grotesk font-bold">
                  <Icon name="anchor" className="text-primary" />
                  {charter.closedTitle}
                </h3>
                <p className="muted">{charter.closedDesc}</p>
              </div>
            ) : (
              <>
                <SectionLabel
                  icon="groups"
                  aside={
                    <span className="text-xs text-on-surface-variant">
                      +{fare} {strings.common.coins}
                    </span>
                  }
                >
                  {charter.quayTitle}
                </SectionLabel>

                {slate.every((id) => verdictOf(id) !== null) ? (
                  <p className="muted card-inset">{charter.quayEmpty}</p>
                ) : (
                  <div className="grid-cards-2">
                    {slate.map((id) => {
                      const card = passengerCard(id)
                      const text = passengerLines(lang, id)
                      const taken = verdictOf(id)
                      const decision = taken === null ? null : passengerDecision(card, taken)

                      return (
                        <div key={id} className="card stack gap-space-sm">
                          <h3 className="font-grotesk font-bold">{text.title}</h3>
                          <p className="muted flex-1">{text.prompt}</p>

                          {taken === null || decision === null ? (
                            <div className="stack gap-space-xs">
                              {PASSENGER_VERDICTS.map((verdict) => (
                                <Button
                                  key={verdict}
                                  size={ButtonSize.Small}
                                  width={ButtonWidth.Block}
                                  variant={
                                    verdict === 'good'
                                      ? ButtonVariant.Primary
                                      : ButtonVariant.Secondary
                                  }
                                  disabled={landActionsLeft <= 0}
                                  onClick={() => handleRide(id, verdict)}
                                >
                                  {verdict === 'good' ? text.goodChoice : text.badChoice}
                                </Button>
                              ))}
                            </div>
                          ) : (
                            <RideReceipt
                              lines={decisionLines(decision, {
                                cash: charter.effects.cash,
                                morale: charter.effects.morale,
                                recognition: charter.effects.recognition,
                                faction: (faction) => strings.logbook.reputation[faction],
                              })}
                              satisfaction={rideSatisfaction(card, taken, game.knowledge.owner)}
                              satisfactionLabel={charter.satisfactionLabel}
                              earned={
                                fare + (decision.cash ?? 0) > 0
                                  ? `${charter.earnedLabel} ${fare + (decision.cash ?? 0)} ${strings.common.coins}`
                                  : null
                              }
                            />
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}

            {feedback !== null && (
              <div className="mt-space-md">
                <Chip tone={ChipTone.Info} icon="sailing">
                  {feedback}
                </Chip>
              </div>
            )}
          </Card>

          <Card>
            {' '}
            <SectionLabel icon="library_add">{charter.deckTitle}</SectionLabel>
            <p className="muted mb-space-md">{charter.deckSubtitle}</p>
            {knowsTales && (
              <div className="mb-space-md">
                <Chip tone={ChipTone.Primary} icon="auto_stories">
                  {charter.talesChip}
                </Chip>
              </div>
            )}
            <div className="grid-cards-3">
              {PASSENGER_IDS.map((id) => {
                const card = passengerCard(id)
                const text = passengerLines(lang, id)
                const times = carried[id] ?? 0

                return (
                  <div key={id} className="card stack gap-space-xs">
                    <h3 className="font-grotesk font-bold">{text.title}</h3>
                    <p className="muted text-sm">{text.prompt}</p>

                    <p className="flex items-start gap-space-xs text-sm">
                      <Icon name="check_circle" className="text-[16px] text-primary" />
                      <span className="flex-1">{text.goodChoice}</span>
                      <span className="num text-xs">
                        {card.goodChoice.satisfaction > 0 ? '+' : ''}
                        {card.goodChoice.satisfaction}
                      </span>
                    </p>
                    <p className="flex items-start gap-space-xs text-sm">
                      <Icon name="cancel" className="text-[16px] text-error" />
                      <span className="flex-1">{text.badChoice}</span>
                      <span className="num text-xs">{card.badChoice.satisfaction}</span>
                    </p>

                    <Chip tone={times > 0 ? ChipTone.Teal : ChipTone.Neutral} icon="person">
                      {times > 0 ? t('charter.carriedTimes', { count: times }) : charter.neverMet}
                    </Chip>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>

        <aside className="stack">
          <Card tone={CardTone.Raised}>
            <SectionLabel icon="checklist">{strings.land.actionsLogTitle}</SectionLabel>

            {charterTaken.length === 0 ? (
              <p className="muted mb-space-md">{strings.land.noActivities}</p>
            ) : (
              <div className="card-inset mb-space-md">
                {charterTaken.map((ride) => (
                  <p key={ride.id} className="log-row py-space-xs text-sm">
                    • {passengerLines(lang, ride.id).title}
                  </p>
                ))}
              </div>
            )}

            <Button
              size={ButtonSize.Small}
              width={ButtonWidth.Block}
              variant={ButtonVariant.Secondary}
              icon="arrow_back"
              onClick={() => setActiveTab(AppTab.Game)}
            >
              {strings.common.back}
            </Button>
          </Card>
        </aside>
      </div>
    </div>
  )
}

/** What a ride left behind, once the card has been carried. */
function RideReceipt({
  lines,
  satisfaction,
  satisfactionLabel,
  earned,
}: {
  lines: readonly RideLine[]
  satisfaction: number
  satisfactionLabel: string
  earned: string | null
}): JSX.Element {
  return (
    <div className="card-inset stack gap-space-xs">
      <div className="row">
        <span className="stat-label">{satisfactionLabel}</span>
        <span className="stat-value num">
          {satisfaction > 0 ? '+' : ''}
          {satisfaction}
        </span>
      </div>

      {lines.map((line) => (
        <div key={line.key} className="row text-xs">
          <span className="text-on-surface-variant">{line.label}</span>
          <span className="num font-bold">
            {line.value > 0 ? '+' : ''}
            {line.value}
          </span>
        </div>
      ))}

      {earned !== null && <p className="text-xs text-on-surface-variant">{earned}</p>}
    </div>
  )
}
