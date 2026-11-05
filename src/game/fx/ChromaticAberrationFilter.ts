/**
 * Chromatic aberration filter.
 *
 * Subtle red/blue channel offset at the edges of the frame.
 * The effect increases with distance from center, mimicking lens imperfections.
 */

import { Filter } from 'pixi.js'
import { createFilterUniforms, filterVertex, setUniform } from './filterGlsl.js'

const fragment = `#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform vec4 uInputSize;

uniform float uAberration;
uniform vec2 uCenter;

void main(void) {
  vec2 uv = vTextureCoord;
  vec2 aspect = vec2(uInputSize.y / max(1.0, uInputSize.x), 1.0);
  vec2 delta = uv - uCenter;

  float dist = length(delta * aspect) * 1.414;
  float edge = smoothstep(0.25, 0.9, dist);

  vec2 dir = normalize(delta + vec2(0.00001));
  vec2 offset = dir * uAberration * edge;

  float r = texture(uTexture, uv + offset).r;
  float g = texture(uTexture, uv).g;
  float b = texture(uTexture, uv - offset).b;
  float a = texture(uTexture, uv).a;

  finalColor = vec4(r, g, b, a);
}
`

export interface ChromaticAberrationFilter extends Filter {
  setAberration(value: number): void
  setCenter(x: number, y: number): void
}

export function createChromaticAberrationFilter(): ChromaticAberrationFilter {
  const uniforms = createFilterUniforms({
    uAberration: { value: 0.0005, type: 'f32' },
    uCenter: { value: new Float32Array([0.5, 0.5]), type: 'vec2<f32>' },
  })

  const filter = Filter.from({
    gl: { vertex: filterVertex, fragment },
    resources: { uAberrationUniforms: uniforms },
  }) as ChromaticAberrationFilter

  filter.setAberration = (value: number): void => {
    setUniform(uniforms, 'uAberration', value)
  }

  filter.setCenter = (x: number, y: number): void => {
    const center = uniforms.uniforms.uCenter as Float32Array
    center[0] = x
    center[1] = y
  }

  return filter
}
