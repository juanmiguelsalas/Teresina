/**
 * Valid, accessible markup in the shared components (audit #7, #8, lang).
 */
import { act, render, renderHook } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from '../../src/app/store.js'
import { Language, useDocumentLang } from '../../src/i18n/index.js'
import { AppFooter } from '../../src/ui/components/AppFooter.js'
import { TopNav } from '../../src/ui/components/TopNav.js'
import { HarborScreen } from '../../src/ui/screens/HarborScreen.js'
import { SortiePrepScreen } from '../../src/ui/screens/SortiePrepScreen.js'
import { TitleScreen } from '../../src/ui/screens/TitleScreen.js'

// A <button> only admits phrasing content: no block elements inside.
const BLOCK_IN_BUTTON = 'button div, button p'

describe('interactive cards', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('markup', 'e1')
  })

  it.each([
    ['SortiePrepScreen', SortiePrepScreen],
    ['TitleScreen', TitleScreen],
    ['HarborScreen', HarborScreen],
  ])('%s has no block elements inside buttons', (_name, Screen) => {
    const { container } = render(<Screen />)

    expect(container.querySelectorAll('button.card-interactive').length).toBeGreaterThan(0)
    expect(container.querySelectorAll(BLOCK_IN_BUTTON)).toHaveLength(0)
  })
})

describe('HarborScreen', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('markup', 'e1')
  })

  it('names every hotspot', () => {
    const { container } = render(<HarborScreen />)
    const hotspots = container.querySelectorAll('button.hotspot')

    expect(hotspots.length).toBeGreaterThan(0)
    for (const spot of hotspots) {
      expect(spot.getAttribute('aria-label')).toBeTruthy()
    }
  })
})

describe('useDocumentLang', () => {
  it('keeps <html lang> in step with the language', () => {
    renderHook(() => useDocumentLang())
    expect(document.documentElement.lang).toBe(useGameStore.getState().language)

    act(() => useGameStore.getState().setLanguage(Language.ES))

    expect(document.documentElement.lang).toBe('es')
  })
})

describe('shared chrome follows the language', () => {
  const ITALIAN_ONLY = ['Adriatico Settentrionale', 'Registro Nautico', 'Laguna Veneta']

  it('renders no Italian-only text in Spanish', () => {
    useGameStore.getState().initGame('chrome', 'e1')
    act(() => useGameStore.getState().setLanguage(Language.ES))

    const { container } = render(
      <>
        <TopNav />
        <AppFooter />
      </>,
    )

    for (const phrase of ITALIAN_ONLY) {
      expect(container.textContent).not.toContain(phrase)
    }
    expect(container.textContent).toContain('Adriático')

    act(() => useGameStore.getState().setLanguage(Language.EN))
  })
})

describe('Select', () => {
  it('draws its own arrow around a native select', async () => {
    useGameStore.getState().initGame('select', 'e1')
    const { container } = render(<TitleScreen />)

    await userEvent.click(container.querySelector('button.card-interactive')!)

    expect(container.querySelector('.field-select select.field')).not.toBeNull()
  })
})
