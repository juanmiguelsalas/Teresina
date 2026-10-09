/**
 * Publishes the fixed nav's real height as --topnav-h on <html>, so the
 * page offset follows the nav as it wraps instead of using fixed paddings.
 *
 *   ┌ header.topnav (height varies with width, wrapping) ┐ ──► --topnav-h
 *   └─────────────────────────────────────────────────────┘
 *   main.page  padding-top: calc(var(--topnav-h) + gap)
 */
import { useEffect, type RefObject } from 'react'

export const NAV_HEIGHT_VAR = '--topnav-h'

export function useNavHeight(ref: RefObject<HTMLElement>): void {
  useEffect(() => {
    const el = ref.current
    if (!el) {
      return
    }

    const root = document.documentElement
    const publish = (): void => {
      root.style.setProperty(NAV_HEIGHT_VAR, `${el.offsetHeight}px`)
    }

    publish()

    const observer = new ResizeObserver(publish)
    observer.observe(el)

    return () => {
      observer.disconnect()
      root.style.removeProperty(NAV_HEIGHT_VAR)
    }
  }, [ref])
}
