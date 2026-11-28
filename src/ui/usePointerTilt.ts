/**
 * usePointerTilt — drives a subtle 3D tilt across the paper UI.
 *
 * Writes `--tilt-x` / `--tilt-y` (degrees) onto the shell element from the
 * pointer position. CSS in paper.css consumes them to rotate the nav, page,
 * footer, cards and modals in 3D so the flat interface floats in the diorama.
 *
 * The values are CSS variables only: no transform is set on the shell itself,
 * so fixed-position descendants (the WebGL canvas, the modal overlay) keep
 * their viewport behaviour. Reduced-motion users get no tilt.
 */

import { useEffect, type RefObject } from 'react'

/** Peak tilt at the viewport edges, in degrees. Small on purpose. */
const MAX_TILT_DEG = 2.4

export function usePointerTilt(ref: RefObject<HTMLElement>): void {
  useEffect(() => {
    const el = ref.current

    if (!el || typeof window === 'undefined') return

    // jsdom and very old browsers lack matchMedia; no tilt there.
    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null

    if (motionQuery?.matches) return

    let frame = 0
    let targetX = 0
    let targetY = 0

    const apply = (): void => {
      frame = 0
      el.style.setProperty('--tilt-x', `${(-targetY * MAX_TILT_DEG).toFixed(3)}deg`)
      el.style.setProperty('--tilt-y', `${(targetX * MAX_TILT_DEG).toFixed(3)}deg`)
    }

    const schedule = (): void => {
      if (frame) return
      frame = requestAnimationFrame(apply)
    }

    const onMove = (event: PointerEvent): void => {
      targetX = (event.clientX / window.innerWidth) * 2 - 1
      targetY = (event.clientY / window.innerHeight) * 2 - 1
      schedule()
    }

    const onLeave = (): void => {
      targetX = 0
      targetY = 0
      schedule()
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)

      if (frame) cancelAnimationFrame(frame)
    }
  }, [ref])
}
