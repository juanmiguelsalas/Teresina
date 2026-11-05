/**
 * Shared plumbing for the custom filters.
 *
 * PixiJS v8 draws a filter as a full-screen quad. The quad carries a single
 * `aPosition` attribute, the frame maths arrives through the global filter
 * uniforms (`uInputSize`, `uOutputFrame`, `uOutputTexture`) and the image
 * being filtered is bound as `uTexture`. A shader that names anything else
 * (`aVertexPosition`, `aTextureCoord`, `uSampler`, `projectionMatrix` — all
 * PixiJS v7 names) links, runs, and draws nothing at all.
 *
 * So every custom filter in this folder starts from `filterVertex`, samples
 * `uTexture`, and keeps its own values in a `UniformGroup`.
 *
 * Only the WebGL renderer is wired up. The game asks for `preference: 'webgl'`,
 * and a WGSL mirror of these shaders would be a second thing to keep true.
 */

import { UniformGroup } from 'pixi.js'

/** The vertex shader every filter in this folder uses. */
export const filterVertex = `#version 300 es
precision highp float;

in vec2 aPosition;
out vec2 vTextureCoord;

uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;

vec4 filterVertexPosition(void) {
    vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;

    position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
    position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;

    return vec4(position, 0.0, 1.0);
}

vec2 filterTextureCoord(void) {
    return aPosition * (uOutputFrame.zw * uInputSize.zw);
}

void main(void) {
    gl_Position = filterVertexPosition();
    vTextureCoord = filterTextureCoord();
}
`

/**
 * The values a filter carries of its own.
 *
 * `UniformGroup` is the only thing a PixiJS v8 shader resource may hold for a
 * plain number or vector: a bare value is read as a uniform *structure* and
 * throws while the group is being built.
 */
export type FilterUniformType = 'f32' | 'vec2<f32>' | 'vec3<f32>' | 'vec4<f32>'

export interface FilterUniform {
  value: number | Float32Array
  type: FilterUniformType
}

/**
 * The values a filter carries of its own.
 *
 * `UniformGroup` is the only thing a PixiJS v8 shader resource may hold for a
 * plain number or vector: a bare value is read as a uniform *structure* and
 * throws while the group is being built.
 */
export type FilterUniformSpec = Record<string, FilterUniform>

/** Build the uniform group a filter carries its own values in. */
export function createFilterUniforms(spec: FilterUniformSpec): UniformGroup {
  return new UniformGroup(spec)
}

/**
 * Write a value into a uniform group.
 *
 * The group keeps the live values in `uniforms`, and the renderer re-uploads a
 * non-static group every time the shader binds, so writing here is enough.
 */
export function setUniform(group: UniformGroup, name: string, value: number): void {
  group.uniforms[name] = value
}

/** Write a vec2 into a uniform group. */
export function setUniform2(group: UniformGroup, name: string, x: number, y: number): void {
  const current = group.uniforms[name] as Float32Array | undefined
  if (current && current.length >= 2) {
    current[0] = x
    current[1] = y
    return
  }

  group.uniforms[name] = new Float32Array([x, y])
}
