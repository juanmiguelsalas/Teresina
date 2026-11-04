/**
 * Chromatic aberration filter.
 *
 * Subtle red/blue channel offset at the edges of the frame.
 * The effect increases with distance from center, mimicking lens imperfections.
 */

import { Filter } from 'pixi.js'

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
uniform vec2 uResolution;
uniform float uAberration;
uniform float uCenterX;
uniform float uCenterY;

float vignette(vec2 uv, vec2 center) {
  vec2 diff = uv - center;
  float dist = length(diff * vec2(uResolution.y / uResolution.x, 1.0));
  return smoothstep(0.3, 1.0, dist);
}

void main(void) {
  vec2 uv = vTextureCoord;
  vec2 center = vec2(uCenterX, uCenterY);
  float vig = vignette(uv, center);
  float offset = uAberration * vig * vig;

  vec2 dir = normalize(uv - center);
  vec2 redUV = uv + dir * offset;
  vec2 blueUV = uv - dir * offset;

  float r = texture(uSampler, redUV).r;
  float g = texture(uSampler, uv).g;
  float b = texture(uSampler, blueUV).b;
  float a = texture(uSampler, uv).a;

  fragColor = vec4(r, g, b, a);
}
`

export interface ChromaticAberrationFilter extends Filter {
  setResolution(width: number, height: number): void
  setAberration(value: number): void
  setCenter(x: number, y: number): void
}

export function createChromaticAberrationFilter(): ChromaticAberrationFilter {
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
      uResolution: [1920, 1080] as [number, number],
      uAberration: 0.0005,
      uCenterX: 0.5,
      uCenterY: 0.5,
    },
  }) as ChromaticAberrationFilter

  filter.setResolution = (width: number, height: number) => {
    filter.resources.uResolution = [width, height]
  }

  filter.setAberration = (value: number) => {
    filter.resources.uAberration = value
  }

  filter.setCenter = (x: number, y: number) => {
    filter.resources.uCenterX = x
    filter.resources.uCenterY = y
  }

  return filter
}
