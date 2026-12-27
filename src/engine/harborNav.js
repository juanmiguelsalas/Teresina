import { BREAKWATER_SEGMENTS, BREAKWATER_Z, HARBOR_DOCKS, HARBOR_OBSTACLES, PORTS } from '../data/gameData.js';

const WORLD_MIN_X = -500;
const WORLD_MAX_X = 500;
const WORLD_MIN_Z = -380;
const WORLD_MAX_Z = 78;
const HULL_MARGIN = 2.6;
const CANAL_HALF_W = 15;
const MIN_DEPTH_M = 1.4;
const CANAL_DEPTH_M = 3.8;
const MAX_DEPTH_M = 24.0;

// Resuelve limites de navegacion y empuje suave contra muelles del puerto.
export function clampHarborPos(x, z) {
  let nx = Math.max(WORLD_MIN_X, Math.min(WORLD_MAX_X, x));
  let nz = Math.max(WORLD_MIN_Z, Math.min(WORLD_MAX_Z, z));

  for (const box of HARBOR_OBSTACLES) {
    const minX = box.minX - HULL_MARGIN;
    const maxX = box.maxX + HULL_MARGIN;
    const minZ = box.minZ - HULL_MARGIN;
    const maxZ = box.maxZ + HULL_MARGIN;

    if (nx <= minX || nx >= maxX || nz <= minZ || nz >= maxZ) {
      continue;
    }

    const dLeft = nx - minX;
    const dRight = maxX - nx;
    const dFront = nz - minZ;
    const dBack = maxZ - nz;
    const minPen = Math.min(dLeft, dRight, dFront, dBack);

    if (minPen === dFront) {
      nz = minZ;
    } else if (minPen === dBack) {
      nz = maxZ;
    } else if (minPen === dLeft) {
      nx = minX;
    } else {
      nx = maxX;
    }
  }

  return { x: nx, z: nz };
}

// Devuelve el muelle activo mas cercano si el barco esta en radio de atraque.
export function getNearestDock(x, z) {
  let best = null;
  let bestDist = Infinity;

  for (const dock of Object.values(HARBOR_DOCKS)) {
    const dist = Math.hypot(dock.x - x, dock.z - z);
    if (dist <= dock.radius && dist < bestDist) {
      best = { ...dock, dist };
      bestDist = dist;
    }
  }

  return best;
}

// Devuelve un puerto secundario (Cesenatico o Rimini) si el barco entra en su radio.
export function getNearestPort(x, z) {
  let best = null;
  let bestDist = Infinity;

  for (const port of Object.values(PORTS)) {
    if (port.isHome) {
      continue;
    }
    const dist = Math.hypot(port.x - x, port.z - z);
    if (dist <= port.radius && dist < bestDist) {
      best = { ...port, dist };
      bestDist = dist;
    }
  }

  return best;
}

// Estima la profundidad (m) en (x, z) para el scandaglio y aviso de bajos.
export function getDepthAt(x, z) {
  if (Math.abs(x) <= CANAL_HALF_W && z >= -75) {
    const sandbar = Math.exp(-Math.pow((z + 72) / 14, 2)) * 1.1;
    return Math.round((CANAL_DEPTH_M - sandbar) * 10) / 10;
  }

  // Canal y dársena navegable de Cesenatico (-420) y Rimini (+420).
  const inSecondaryMouth = (Math.abs(x + 420) < 18 || Math.abs(x - 420) < 18) && z > -65 && z <= 2;
  if (inSecondaryMouth) {
    return 4.2;
  }

  if (z >= -6) {
    return MIN_DEPTH_M;
  }

  const offshore = Math.max(0, -z - 6);
  let depth = MIN_DEPTH_M + Math.pow(offshore / 18, 1.08) * 1.15;

  // Bajos arenosos cerca de los segmentos reales de escollera (respetando pasos navegables).
  const nearBreakwater = Math.abs(z - BREAKWATER_Z) < 9
    && BREAKWATER_SEGMENTS.some((seg) => x >= seg.minX - 4 && x <= seg.maxX + 4);
  if (nearBreakwater) {
    depth = Math.min(depth, 2.2);
  }

  return Math.round(Math.min(MAX_DEPTH_M, Math.max(MIN_DEPTH_M, depth)) * 10) / 10;
}

// Calcula distancia a cada muelle del puerto para el HUD.
export function getDockDistances(x, z) {
  return Object.values(HARBOR_DOCKS).map((dock) => ({
    ...dock,
    dist: Math.hypot(dock.x - x, dock.z - z)
  }));
}
