/**
 * Depth of Field Filter.
 *
 * Subtle bokeh during haul/sieve beats (focus on net/hold) and arrival (focus on quay).
 * focusDistance = boat Y; aperture = 0.02
 * Respects prefers-reduced-motion → disable.
 */

import { Filter, type Renderer, type Texture, Sprite, Container } from 'pixi.js'
import { respectsReducedMotion } from '../runtime/motion.js'

const dofVertex = `#version 300 es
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

const dofFragment = `#version 300 es
precision highp float;
in vec2 vTextureCoord;
out vec4 fragColor;
uniform sampler2D uSampler;
uniform sampler2D uDepthSampler;
uniform float uFocusDistance;
uniform float uAperture;
uniform float uFocalLength;
uniform vec2 uResolution;
uniform float uMaxBlur;

float getDepth(vec2 uv) {
  return texture(uDepthSampler, uv).r;
}

float coc(float depth) {
  // Circle of confusion
  return uAperture * abs(depth - uFocusDistance) / max(0.001, depth);
}

vec3 bokeh(vec2 uv, float cocRadius) {
  if (cocRadius < 0.5) return texture(uSampler, uv).rgb;
  
  vec3 color = vec3(0.0);
  float totalWeight = 0.0;
  
  // Hexagonal bokeh pattern
  for (int i = 0; i < 12; i++) {
    float angle = float(i) * 3.14159 / 6.0;
    vec2 offset = vec2(cos(angle), sin(angle)) * cocRadius * 0.0015;
    vec3 sample = texture(uSampler, uv + offset).rgb;
    float weight = 1.0 - length(offset) / (cocRadius * 0.0015);
    color += sample * weight;
    totalWeight += weight;
  }
  
  return color / max(0.001, totalWeight);
}

void main(void) {
  vec2 uv = vTextureCoord;
  float depth = getDepth(uv);
  float cocRadius = coc(depth);
  cocRadius = min(cocRadius, uMaxBlur);
  
  vec3 color = bokeh(uv, cocRadius);
  float alpha = texture(uSampler, uv).a;
  
  fragColor = vec4(color, alpha);
}
`

export interface DepthOfFieldOptions {
  renderer: Renderer
  width: number
  height: number
  depthTexture?: Texture
}

export interface DepthOfFieldFilter {
  readonly filter: Filter
  apply(renderer: Renderer, input: Texture, output: Texture, clear: boolean): void
  setEnabled(value: boolean): void
  enabled: boolean
  setFocusDistance(distance: number): void
  setAperture(aperture: number): void
  setDepthTexture(texture: Texture): void
  updateFocus(worldY: number, horizonY: number, screenHeight: number): void
  resize(width: number, height: number): void
  destroy(): void
}

export function createDepthOfFieldFilter(options: DepthOfFieldOptions): DepthOfFieldFilter {
  const filter = Filter.from({
    gl: { vertex: dofVertex, fragment: dofFragment },
    gpu: {
      vertex: {
        source: dofVertex.replace('#version 300 es', '').replace('precision highp float;', ''),
      },
      fragment: {
        source: dofFragment.replace('#version 300 es', '').replace('precision highp float;', ''),
      },
    },
    resources: {
      uFocusDistance: 0.5,
      uAperture: 0.02,
      uFocalLength: 0.05,
      uResolution: [options.width, options.height] as [number, number],
      uMaxBlur: 0.015,
      uDepthSampler: options.depthTexture ?? null,
    },
  })

  let _enabled = false
  let _focusDistance = 0.5
  let _aperture = 0.02
  let _depthTexture = options.depthTexture ?? null

  return {
    filter,
    apply(renderer: Renderer, input: Texture, output: Texture, clear: boolean) {
      if (!_enabled || respectsReducedMotion() || !_depthTexture) {
        const passthroughContainer = new Container()
        const sprite = new Sprite(input)
        passthroughContainer.addChild(sprite)
        renderer.render({ container: passthroughContainer, target: output, clear })
        passthroughContainer.destroy({ children: true })
        return
      }

      filter.resources.uDepthSampler = _depthTexture
      const dofContainer = new Container()
      const dofSprite = new Sprite(input)
      dofContainer.addChild(dofSprite)
      dofContainer.filters = [filter]
      renderer.render({ container: dofContainer, target: output, clear })
      dofContainer.destroy({ children: true })
    },
    setEnabled(value: boolean) {
      _enabled = value
    },
    get enabled() {
      return _enabled
    },
    setFocusDistance(distance: number) {
      _focusDistance = Math.max(0, Math.min(1, distance))
      filter.resources.uFocusDistance = _focusDistance
    },
    setAperture(aperture: number) {
      _aperture = Math.max(0.005, Math.min(0.1, aperture))
      filter.resources.uAperture = _aperture
    },
    setDepthTexture(texture: Texture) {
      _depthTexture = texture
      filter.resources.uDepthSampler = texture
    },
    updateFocus(worldY: number, horizonY: number, screenHeight: number) {
      const normalized = (worldY - horizonY) / (screenHeight - horizonY)
      this.setFocusDistance(clamp(normalized, 0.1, 0.95))
    },
    resize(width: number, height: number) {
      filter.resources.uResolution = [width, height]
    },
    destroy() {
      filter.destroy()
    },
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}
