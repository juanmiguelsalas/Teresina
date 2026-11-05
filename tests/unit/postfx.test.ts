/**
 * Post-processing tests.
 *
 * Two silent failures turned the whole frame black once:
 *
 *   - the bloom drew its blur target into itself, which is a WebGL feedback
 *     loop and leaves the target undefined;
 *   - the era LUT was baked with a zero alpha channel, so every lookup
 *     sampled transparent black and the grade took the frame with it.
 *
 * Neither throws, so both are pinned here.
 *
 * @vitest-environment jsdom
 */

import { RenderTexture, Sprite, type Renderer } from 'pixi.js'
import { vi } from 'vitest'
import { createBloomFilter } from '../../src/game/fx/BloomFilter.js'
import { buildEraLUTData, ERA_GRADES } from '../../src/game/fx/EraGrade.js'

// jsdom has no canvas backend; Pixi only asks for one to read the GPU's
// fragment precision, and a null context is an answer it accepts. The stub has
// to be in place before Pixi is imported.
vi.hoisted(() => {
  HTMLCanvasElement.prototype.getContext = () => null
})

interface RenderCall {
  container: { children: unknown[] }
  target: unknown
  clear: boolean
}

function fakeRenderer(calls: RenderCall[]): Renderer {
  return {
    render(options: RenderCall): void {
      calls.push(options)
    },
  } as unknown as Renderer
}

describe('bloom', () => {
  it('never samples the texture it is drawing into', () => {
    const calls: RenderCall[] = []
    const renderer = fakeRenderer(calls)
    const bloom = createBloomFilter(renderer, 64, 64)
    const input = RenderTexture.create({ width: 64, height: 64 })
    const output = RenderTexture.create({ width: 64, height: 64 })

    bloom.apply(renderer, input, output, true)

    expect(calls.length).toBe(3)
    for (const call of calls) {
      for (const child of call.container.children) {
        if (!(child instanceof Sprite)) continue
        expect(child.texture).not.toBe(call.target)
      }
    }

    bloom.destroy()
    input.destroy()
    output.destroy()
  })

  it('blurs the bright pass, not its own output', () => {
    const calls: RenderCall[] = []
    const renderer = fakeRenderer(calls)
    const bloom = createBloomFilter(renderer, 64, 64)
    const input = RenderTexture.create({ width: 64, height: 64 })
    const output = RenderTexture.create({ width: 64, height: 64 })

    bloom.apply(renderer, input, output, true)

    const blurCall = calls[1]!
    const blurSprite = blurCall.container.children[0] as Sprite
    expect(blurCall.target).toBe(bloom.blurTarget)
    expect(blurSprite.texture).toBe(bloom.extractTarget)

    bloom.destroy()
    input.destroy()
    output.destroy()
  })
})

describe('era LUT', () => {
  it('is opaque: a transparent LUT samples black', () => {
    const data = buildEraLUTData(ERA_GRADES.e1)

    for (let i = 3; i < data.length; i += 4) {
      expect(data[i]).toBe(255)
    }
  })

  it('grades a mid grey to a lit colour', () => {
    const data = buildEraLUTData(ERA_GRADES.e1)
    const mid = (8 * 256 + 8 * 16 + 8) * 4

    expect(data[mid]! + data[mid + 1]! + data[mid + 2]!).toBeGreaterThan(0)
  })
})
