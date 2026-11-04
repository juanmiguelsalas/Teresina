/**
 * Animated film grain filter.
 *
 * Seed advances each frame: seed += dt * 60
 * Keeps gradients from banding and gives a photographed feel.
 */

import { Filter } from 'pixi.js'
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

const fragment = `#version 300 es
precision highp float;
in vec2 vTextureCoord;
out vec4 fragColor;
uniform sampler2D uSampler;
uniform float uSeed;
uniform float uIntensity;
uniform vec2 uResolution;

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
  vec2 uv = vTextureCoord;
  vec4 color = texture(uSampler, uv);
  
  // Animated grain: offset UV by seed for temporal variation
  float grain = noise(uv * uResolution * 0.5 + uSeed) - 0.5;
  color.rgb += grain * uIntensity;
  
  fragColor = color;
}
`

export interface FilmGrainFilter extends Filter {
  setResolution(width: number, height: number): void
  setIntensity(value: number): void
  update(dt: number): void
  setEnabled(value: boolean): void
  enabled: boolean
}

export function createFilmGrainFilter(): FilmGrainFilter {
  const filter = Filter.from({
    gl: { vertex, fragment },
    gpu: {
      vertex: {
        source: vertex.replace('#version 300 es', '').replace('precision highp float;', ''),
      },
      fragment: {
        source: fragment.replace('#version 300 es', '').replace('precision highp float;', ''),
      },
    },
    resources: {
      uIntensity: 0.045,
      uSeed: 7,
      uResolution: [1920, 1080] as [number, number],
    },
  }) as FilmGrainFilter

  let _enabled = true

  filter.setResolution = (width: number, height: number) => {
    filter.resources.uResolution = [width, height]
  }

  filter.setIntensity = (value: number) => {
    filter.resources.uIntensity = value
  }

  filter.update = (dt: number) => {
    if (!_enabled || respectsReducedMotion()) return
    const seed = (filter.resources.uSeed as number) + dt * 60
    filter.resources.uSeed = seed
  }

  filter.setEnabled = (value: boolean) => {
    _enabled = value
  }

  Object.defineProperty(filter, 'enabled', {
    get: () => _enabled,
    set: (value: boolean) => {
      _enabled = value
    },
  })

  return filter
}
