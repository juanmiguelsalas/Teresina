/**
 * Animated film grain filter.
 *
 * The seed advances each frame, so the grain crawls instead of sitting still.
 * Keeps gradients from banding and gives a photographed feel.
 */

import { Filter } from 'pixi.js'
import { respectsReducedMotion } from '../runtime/motion.js'
import { createFilterUniforms, filterVertex, setUniform } from './filterGlsl.js'

const fragment = `#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform vec4 uInputPixel;

uniform float uSeed;
uniform float uIntensity;

float rand(vec2 co) {
  return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
}

float noise(vec2 uv) {
  vec2 i = floor(uv);
  vec2 f = fract(uv);
  f = f * f * (3.0 - 2.0 * f);

  float a = rand(i);
  float b = rand(i + vec2(1.0, 0.0));
  float c = rand(i + vec2(0.0, 1.0));
  float d = rand(i + vec2(1.0, 1.0));

  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main(void) {
  vec4 color = texture(uTexture, vTextureCoord);

  vec2 grainUv = gl_FragCoord.xy + vec2(uSeed, uSeed * 1.7);
  float grain = noise(grainUv * 0.5) - 0.5;
  color.rgb += grain * uIntensity;

  finalColor = color;
}
`

export interface FilmGrainFilter extends Filter {
  setIntensity(value: number): void
  update(dt: number): void
}

export function createFilmGrainFilter(): FilmGrainFilter {
  const uniforms = createFilterUniforms({
    uSeed: { value: 7, type: 'f32' },
    uIntensity: { value: 0.045, type: 'f32' },
  })

  const filter = Filter.from({
    gl: { vertex: filterVertex, fragment },
    resources: { uFilmGrainUniforms: uniforms },
  }) as FilmGrainFilter

  filter.setIntensity = (value: number): void => {
    setUniform(uniforms, 'uIntensity', value)
  }

  filter.update = (dt: number): void => {
    if (respectsReducedMotion()) return

    const seed = (uniforms.uniforms.uSeed as number) + dt * 60
    setUniform(uniforms, 'uSeed', seed)
  }

  return filter
}
