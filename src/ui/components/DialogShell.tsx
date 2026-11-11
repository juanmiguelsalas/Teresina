/**
 * Overlay + dialog panel shared by the modals. Mounted only while open, so
 * useDialog's focus handling runs exactly once per opening.
 */
import { useRef, type ReactNode } from 'react'
import { DialogDismiss, useDialog } from '../useDialog.js'

export function DialogShell({
  titleId,
  onClose,
  dismiss,
  className = '',
  children,
}: {
  titleId: string
  onClose: () => void
  dismiss: DialogDismiss
  className?: string
  children: ReactNode
}): JSX.Element {
  const ref = useRef<HTMLDivElement>(null)
  useDialog(ref, onClose, dismiss)

  const handleOverlayClick = (e: React.MouseEvent): void => {
    if (dismiss === DialogDismiss.Allowed && e.target === e.currentTarget) {
      onClose()
    }
  }

  return (
    <div className="overlay ent-fade-in" onClick={handleOverlayClick}>
      <div
        ref={ref}
        className={`modal ent-scale-in ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {children}
      </div>
    </div>
  )
}
