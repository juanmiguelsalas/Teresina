/**
 * Lens Glare / God Rays.
 *
 * Radial streaks from bright sources (sun, moon, lamps):
 * - Mesh with 16 long thin triangles, additive blend
 * - Rotation = -camera.rotation
 * - Ghosts: 3-4 scaled copies of bright source, diminishing alpha, chromatic shift
 * Only when sunStrength > 0.3 or storm (lightning)
 */

import { Container, Mesh, MeshGeometry, Filter, type Texture, type Renderer } from 'pixi.js'
import { respectsReducedMotion } from '../runtime/motion.js'

const STREAK_COUNT = 16
const GHOST_COUNT = 4

const streakVertex = `#version 300 es
precision highp float;
in vec2 aVertexPosition;
in float aStreakIndex;
out float vStreakIndex;
uniform mat3 projectionMatrix;
uniform float uRotation;
uniform float uStreakLength;
uniform vec2 uCenter;
uniform vec2 uResolution;

void main(void) {
  vec2 pos = aVertexPosition;
  float streakAngle = aStreakIndex * 3.14159 * 2.0 / 16.0 + uRotation;
  vec2 dir = vec2(cos(streakAngle), sin(streakAngle));
  
  // Stretch along streak direction
  pos.y *= uStreakLength;
  
  // Rotate
  float c = cos(streakAngle);
  float s = sin(streakAngle);
  vec2 rotated = vec2(
    pos.x * c - pos.y * s,
    pos.x * s + pos.y * c
  );
  
  vec2 finalPos = uCenter + rotated * min(uResolution.x, uResolution.y) * 0.5;
  gl_Position = vec4((projectionMatrix * vec3(finalPos, 1.0)).xy, 0.0, 1.0);
  vStreakIndex = aStreakIndex;
}
`

const streakFragment = `#version 300 es
precision highp float;
in float vStreakIndex;
out vec4 fragColor;
uniform sampler2D uSource;
uniform float uIntensity;
uniform float uTime;
uniform float uStreakLength;

void main(void) {
  // Fade from center outward
  float fade = 1.0 - abs(vStreakIndex / 16.0);
  fade = pow(fade, 2.0);
  
  // Subtle animation
  float pulse = 0.95 + 0.05 * sin(uTime * 2.0 + vStreakIndex * 0.5);
  
  vec3 color = texture(uSource, vec2(0.5, 0.5)).rgb;
  float alpha = uIntensity * fade * pulse * 0.15;
  
  // Additive blend - bright colors only
  float luminance = dot(color, vec3(0.299, 0.587, 0.114));
  alpha *= smoothstep(0.3, 1.0, luminance);
  
  fragColor = vec4(color * alpha, alpha);
}
`

const ghostVertex = `#version 300 es
precision highp float;
in vec2 aVertexPosition;
in vec2 aTextureCoord;
out vec2 vTextureCoord;
uniform mat3 projectionMatrix;
uniform vec2 uCenter;
uniform float uScale;
uniform vec2 uOffset;
uniform vec2 uResolution;

void main(void) {
  vec2 pos = aVertexPosition * uScale + uOffset;
  vec2 finalPos = uCenter + pos * min(uResolution.x, uResolution.y) * 0.5;
  gl_Position = vec4((projectionMatrix * vec3(finalPos, 1.0)).xy, 0.0, 1.0);
  vTextureCoord = aTextureCoord;
}
`

const ghostFragment = `#version 300 es
precision highp float;
in vec2 vTextureCoord;
out vec4 fragColor;
uniform sampler2D uSource;
uniform float uAlpha;
uniform float uChromaticShift;
uniform float uTime;

void main(void) {
  vec2 uv = vTextureCoord;
  vec2 center = vec2(0.5, 0.5);
  vec2 dir = normalize(uv - center);
  
  // Chromatic aberration on ghosts
  vec2 redUV = uv + dir * uChromaticShift;
  vec2 blueUV = uv - dir * uChromaticShift;
  
  float r = texture(uSource, redUV).r;
  float g = texture(uSource, uv).g;
  float b = texture(uSource, blueUV).b;
  float a = texture(uSource, uv).a * uAlpha;
  
  fragColor = vec4(r, g, b, a);
}
`

export interface LensGlareOptions {
  renderer: Renderer
  width: number
  height: number
  sourceTexture: Texture
}

export interface LensGlare {
  readonly container: Container
  update(dt: number, cameraRotation: number): void
  resize(width: number, height: number): void
  setSunStrength(value: number): void
  setStorm(value: boolean): void
  setIntensity(value: number): void
  destroy(): void
}

export function createLensGlare(options: LensGlareOptions): LensGlare {
  const sourceTexture = options.sourceTexture
  const container = new Container()
  container.sortableChildren = true

  // Create streak mesh (16 triangles radiating from center)
  const streakPositions = new Float32Array(STREAK_COUNT * 3 * 2)
  const streakIndices = new Uint32Array(STREAK_COUNT * 3)
  const streakIndexAttr = new Float32Array(STREAK_COUNT * 3)

  for (let i = 0; i < STREAK_COUNT; i++) {
    const baseIdx = i * 3
    streakPositions[baseIdx * 2] = 0
    streakPositions[baseIdx * 2 + 1] = 0
    streakPositions[baseIdx * 2 + 2] = -0.005
    streakPositions[baseIdx * 2 + 3] = 1
    streakPositions[baseIdx * 2 + 4] = 0.005
    streakPositions[baseIdx * 2 + 5] = 1

    streakIndexAttr[baseIdx] = i
    streakIndexAttr[baseIdx + 1] = i
    streakIndexAttr[baseIdx + 2] = i

    streakIndices[baseIdx] = baseIdx
    streakIndices[baseIdx + 1] = baseIdx + 1
    streakIndices[baseIdx + 2] = baseIdx + 2
  }

  const streakGeometry = new MeshGeometry({
    positions: streakPositions,
    indices: streakIndices,
  })
  streakGeometry.addAttribute('aStreakIndex', { buffer: streakIndexAttr, format: 'float32' })

  const streakFilter = Filter.from({
    gl: { vertex: streakVertex, fragment: streakFragment },
    gpu: {
      vertex: {
        source: streakVertex.replace('#version 300 es', '').replace('precision highp float;', ''),
      },
      fragment: {
        source: streakFragment.replace('#version 300 es', '').replace('precision highp float;', ''),
      },
    },
    resources: {
      uSource: sourceTexture,
      uIntensity: 1.0,
      uTime: 0,
      uStreakLength: 0.8,
      uRotation: 0,
      uCenter: [0.5, 0.5] as [number, number],
      uResolution: [options.width, options.height] as [number, number],
    },
  })

  const streakMesh = new Mesh({ geometry: streakGeometry, shader: streakFilter })
  streakMesh.state.blend = true
  streakMesh.state.blendMode = 'add'
  streakMesh.zIndex = 10
  container.addChild(streakMesh)

  // Create ghost meshes (scaled copies of source)
  const ghostMeshes: Mesh[] = []

  for (let i = 0; i < GHOST_COUNT; i++) {
    const scale = 0.3 + i * 0.15
    const alpha = 0.15 * Math.pow(0.5, i)
    const offsetX = (i + 1) * 0.08
    const offsetY = (i + 1) * 0.04
    const chromaticShift = 0.001 * (i + 1) * 0.5

    const ghostGeometry = new MeshGeometry({
      positions: new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]),
      uvs: new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]),
      indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    })

    const ghostFilter = Filter.from({
      gl: { vertex: ghostVertex, fragment: ghostFragment },
      gpu: {
        vertex: {
          source: ghostVertex.replace('#version 300 es', '').replace('precision highp float;', ''),
        },
        fragment: {
          source: ghostFragment
            .replace('#version 300 es', '')
            .replace('precision highp float;', ''),
        },
      },
      resources: {
        uSource: sourceTexture,
        uAlpha: alpha,
        uChromaticShift: chromaticShift,
        uTime: 0,
        uCenter: [0.5, 0.5] as [number, number],
        uScale: scale,
        uOffset: [offsetX, offsetY] as [number, number],
        uResolution: [options.width, options.height] as [number, number],
      },
    })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ghostMesh = new Mesh({ geometry: ghostGeometry, shader: ghostFilter as any })
    ghostMesh.state.blend = true
    ghostMesh.state.blendMode = 'normal'
    ghostMesh.zIndex = 10 + i + 1
    container.addChild(ghostMesh)
    ghostMeshes.push(ghostMesh)
  }

  let _enabled = false
  let _intensity = 1.0
  let _time = 0
  let _rotation = 0
  let _sunStrength = 0
  let _storm = false

  return {
    container,
    update(dt: number, cameraRotation: number) {
      _time += dt

      if (respectsReducedMotion()) {
        _enabled = false
        container.visible = false
        return
      }

      _enabled = _sunStrength > 0.3 || _storm
      container.visible = _enabled

      if (!_enabled) return

      _rotation = -cameraRotation

      // Update streak mesh
      const streakShader = streakMesh.shader
      if (streakShader) {
        streakShader.resources.uTime = _time
        streakShader.resources.uRotation = _rotation
        streakShader.resources.uIntensity = _intensity * _sunStrength
      }

      // Update ghost meshes
      for (let i = 0; i < ghostMeshes.length; i++) {
        const ghost = ghostMeshes[i]
        if (!ghost) continue
        const shader = ghost.shader
        if (shader) {
          shader.resources.uTime = _time
          shader.resources.uAlpha = _intensity * _sunStrength * (0.15 * Math.pow(0.5, i))
        }
      }
    },
    resize(width: number, height: number) {
      const streakShader = streakMesh.shader
      if (streakShader) {
        streakShader.resources.uResolution = [width, height]
      }
      for (const ghost of ghostMeshes) {
        const shader = ghost.shader
        if (shader) {
          shader.resources.uResolution = [width, height]
        }
      }
    },
    setSunStrength(value: number) {
      _sunStrength = Math.max(0, Math.min(1, value))
    },
    setStorm(value: boolean) {
      _storm = value
    },
    setIntensity(value: number) {
      _intensity = Math.max(0, value)
    },
    destroy() {
      streakMesh.destroy()
      for (const ghost of ghostMeshes) {
        ghost.destroy()
      }
      container.destroy({ children: true })
    },
  }
}
