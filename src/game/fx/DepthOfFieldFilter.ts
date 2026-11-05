/**
 * Depth of field.
 *
 * There is no depth buffer behind a drawing like this one, so the focus is
 * expressed the way a camera operator would say it: a band of the frame that
 * is sharp, and everything above and below it that falls out of focus.
 *
 * The blur grows with the distance from that band, so the boat's deck can be
 * the sharp thing while the water behind it softens.
 */

import { Filter } from 'pixi.js'
import { createFilterUniforms, filterVertex, setUniform } from './filterGlsl.js'

const fragment = `#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform vec4 uInputPixel;

uniform float uFocusDistance;
uniform float uFocusRange;
uniform float uAperture;
uniform float uMaxBlur;

const int TAPS = 8;

void main(void) {
  vec2 uv = vTextureCoord;

  float distance = abs(uv.y - uFocusDistance);
  float falloff = clamp((distance - uFocusRange) / max(0.001, 1.0 - uFocusRange), 0.0, 1.0);
  float radius = falloff * uAperture * uMaxBlur;

  if (radius < 0.5) {
    finalColor = texture(uTexture, uv);
    return;
  }

  vec2 texel = uInputPixel.zw;
  vec4 sum = texture(uTexture, uv);
  float weight = 1.0;

  for (int i = 0; i < TAPS; i++) {
    float angle = float(i) * 0.7853981634;
    vec2 offset = vec2(cos(angle), sin(angle)) * radius * texel;
    sum += texture(uTexture, uv + offset);
    weight += 1.0;
  }

  finalColor = sum / weight;
}
`

export interface DepthOfFieldFilter {
  readonly filter: Filter
  setEnabled(value: boolean): void
  enabled: boolean
  setFocusDistance(distance: number): void
  setAperture(aperture: number): void
  updateFocus(worldY: number, horizonY: number, screenHeight: number): void
  destroy(): void
}

export function createDepthOfFieldFilter(): DepthOfFieldFilter {
  const uniforms = createFilterUniforms({
    uFocusDistance: { value: 0.5, type: 'f32' },
    uFocusRange: { value: 0.12, type: 'f32' },
    uAperture: { value: 0.02, type: 'f32' },
    uMaxBlur: { value: 12, type: 'f32' },
  })

  const filter = Filter.from({
    gl: { vertex: filterVertex, fragment },
    resources: { uDofUniforms: uniforms },
  })

  let _enabled = false

  return {
    filter,
    setEnabled(value: boolean) {
      _enabled = value
      filter.enabled = value
    },
    get enabled() {
      return _enabled
    },
    setFocusDistance(distance: number) {
      setUniform(uniforms, 'uFocusDistance', clamp(distance, 0, 1))
    },
    setAperture(aperture: number) {
      setUniform(uniforms, 'uAperture', clamp(aperture, 0.005, 0.1))
    },
    updateFocus(worldY: number, horizonY: number, screenHeight: number) {
      const span = Math.max(1, screenHeight - horizonY)
      setUniform(uniforms, 'uFocusDistance', clamp((worldY - horizonY) / span, 0, 1))
    },
    destroy() {
      filter.destroy()
    },
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}
