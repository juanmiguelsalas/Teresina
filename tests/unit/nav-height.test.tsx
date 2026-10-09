/**
 * The page offset tracks the real nav height (audit: fixed paddings).
 */
import { render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NAV_HEIGHT_VAR, useNavHeight } from '../../src/ui/useNavHeight.js'

const NAV_HEIGHT_PX = 144

let notify: () => void = () => {}

function Harness(): JSX.Element {
  const ref = useRef<HTMLElement>(null)
  useNavHeight(ref)

  return <header ref={ref} />
}

describe('useNavHeight', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          notify = cb
        }
        observe(): void {}
        disconnect(): void {}
      },
    )
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(NAV_HEIGHT_PX)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    document.documentElement.style.removeProperty(NAV_HEIGHT_VAR)
  })

  it('publishes the height on mount and on resize', () => {
    render(<Harness />)
    expect(document.documentElement.style.getPropertyValue(NAV_HEIGHT_VAR)).toBe(
      `${NAV_HEIGHT_PX}px`,
    )

    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(80)
    notify()

    expect(document.documentElement.style.getPropertyValue(NAV_HEIGHT_VAR)).toBe('80px')
  })

  it('clears the variable on unmount', () => {
    const { unmount } = render(<Harness />)
    unmount()

    expect(document.documentElement.style.getPropertyValue(NAV_HEIGHT_VAR)).toBe('')
  })
})
