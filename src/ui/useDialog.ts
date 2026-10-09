/**
 * Modal behaviour shared by every dialog: Escape to close, Tab kept inside,
 * focus moved in on open and handed back on close.
 *
 * Mount the component that calls this only while the dialog is open.
 */
import { useEffect, useRef, type RefObject } from 'react'

export enum DialogDismiss {
  Allowed = 'allowed',
  Blocked = 'blocked',
}

const FOCUSABLE =
  'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])'

export function useDialog(
  ref: RefObject<HTMLElement>,
  onClose: () => void,
  dismiss: DialogDismiss,
): void {
  // Latest callback without re-running the focus logic on every render.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const root = ref.current
    if (!root) {
      return
    }

    const opener = document.activeElement as HTMLElement | null
    const controls = (): HTMLElement[] => Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE))

    controls()[0]?.focus()

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        if (dismiss === DialogDismiss.Allowed) {
          e.stopPropagation()
          onCloseRef.current()
        }
        return
      }

      if (e.key !== 'Tab') {
        return
      }

      const list = controls()
      const first = list[0]
      const last = list[list.length - 1]
      if (!first || !last) {
        e.preventDefault()
        return
      }

      // Wrap at the edges so focus never leaves the dialog.
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
        return
      }

      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      opener?.focus()
    }
  }, [ref, dismiss])
}
