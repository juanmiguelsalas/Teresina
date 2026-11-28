import { describe, expect, it } from 'vitest'
import {
  CARTAPESTA_FPS,
  frameIndex,
  gateWeave,
  steppedTime,
} from '../../src/cartapesta/animation/twelveFps.js'
import { setFor } from '../../src/cartapesta/sets/mapping.js'
import type { SetId, TabId } from '../../src/cartapesta/sets/mapping.js'
import { paletteForEra } from '../../src/cartapesta/tokens.js'

describe('stop-motion clock', () => {
  it('quantizes to 12 fps', () => {
    expect(CARTAPESTA_FPS).toBe(12)
    expect(steppedTime(0.5)).toBe(0.5)
    expect(steppedTime(0.51)).toBe(0.5)
    expect(steppedTime(0.99)).toBe(0.9166666666666666)
  })

  it('holds each pose for a whole frame', () => {
    expect(frameIndex(0.01)).toBe(0)
    expect(frameIndex(0.09)).toBe(1)
    expect(frameIndex(0.1)).toBe(1)
  })

  it('produces a deterministic, bounded weave', () => {
    const a = gateWeave(7)
    const b = gateWeave(7)

    expect(a).toEqual(b)
    expect(Math.abs(a.x)).toBeLessThan(0.01)
    expect(Math.abs(a.roll)).toBeLessThan(0.01)
  })
})

describe('set mapping', () => {
  const cases: Array<[TabId, string, SetId]> = [
    ['title', 'dawn', 'title'],
    ['prologue', 'dawn', 'prologue'],
    ['game', 'dawn', 'dawn'],
    ['game', 'prep', 'prep'],
    ['seatable', 'sea', 'sea'],
    ['game', 'market', 'market'],
    ['game', 'land', 'harbor'],
    ['game', 'night', 'settlement'],
    ['harbor', 'dawn', 'harbor'],
    ['squero', 'dawn', 'squero'],
    ['saileditor', 'dawn', 'squero'],
    ['lab', 'dawn', 'squero'],
    ['charter', 'dawn', 'charter'],
    ['settlement', 'dawn', 'settlement'],
    ['logbook', 'dawn', 'logbook'],
    ['handover', 'dawn', 'handover'],
    ['epilogue', 'dawn', 'epilogue'],
  ]

  it.each(cases)('maps %s / %s to %s', (tab, phase, expected) => {
    expect(setFor(tab, phase)).toBe(expected)
  })
})

describe('palette', () => {
  it('yields a full paper palette for every era', () => {
    for (const era of ['prologue', 'e1', 'e2', 'e3', 'e4', 'epilogue'] as const) {
      const p = paletteForEra(era)

      expect(p.paper).toBe('#EFE8DA')
      expect(p.ink).toBe('#1E1B18')
      expect(p.water).toMatch(/^#/)
    }
  })
})
