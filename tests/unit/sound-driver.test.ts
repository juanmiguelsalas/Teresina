import { describe, expect, it } from 'vitest'
import { SoundDriver, SoundFx, SoundState } from '../../src/ui/audio/SoundDriver.js'

describe('SoundDriver', () => {
  it('instantiates as singleton', () => {
    const s1 = SoundDriver.get()
    const s2 = SoundDriver.get()
    expect(s1).toBe(s2)
  })

  it('toggles sound states correctly', () => {
    const driver = SoundDriver.get()
    driver.setState(SoundState.Muted)
    expect(driver.getState()).toBe(SoundState.Muted)

    driver.setState(SoundState.Active)
    expect(driver.getState()).toBe(SoundState.Active)
  })

  it('safely handles play requests in headless test environment', () => {
    const driver = SoundDriver.get()
    expect(() => {
      driver.play(SoundFx.Wave)
      driver.play(SoundFx.Wind)
      driver.play(SoundFx.Creak)
      driver.play(SoundFx.Bell)
      driver.play(SoundFx.Engine)
      driver.play(SoundFx.Catch)
    }).not.toThrow()
  })
})
