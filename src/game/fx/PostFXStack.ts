/**
 * PostFX Stack.
 *
 * Orchestrates the full filter chain in order:
 * 1. ChromaticAberrationFilter - subtle R/B offset at edges
 * 2. BloomFilter - threshold 0.9, knee 0.1, radius 12
 * 3. Vignette - radial gradient Mesh (resolution independent)
 * 4. FilmGrainFilter - animated seed
 * 5. EraLUT (ColorGrading) - 3D LUT per era
 */

import {
  Container,
  Filter,
  Mesh,
  MeshGeometry,
  RenderTexture,
  type Renderer,
  Sprite,
} from 'pixi.js'
import {
  createChromaticAberrationFilter,
  type ChromaticAberrationFilter,
} from './ChromaticAberrationFilter.js'
import { createBloomFilter, type BloomFilter } from './BloomFilter.js'
import { createFilmGrainFilter, type FilmGrainFilter } from './FilmGrainFilter.js'
import { generateAllEraLUTs, lutVertex, lutFragment } from './EraLUT.js'
import { createDepthOfFieldFilter, type DepthOfFieldFilter } from './DepthOfFieldFilter.js'
import { respectsReducedMotion } from '../runtime/motion.js'
import type { EraId } from '../../core/types.js'

export interface PostFXStackOptions {
  renderer: Renderer
  width: number
  height: number
  initialEra?: EraId
}

export interface PostFXStack {
  readonly chromaticAberration: ChromaticAberrationFilter
  readonly bloom: BloomFilter
  readonly filmGrain: FilmGrainFilter
  readonly eraLutFilter: Filter
  readonly vignetteMesh: Mesh
  readonly rootContainer: Container
  readonly dofFilter: DepthOfFieldFilter
  apply(input: RenderTexture, output: RenderTexture, clear: boolean): void
  update(dt: number): void
  resize(width: number, height: number): void
  setEra(era: EraId): void
  get currentEra(): EraId
  setVignetteIntensity(value: number): void
  setEraIntensity(value: number): void
  setBloomIntensity(value: number): void
  setBloomThreshold(value: number): void
  setChromaticAberration(value: number): void
  setFilmGrainIntensity(value: number): void
  setEnabled(value: boolean): void
  get enabled(): boolean
  destroy(): void
}

export function createPostFXStack(options: PostFXStackOptions): PostFXStack {
  const renderer = options.renderer
  const width = options.width
  const height = options.height
  let currentEra = options.initialEra ?? 'e1'

  // 1. Chromatic Aberration
  const chromaticAberration = createChromaticAberrationFilter()
  chromaticAberration.setResolution(width, height)
  chromaticAberration.setAberration(0.0005)

  // 2. Bloom
  const bloom = createBloomFilter(renderer, width, height)
  bloom.setThreshold(0.9)
  bloom.setKnee(0.1)
  bloom.setRadius(12)
  bloom.setIntensity(1.0)

  // 3. Vignette - radial gradient Mesh (resolution independent)
  const vignetteMesh = createVignetteMesh(renderer, width, height)

  // 4. Film Grain
  const filmGrain = createFilmGrainFilter()
  filmGrain.setResolution(width, height)
  filmGrain.setIntensity(0.045)

  // 5. Era LUT (Color Grading)
  const eraLuts = generateAllEraLUTs(renderer)
  const eraLutTexture = eraLuts.get(currentEra)!
  const eraLutFilter = Filter.from({
    gl: { vertex: lutVertex, fragment: lutFragment },
    gpu: {
      vertex: {
        source: lutVertex.replace('#version 300 es', '').replace('precision highp float;', ''),
      },
      fragment: {
        source: lutFragment.replace('#version 300 es', '').replace('precision highp float;', ''),
      },
    },
    resources: {
      uLut: eraLutTexture,
      uLutSize: 16.0,
      uIntensity: 1.0,
    },
  })

  // 6. Depth of Field
  const dofFilter = createDepthOfFieldFilter({ renderer, width, height })

  // Root container that holds the vignette mesh (drawn on top)
  const rootContainer = new Container()
  rootContainer.addChild(vignetteMesh)

  let _enabled = true
  let _vignetteIntensity = 0.35
  let _eraIntensity = 1.0

  return {
    chromaticAberration,
    bloom,
    filmGrain,
    eraLutFilter,
    vignetteMesh,
    rootContainer,
    dofFilter,
    apply(input: RenderTexture, output: RenderTexture, clear: boolean) {
      if (!_enabled || respectsReducedMotion()) {
        // Simple blit
        const tempContainer = new Container()
        const sprite = new Sprite(input)
        tempContainer.addChild(sprite)
        renderer.render({ container: tempContainer, target: output, clear })
        tempContainer.destroy({ children: true })
        return
      }

      // Ping-pong between two temp targets to avoid read/write conflicts
      const tempTargetA = RenderTexture.create({ width, height, resolution: 1 })
      const tempTargetB = RenderTexture.create({ width, height, resolution: 1 })
      let currentInput = input
      let currentOutput = tempTargetA

      // Pass 1: Chromatic Aberration
      chromaticAberration.setResolution(width, height)
      const caContainer = new Container()
      const caSprite = new Sprite(currentInput)
      caContainer.addChild(caSprite)
      caContainer.filters = [chromaticAberration]
      renderer.render({ container: caContainer, target: currentOutput, clear: true })
      caContainer.destroy({ children: true })
      currentInput = currentOutput
      currentOutput = tempTargetB

      // Pass 2: Bloom
      bloom.apply(renderer, currentInput, currentOutput, true)
      ;[currentInput, currentOutput] = [currentOutput, currentInput]

      // Pass 3: Era LUT (Color Grading)
      eraLutFilter.resources.uLutSize = 16.0
      eraLutFilter.resources.uIntensity = _eraIntensity
      const lutContainer = new Container()
      const lutSprite = new Sprite(currentInput)
      lutContainer.addChild(lutSprite)
      lutContainer.filters = [eraLutFilter]
      renderer.render({ container: lutContainer, target: currentOutput, clear: true })
      lutContainer.destroy({ children: true })
      ;[currentInput, currentOutput] = [currentOutput, currentInput]

      // Pass 4: Film Grain
      filmGrain.setResolution(width, height)
      const fgContainer = new Container()
      const fgSprite = new Sprite(currentInput)
      fgContainer.addChild(fgSprite)
      fgContainer.filters = [filmGrain]
      renderer.render({ container: fgContainer, target: currentOutput, clear: true })
      fgContainer.destroy({ children: true })
      ;[currentInput, currentOutput] = [currentOutput, currentInput]

      // Pass 5: Vignette (drawn as mesh on top) - render to output with vignette
      const finalContainer = new Container()
      const finalSprite = new Sprite(currentInput)
      finalContainer.addChild(finalSprite, vignetteMesh)
      const vigShader = vignetteMesh.shader
      if (vigShader) {
        vigShader.resources.uIntensity = _vignetteIntensity
        vigShader.resources.uResolution = [width, height]
      }
      renderer.render({ container: finalContainer, target: output, clear })

      tempTargetA.destroy()
      tempTargetB.destroy()
      finalContainer.destroy({ children: true })
    },
    update(dt: number) {
      if (_enabled && !respectsReducedMotion()) {
        filmGrain.update(dt)
      }
    },
    resize(newWidth: number, newHeight: number) {
      chromaticAberration.setResolution(newWidth, newHeight)
      bloom.resize(newWidth, newHeight)
      filmGrain.setResolution(newWidth, newHeight)
      const vigShader = vignetteMesh.shader
      if (vigShader) {
        vigShader.resources.uResolution = [newWidth, newHeight]
      }
      dofFilter.resize(newWidth, newHeight)
    },
    setEra(era: EraId) {
      currentEra = era
      const lut = eraLuts.get(era)
      if (lut) {
        eraLutFilter.resources.uLut = lut
      }
    },
    get currentEra() {
      return currentEra
    },
    setVignetteIntensity(value: number) {
      _vignetteIntensity = value
    },
    setEraIntensity(value: number) {
      _eraIntensity = value
      eraLutFilter.resources.uIntensity = value
    },
    setBloomIntensity(value: number) {
      bloom.setIntensity(value)
    },
    setBloomThreshold(value: number) {
      bloom.setThreshold(value)
    },
    setChromaticAberration(value: number) {
      chromaticAberration.setAberration(value)
    },
    setFilmGrainIntensity(value: number) {
      filmGrain.setIntensity(value)
    },
    setEnabled(value: boolean) {
      _enabled = value
    },
    get enabled() {
      return _enabled
    },
    destroy() {
      chromaticAberration.destroy()
      bloom.destroy()
      filmGrain.destroy()
      eraLutFilter.destroy()
      vignetteMesh.destroy()
      rootContainer.destroy({ children: true })
      dofFilter.destroy()
      for (const lut of eraLuts.values()) {
        lut.destroy()
      }
      eraLuts.clear()
    },
  }
}

function createVignetteMesh(renderer: Renderer, width: number, height: number): Mesh {
  const geometry = new MeshGeometry({
    positions: new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]),
    uvs: new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  })

  const vignetteFragment = `#version 300 es
  precision highp float;
  in vec2 vTextureCoord;
  out vec4 fragColor;
  uniform float uIntensity;
  uniform vec2 uResolution;
  
  void main(void) {
    vec2 center = vec2(0.5, 0.5);
    vec2 uv = vTextureCoord;
    float aspect = uResolution.x / uResolution.y;
    vec2 diff = (uv - center) * vec2(aspect, 1.0);
    float dist = length(diff) * 1.414;
    float vig = smoothstep(0.3, 1.0, dist);
    float alpha = vig * uIntensity;
    fragColor = vec4(0.0, 0.0, 0.0, alpha);
  }
  `

  const vignetteVertex = `#version 300 es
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

  const filter = Filter.from({
    gl: { vertex: vignetteVertex, fragment: vignetteFragment },
    gpu: {
      vertex: {
        source: vignetteVertex.replace('#version 300 es', '').replace('precision highp float;', ''),
      },
      fragment: {
        source: vignetteFragment
          .replace('#version 300 es', '')
          .replace('precision highp float;', ''),
      },
    },
    resources: {
      uIntensity: 0.35,
      uResolution: [width, height] as [number, number],
    },
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mesh = new Mesh({ geometry, shader: filter as any })
  mesh.state.blend = true
  mesh.state.blendMode = 'normal'
  return mesh
}
