import { HARBOR_DOCKS, HARBOR_OBSTACLES } from '../data/gameData.js';

const WORLD_MIN_X = -165;
const WORLD_MAX_X = 165;
const WORLD_MIN_Z = -340;
const WORLD_MAX_Z = 78;
const HULL_MARGIN = 2.6;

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

// Calcula distancia a cada muelle del puerto para el HUD.
export function getDockDistances(x, z) {
  return Object.values(HARBOR_DOCKS).map((dock) => ({
    ...dock,
    dist: Math.hypot(dock.x - x, dock.z - z)
  }));
}
