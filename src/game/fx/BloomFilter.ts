/**
 * Bloom filter.
 *
 * Three passes: a bright-pass that keeps only what is above the threshold, a
 * blur of that pass at half resolution, and an additive composite back over
 * the frame. Catches the sun glint, the disc halo and the lamp glow.
 *
 * The bright pass and the blur run as ordinary PixiJS filters, so the
 * renderer handles the ping-pong between the input and the output texture.
 */

import { BlurFilter, Container, Filter, RenderTexture, Sprite, type Renderer } from 'pixi.js'
import { respectsReducedMotion } from '../runtime/motion.js'
import { createFilterUniforms, filterVertex, setUniform } from './filterGlsl.js'

const extractFragment = `#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform float uThreshold;
uniform float uKnee;

void main(void) {
  vec4 color = texture(uTexture, vTextureCoord);

  float maxC = max(max(color.r, color.g), color.b);
  float extracted = smoothstep(uThreshold - uKnee, uThreshold + uKnee, maxC);

  finalColor = vec4(color.rgb * extracted, color.a * extracted);
}
`

/** The bloom runs at half resolution: a blur hides the missing resolution. */
const BLOOM_RESOLUTION = 0.5

export interface BloomFilter {
  readonly extractFilter: Filter
  readonly blurFilter: BlurFilter
  readonly extractTarget: RenderTexture
  readonly blurTarget: RenderTexture
  resize(width: number, height: number): void
  apply(renderer: Renderer, input: RenderTexture, output: RenderTexture, clear: boolean): void
  setThreshold(value: number): void
  setKnee(value: number): void
  setRadius(value: number): void
  setIntensity(value: number): void
  setEnabled(value: boolean): void
  enabled: boolean
  destroy(): void
}

export function createBloomFilter(renderer: Renderer, width: number, height: number): BloomFilter {
  const uniforms = createFilterUniforms({
    uThreshold: { value: 0.9, type: 'f32' },
    uKnee: { value: 0.1, type: 'f32' },
  })

  const extractFilter = Filter.from({
    gl: { vertex: filterVertex, fragment: extractFragment },
    resources: { uBloomUniforms: uniforms },
  })
  extractFilter.resolution = BLOOM_RESOLUTION

  const blurFilter = new BlurFilter({ strength: 12, quality: 3 })
  blurFilter.resolution = BLOOM_RESOLUTION

  const extractTarget = RenderTexture.create({
    width,
    height,
    resolution: BLOOM_RESOLUTION,
    antialias: false,
  })
  const blurTarget = RenderTexture.create({
    width,
    height,
    resolution: BLOOM_RESOLUTION,
    antialias: false,
  })

  const extractContainer = new Container()
  const blurContainer = new Container()
  const compositeContainer = new Container()
  const passthroughContainer = new Container()

  const extractSprite = new Sprite()
  const blurSprite = new Sprite()
  const baseSprite = new Sprite()
  const glowSprite = new Sprite()
  const passthroughSprite = new Sprite()

  extractContainer.addChild(extractSprite)
  extractContainer.filters = [extractFilter]
  blurContainer.addChild(blurSprite)
  blurContainer.filters = [blurFilter]
  compositeContainer.addChild(baseSprite, glowSprite)
  passthroughContainer.addChild(passthroughSprite)

  glowSprite.blendMode = 'add'

  let _radius = 12
  let _intensity = 1.0
  let _enabled = true

  return {
    extractFilter,
    blurFilter,
    extractTarget,
    blurTarget,
    resize(newWidth: number, newHeight: number) {
      extractTarget.resize(newWidth, newHeight)
      blurTarget.resize(newWidth, newHeight)
    },
    apply(renderer: Renderer, input: RenderTexture, output: RenderTexture, clear: boolean) {
      if (!_enabled || respectsReducedMotion()) {
        passthroughSprite.texture = input
        renderer.render({ container: passthroughContainer, target: output, clear })
        return
      }

      // The bright pass reads the frame and writes the lit parts into the
      // extract target. The blur reads that target, never its own output:
      // a texture cannot be sampled while it is the framebuffer.
      extractSprite.texture = input
      renderer.render({ container: extractContainer, target: extractTarget, clear: true })

      blurSprite.texture = extractTarget
      renderer.render({ container: blurContainer, target: blurTarget, clear: true })

      baseSprite.texture = input
      glowSprite.texture = blurTarget
      glowSprite.alpha = _intensity
      renderer.render({ container: compositeContainer, target: output, clear })
    },
    setThreshold(value: number) {
      setUniform(uniforms, 'uThreshold', value)
    },
    setKnee(value: number) {
      setUniform(uniforms, 'uKnee', value)
    },
    setRadius(value: number) {
      _radius = value
      blurFilter.strength = value
    },
    setIntensity(value: number) {
      _intensity = value
    },
    setEnabled(value: boolean) {
      _enabled = value
    },
    get enabled() {
      return _enabled
    },
    destroy() {
      extractTarget.destroy()
      blurTarget.destroy()
      extractFilter.destroy()
      blurFilter.destroy()
      extractContainer.destroy({ children: true })
      blurContainer.destroy({ children: true })
      compositeContainer.destroy({ children: true })
      passthroughContainer.destroy({ children: true })
    },
  }
}
