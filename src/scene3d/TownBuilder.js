import * as THREE from 'three';
import { createGlowSprite } from './HarborLights.js';

const GROUND_Y = 2.7;
const CANAL_WEST_X = -48;
const CANAL_EAST_X = -32;
const MOLO_SEA_Z = -36;
const SHORE_Z = 41;
const TOWN_BACK_Z = 290;

const SHADOW_MODE = Object.freeze({
  CAST_AND_RECEIVE: 'cast_receive',
  RECEIVE_ONLY: 'receive_only'
});

const BEACON_SIDE = Object.freeze({
  PORT_RED: 'port_red',
  STARBOARD_GREEN: 'starboard_green'
});

const COLORS = Object.freeze({
  SAND: 0xd9c296,
  GRASS: 0x6b7c4a,
  HILL_NEAR: 0x5c7045,
  HILL_FAR: 0x5e7162,
  ROAD: 0xb9ab93,
  RIPRAP: 0x767067,
  PINE_NEEDLE: 0x2c4b2b,
  PINE_LIGHT: 0x3a5c32,
  CYPRESS: 0x223c26,
  BARK: 0x5a402c,
  CHURCH_PLASTER: 0xe6d6bc,
  ROSE_GLASS: 0xffc670,
  CLOCK_FACE: 0xf4ebd6,
  BELL_BRONZE: 0x6e5c38,
  WINDOW_DARK: 0x1e1a15,
  WINDOW_GLOW: 0xffc266,
  BEACON_RED: 0xe03a2b,
  BEACON_GREEN: 0x27b05a,
  BOAT_HULL: 0x8b4a2b,
  BOAT_TRIM: 0xe5dcc8
});

const HOUSE_PALETTE = Object.freeze([
  0xe4c79c,
  0xdca47a,
  0xe8dcc4,
  0xd28b6b,
  0xd9b882,
  0xc97b5d
]);

// Generador determinista simple para distribuir árboles, rocas y casas sin saltos entre sesiones.
function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function putMesh(parent, geo, mat, x, y, z, shadowMode = SHADOW_MODE.CAST_AND_RECEIVE) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadowMode === SHADOW_MODE.CAST_AND_RECEIVE;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Crea materiales propios del pueblo y registra todo para limpieza en dispose().
function createTownMats(sharedMats, disposables) {
  const makeStd = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };

  const houseMats = HOUSE_PALETTE.map((color) => makeStd({ color, roughness: 0.86 }));

  return {
    ...sharedMats,
    sand: makeStd({ color: COLORS.SAND, roughness: 0.94 }),
    grass: makeStd({ color: COLORS.GRASS, roughness: 0.95 }),
    hillNear: makeStd({ color: COLORS.HILL_NEAR, roughness: 0.96 }),
    hillFar: makeStd({ color: COLORS.HILL_FAR, roughness: 0.96 }),
    road: makeStd({ color: COLORS.ROAD, roughness: 0.9 }),
    riprap: makeStd({ color: COLORS.RIPRAP, roughness: 0.92 }),
    pine: makeStd({ color: COLORS.PINE_NEEDLE, roughness: 0.88 }),
    pineLight: makeStd({ color: COLORS.PINE_LIGHT, roughness: 0.88 }),
    cypress: makeStd({ color: COLORS.CYPRESS, roughness: 0.9 }),
    bark: makeStd({ color: COLORS.BARK, roughness: 0.92 }),
    churchPlaster: makeStd({ color: COLORS.CHURCH_PLASTER, roughness: 0.84 }),
    clockFace: makeStd({ color: COLORS.CLOCK_FACE, roughness: 0.7 }),
    bronze: makeStd({ color: COLORS.BELL_BRONZE, metalness: 0.65, roughness: 0.4 }),
    boatHull: makeStd({ color: COLORS.BOAT_HULL, roughness: 0.82 }),
    boatTrim: makeStd({ color: COLORS.BOAT_TRIM, roughness: 0.8 }),
    townWindow: makeStd({
      color: COLORS.WINDOW_DARK,
      emissive: COLORS.WINDOW_GLOW,
      emissiveIntensity: 0,
      roughness: 0.5
    }),
    roseWindow: makeStd({
      color: 0x3b2c1d,
      emissive: COLORS.ROSE_GLASS,
      emissiveIntensity: 0,
      roughness: 0.4
    }),
    beaconRed: makeStd({
      color: COLORS.BEACON_RED,
      emissive: COLORS.BEACON_RED,
      emissiveIntensity: 0.4,
      roughness: 0.35
    }),
    beaconGreen: makeStd({
      color: COLORS.BEACON_GREEN,
      emissive: COLORS.BEACON_GREEN,
      emissiveIntensity: 0.4,
      roughness: 0.35
    }),
    houses: houseMats
  };
}

// Construye la costa de Bellaria (oeste) e Igea Marina (este) dejando abierto el canal del río Uso.
function buildCoastline(root, mats) {
  const bankH = 4.2;
  const bankY = GROUND_Y - bankH / 2;
  const landDepth = TOWN_BACK_Z - SHORE_Z;
  const landCenterZ = SHORE_Z + landDepth / 2;

  // Orilla oeste (Bellaria Ponente): x = -360 .. -48
  const westW = 312;
  const westCx = CANAL_WEST_X - westW / 2;
  putMesh(root, new THREE.BoxGeometry(westW, bankH, landDepth), mats.grass, westCx, bankY, landCenterZ, SHADOW_MODE.RECEIVE_ONLY);

  // Orilla este (Bellaria centro + Igea Marina): x = -32 .. +360
  const eastW = 392;
  const eastCx = CANAL_EAST_X + eastW / 2;
  putMesh(root, new THREE.BoxGeometry(eastW, bankH, landDepth), mats.grass, eastCx, bankY, landCenterZ, SHADOW_MODE.RECEIVE_ONLY);

  // Esquina de muelle entre Muelle Principal (x=32) y Veleria (x=37..52) para cerrar el frente este
  putMesh(root, new THREE.BoxGeometry(21, bankH, 34.5), mats.stone, 42, bankY, 24.2, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(root, new THREE.BoxGeometry(21.4, 0.24, 1.1), mats.istrian, 42, GROUND_Y - 0.04, 7.4, SHADOW_MODE.RECEIVE_ONLY);

  // Playas de arena del Adriático con pendiente suave hacia el mar (sin bloquear el canal)
  const addBeach = (xMin, xMax, seaZ, shoreZ) => {
    const w = xMax - xMin;
    const cx = (xMin + xMax) / 2;
    const depth = shoreZ - seaZ;
    const slope = Math.atan2(GROUND_Y + 0.45, depth);
    const len = Math.hypot(depth, GROUND_Y + 0.45);
    const beach = putMesh(
      root,
      new THREE.BoxGeometry(w, 0.8, len),
      mats.sand,
      cx,
      (GROUND_Y - 0.45) / 2 - 0.32,
      (seaZ + shoreZ) / 2,
      SHADOW_MODE.RECEIVE_ONLY
    );
    beach.rotation.x = slope;

    // Paseo marítimo (Lungomare) detrás de la playa
    putMesh(root, new THREE.BoxGeometry(w, 0.14, 7.5), mats.road, cx, GROUND_Y + 0.05, shoreZ + 3.5, SHADOW_MODE.RECEIVE_ONLY);
  };

  addBeach(-360, -55, 16, SHORE_Z + 1);
  addBeach(51, 360, 14, SHORE_Z + 1);

  // Calzada de conexión detrás del muelle principal (Via Colombo / Borgata)
  putMesh(root, new THREE.BoxGeometry(84, 0.12, 8.5), mats.road, 10, GROUND_Y + 0.05, 45.5, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(root, new THREE.BoxGeometry(10, 0.12, 145), mats.road, 2, GROUND_Y + 0.05, 118, SHADOW_MODE.RECEIVE_ONLY);

  // Colinas suaves de la Romaña en el horizonte interior (+Z)
  const hills = [
    { x: -210, z: 335, rx: 145, ry: 22, rz: 68, mat: mats.hillNear },
    { x: -45, z: 350, rx: 165, ry: 28, rz: 74, mat: mats.hillFar },
    { x: 130, z: 342, rx: 155, ry: 24, rz: 70, mat: mats.hillNear },
    { x: 270, z: 355, rx: 140, ry: 20, rz: 65, mat: mats.hillFar },
    { x: -295, z: 365, rx: 120, ry: 18, rz: 62, mat: mats.hillFar }
  ];

  hills.forEach((h) => {
    const geo = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const mesh = putMesh(root, geo, h.mat, h.x, GROUND_Y - 2.0, h.z, SHADOW_MODE.RECEIVE_ONLY);
    mesh.scale.set(h.rx, h.ry, h.rz);
  });
}

// Farola de bocana (rojo babor en Molo di Ponente, verde estribor en Molo di Levante).
function buildPierBeacon(root, mats, x, z, side, beacons) {
  const g = new THREE.Group();
  g.position.set(x, GROUND_Y, z);

  const isRed = side === BEACON_SIDE.PORT_RED;
  const paintMat = isRed ? mats.beaconRed : mats.beaconGreen;
  const glowColor = isRed ? COLORS.BEACON_RED : COLORS.BEACON_GREEN;

  putMesh(g, new THREE.CylinderGeometry(0.95, 1.15, 1.3, 10), mats.istrian, 0, 0.65, 0);
  putMesh(g, new THREE.CylinderGeometry(0.55, 0.72, 3.6, 10), mats.plaster, 0, 3.1, 0);
  putMesh(g, new THREE.CylinderGeometry(0.62, 0.62, 0.55, 10), paintMat, 0, 3.1, 0);
  putMesh(g, new THREE.CylinderGeometry(0.74, 0.6, 0.24, 10), mats.istrian, 0, 5.0, 0);
  putMesh(g, new THREE.CylinderGeometry(0.42, 0.42, 0.85, 8), paintMat, 0, 5.55, 0, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(g, new THREE.ConeGeometry(0.52, 0.55, 8), mats.iron, 0, 6.22, 0);

  const glow = createGlowSprite(g, new THREE.Vector3(0, 5.6, 0), 7.5, glowColor);
  beacons.push({ glow, side });
  root.add(g);
}

// Escollera de rocas irregulares que protege el costado exterior de cada espigón.
function buildRiprap(root, mats, x, zStart, zEnd, rand) {
  const rockGeo = new THREE.DodecahedronGeometry(1.15, 0);
  for (let z = zStart; z <= zEnd; z += 3.1) {
    const r = putMesh(
      root,
      rockGeo,
      mats.riprap,
      x + (rand() - 0.5) * 1.4,
      0.35 + rand() * 0.75,
      z + (rand() - 0.5) * 0.9,
      SHADOW_MODE.RECEIVE_ONLY
    );
    r.scale.set(1.1 + rand() * 0.7, 0.75 + rand() * 0.55, 1.0 + rand() * 0.7);
    r.rotation.set(rand() * 3, rand() * 3, rand() * 3);
  }
}

// Puente de ladrillo con arcos sobre el río Uso conectando Bellaria e Igea Marina.
function buildCanalBridge(root, mats, zCenter) {
  const g = new THREE.Group();
  g.position.set((CANAL_WEST_X + CANAL_EAST_X) / 2, GROUND_Y, zCenter);

  const span = CANAL_EAST_X - CANAL_WEST_X + 4;
  const deckW = 6.2;

  // Tablero y barandillas de piedra
  putMesh(g, new THREE.BoxGeometry(span, 0.65, deckW), mats.brick, 0, 1.05, 0);
  putMesh(g, new THREE.BoxGeometry(span, 0.14, deckW - 0.8), mats.road, 0, 1.42, 0, SHADOW_MODE.RECEIVE_ONLY);

  [-deckW / 2 + 0.25, deckW / 2 - 0.25].forEach((dz) => {
    putMesh(g, new THREE.BoxGeometry(span, 0.95, 0.42), mats.brick, 0, 1.85, dz);
    putMesh(g, new THREE.BoxGeometry(span + 0.2, 0.16, 0.52), mats.istrian, 0, 2.38, dz);
  });

  // Pilas de apoyo en el canal y rampas de acceso en ambas orillas
  [-5.2, 5.2].forEach((px) => {
    putMesh(g, new THREE.BoxGeometry(1.5, 4.4, deckW - 0.3), mats.stone, px, -1.1, 0);
  });

  [-1, 1].forEach((dir) => {
    const ramp = putMesh(g, new THREE.BoxGeometry(6.2, 0.5, deckW - 0.2), mats.road, dir * (span / 2 + 2.6), 0.52, 0, SHADOW_MODE.RECEIVE_ONLY);
    ramp.rotation.z = -dir * 0.18;
  });

  root.add(g);
}

// Pequeño barchino amarrado en las orillas del canal interior del Uso.
function buildMooredBoat(root, mats, x, z, rotY) {
  const b = new THREE.Group();
  b.position.set(x, 0.18, z);
  b.rotation.y = rotY;
  putMesh(b, new THREE.BoxGeometry(1.45, 0.55, 4.4), mats.boatHull, 0, 0.1, 0, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(b, new THREE.BoxGeometry(1.52, 0.12, 4.5), mats.boatTrim, 0, 0.4, 0, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(b, new THREE.BoxGeometry(1.2, 0.1, 0.45), mats.larch, 0, 0.32, 0, SHADOW_MODE.RECEIVE_ONLY);
  root.add(b);
}

// Espigones de bocana (Molo di Ponente y Levante), escolleras y canal interior del río Uso.
function buildCanalAndMoli(root, mats, rand, beacons) {
  const pierH = 4.2;
  const pierY = GROUND_Y - pierH / 2;

  // Molo di Ponente (oeste, x = -55..-48, z = -36..41)
  const westLen = SHORE_Z - MOLO_SEA_Z;
  const westCz = (MOLO_SEA_Z + SHORE_Z) / 2;
  putMesh(root, new THREE.BoxGeometry(7.0, pierH, westLen), mats.stone, -51.5, pierY, westCz);
  putMesh(root, new THREE.BoxGeometry(1.0, 0.24, westLen + 0.2), mats.istrian, -48.45, GROUND_Y - 0.04, westCz);
  buildRiprap(root, mats, -56.2, MOLO_SEA_Z + 1, 22, rand);
  buildPierBeacon(root, mats, -51.5, MOLO_SEA_Z + 1.5, BEACON_SIDE.PORT_RED, beacons);

  // Molo di Levante (este, prolongación de la Veleria, x = 44..51, z = -36..-11)
  const eastStartZ = -11;
  const eastLen = eastStartZ - MOLO_SEA_Z;
  const eastCz = (MOLO_SEA_Z + eastStartZ) / 2;
  putMesh(root, new THREE.BoxGeometry(7.0, pierH, eastLen), mats.stone, 47.5, pierY, eastCz);
  putMesh(root, new THREE.BoxGeometry(1.0, 0.24, eastLen + 0.2), mats.istrian, 44.45, GROUND_Y - 0.04, eastCz);
  buildRiprap(root, mats, 52.2, MOLO_SEA_Z + 1, 18, rand);
  buildPierBeacon(root, mats, 47.5, MOLO_SEA_Z + 1.5, BEACON_SIDE.STARBOARD_GREEN, beacons);

  // Bolardos a lo largo de ambos espigones
  for (let z = MOLO_SEA_Z + 6; z <= 8; z += 11) {
    putMesh(root, new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8), mats.iron, -48.8, GROUND_Y + 0.25, z, SHADOW_MODE.RECEIVE_ONLY);
    if (z <= -13) {
      putMesh(root, new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8), mats.iron, 44.8, GROUND_Y + 0.25, z, SHADOW_MODE.RECEIVE_ONLY);
    }
  }

  // Banchine (muros de piedra) y pilotes de amarre a lo largo del canal interior del Uso
  const canalLen = TOWN_BACK_Z - SHORE_Z;
  const canalCz = SHORE_Z + canalLen / 2;
  putMesh(root, new THREE.BoxGeometry(1.1, 0.35, canalLen), mats.istrian, CANAL_WEST_X - 0.45, GROUND_Y - 0.02, canalCz, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(root, new THREE.BoxGeometry(1.1, 0.35, canalLen), mats.istrian, CANAL_EAST_X + 0.45, GROUND_Y - 0.02, canalCz, SHADOW_MODE.RECEIVE_ONLY);

  for (let z = 46; z <= 210; z += 12) {
    if (Math.abs(z - 74) < 8 || Math.abs(z - 165) < 8) {
      continue;
    }
    putMesh(root, new THREE.CylinderGeometry(0.14, 0.17, 3.8, 7), mats.oak, CANAL_WEST_X + 0.6, 1.3, z, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(root, new THREE.CylinderGeometry(0.14, 0.17, 3.8, 7), mats.oak, CANAL_EAST_X - 0.6, 1.3, z, SHADOW_MODE.RECEIVE_ONLY);
  }

  // Puentes sobre el río Uso y barquitas amarradas
  buildCanalBridge(root, mats, 74);
  buildCanalBridge(root, mats, 165);

  buildMooredBoat(root, mats, CANAL_WEST_X + 2.2, 54, 0.05);
  buildMooredBoat(root, mats, CANAL_EAST_X - 2.2, 60, -0.06);
  buildMooredBoat(root, mats, CANAL_WEST_X + 2.1, 96, 0.04);
  buildMooredBoat(root, mats, CANAL_EAST_X - 2.2, 114, -0.04);
  buildMooredBoat(root, mats, CANAL_WEST_X + 2.2, 134, 0.03);
}

// Torre Saracena (1673): torre costera papal de planta cuadrada en ladrillo, base en talud y matacanes.
function buildTorreSaracena(root, mats) {
  const g = new THREE.Group();
  g.position.set(-14, GROUND_Y, 58);

  // Basamento ataludado (scarpa) y cordón perimetral de piedra de Istria
  const baseGeo = new THREE.CylinderGeometry(5.6, 6.45, 3.8, 4);
  baseGeo.rotateY(Math.PI / 4);
  putMesh(g, baseGeo, mats.brick, 0, 1.9, 0);
  putMesh(g, new THREE.BoxGeometry(8.35, 0.38, 8.35), mats.istrian, 0, 3.9, 0);

  // Fuste principal de tres plantas en ladrillo macizo
  putMesh(g, new THREE.BoxGeometry(7.9, 11.6, 7.9), mats.brick, 0, 9.7, 0);
  putMesh(g, new THREE.BoxGeometry(8.2, 0.28, 8.2), mats.istrian, 0, 10.2, 0);

  // Cornisa saliente con ménsulas (beccatelli) y parapeto almenado
  putMesh(g, new THREE.BoxGeometry(8.9, 0.55, 8.9), mats.istrian, 0, 15.65, 0);
  putMesh(g, new THREE.BoxGeometry(8.6, 1.45, 8.6), mats.brick, 0, 16.6, 0);

  for (let i = -3.6; i <= 3.61; i += 1.44) {
    putMesh(g, new THREE.BoxGeometry(0.45, 0.8, 0.55), mats.brick, i, 15.1, -4.15);
    putMesh(g, new THREE.BoxGeometry(0.45, 0.8, 0.55), mats.brick, i, 15.1, 4.15);
    putMesh(g, new THREE.BoxGeometry(0.55, 0.8, 0.45), mats.brick, -4.15, 15.1, i);
    putMesh(g, new THREE.BoxGeometry(0.55, 0.8, 0.45), mats.brick, 4.15, 15.1, i);
  }

  // Cubierta a cuatro aguas de teja y mástil superior
  const roof = putMesh(g, new THREE.ConeGeometry(6.3, 2.6, 4), mats.roof, 0, 18.55, 0);
  roof.rotation.y = Math.PI / 4;
  putMesh(g, new THREE.CylinderGeometry(0.05, 0.08, 3.6, 6), mats.iron, 0, 21.3, 0);

  // Ventanas de vigilancia en fachada norte (-Z, mirando al puerto) y costados
  [7.4, 12.6].forEach((wy) => {
    putMesh(g, new THREE.BoxGeometry(1.15, 1.5, 0.14), mats.townWindow, 0, wy, -3.96, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(g, new THREE.BoxGeometry(1.4, 0.2, 0.26), mats.istrian, 0, wy - 0.8, -4.02);
    putMesh(g, new THREE.BoxGeometry(0.14, 1.5, 1.15), mats.townWindow, -3.96, wy, 0, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(g, new THREE.BoxGeometry(0.14, 1.5, 1.15), mats.townWindow, 3.96, wy, 0, SHADOW_MODE.RECEIVE_ONLY);
  });

  // Portal de acceso y muro bajo del jardín histórico
  putMesh(g, new THREE.BoxGeometry(1.8, 2.7, 0.28), mats.timber, 0, 5.25, -4.02);
  putMesh(g, new THREE.BoxGeometry(16, 0.9, 0.5), mats.istrian, 0, 0.45, -7.8, SHADOW_MODE.RECEIVE_ONLY);

  root.add(g);
}

// Iglesia histórica (Chiesa di Santa Margherita) con nave, rosetón y campanile visible desde el mar.
function buildChurch(root, mats) {
  const g = new THREE.Group();
  g.position.set(19, GROUND_Y, 76);

  const naveW = 14.5;
  const naveH = 9.2;
  const naveD = 22.0;

  // Nave principal y zócalo
  putMesh(g, new THREE.BoxGeometry(naveW + 0.4, 0.9, naveD + 0.4), mats.istrian, 0, 0.45, 0);
  putMesh(g, new THREE.BoxGeometry(naveW, naveH, naveD), mats.churchPlaster, 0, naveH / 2, 0);

  // Tejado a dos aguas de la nave
  const gable = new THREE.Shape();
  gable.moveTo(-(naveW / 2 + 0.6), 0);
  gable.lineTo(0, 4.4);
  gable.lineTo(naveW / 2 + 0.6, 0);
  gable.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(gable, { depth: naveD + 1.2, bevelEnabled: false });
  roofGeo.translate(0, naveH - 0.05, -(naveD / 2 + 0.6));
  const roof = new THREE.Mesh(roofGeo, mats.roof);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Fachada principal mirando al puerto (-Z): pilastras, portal arqueado y rosetón
  const frontZ = -naveD / 2;
  [-5.8, -2.6, 2.6, 5.8].forEach((px) => {
    putMesh(g, new THREE.BoxGeometry(0.65, naveH, 0.35), mats.istrian, px, naveH / 2, frontZ - 0.14);
  });
  putMesh(g, new THREE.BoxGeometry(3.2, 4.2, 0.32), mats.timber, 0, 2.1, frontZ - 0.12);
  putMesh(g, new THREE.BoxGeometry(4.0, 0.38, 0.5), mats.istrian, 0, 4.35, frontZ - 0.22);

  // Rosetón iluminado de noche
  putMesh(g, new THREE.TorusGeometry(1.55, 0.22, 8, 20), mats.istrian, 0, 7.6, frontZ - 0.18);
  const rose = putMesh(g, new THREE.CircleGeometry(1.42, 18), mats.roseWindow, 0, 7.6, frontZ - 0.16, SHADOW_MODE.RECEIVE_ONLY);
  rose.rotation.y = Math.PI;

  // Ábside semicircular en la parte posterior (+Z)
  putMesh(g, new THREE.CylinderGeometry(4.8, 4.8, 7.4, 14), mats.churchPlaster, 0, 3.7, naveD / 2 + 1.4);
  putMesh(g, new THREE.ConeGeometry(5.1, 2.6, 14), mats.roof, 0, 8.7, naveD / 2 + 1.4);

  // Campanile (torre campanario) a la derecha de la nave
  const tx = naveW / 2 + 2.8;
  const tz = -5.5;
  putMesh(g, new THREE.BoxGeometry(4.6, 20.5, 4.6), mats.brick, tx, 10.25, tz);
  [7.0, 14.0, 20.4].forEach((cy) => {
    putMesh(g, new THREE.BoxGeometry(5.0, 0.32, 5.0), mats.istrian, tx, cy, tz);
  });

  // Esfera del reloj mirando al puerto (-Z)
  const clock = putMesh(g, new THREE.CircleGeometry(1.15, 16), mats.clockFace, tx, 17.2, tz - 2.34, SHADOW_MODE.RECEIVE_ONLY);
  clock.rotation.y = Math.PI;
  putMesh(g, new THREE.TorusGeometry(1.18, 0.1, 6, 16), mats.iron, tx, 17.2, tz - 2.35, SHADOW_MODE.RECEIVE_ONLY);

  // Cella campanaria abierta con 4 pilares y campana de bronce
  [[-1.65, -1.65], [1.65, -1.65], [-1.65, 1.65], [1.65, 1.65]].forEach(([dx, dz]) => {
    putMesh(g, new THREE.BoxGeometry(0.78, 3.6, 0.78), mats.brick, tx + dx, 22.3, tz + dz);
  });
  putMesh(g, new THREE.CylinderGeometry(0.35, 0.85, 1.25, 10), mats.bronze, tx, 22.2, tz);
  putMesh(g, new THREE.BoxGeometry(5.1, 0.4, 5.1), mats.istrian, tx, 24.25, tz);

  // Chapitel piramidal y cruz de hierro
  const spire = putMesh(g, new THREE.ConeGeometry(3.45, 5.8, 4), mats.roof, tx, 27.3, tz);
  spire.rotation.y = Math.PI / 4;
  putMesh(g, new THREE.CylinderGeometry(0.05, 0.06, 2.2, 6), mats.iron, tx, 31.1, tz);
  putMesh(g, new THREE.BoxGeometry(1.15, 0.09, 0.09), mats.iron, tx, 31.5, tz);

  root.add(g);
}

// Casa tradicional romañola con tejado a dos aguas, contraventanas y ventanas iluminadas de noche.
function addRomagnaHouse(root, mats, cfg) {
  const g = new THREE.Group();
  g.position.set(cfg.x, GROUND_Y, cfg.z);
  g.rotation.y = cfg.rotY;

  const { w, h, d } = cfg;
  const shadowMode = cfg.z < 125 ? SHADOW_MODE.CAST_AND_RECEIVE : SHADOW_MODE.RECEIVE_ONLY;

  putMesh(g, new THREE.BoxGeometry(w, h, d), cfg.wallMat, 0, h / 2, 0, shadowMode);
  putMesh(g, new THREE.BoxGeometry(w + 0.35, 0.2, d + 0.35), mats.istrian, 0, h + 0.04, 0, SHADOW_MODE.RECEIVE_ONLY);

  // Tejado piramidal/a cuatro aguas escalado a la planta de la casa
  const roofH = Math.min(2.8, Math.min(w, d) * 0.34);
  const roof = putMesh(g, new THREE.ConeGeometry(Math.SQRT1_2, roofH, 4), mats.roof, 0, h + roofH / 2 + 0.06, 0, shadowMode);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w + 0.9, 1, d + 0.9);

  // Chimenea pequeña
  if (cfg.hasChimney) {
    putMesh(g, new THREE.BoxGeometry(0.55, 1.4, 0.55), mats.brick, w * 0.25, h + roofH * 0.72, d * 0.15, SHADOW_MODE.RECEIVE_ONLY);
  }

  // Ventanas en la fachada que mira al mar (-Z)
  const floors = h >= 7.2 ? 2 : 1;
  const cols = w >= 10 ? 3 : 2;
  for (let f = 0; f < floors; f++) {
    const wy = floors === 2 ? (f === 0 ? 2.4 : 5.6) : h * 0.56;
    for (let c = 0; c < cols; c++) {
      const wx = ((c + 0.5) / cols - 0.5) * (w - 2.2);
      putMesh(g, new THREE.BoxGeometry(0.95, 1.25, 0.08), mats.townWindow, wx, wy, -d / 2 - 0.03, SHADOW_MODE.RECEIVE_ONLY);
      putMesh(g, new THREE.BoxGeometry(0.32, 1.22, 0.06), mats.shutter, wx - 0.64, wy, -d / 2 - 0.04, SHADOW_MODE.RECEIVE_ONLY);
      putMesh(g, new THREE.BoxGeometry(0.32, 1.22, 0.06), mats.shutter, wx + 0.64, wy, -d / 2 - 0.04, SHADOW_MODE.RECEIVE_ONLY);
    }
  }

  root.add(g);
}

// Distribuye la Borgata Vecchia y las casas costeras evitando el canal, la Torre y la Iglesia.
function buildTownHouses(root, mats, rand) {
  const isReserved = (x, z) => {
    if (x > CANAL_WEST_X - 7 && x < CANAL_EAST_X + 7) {
      return true;
    }
    if (Math.hypot(x - (-14), z - 58) < 15.5) {
      return true;
    }
    if (Math.hypot(x - 19, z - 76) < 22) {
      return true;
    }
    if (Math.abs(x - 2) < 7.5 && z < 155) {
      return true;
    }
    return false;
  };

  // Filas ordenadas a lo largo del lungomare (primera línea) y calles interiores (Borgata Vecchia)
  const rows = [
    { z: 54, xMin: -210, xMax: 220, step: 15.5, jitterZ: 2.2 },
    { z: 74, xMin: -220, xMax: 230, step: 16.5, jitterZ: 3.0 },
    { z: 98, xMin: -210, xMax: 220, step: 18.0, jitterZ: 4.0 },
    { z: 126, xMin: -195, xMax: 205, step: 20.5, jitterZ: 5.0 },
    { z: 158, xMin: -180, xMax: 190, step: 23.0, jitterZ: 6.0 }
  ];

  rows.forEach((row, rIdx) => {
    for (let x = row.xMin; x <= row.xMax; x += row.step) {
      const hx = x + (rand() - 0.5) * 3.8;
      const hz = row.z + (rand() - 0.5) * row.jitterZ;
      if (isReserved(hx, hz) || rand() < 0.16) {
        continue;
      }

      const w = 7.4 + rand() * 5.2;
      const d = 6.8 + rand() * 4.2;
      const h = (rIdx <= 1 && rand() > 0.35) ? (7.4 + rand() * 2.8) : (4.8 + rand() * 3.6);
      const wallMat = mats.houses[Math.floor(rand() * mats.houses.length)];

      addRomagnaHouse(root, mats, {
        x: hx,
        z: hz,
        w,
        h,
        d,
        rotY: (rand() - 0.5) * 0.12,
        wallMat,
        hasChimney: rand() > 0.45
      });
    }
  });
}

// Pino piñonero mediterráneo (Pinus pinea), típico de Bellaria-Igea Marina y el Parco del Gelso.
function addUmbrellaPine(root, mats, x, z, scale, rand) {
  const g = new THREE.Group();
  g.position.set(x, GROUND_Y, z);

  const trunkH = 6.2 * scale;
  const trunk = putMesh(g, new THREE.CylinderGeometry(0.24 * scale, 0.38 * scale, trunkH, 7), mats.bark, 0, trunkH / 2, 0, SHADOW_MODE.RECEIVE_ONLY);
  trunk.rotation.z = (rand() - 0.5) * 0.08;

  const canopyMat = rand() > 0.45 ? mats.pine : mats.pineLight;
  const cap1 = putMesh(g, new THREE.SphereGeometry(2.6 * scale, 9, 7), canopyMat, 0, trunkH + 0.6 * scale, 0, SHADOW_MODE.RECEIVE_ONLY);
  cap1.scale.set(1.35, 0.48, 1.3);
  const cap2 = putMesh(g, new THREE.SphereGeometry(1.9 * scale, 8, 6), canopyMat, 0.8 * scale, trunkH + 1.0 * scale, -0.4 * scale, SHADOW_MODE.RECEIVE_ONLY);
  cap2.scale.set(1.2, 0.42, 1.15);

  root.add(g);
}

// Ciprés esbelto junto a la iglesia, la Torre Saracena y las orillas del canal.
function addCypress(root, mats, x, z, scale) {
  const g = new THREE.Group();
  g.position.set(x, GROUND_Y, z);
  putMesh(g, new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 1.6 * scale, 6), mats.bark, 0, 0.8 * scale, 0, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(g, new THREE.ConeGeometry(0.95 * scale, 7.6 * scale, 8), mats.cypress, 0, 4.9 * scale, 0, SHADOW_MODE.RECEIVE_ONLY);
  root.add(g);
}

// Arbolado costero (pinares de Igea Marina, cipreses históricos y casetas de playa).
function buildCoastalFlora(root, mats, rand) {
  // Cipreses enmarcando la Torre Saracena y la Chiesa di Santa Margherita
  const heroCypress = [
    [-22.5, 53], [-21.5, 62], [-6.5, 53], [-5.8, 63],
    [8.5, 64], [8.5, 78], [30.5, 64], [31.5, 78]
  ];
  heroCypress.forEach(([x, z]) => addCypress(root, mats, x, z, 0.95 + rand() * 0.25));

  // Pinos mediterráneos en el lungomare, orillas del Uso y Parco del Gelso (este)
  for (let i = 0; i < 65; i++) {
    const side = i < 24 ? -1 : 1;
    const x = side < 0 ? (-62 - rand() * 210) : (60 + rand() * 230);
    const z = 46 + rand() * 145;
    addUmbrellaPine(root, mats, x, z, 0.85 + rand() * 0.55, rand);
  }

  // Pinos bordeando las riberas interiores del río Uso
  for (let z = 84; z <= 220; z += 18) {
    addUmbrellaPine(root, mats, CANAL_WEST_X - 4.5, z + rand() * 4, 0.85 + rand() * 0.35, rand);
    addUmbrellaPine(root, mats, CANAL_EAST_X + 4.5, z + rand() * 4, 0.85 + rand() * 0.35, rand);
  }

  // Pequeños capanni (casetas de playa) en la arena de Bellaria e Igea Marina
  const hutSpots = [-88, -112, -142, 78, 104, 136, 168];
  hutSpots.forEach((hx) => {
    const g = new THREE.Group();
    g.position.set(hx, GROUND_Y - 0.55, 34.5);
    putMesh(g, new THREE.BoxGeometry(2.6, 2.1, 2.2), mats.larch, 0, 1.05, 0, SHADOW_MODE.RECEIVE_ONLY);
    const r = putMesh(g, new THREE.ConeGeometry(2.1, 0.9, 4), mats.roof, 0, 2.55, 0, SHADOW_MODE.RECEIVE_ONLY);
    r.rotation.y = Math.PI / 4;
    root.add(g);
  });
}

// Construye Bellaria-Igea Marina detrás del puerto: playas, canal del Uso, espigones, Torre Saracena, iglesia y pueblo.
export function buildBellariaTown(parent, sharedMats) {
  const root = new THREE.Group();
  const disposables = [];
  const beacons = [];
  const rand = makeRng(1673);
  const mats = createTownMats(sharedMats, disposables);

  buildCoastline(root, mats);
  buildCanalAndMoli(root, mats, rand, beacons);
  buildTorreSaracena(root, mats);
  buildChurch(root, mats);
  buildTownHouses(root, mats, rand);
  buildCoastalFlora(root, mats, rand);

  parent.add(root);

  function update(lamps, t) {
    const pulse = 0.72 + 0.28 * Math.sin(t * 2.4);
    mats.townWindow.emissiveIntensity = lamps * 1.7;
    mats.roseWindow.emissiveIntensity = lamps * 2.0;
    mats.beaconRed.emissiveIntensity = 0.35 + lamps * 2.4 * pulse;
    mats.beaconGreen.emissiveIntensity = 0.35 + lamps * 2.4 * pulse;

    beacons.forEach((b) => {
      b.glow.material.opacity = (0.12 + lamps * 0.78) * pulse;
    });
  }

  function dispose() {
    parent.remove(root);
    disposables.forEach((d) => d?.dispose?.());
    disposables.length = 0;
  }

  return { group: root, update, dispose };
}
