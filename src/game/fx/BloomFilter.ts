/**
 * Bloom filter.
 *
 * Extracts bright pixels above threshold, blurs them, and adds them back.
 * Catches sun glint, disc halo, and lamp glow.
 */

import { Filter, BlurFilter, Sprite, Container, RenderTexture, type Renderer } from 'pixi.js'
import { respectsReducedMotion } from '../runtime/motion.js'

const vertex = `#version 300 es
precision highp float;
in vec2 aVertexPosition;
in vec2 aTextureCoord;
out vec2 vTextureCoord;
uniform mat3 projectionMatrix;
void main(void) {
  gl_Position = vec4((projectionMatrix * vec3(aVertexPosition, 1.0)).xy, 0.0, 1.0);
  vTextureCoord = aTextureCoord;
}
`

const extractFragment = `#version 300 es
precision highp float;
in vec2 vTextureCoord;
out vec4 fragColor;
uniform sampler2D uSampler;
uniform float uThreshold;
uniform float uKnee;

void main(void) {
  vec4 color = texture(uSampler, vTextureCoord);
  float maxC = max(max(color.r, color.g), color.b);
  float extracted = smoothstep(uThreshold - uKnee, uThreshold + uKnee, maxC);
  fragColor = color * extracted;
}
`

const compositeFragment = `#version 300 es
precision highp float;
in vec2 vTextureCoord;
out vec4 fragColor;
uniform sampler2D uSampler;
uniform sampler2D uBloomSampler;
uniform float uIntensity;

void main(void) {
  vec4 base = texture(uSampler, vTextureCoord);
  vec4 bloom = texture(uBloomSampler, vTextureCoord);
  fragColor = base + bloom * uIntensity;
}
`

export interface BloomFilter {
  readonly extractFilter: Filter
  readonly blurFilter: BlurFilter
  readonly compositeFilter: Filter
  readonly extractTarget: RenderTexture
  readonly blurTarget: RenderTexture
  resize(width: number, height: number): void
  apply(renderer: Renderer, input: RenderTexture, output: RenderTexture, clear: boolean): void
  setThreshold(value: number): void
  setKnee(value: number): void
  setRadius(value: number): void
  setIntensity(value: number): void
  setEnabled(value: boolean): void
  destroy(): void
}

export function createBloomFilter(renderer: Renderer, width: number, height: number): BloomFilter {
  const extractFilter = Filter.from({
    gl: { vertex, fragment: extractFragment },
    gpu: {
      vertex: {
        source: vertex.replace('#version 300 es', '').replace('precision highp float;', ''),
      },
      fragment: {
        source: extractFragment
          .replace('#version 300 es', '')
          .replace('precision highp float;', ''),
      },
    },
    resources: {
      uThreshold: 0.9,
      uKnee: 0.1,
    },
  })

  const blurFilter = new BlurFilter()
  blurFilter.blur = 12
  blurFilter.quality = 3
  blurFilter.resolution = 0.5

  const compositeFilter = Filter.from({
    gl: { vertex, fragment: compositeFragment },
    gpu: {
      vertex: {
        source: vertex.replace('#version 300 es', '').replace('precision highp float;', ''),
      },
      fragment: {
        source: compositeFragment
          .replace('#version 300 es', '')
          .replace('precision highp float;', ''),
      },
    },
    resources: {
      uIntensity: 1.0,
    },
  })

  const extractTarget = RenderTexture.create({ width, height, resolution: 0.5 })
  const blurTarget = RenderTexture.create({ width, height, resolution: 0.5 })

  const extractSprite = new Sprite(extractTarget)
  const blurSprite = new Sprite(blurTarget)

  const extractContainer = new Container()
  extractContainer.addChild(extractSprite)

  const blurContainer = new Container()
  blurContainer.addChild(blurSprite)
  blurContainer.filters = [blurFilter]

  extractSprite.scale.set(2)
  blurSprite.scale.set(2)

  let _threshold = 0.9
  let _knee = 0.1
  let _radius = 12
  let _intensity = 1.0
  let _enabled = true

  return {
    extractFilter,
    blurFilter,
    compositeFilter,
    extractTarget,
    blurTarget,
    resize(width: number, height: number) {
      extractTarget.resize(width, height)
      blurTarget.resize(width, height)
    },
    apply(renderer: Renderer, input: RenderTexture, output: RenderTexture, clear: boolean) {
      if (!_enabled || respectsReducedMotion()) {
        const passthroughContainer = new Container()
        const sprite = new Sprite(input)
        passthroughContainer.addChild(sprite)
        renderer.render({ container: passthroughContainer, target: output, clear })
        passthroughContainer.destroy({ children: true })
        return
      }

      // Extract bright pixels
      extractContainer.filters = [extractFilter]
      renderer.render({ container: extractContainer, target: extractTarget, clear: true })

      // Blur the extracted
      renderer.render({ container: blurContainer, target: blurTarget, clear: true })

      // Composite back
      compositeFilter.resources.uBloomSampler = blurTarget
      const compositeContainer = new Container()
      const compositeSprite = new Sprite(input)
      compositeContainer.addChild(compositeSprite)
      compositeContainer.filters = [compositeFilter]
      renderer.render({ container: compositeContainer, target: output, clear })
      compositeContainer.destroy({ children: true })
    },
    setThreshold(value: number) {
      _threshold = value
      extractFilter.resources.uThreshold = value
    },
    setKnee(value: number) {
      _knee = value
      extractFilter.resources.uKnee = value
    },
    setRadius(value: number) {
      _radius = value
      blurFilter.blur = value
    },
    setIntensity(value: number) {
      _intensity = value
      compositeFilter.resources.uIntensity = value
    },
    setEnabled(value: boolean) {
      _enabled = value
    },
    destroy() {
      extractTarget.destroy()
      blurTarget.destroy()
      extractFilter.destroy()
      blurFilter.destroy()
      compositeFilter.destroy()
      extractContainer.destroy({ children: true })
      blurContainer.destroy({ children: true })
    },
  }
}
