// Single source of truth for wave parameters (used in both JS and GLSL)
export const WAVES = [
  { dx: 0.72, dz: -0.69, steep: 0.22, len: 28.0 },
  { dx: -0.52, dz: -0.85, steep: 0.18, len: 17.5 },
  { dx: 0.91, dz: 0.41, steep: 0.14, len: 10.5 },
  { dx: -0.25, dz: 0.96, steep: 0.11, len: 6.2 }
];

// Generate GLSL gerstner calls from WAVES array (single source of truth)
export const gerstnerCallsGLSL = WAVES.map(w =>
  `disp += gerstner(vec2(${w.dx.toFixed(2)},${w.dz.toFixed(2)}), ${w.steep.toFixed(2)}, ${w.len.toFixed(1)}, p, tang, bino);`
).join('\n');

// Cache for getOceanHeightJS per frame to avoid redundant calculations
const oceanHeightCache = new Map();
let oceanHeightCacheFrame = -1;

export function getOceanHeightJS(x, z, t, amp) {
  const frame = Math.floor(t * 60); // Cache per frame at 60fps
  if (frame !== oceanHeightCacheFrame) {
    oceanHeightCache.clear();
    oceanHeightCacheFrame = frame;
  }
  const key = `${x.toFixed(3)},${z.toFixed(3)},${amp.toFixed(3)}`;
  if (oceanHeightCache.has(key)) return oceanHeightCache.get(key);
  let y = 0;
  for (let i = 0; i < WAVES.length; i++) {
    const w = WAVES[i], k = (2 * Math.PI) / w.len, c = Math.sqrt(9.8 / k), a = (w.steep * amp) / k;
    y += a * Math.sin(k * (w.dx * x + w.dz * z - c * t));
  }
  oceanHeightCache.set(key, y);
  return y;
}