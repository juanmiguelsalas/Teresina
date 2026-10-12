/**
 * Two-step confirmation for a destructive action. The one pattern the whole UI
 * uses for "this cannot be undone", so a reset and a save deletion ask the same
 * way and neither hides behind the browser's own dialog.
 *
 * The first click only arms the warning; the action itself needs a second,
 * deliberate click on a danger-labelled button in the panel. A native
 * `window.confirm` was the alternative, and it is a poor one: the browser can
 * suppress it (then the first click performs the destruction), it cannot name
 * what is lost, and it carries none of the theme.
 *
 * The panel takes the trigger's place, so the warning is read where the action
 * lives. Two behaviours make the second step deliberate rather than reflexive:
 * focus moves to the safe action while the panel is open, and Escape disarms.
 *
 * `armed` is the caller's state on purpose: a warning armed for one target must
 * not stay armed when the target changes (Naval Lab's era cards, a different
 * save slot).
 */
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button, ButtonSize, ButtonVariant, ButtonWidth, Card, CardTone } from './kit.js'

export function DangerConfirm({
  armed,
  onArmedChange,
  label,
  icon,
  variant = ButtonVariant.Danger,
  size = ButtonSize.Small,
  width = ButtonWidth.Auto,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  className = '',
}: {
  armed: boolean
  onArmedChange: (armed: boolean) => void
  /** Trigger text: what the action does, before it is armed. */
  label: string
  icon?: string
  variant?: ButtonVariant
  size?: ButtonSize
  width?: ButtonWidth
  /** Warning heading: the question, naming the target. */
  title: string
  /** What is lost, spelled out. */
  body: ReactNode
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  className?: string
}): JSX.Element {
  const titleId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const wasArmed = useRef<boolean>(false)

  // Focus follows the warning: onto the safe action when it opens, back to the
  // trigger when it closes. Leaving focus on the danger button would make the
  // second click the effortless one, which is the accident this guards.
  useEffect(() => {
    if (armed && !wasArmed.current) {
      cancelRef.current?.focus()
    } else if (!armed && wasArmed.current) {
      triggerRef.current?.focus()
    }

    wasArmed.current = armed
  }, [armed])

  const disarm = (): void => {
    onArmedChange(false)
  }

  const confirm = (): void => {
    // Disarm first: the warning has done its job, and a caller that forgets to
    // disarm its own state must not be left with a live danger button.
    disarm()
    onConfirm()
  }

  if (!armed) {
    return (
      <Button
        ref={triggerRef}
        variant={variant}
        size={size}
        width={width}
        icon={icon}
        className={className}
        onClick={() => {
          onArmedChange(true)
        }}
      >
        {label}
      </Button>
    )
  }

  return (
    <Card
      tone={CardTone.Inset}
      role="alertdialog"
      aria-labelledby={titleId}
      className={`stack !gap-space-xs border border-error/50 ${className}`.trim()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          disarm()
        }
      }}
    >
      <span id={titleId} className="section-label text-error">
        {title}
      </span>
      <p className="text-xs text-on-surface-variant">{body}</p>
      <div className="flex flex-wrap items-center gap-space-xs pt-space-xs">
        <Button size={ButtonSize.Small} variant={ButtonVariant.Danger} onClick={confirm}>
          {confirmLabel}
        </Button>
        <Button
          ref={cancelRef}
          size={ButtonSize.Small}
          variant={ButtonVariant.Secondary}
          onClick={disarm}
        >
          {cancelLabel}
        </Button>
      </div>
    </Card>
  )
}
