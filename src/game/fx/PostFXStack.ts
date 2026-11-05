/**
 * PostFX Stack.
 *
 * The stack turns the rendered scene into the picture the player sees:
 *
 *   1. Bloom - the bright pass, its blur, and the additive glow
 *   2. Depth of field - the focus band, when a beat asks for it
 *   3. Chromatic aberration - a red/blue split at the edges
 *   4. Era LUT - the colour grade of the era the campaign is in
 *   5. Film grain - the crawling noise over the whole frame
 *   6. Vignette - the frame closing in at the edges
 *
 * The filters are hung on a container rather than rendered one by one: PixiJS
 * owns the chain, and with it the ping-pong between the input and the output
 * texture that a hand-rolled chain gets wrong.
 */

import { Container, RenderTexture, Sprite, type Filter, type Renderer } from 'pixi.js'
import {
  createChromaticAberrationFilter,
  type ChromaticAberrationFilter,
} from './ChromaticAberrationFilter.js'
import { createBloomFilter, type BloomFilter } from './BloomFilter.js'
import { createFilmGrainFilter, type FilmGrainFilter } from './FilmGrainFilter.js'
import { createEraLutFilter } from './EraLUT.js'
import { createDepthOfFieldFilter, type DepthOfFieldFilter } from './DepthOfFieldFilter.js'
import { createVignetteTexture } from './textures.js'
import { respectsReducedMotion } from '../runtime/motion.js'
import type { EraId } from '../../core/types.js'

export interface PostFXStackOptions {
  renderer: Renderer
  width: number
  height: number
  initialEra?: EraId
}

export interface PostFXStack {
  readonly chromaticAberration: ChromaticAberrationFilter
  readonly bloom: BloomFilter
  readonly filmGrain: FilmGrainFilter
  readonly eraLutFilter: Filter
  readonly dofFilter: DepthOfFieldFilter
  readonly rootContainer: Container
  apply(input: RenderTexture, output: RenderTexture | null, clear: boolean): void
  update(dt: number): void
  resize(width: number, height: number): void
  setEra(era: EraId): void
  get currentEra(): EraId
  setVignetteIntensity(value: number): void
  setEraIntensity(value: number): void
  setBloomIntensity(value: number): void
  setBloomThreshold(value: number): void
  setChromaticAberration(value: number): void
  setFilmGrainIntensity(value: number): void
  setEnabled(value: boolean): void
  get enabled(): boolean
  destroy(): void
}

export function createPostFXStack(options: PostFXStackOptions): PostFXStack {
  const renderer = options.renderer
  let width = options.width
  let height = options.height
  let currentEra = options.initialEra ?? 'e1'

  const chromaticAberration = createChromaticAberrationFilter()
  chromaticAberration.setAberration(0.0005)

  const bloom = createBloomFilter(renderer, width, height)
  bloom.setThreshold(0.9)
  bloom.setKnee(0.1)
  bloom.setRadius(12)
  bloom.setIntensity(1.0)

  const filmGrain = createFilmGrainFilter()
  filmGrain.setIntensity(0.045)

  const eraLut = createEraLutFilter(renderer, currentEra)
  const eraLutFilter = eraLut.filter

  const dofFilter = createDepthOfFieldFilter()

  // The bloom writes the graded frame into this texture, which the filter
  // chain then reads.
  const compositeTarget = RenderTexture.create({
    width,
    height,
    resolution: renderer.resolution,
  })

  const compositeSprite = new Sprite(compositeTarget)
  const gradedContainer = new Container()
  gradedContainer.addChild(compositeSprite)
  gradedContainer.filters = [dofFilter.filter, chromaticAberration, eraLutFilter, filmGrain]

  const vignette = new Sprite(createVignetteTexture())
  vignette.width = width
  vignette.height = height

  const rootContainer = new Container()
  rootContainer.addChild(gradedContainer, vignette)

  let _enabled = true
  let _vignetteIntensity = 0.35

  const blitContainer = new Container()
  const blitSprite = new Sprite()
  blitContainer.addChild(blitSprite)

  function syncFilterState(): void {
    const live = _enabled && !respectsReducedMotion()
    chromaticAberration.enabled = live
    eraLutFilter.enabled = live
    filmGrain.enabled = live
    dofFilter.filter.enabled = live && dofFilter.enabled
    vignette.visible = live
    vignette.alpha = _vignetteIntensity
  }

  syncFilterState()

  return {
    chromaticAberration,
    bloom,
    filmGrain,
    eraLutFilter,
    dofFilter,
    rootContainer,
    apply(input: RenderTexture, output: RenderTexture | null, clear: boolean) {
      if (!_enabled || respectsReducedMotion()) {
        blitSprite.texture = input
        renderer.render({ container: blitContainer, target: output ?? undefined, clear })
        return
      }

      bloom.apply(renderer, input, compositeTarget, true)
      renderer.render({ container: rootContainer, target: output ?? undefined, clear })
    },
    update(dt: number) {
      if (_enabled && !respectsReducedMotion()) {
        filmGrain.update(dt)
      }
    },
    resize(newWidth: number, newHeight: number) {
      width = newWidth
      height = newHeight
      bloom.resize(newWidth, newHeight)
      compositeTarget.resize(newWidth, newHeight)
      vignette.width = newWidth
      vignette.height = newHeight
    },
    setEra(era: EraId) {
      currentEra = era
      eraLut.setEra(era)
    },
    get currentEra() {
      return currentEra
    },
    setVignetteIntensity(value: number) {
      _vignetteIntensity = value
      vignette.alpha = value
    },
    setEraIntensity(value: number) {
      eraLut.setIntensity(value)
    },
    setBloomIntensity(value: number) {
      bloom.setIntensity(value)
    },
    setBloomThreshold(value: number) {
      bloom.setThreshold(value)
    },
    setChromaticAberration(value: number) {
      chromaticAberration.setAberration(value)
    },
    setFilmGrainIntensity(value: number) {
      filmGrain.setIntensity(value)
    },
    setEnabled(value: boolean) {
      _enabled = value
      syncFilterState()
    },
    get enabled() {
      return _enabled
    },
    destroy() {
      chromaticAberration.destroy()
      bloom.destroy()
      filmGrain.destroy()
      eraLut.destroy()
      dofFilter.destroy()
      compositeTarget.destroy()
      blitContainer.destroy({ children: true })
      rootContainer.destroy({ children: true })
    },
  }
}
