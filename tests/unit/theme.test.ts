import { describe, expect, it, beforeEach } from 'vitest'
import { applyTheme, resolveTheme } from '../../src/ui/theme.js'

describe('Theme management contract', () => {
  const mockAttrs = new Map<string, string>()

  beforeEach(() => {
    mockAttrs.clear()
    const mockDoc = {
      documentElement: {
        setAttribute: (k: string, v: string) => mockAttrs.set(k, v),
        getAttribute: (k: string) => mockAttrs.get(k) ?? null,
        removeAttribute: (k: string) => mockAttrs.delete(k),
      },
    }
    globalThis.document = mockDoc as unknown as Document
  })

  it('resolves auto theme to night when dark mode is true', () => {
    expect(resolveTheme('auto', true)).toBe('night')
    expect(resolveTheme('auto', false)).toBe('day')
    expect(resolveTheme('night', false)).toBe('night')
    expect(resolveTheme('day', true)).toBe('day')
  })

  it('applies data-theme="night" and data-theme="day" on document element', () => {
    applyTheme('night', true)
    expect(document.documentElement.getAttribute('data-theme')).toBe('night')

    applyTheme('day', true)
    expect(document.documentElement.getAttribute('data-theme')).toBe('day')
  })
})
