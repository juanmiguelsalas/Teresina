import { describe, expect, it } from 'vitest'
import {
  BarometerTrend,
  getBarometerTrend,
  getHazardWear,
  getHaulEfficiency,
  getHaulStamina,
  WeatherHazard,
} from '../../src/core/sea/dynamicWeather.js'

describe('dynamicWeather mechanics', () => {
  it('determines barometer trend based on sea tension', () => {
    expect(getBarometerTrend(0)).toBe(BarometerTrend.Rising)
    expect(getBarometerTrend(1)).toBe(BarometerTrend.Rising)
    expect(getBarometerTrend(2)).toBe(BarometerTrend.Stable)
    expect(getBarometerTrend(3)).toBe(BarometerTrend.Stable)
    expect(getBarometerTrend(5)).toBe(BarometerTrend.Falling)
    expect(getBarometerTrend(8)).toBe(BarometerTrend.Plummeting)
    expect(getBarometerTrend(12)).toBe(BarometerTrend.Plummeting)
  })

  it('calculates rig wear during Bora gusts depending on sail trim', () => {
    const reefedWear = getHazardWear(WeatherHazard.BoraGusts, 'reefed')
    expect(reefedWear).toHaveLength(0)

    const balancedWear = getHazardWear(WeatherHazard.BoraGusts, 'balanced')
    expect(balancedWear).toHaveLength(1)
    expect(balancedWear[0]?.component).toBe('sails')
    expect(balancedWear[0]?.wearPoints).toBe(2)

    const fullWear = getHazardWear(WeatherHazard.BoraGusts, 'full')
    expect(fullWear).toHaveLength(2)
    expect(fullWear[0]?.component).toBe('sails')
    expect(fullWear[1]?.component).toBe('rigging')
    expect(fullWear[1]?.wearPoints).toBe(1)
  })

  it('ignores rig wear when no hazard is active', () => {
    const wear = getHazardWear(WeatherHazard.None, 'full')
    expect(wear).toHaveLength(0)
  })

  it('adds stamina penalties during Scirocco swell', () => {
    expect(getHaulStamina(2, WeatherHazard.None)).toBe(2)
    expect(getHaulStamina(2, WeatherHazard.SciroccoSwell)).toBe(4)
  })

  it('penalizes catch efficiency during dense Caligo fog', () => {
    expect(getHaulEfficiency(WeatherHazard.None)).toBe(1.0)
    expect(getHaulEfficiency(WeatherHazard.CaligoFog)).toBe(0.65)
  })
})
