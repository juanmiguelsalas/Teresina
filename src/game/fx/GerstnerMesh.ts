/**
 * Gerstner Wave MeshPlane for realistic ocean surface.
 *
 * Replaces the 4 TilingSprite crest bands with a subdivided MeshPlane
 * using Gerstner wave vertex displacement in a custom shader.
 *
 * Gerstner waves are trochoidal waves that model the orbital motion of water
 * particles, producing realistic peaked crests and flat troughs.
 */

import { MeshPlane, Shader, type Texture, type MeshPlaneOptions } from 'pixi.js'

export interface GerstnerWave {
  /** Wave amplitude (height) */
  amplitude: number
  /** Wavelength in world units */
  wavelength: number
  /** Direction vector (normalized) */
  direction: { x: number; y: number }
  /** Phase offset in radians */
  phase: number
  /** Steepness factor (0-1, higher = sharper crests) */
  steepness: number
}

export interface GerstnerMeshOptions extends Omit<MeshPlaneOptions, 'texture'> {
  /** Width of the plane in world units */
  width: number
  /** Height of the plane in world units */
  height: number
  /** Subdivision count along X */
  segmentsX: number
  /** Subdivision count along Y */
  segmentsY: number
  /** Wave spectrum from weather system */
  waves: GerstnerWave[]
  /** Current time in seconds */
  time: number
}

/** Default wave spectrum for Adriatic swell + wind chop */
export function createDefaultWaveSpectrum(swell: number): GerstnerWave[] {
  const baseAmplitude = 0.5 + swell * 1.5
  const baseWavelength = 120 - swell * 20

  return [
    // Primary swell (long, low)
    {
      amplitude: baseAmplitude * 1.2,
      wavelength: baseWavelength * 1.5,
      direction: { x: 0.95, y: 0.31 }, // NE swell (Bora direction)
      phase: 0,
      steepness: 0.35,
    },
    // Secondary swell
    {
      amplitude: baseAmplitude * 0.7,
      wavelength: baseWavelength * 0.8,
      direction: { x: 0.7, y: 0.71 }, // ENE
      phase: Math.PI * 0.3,
      steepness: 0.28,
    },
    // Wind chop (short, steep)
    {
      amplitude: baseAmplitude * 0.35,
      wavelength: baseWavelength * 0.25,
      direction: { x: 1, y: 0 },
      phase: Math.PI * 0.7,
      steepness: 0.45,
    },
    // Cross chop
    {
      amplitude: baseAmplitude * 0.25,
      wavelength: baseWavelength * 0.18,
      direction: { x: 0.3, y: 0.95 },
      phase: Math.PI * 1.2,
      steepness: 0.4,
    },
    // High frequency detail
    {
      amplitude: baseAmplitude * 0.12,
      wavelength: baseWavelength * 0.08,
      direction: { x: 0.6, y: 0.8 },
      phase: Math.PI * 1.8,
      steepness: 0.3,
    },
  ]
}

/**
 * Create a subdivided MeshPlane for Gerstner wave displacement.
 * The vertex shader will compute wave positions per vertex.
 */
export function createGerstnerPlane(
  width: number,
  height: number,
  segmentsX: number,
  segmentsY: number,
  texture: Texture,
): MeshPlane {
  return new MeshPlane({
    texture,
    width,
    height,
    verticesX: segmentsX,
    verticesY: segmentsY,
  })
}

/**
 * Gerstner wave vertex shader.
 * Computes vertex displacement from multiple wave octaves.
 * Also computes normals for lighting/refraction.
 */
const gerstnerVertexSrc = `#version 300 es
precision highp float;

in vec2 aVertexPosition;
in vec2 aTextureCoord;

uniform mat3 projectionMatrix;
uniform mat3 translationMatrix;
uniform vec4 uColor;

uniform float uTime;
uniform float uWaveCount;
uniform float uAmplitude[5];
uniform float uWavelength[5];
uniform vec2 uDirection[5];
uniform float uPhase[5];
uniform float uSteepness[5];
uniform vec2 uPlaneSize;

out vec2 vTextureCoord;
out vec3 vNormal;
out vec2 vWorldPos;
out float vBreakingFactor;

#define PI 3.14159265359

// Gerstner wave displacement for a single wave
vec3 gerstnerWave(vec2 pos, float amplitude, float wavelength, vec2 direction, float phase, float steepness, float time) {
  float k = 2.0 * PI / wavelength;
  float c = sqrt(9.81 / k); // phase velocity
  float f = k * (dot(direction, pos) - c * time + phase);
  
  float steep = steepness / (k * amplitude + 0.001);
  steep = min(steep, 0.99); // clamp to prevent inversion
  
  float sinF = sin(f);
  float cosF = cos(f);
  
  vec3 offset = vec3(
    direction.x * steep * amplitude * sinF,
    amplitude * cosF,
    direction.y * steep * amplitude * sinF
  );
  
  // Normal calculation
  vec3 normal = vec3(
    -direction.x * steep * k * amplitude * cosF,
    k * amplitude * sinF,
    -direction.y * steep * k * amplitude * cosF
  );
  
  return offset + normal * 0.0; // normal returned via separate computation
}

// Compute normal from height field derivatives
vec3 computeNormal(vec2 pos, float time) {
  const float eps = 0.01;
  float h0 = 0.0;
  float hx = 0.0;
  float hy = 0.0;
  
  for (int i = 0; i < 5; i++) {
    if (i >= int(uWaveCount)) break;
    
    float k = 2.0 * PI / uWavelength[i];
    float c = sqrt(9.81 / k);
    float f = k * (dot(uDirection[i], pos) - c * time + uPhase[i]);
    float steep = uSteepness[i] / (k * uAmplitude[i] + 0.001);
    steep = min(steep, 0.99);
    
    h0 += uAmplitude[i] * cos(f);
    
    float fx = k * (dot(uDirection[i], vec2(pos.x + eps, pos.y)) - c * time + uPhase[i]);
    hx += uAmplitude[i] * cos(fx);
    
    float fy = k * (dot(uDirection[i], vec2(pos.x, pos.y + eps)) - c * time + uPhase[i]);
    hy += uAmplitude[i] * cos(fy);
  }
  
  vec3 n = vec3((h0 - hx) / eps, 1.0, (h0 - hy) / eps);
  return normalize(n);
}

// Detect breaking: horizontal particle velocity > phase velocity
float computeBreakingFactor(vec2 pos, float time) {
  float maxRatio = 0.0;
  
  for (int i = 0; i < 5; i++) {
    if (i >= int(uWaveCount)) break;
    
    float k = 2.0 * PI / uWavelength[i];
    float c = sqrt(9.81 / k); // phase velocity
    float f = k * (dot(uDirection[i], pos) - c * time + uPhase[i]);
    float steep = uSteepness[i] / (k * uAmplitude[i] + 0.001);
    steep = min(steep, 0.99);
    
    // Horizontal orbital velocity
    float u_horiz = uAmplitude[i] * c * k * steep * cos(f);
    float ratio = abs(u_horiz) / (c + 0.001);
    maxRatio = max(maxRatio, ratio);
  }
  
  return smoothstep(0.8, 1.2, maxRatio);
}

void main() {
  vec2 pos = aVertexPosition;
  
  // Sum all wave displacements
  vec3 totalOffset = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    if (i >= int(uWaveCount)) break;
    
    float k = 2.0 * PI / uWavelength[i];
    float c = sqrt(9.81 / k);
    float f = k * (dot(uDirection[i], pos) - c * time + uPhase[i]);
    float steep = uSteepness[i] / (k * uAmplitude[i] + 0.001);
    steep = min(steep, 0.99);
    
    totalOffset.x += uDirection[i].x * steep * uAmplitude[i] * sin(f);
    totalOffset.y += uAmplitude[i] * cos(f);
    totalOffset.z += uDirection[i].y * steep * uAmplitude[i] * sin(f);
  }
  
  vec3 worldPos = vec3(pos, 0.0) + totalOffset;
  
  // Compute normal
  vec3 normal = computeNormal(pos, uTime);
  
  // Breaking detection
  float breaking = computeBreakingFactor(pos, uTime);
  
  vTextureCoord = aTextureCoord;
  vNormal = normal;
  vWorldPos = worldPos.xz;
  vBreakingFactor = breaking;
  
  vec3 projected = projectionMatrix * translationMatrix * vec3(worldPos.xy, 1.0);
  gl_Position = vec4(projected.xy, 0.0, 1.0);
}
`

const gerstnerFragmentSrc = `#version 300 es
precision highp float;

in vec2 vTextureCoord;
in vec3 vNormal;
in vec2 vWorldPos;
in float vBreakingFactor;

uniform vec4 uColor;
uniform sampler2D uSampler;
uniform float uTime;
uniform float uFoamStrength;
uniform vec3 uSunDirection;
uniform vec3 uViewDirection;

out vec4 outColor;

void main() {
  // Base water color from texture
  vec4 texColor = texture(uSampler, vTextureCoord);
  
  // Fresnel term
  float NdotV = max(dot(vNormal, uViewDirection), 0.0);
  float fresnel = pow(1.0 - NdotV, 3.0) * 0.5;
  
  // Specular highlight
  vec3 halfVec = normalize(uSunDirection + uViewDirection);
  float NdotH = max(dot(vNormal, halfVec), 0.0);
  float specular = pow(NdotH, 32.0) * 0.8;
  
  // Foam at breaking crests
  float foam = vBreakingFactor * uFoamStrength;
  
  // Combine
  vec3 color = mix(texColor.rgb, vec3(1.0, 0.98, 0.9), foam);
  color += vec3(specular) * (1.0 - foam);
  color += vec3(fresnel) * 0.3 * (1.0 - foam);
  
  float alpha = texColor.a * (1.0 - foam * 0.5);
  
  outColor = vec4(color, alpha);
}
`

/** Uniform group for Gerstner wave parameters */
export function createGerstnerUniforms(
  time: number,
  waves: GerstnerWave[],
  foamStrength: number,
  sunDirection: { x: number; y: number; z: number },
  viewDirection: { x: number; y: number; z: number },
): Record<string, unknown> {
  const waveCount = Math.min(waves.length, 5)
  const amplitudes = new Float32Array(5)
  const wavelengths = new Float32Array(5)
  const directions = new Float32Array(10) // 5 * vec2
  const phases = new Float32Array(5)
  const steepness = new Float32Array(5)

  for (let i = 0; i < waveCount; i++) {
    const w = waves[i]!
    amplitudes[i] = w.amplitude
    wavelengths[i] = w.wavelength
    directions[i * 2] = w.direction.x
    directions[i * 2 + 1] = w.direction.y
    phases[i] = w.phase
    steepness[i] = w.steepness
  }

  return {
    uTime: time,
    uWaveCount: waveCount,
    uAmplitude: amplitudes,
    uWavelength: wavelengths,
    uDirection: directions,
    uPhase: phases,
    uSteepness: steepness,
    uFoamStrength: foamStrength,
    uSunDirection: new Float32Array([sunDirection.x, sunDirection.y, sunDirection.z]),
    uViewDirection: new Float32Array([viewDirection.x, viewDirection.y, viewDirection.z]),
  }
}

/** Create the Gerstner wave shader */
export function createGerstnerShader(): Shader {
  return Shader.from({
    gl: {
      vertex: gerstnerVertexSrc,
      fragment: gerstnerFragmentSrc,
    },
    gpu: {
      vertex: {
        source: gerstnerVertexSrc
          .replace('#version 300 es', '')
          .replace('precision highp float;', ''),
      },
      fragment: {
        source: gerstnerFragmentSrc
          .replace('#version 300 es', '')
          .replace('precision highp float;', ''),
      },
    },
    resources: {},
  })
}

/**
 * Update a GerstnerMeshPlane with new wave parameters.
 * Call this each frame with updated time and swell.
 */
export function updateGerstnerMesh(
  mesh: MeshPlane,
  shader: Shader,
  time: number,
  waves: GerstnerWave[],
  foamStrength: number,
  sunDirection: { x: number; y: number; z: number },
  viewDirection: { x: number; y: number; z: number },
): void {
  const uniforms = createGerstnerUniforms(time, waves, foamStrength, sunDirection, viewDirection)
  // Update shader resources/uniforms
  Object.assign(shader.resources, uniforms)
}

/**
 * Get breaking crest positions for foam particle spawning.
 * Returns array of world positions where waves are breaking.
 */
export function getBreakingPositions(
  mesh: MeshPlane,
  time: number,
  waves: GerstnerWave[],
  threshold: number = 0.5,
): { x: number; y: number }[] {
  const positions: { x: number; y: number }[] = []
  const geometry = mesh.geometry as unknown as {
    getAttribute: (name: string) => { buffer: { data: ArrayBuffer } } | undefined
  }
  const positionsBuffer = geometry.getAttribute('aPosition')?.buffer
  if (!positionsBuffer) return positions

  const vertices = new Float32Array(positionsBuffer.data)
  const waveCount = Math.min(waves.length, 5)

  for (let i = 0; i < vertices.length; i += 2) {
    const x = vertices[i]!
    const y = vertices[i + 1]!

    let maxBreaking = 0
    for (let w = 0; w < waveCount; w++) {
      const wave = waves[w]!
      const k = (2 * Math.PI) / wave.wavelength
      const c = Math.sqrt(9.81 / k)
      const f = k * (wave.direction.x * x + wave.direction.y * y - c * time + wave.phase)
      const steep = wave.steepness / (k * wave.amplitude + 0.001)
      const uHoriz = wave.amplitude * c * k * Math.min(steep, 0.99) * Math.cos(f)
      const ratio = Math.abs(uHoriz) / (c + 0.001)
      maxBreaking = Math.max(maxBreaking, ratio)
    }

    if (maxBreaking > threshold) {
      // Convert local to world (mesh position + vertex)
      positions.push({
        x: mesh.x + x,
        y: mesh.y + y,
      })
    }
  }

  return positions
}
