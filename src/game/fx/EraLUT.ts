/**
 * Era LUT filter shader and utilities.
 *
 * Re-exports LUT generation from EraGrade and provides the filter shader
 * for 3D LUT color grading.
 */

import { Filter, type Renderer } from 'pixi.js'
import { generateEraLUT, generateAllEraLUTs } from './EraGrade.js'
import { createFilterUniforms, filterVertex, setUniform } from './filterGlsl.js'
import type { EraId } from '../../core/types.js'

export { generateEraLUT, generateAllEraLUTs }

/**
 * 3D LUT filter fragment shader.
 * Samples the 3D LUT texture using the classic 3D texture lookup in 2D.
 */
export const lutFragment = `#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform sampler2D uLut;
uniform float uLutSize;
uniform float uIntensity;

vec3 sampleSlice(vec3 color, float slice) {
  float size = uLutSize;
  float texelWidth = 1.0 / (size * size);
  float texelHeight = 1.0 / size;

  float r = color.r * (size - 1.0) + 0.5;
  float g = color.g * (size - 1.0) + 0.5;

  float x = (slice * size + r) * texelWidth;
  float y = g * texelHeight;

  return texture(uLut, vec2(x, y)).rgb;
}

void main(void) {
  vec4 color = texture(uTexture, vTextureCoord);

  vec3 rgb = color.rgb;
  if (color.a > 0.0) {
    rgb /= color.a;
  }

  float size = uLutSize;
  float blue = rgb.b * (size - 1.0);
  float slice0 = floor(blue);
  float slice1 = min(slice0 + 1.0, size - 1.0);

  vec3 graded = mix(sampleSlice(rgb, slice0), sampleSlice(rgb, slice1), fract(blue));
  vec3 result = mix(rgb, graded, uIntensity);

  finalColor = vec4(result * color.a, color.a);
}
`

export const lutVertex = filterVertex

export interface EraLutFilter {
  readonly filter: Filter
  setEra(era: EraId): void
  setIntensity(value: number): void
  destroy(): void
}

/** Build the LUT filter for the era grade. */
export function createEraLutFilter(
  renderer: Renderer,
  initialEra: EraId,
  lutSize = 16,
): EraLutFilter {
  const luts = generateAllEraLUTs(renderer)
  const uniforms = createFilterUniforms({
    uLutSize: { value: lutSize, type: 'f32' },
    uIntensity: { value: 1.0, type: 'f32' },
  })

  const filter = Filter.from({
    gl: { vertex: lutVertex, fragment: lutFragment },
    resources: {
      uLut: luts.get(initialEra)!.source,
      uLutUniforms: uniforms,
    },
  })

  return {
    filter,
    setEra(era: EraId) {
      const lut = luts.get(era)
      if (lut) {
        filter.resources.uLut = lut.source
      }
    },
    setIntensity(value: number) {
      setUniform(uniforms, 'uIntensity', value)
    },
    destroy() {
      filter.destroy()
      for (const lut of luts.values()) {
        lut.destroy()
      }
      luts.clear()
    },
  }
}
