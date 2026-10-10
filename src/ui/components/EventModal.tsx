/**
 * Historical event decision modal (§5.15, §12.1).
 * Displays narrative text and player choices on key dates and transitions.
 */

import { useId } from 'react'
import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { getEventNarrative } from '../../i18n/eventTexts.js'
import { Button, ButtonSize, ButtonVariant, ButtonWidth, Chip, ChipTone, Icon } from './kit.js'
import { DialogDismiss } from '../useDialog.js'
import { DialogShell } from './DialogShell.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

const EVENT_ILLUSTRATIONS: Record<string, { src: string; alt: 'blessing' }> = {
  e1_blessing_of_boats: {
    src: '/assets/illustrations/benedizione_barche_bellaria_1952.webp',
    alt: 'blessing',
  },
}

function formatEventText(key: string): string {
  return key
    .replace(/^e[1-4]_/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

/** A pending event must be answered: nothing dismisses it. */
const NO_DISMISS = (): void => {}

export function EventModal(): JSX.Element | null {
  const pendingEvent = useGameStore((s) => s.pendingEvent)
  const resolveEventChoice = useGameStore((s) => s.resolveEventChoice)
  const cash = useGameStore((s) => s.game.cash)
  const titleId = useId()
  const { lang, strings } = useTranslation()

  if (!pendingEvent) {
    return null
  }

  const { event } = pendingEvent
  const illustration = EVENT_ILLUSTRATIONS[event.id]
  const narrative = getEventNarrative(event.id, lang)
  const eventTitle = narrative?.title ?? formatEventText(event.id)
  const eventBody = narrative?.text ?? formatEventText(event.textKey)

  return (
    <DialogShell
      titleId={titleId}
      onClose={NO_DISMISS}
      dismiss={DialogDismiss.Blocked}
      className="flex max-h-modal max-w-lg flex-col"
    >
      <div className="flex flex-1 flex-col min-h-0">
        <div className="row mb-space-md border-b border-outline-variant/60 pb-space-sm">
          <h2 id={titleId} className="flex items-center gap-space-sm text-xl font-bold">
            <Icon name="history_edu" className="text-primary" />
            {eventTitle}
          </h2>
          <Chip tone={ChipTone.Neutral} icon="calendar_today">
            {event.kind === 'story'
              ? strings.eventModal.storyKind
              : event.kind === 'calendar'
                ? strings.eventModal.calendarKind
                : strings.eventModal.conditionalKind}
          </Chip>
        </div>

        {illustration ? (
          <div className="canvas-viewport mb-space-md">
            <img
              src={illustration.src}
              alt={strings.art.alts[illustration.alt]}
              className="plate-img"
              {...PLATE_IMG_PROPS}
            />
          </div>
        ) : null}

        <div className="stack flex-1 overflow-y-auto mb-space-md">
          <p className="text-base leading-relaxed text-on-surface">{eventBody}</p>
        </div>

        <div className="stack gap-space-sm border-t border-outline-variant/60 pt-space-md">
          {event.choices.map((choice, index) => {
            const cost = choice.cost?.cash ?? 0
            const canAfford = cash >= cost
            const choiceLabel = narrative?.choices[choice.id] ?? formatEventText(choice.textKey)

            return (
              <Button
                key={choice.id}
                variant={index === 0 ? ButtonVariant.Primary : ButtonVariant.Secondary}
                size={ButtonSize.Medium}
                width={ButtonWidth.Block}
                disabled={!canAfford}
                className="justify-between text-left"
                onClick={() => {
                  resolveEventChoice(choice.id)
                }}
              >
                <span>{choiceLabel}</span>
                {cost > 0 && (
                  <span className="num font-bold text-xs opacity-90">
                    -{cost} {strings.common.coins}
                  </span>
                )}
              </Button>
            )
          })}
          {event.choices.length === 0 || !event.choices.some((c) => cash >= (c.cost?.cash ?? 0)) ? (
            <Button
              variant={ButtonVariant.Secondary}
              size={ButtonSize.Medium}
              width={ButtonWidth.Block}
              onClick={() => {
                const fallbackChoiceId = event.choices[0]?.id ?? 'dismiss'
                resolveEventChoice(fallbackChoiceId)
              }}
            >
              <span>{strings.eventModal.passChoice}</span>
            </Button>
          ) : null}
        </div>
      </div>
    </DialogShell>
  )
}
