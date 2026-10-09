/**
 * Interface preferences survive a reload (audit #2).
 */
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DYSLEXIA_STORAGE_KEY, DyslexiaChoice, useDyslexia } from '../../src/ui/theme.js'

const ATTRIBUTE = 'data-dyslexia'

describe('useDyslexia', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute(ATTRIBUTE)
  })

  afterEach(() => {
    document.documentElement.removeAttribute(ATTRIBUTE)
  })

  it('restores the stored preference on mount', () => {
    localStorage.setItem(DYSLEXIA_STORAGE_KEY, DyslexiaChoice.On)

    const { result } = renderHook(() => useDyslexia())

    expect(result.current.on).toBe(true)
    expect(document.documentElement.hasAttribute(ATTRIBUTE)).toBe(true)
  })

  it('keeps the stored preference after mounting', () => {
    localStorage.setItem(DYSLEXIA_STORAGE_KEY, DyslexiaChoice.On)

    renderHook(() => useDyslexia())

    expect(localStorage.getItem(DYSLEXIA_STORAGE_KEY)).toBe(DyslexiaChoice.On)
  })

  it('defaults to off with nothing stored', () => {
    const { result } = renderHook(() => useDyslexia())

    expect(result.current.on).toBe(false)
    expect(document.documentElement.hasAttribute(ATTRIBUTE)).toBe(false)
  })

  it('persists a toggle', () => {
    const { result } = renderHook(() => useDyslexia())

    act(() => result.current.toggle())

    expect(localStorage.getItem(DYSLEXIA_STORAGE_KEY)).toBe(DyslexiaChoice.On)
    expect(document.documentElement.hasAttribute(ATTRIBUTE)).toBe(true)
  })
})
