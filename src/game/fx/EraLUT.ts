/**
 * Era LUT filter shader and utilities.
 *
 * Re-exports LUT generation from EraGrade and provides the filter shader
 * for 3D LUT color grading.
 */

import { generateEraLUT, generateAllEraLUTs } from './EraGrade.js'

export { generateEraLUT, generateAllEraLUTs }

/**
 * 3D LUT filter fragment shader.
 * Samples the 3D LUT texture using the classic 3D texture lookup in 2D.
 */
export const lutFragment = `#version 300 es
precision highp float;
in vec2 vTextureCoord;
out vec4 fragColor;
uniform sampler2D uSampler;
uniform sampler2D uLut;
uniform float uLutSize;
uniform float uIntensity;

void main(void) {
  vec4 color = texture(uSampler, vTextureCoord);
  vec3 rgb = color.rgb;
  
  float sliceSize = 1.0 / uLutSize;
  float slicePixelSize = sliceSize / uLutSize;
  
  // Normalize to [0, 1] range for LUT lookup
  vec3 coord = rgb * (uLutSize - 1.0) / uLutSize + 0.5 / uLutSize;
  
  // Find the two slices to interpolate between
  float sliceZ = coord.z * uLutSize;
  float sliceZFloor = floor(sliceZ);
  float sliceZFrac = sliceZ - sliceZFloor;
  
  // Compute UV coordinates for the two slices
  vec2 uv0 = vec2(
    (coord.x + sliceZFloor) * sliceSize,
    coord.y * sliceSize
  );
  vec2 uv1 = vec2(
    (coord.x + sliceZFloor + 1.0) * sliceSize,
    coord.y * sliceSize
  );
  
  vec3 lutColor0 = texture(uLut, uv0).rgb;
  vec3 lutColor1 = texture(uLut, uv1).rgb;
  vec3 lutColor = mix(lutColor0, lutColor1, sliceZFrac);
  
  fragColor = vec4(mix(rgb, lutColor, uIntensity), color.a);
}
`

export const lutVertex = `#version 300 es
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
