import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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
  SAND: 0xe6d3ae,
  SAND_WET: 0x8b7757,
  GRASS: 0x8a9c64,
  HILL_VALLEY: 0x4b5f39,
  HILL_RIDGE: 0x6f7f50,
  HILL_FAR: 0x5c6e60,
  ROAD: 0xc9bca5,
  RIPRAP: 0x9b948a,
  PINE_NEEDLE: 0x2a4a29,
  PINE_LIGHT: 0x3b5e33,
  PINE_DARK: 0x1f3820,
  CYPRESS: 0x203b24,
  BARK: 0x8f745c,
  CHURCH_PLASTER: 0xeee2cc,
  CLOCK_FACE: 0xf4ebd6,
  BELL_BRONZE: 0x7a653e,
  WINDOW_DARK: 0x1b1916,
  WINDOW_GLOW: 0xffc266,
  ROSE_GLASS: 0xffc670,
  BEACON_RED: 0xe03a2b,
  BEACON_GREEN: 0x27b05a,
  BOAT_HULL: 0x8b4a2b,
  BOAT_TRIM: 0xe5dcc8
});

const HOUSE_PALETTE = Object.freeze([
  0xe8cfa8,
  0xdfa980,
  0xeee3cc,
  0xd69272,
  0xdec08d,
  0xcf8364
]);

// Generador determinista simple para distribuir árboles, rocas y casas sin saltos entre sesiones.
function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Ruido 2D suave determinista para esculpir colinas, playas, rocas y follaje.
function noise2D(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf);
  const sy = yf * yf * (3 - 2 * yf);
  const h = (ix, iy) => {
    const s = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  const n00 = h(xi, yi);
  const n10 = h(xi + 1, yi);
  const n01 = h(xi, yi + 1);
  const n11 = h(xi + 1, yi + 1);
  return (n00 + (n10 - n00) * sx) + ((n01 + (n11 - n01) * sx) - (n00 + (n10 - n00) * sx)) * sy;
}

function fbm2D(x, y, octaves = 4) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    v += noise2D(x * freq, y * freq) * amp;
    freq *= 2.05;
    amp *= 0.5;
  }
  return v;
}

function putMesh(parent, geo, mat, x, y, z, shadowMode = SHADOW_MODE.CAST_AND_RECEIVE) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadowMode === SHADOW_MODE.CAST_AND_RECEIVE;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Esculpe una malla esférica con ruido 3D para follaje orgánico o rocas fracturadas.
function makeSculptedGeo(baseGeo, amp, freq, disposables) {
  const geo = baseGeo.index ? baseGeo.toNonIndexed() : baseGeo;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = fbm2D(x * freq + z * freq * 0.7, y * freq - z * freq * 0.5, 3);
    const disp = 1 + (n - 0.5) * 2 * amp;
    pos.setXYZ(i, x * disp, y * disp, z * disp);
  }
  geo.computeVertexNormals();
  disposables.push(geo);
  return geo;
}

function pbrProps(set, normalScale = 1.0) {
  if (!set) {
    return {};
  }
  return {
    map: set.map,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(normalScale, normalScale),
    roughnessMap: set.roughnessMap
  };
}

// Crea materiales PBR del pueblo y registra todo para limpieza en dispose().
function createTownMats(sharedMats, textures, disposables) {
  const makeStd = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };

  const plaster = pbrProps(textures?.plasterPBR, 0.75);
  const houseMats = HOUSE_PALETTE.map((color) => makeStd({ ...plaster, color, roughness: 0.9 }));

  return {
    ...sharedMats,
    sand: makeStd({ ...pbrProps(textures?.sandPBR, 0.9), color: COLORS.SAND, vertexColors: true, roughness: 0.95 }),
    grass: makeStd({ ...pbrProps(textures?.grassPBR, 0.85), color: COLORS.GRASS, roughness: 0.96 }),
    hills: makeStd({ ...pbrProps(textures?.grassPBR, 0.6), vertexColors: true, roughness: 0.97 }),
    road: makeStd({ ...pbrProps(textures?.roadPBR, 0.9), color: COLORS.ROAD, roughness: 0.92 }),
    riprap: makeStd({ ...pbrProps(textures?.rockPBR, 1.35), color: COLORS.RIPRAP, roughness: 0.93 }),
    pine: makeStd({ color: COLORS.PINE_NEEDLE, roughness: 0.88 }),
    pineLight: makeStd({ color: COLORS.PINE_LIGHT, roughness: 0.86 }),
    pineDark: makeStd({ color: COLORS.PINE_DARK, roughness: 0.92 }),
    cypress: makeStd({ color: COLORS.CYPRESS, roughness: 0.9 }),
    bark: makeStd({ ...pbrProps(textures?.barkPBR, 1.25), color: COLORS.BARK, roughness: 0.95 }),
    churchPlaster: makeStd({ ...plaster, color: COLORS.CHURCH_PLASTER, roughness: 0.86 }),
    clockFace: makeStd({ color: COLORS.CLOCK_FACE, roughness: 0.7 }),
    bronze: makeStd({ color: COLORS.BELL_BRONZE, metalness: 0.72, roughness: 0.36 }),
    boatHull: makeStd({ color: COLORS.BOAT_HULL, roughness: 0.82 }),
    boatTrim: makeStd({ color: COLORS.BOAT_TRIM, roughness: 0.8 }),
    townWindow: makeStd({
      color: COLORS.WINDOW_DARK,
      emissive: COLORS.WINDOW_GLOW,
      emissiveIntensity: 0,
      roughness: 0.25,
      metalness: 0.15
    }),
    roseWindow: makeStd({
      color: 0x3b2c1d,
      emissive: COLORS.ROSE_GLASS,
      emissiveIntensity: 0,
      roughness: 0.3
    }),
    beaconRed: makeStd({
      color: COLORS.BEACON_RED,
      emissive: COLORS.BEACON_RED,
      emissiveIntensity: 0.4,
      roughness: 0.3
    }),
    beaconGreen: makeStd({
      color: COLORS.BEACON_GREEN,
      emissive: COLORS.BEACON_GREEN,
      emissiveIntensity: 0.4,
      roughness: 0.3
    }),
    houses: houseMats
  };
}

// Playa ondulada con pendiente suave y gradiente de arena húmeda junto a la orilla.
function addSculptedBeach(root, mats, xMin, xMax, seaZ, shoreZ, disposables) {
  const w = xMax - xMin;
  const cx = (xMin + xMax) / 2;
  const depth = shoreZ - seaZ;
  const geo = new THREE.PlaneGeometry(w, depth, 48, 12);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const dryCol = new THREE.Color(COLORS.SAND);
  const wetCol = new THREE.Color(COLORS.SAND_WET);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    // t = 0 en el agua (seaZ), t = 1 en el paseo marítimo (shoreZ).
    const t = (lz + depth / 2) / depth;
    const baseY = -0.55 + Math.pow(t, 0.82) * (GROUND_Y + 0.55);
    const dune = (fbm2D((lx + cx) * 0.035, (lz + seaZ) * 0.08, 3) - 0.5) * 0.42 * Math.sin(t * Math.PI);
    pos.setY(i, baseY + dune);

    const wetFactor = Math.max(0, Math.min(1, (t - 0.06) / 0.28));
    tmp.copy(wetCol).lerp(dryCol, wetFactor);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  disposables.push(geo);

  putMesh(root, geo, mats.sand, cx, 0, (seaZ + shoreZ) / 2, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(root, new THREE.BoxGeometry(w, 0.14, 7.5), mats.road, cx, GROUND_Y + 0.05, shoreZ + 3.5, SHADOW_MODE.RECEIVE_ONLY);
}

// Cadena continua de colinas de la Romaña esculpidas con fBm y coloración por altitud.
function buildRomagnaHills(root, mats, disposables) {
  const width = 820;
  const depth = 240;
  const geo = new THREE.PlaneGeometry(width, depth, 104, 34);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const colLow = new THREE.Color(COLORS.HILL_VALLEY);
  const colHigh = new THREE.Color(COLORS.HILL_RIDGE);
  const colFar = new THREE.Color(COLORS.HILL_FAR);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nz = (z + depth / 2) / depth; // 0 frente al pueblo, 1 hacia el interior.
    const edgeFade = Math.sin(Math.min(1, Math.max(0, (x + width / 2) / width)) * Math.PI);
    const depthEnv = Math.sin(nz * Math.PI) * Math.pow(nz, 0.55);

    const macro = fbm2D(x * 0.0055 + 3.1, z * 0.0085 + 1.7, 4);
    const ridge = 1 - Math.abs(fbm2D(x * 0.011 - 2.4, z * 0.014 + 4.2, 3) * 2 - 1);
    const h = (macro * 32 + ridge * 16) * depthEnv * (0.45 + 0.55 * edgeFade);
    pos.setY(i, GROUND_Y - 1.2 + h);

    const altT = Math.min(1, h / 34);
    tmp.copy(colLow).lerp(colHigh, altT).lerp(colFar, nz * 0.45);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  disposables.push(geo);

  putMesh(root, geo, mats.hills, 0, 0, TOWN_BACK_Z + 95, SHADOW_MODE.RECEIVE_ONLY);
}

// Construye la costa de Bellaria (oeste) e Igea Marina (este) dejando abierto el canal del río Uso.
function buildCoastline(root, mats, disposables) {
  const bankH = 4.2;
  const bankY = GROUND_Y - bankH / 2;
  const landDepth = TOWN_BACK_Z - SHORE_Z;
  const landCenterZ = SHORE_Z + landDepth / 2;

  const westW = 312;
  const westCx = CANAL_WEST_X - westW / 2;
  putMesh(root, new THREE.BoxGeometry(westW, bankH, landDepth), mats.grass, westCx, bankY, landCenterZ, SHADOW_MODE.RECEIVE_ONLY);

  const eastW = 392;
  const eastCx = CANAL_EAST_X + eastW / 2;
  putMesh(root, new THREE.BoxGeometry(eastW, bankH, landDepth), mats.grass, eastCx, bankY, landCenterZ, SHADOW_MODE.RECEIVE_ONLY);

  putMesh(root, new THREE.BoxGeometry(21, bankH, 34.5), mats.stone, 42, bankY, 24.2, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(root, new THREE.BoxGeometry(21.4, 0.24, 1.1), mats.istrian, 42, GROUND_Y - 0.04, 7.4, SHADOW_MODE.RECEIVE_ONLY);

  addSculptedBeach(root, mats, -360, -55, 16, SHORE_Z + 1, disposables);
  addSculptedBeach(root, mats, 51, 360, 14, SHORE_Z + 1, disposables);

  putMesh(root, new THREE.BoxGeometry(84, 0.12, 8.5), mats.road, 10, GROUND_Y + 0.05, 45.5, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(root, new THREE.BoxGeometry(10, 0.12, 145), mats.road, 2, GROUND_Y + 0.05, 118, SHADOW_MODE.RECEIVE_ONLY);

  buildRomagnaHills(root, mats, disposables);
}

// Farola de bocana (rojo babor en Molo di Ponente, verde estribor en Molo di Levante).
function buildPierBeacon(root, mats, x, z, side, beacons) {
  const g = new THREE.Group();
  g.position.set(x, GROUND_Y, z);

  const isRed = side === BEACON_SIDE.PORT_RED;
  const paintMat = isRed ? mats.beaconRed : mats.beaconGreen;
  const glowColor = isRed ? COLORS.BEACON_RED : COLORS.BEACON_GREEN;

  putMesh(g, new THREE.CylinderGeometry(0.95, 1.15, 1.3, 12), mats.istrian, 0, 0.65, 0);
  putMesh(g, new THREE.CylinderGeometry(0.55, 0.72, 3.6, 12), mats.plaster, 0, 3.1, 0);
  putMesh(g, new THREE.CylinderGeometry(0.62, 0.62, 0.55, 12), paintMat, 0, 3.1, 0);
  putMesh(g, new THREE.CylinderGeometry(0.76, 0.6, 0.24, 12), mats.istrian, 0, 5.0, 0);
  putMesh(g, new THREE.CylinderGeometry(0.42, 0.42, 0.85, 10), paintMat, 0, 5.55, 0, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(g, new THREE.ConeGeometry(0.54, 0.55, 10), mats.iron, 0, 6.22, 0);

  const glow = createGlowSprite(g, new THREE.Vector3(0, 5.6, 0), 7.5, glowColor);
  beacons.push({ glow, side });
  root.add(g);
}

// Escollera de bloques calizos esculpidos con ruido 3D.
function buildRiprap(root, mats, x, zStart, zEnd, rand, rockGeo) {
  for (let z = zStart; z <= zEnd; z += 2.7) {
    const r = putMesh(
      root,
      rockGeo,
      mats.riprap,
      x + (rand() - 0.5) * 1.6,
      0.3 + rand() * 0.8,
      z + (rand() - 0.5) * 0.9,
      SHADOW_MODE.RECEIVE_ONLY
    );
    r.scale.set(1.0 + rand() * 0.85, 0.7 + rand() * 0.6, 0.95 + rand() * 0.8);
    r.rotation.set(rand() * 3.1, rand() * 3.1, rand() * 3.1);
  }
}

// Puente de ladrillo con 3 arcos rebajados sobre el río Uso.
function buildCanalBridge(root, mats, zCenter, disposables) {
  const g = new THREE.Group();
  g.position.set((CANAL_WEST_X + CANAL_EAST_X) / 2, GROUND_Y, zCenter);

  const span = CANAL_EAST_X - CANAL_WEST_X + 4;
  const deckW = 6.2;

  // Perfil frontal con 3 arcos huecos (ExtrudeGeometry) para el cuerpo de fábrica.
  const bridgeShape = new THREE.Shape();
  bridgeShape.moveTo(-span / 2, -2.6);
  bridgeShape.lineTo(-span / 2, 1.35);
  bridgeShape.lineTo(span / 2, 1.35);
  bridgeShape.lineTo(span / 2, -2.6);

  const archCenters = [6.2, 0, -6.2];
  const archR = 2.35;
  archCenters.forEach((ax) => {
    bridgeShape.lineTo(ax + archR, -2.6);
    bridgeShape.absarc(ax, -1.35, archR, 0, Math.PI, false);
    bridgeShape.lineTo(ax - archR, -2.6);
  });
  bridgeShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bridgeShape, { depth: deckW, bevelEnabled: false });
  bodyGeo.translate(0, 0, -deckW / 2);
  disposables.push(bodyGeo);
  putMesh(g, bodyGeo, mats.brick, 0, 0, 0);

  putMesh(g, new THREE.BoxGeometry(span, 0.14, deckW - 0.8), mats.road, 0, 1.42, 0, SHADOW_MODE.RECEIVE_ONLY);

  [-deckW / 2 + 0.25, deckW / 2 - 0.25].forEach((dz) => {
    putMesh(g, new THREE.BoxGeometry(span, 0.92, 0.42), mats.brick, 0, 1.85, dz);
    putMesh(g, new THREE.BoxGeometry(span + 0.25, 0.18, 0.54), mats.istrian, 0, 2.38, dz);
  });

  [-1, 1].forEach((dir) => {
    const ramp = putMesh(g, new THREE.BoxGeometry(6.2, 0.5, deckW - 0.2), mats.road, dir * (span / 2 + 2.6), 0.52, 0, SHADOW_MODE.RECEIVE_ONLY);
    ramp.rotation.z = -dir * 0.18;
  });

  root.add(g);
}

// Pequeño barchino tradicional (casco apuntado en proa, regala hueca y bancos) en el canal del Uso.
function buildMooredBoat(root, mats, x, z, rotY) {
  const b = new THREE.Group();
  b.position.set(x, 0.16, z);
  b.rotation.y = rotY;

  // Planta del casco con proa afilada (-Z) y espejo estrecho (+Z)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, -2.25);
  hullShape.quadraticCurveTo(0.82, -1.1, 0.78, 0.35);
  hullShape.quadraticCurveTo(0.72, 1.55, 0.44, 2.15);
  hullShape.lineTo(-0.44, 2.15);
  hullShape.quadraticCurveTo(-0.72, 1.55, -0.78, 0.35);
  hullShape.quadraticCurveTo(-0.82, -1.1, 0, -2.25);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.48, bevelEnabled: false });
  hullGeo.rotateX(Math.PI / 2);
  putMesh(b, hullGeo, mats.boatHull, 0, 0.36, 0, SHADOW_MODE.RECEIVE_ONLY);

  // Regala perimetral con hueco interior para perfil de barca abierta
  const rimShape = new THREE.Shape();
  rimShape.moveTo(0, -2.32);
  rimShape.quadraticCurveTo(0.88, -1.12, 0.84, 0.35);
  rimShape.quadraticCurveTo(0.77, 1.58, 0.48, 2.2);
  rimShape.lineTo(-0.48, 2.2);
  rimShape.quadraticCurveTo(-0.77, 1.58, -0.84, 0.35);
  rimShape.quadraticCurveTo(-0.88, -1.12, 0, -2.32);

  const innerHole = new THREE.Path();
  innerHole.moveTo(0, -1.96);
  innerHole.quadraticCurveTo(0.68, -0.95, 0.65, 0.35);
  innerHole.quadraticCurveTo(0.6, 1.42, 0.36, 1.96);
  innerHole.lineTo(-0.36, 1.96);
  innerHole.quadraticCurveTo(-0.6, 1.42, -0.65, 0.35);
  innerHole.quadraticCurveTo(-0.68, -0.95, 0, -1.96);
  rimShape.holes.push(innerHole);

  const rimGeo = new THREE.ExtrudeGeometry(rimShape, { depth: 0.14, bevelEnabled: false });
  rimGeo.rotateX(Math.PI / 2);
  putMesh(b, rimGeo, mats.boatTrim, 0, 0.48, 0, SHADOW_MODE.RECEIVE_ONLY);

  // Bancos transversales (banchi) y roda de proa
  putMesh(b, new THREE.BoxGeometry(1.26, 0.08, 0.36), mats.larch, 0, 0.39, -0.45, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(b, new THREE.BoxGeometry(1.18, 0.08, 0.36), mats.larch, 0, 0.39, 0.72, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(b, new THREE.CylinderGeometry(0.045, 0.055, 0.42, 6), mats.oak, 0, 0.56, -2.18, SHADOW_MODE.RECEIVE_ONLY);

  root.add(b);
}

// Espigones de bocana (Molo di Ponente y Levante), escolleras y canal interior del río Uso.
function buildCanalAndMoli(root, mats, rand, beacons, disposables) {
  const pierH = 4.2;
  const pierY = GROUND_Y - pierH / 2;
  const rockGeo = makeSculptedGeo(new THREE.IcosahedronGeometry(1.15, 1), 0.28, 1.6, disposables);

  const westLen = SHORE_Z - MOLO_SEA_Z;
  const westCz = (MOLO_SEA_Z + SHORE_Z) / 2;
  putMesh(root, new THREE.BoxGeometry(7.0, pierH, westLen), mats.stone, -51.5, pierY, westCz);
  putMesh(root, new THREE.BoxGeometry(1.0, 0.24, westLen + 0.2), mats.istrian, -48.45, GROUND_Y - 0.04, westCz);
  buildRiprap(root, mats, -56.2, MOLO_SEA_Z + 1, 22, rand, rockGeo);
  buildPierBeacon(root, mats, -51.5, MOLO_SEA_Z + 1.5, BEACON_SIDE.PORT_RED, beacons);

  const eastStartZ = -11;
  const eastLen = eastStartZ - MOLO_SEA_Z;
  const eastCz = (MOLO_SEA_Z + eastStartZ) / 2;
  putMesh(root, new THREE.BoxGeometry(7.0, pierH, eastLen), mats.stone, 47.5, pierY, eastCz);
  putMesh(root, new THREE.BoxGeometry(1.0, 0.24, eastLen + 0.2), mats.istrian, 44.45, GROUND_Y - 0.04, eastCz);
  buildRiprap(root, mats, 52.2, MOLO_SEA_Z + 1, 18, rand, rockGeo);
  buildPierBeacon(root, mats, 47.5, MOLO_SEA_Z + 1.5, BEACON_SIDE.STARBOARD_GREEN, beacons);

  for (let z = MOLO_SEA_Z + 6; z <= 8; z += 11) {
    putMesh(root, new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8), mats.iron, -48.8, GROUND_Y + 0.25, z, SHADOW_MODE.RECEIVE_ONLY);
    if (z <= -13) {
      putMesh(root, new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8), mats.iron, 44.8, GROUND_Y + 0.25, z, SHADOW_MODE.RECEIVE_ONLY);
    }
  }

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

  buildCanalBridge(root, mats, 74, disposables);
  buildCanalBridge(root, mats, 165, disposables);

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

  const baseGeo = new THREE.CylinderGeometry(5.6, 6.45, 3.8, 4);
  baseGeo.rotateY(Math.PI / 4);
  putMesh(g, baseGeo, mats.brick, 0, 1.9, 0);
  putMesh(g, new THREE.BoxGeometry(8.35, 0.38, 8.35), mats.istrian, 0, 3.9, 0);

  putMesh(g, new THREE.BoxGeometry(7.9, 11.6, 7.9), mats.brick, 0, 9.7, 0);
  putMesh(g, new THREE.BoxGeometry(8.2, 0.28, 8.2), mats.istrian, 0, 10.2, 0);

  putMesh(g, new THREE.BoxGeometry(8.9, 0.55, 8.9), mats.istrian, 0, 15.65, 0);
  putMesh(g, new THREE.BoxGeometry(8.6, 1.45, 8.6), mats.brick, 0, 16.6, 0);

  for (let i = -3.6; i <= 3.61; i += 1.44) {
    putMesh(g, new THREE.BoxGeometry(0.45, 0.8, 0.55), mats.brick, i, 15.1, -4.15);
    putMesh(g, new THREE.BoxGeometry(0.45, 0.8, 0.55), mats.brick, i, 15.1, 4.15);
    putMesh(g, new THREE.BoxGeometry(0.55, 0.8, 0.45), mats.brick, -4.15, 15.1, i);
    putMesh(g, new THREE.BoxGeometry(0.55, 0.8, 0.45), mats.brick, 4.15, 15.1, i);
  }

  const roof = putMesh(g, new THREE.ConeGeometry(6.3, 2.6, 4), mats.roof, 0, 18.55, 0);
  roof.rotation.y = Math.PI / 4;
  putMesh(g, new THREE.CylinderGeometry(0.05, 0.08, 3.6, 6), mats.iron, 0, 21.3, 0);

  [7.4, 12.6].forEach((wy) => {
    putMesh(g, new THREE.BoxGeometry(1.15, 1.5, 0.14), mats.townWindow, 0, wy, -3.96, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(g, new THREE.BoxGeometry(1.4, 0.2, 0.26), mats.istrian, 0, wy - 0.8, -4.02);
    putMesh(g, new THREE.BoxGeometry(0.14, 1.5, 1.15), mats.townWindow, -3.96, wy, 0, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(g, new THREE.BoxGeometry(0.14, 1.5, 1.15), mats.townWindow, 3.96, wy, 0, SHADOW_MODE.RECEIVE_ONLY);
  });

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

  putMesh(g, new THREE.BoxGeometry(naveW + 0.4, 0.9, naveD + 0.4), mats.istrian, 0, 0.45, 0);
  putMesh(g, new THREE.BoxGeometry(naveW, naveH, naveD), mats.churchPlaster, 0, naveH / 2, 0);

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

  const frontZ = -naveD / 2;
  [-5.8, -2.6, 2.6, 5.8].forEach((px) => {
    putMesh(g, new THREE.BoxGeometry(0.65, naveH, 0.35), mats.istrian, px, naveH / 2, frontZ - 0.14);
  });
  putMesh(g, new THREE.BoxGeometry(3.2, 4.2, 0.32), mats.timber, 0, 2.1, frontZ - 0.12);
  putMesh(g, new THREE.BoxGeometry(4.0, 0.38, 0.5), mats.istrian, 0, 4.35, frontZ - 0.22);

  putMesh(g, new THREE.TorusGeometry(1.55, 0.22, 8, 20), mats.istrian, 0, 7.6, frontZ - 0.18);
  const rose = putMesh(g, new THREE.CircleGeometry(1.42, 18), mats.roseWindow, 0, 7.6, frontZ - 0.16, SHADOW_MODE.RECEIVE_ONLY);
  rose.rotation.y = Math.PI;

  putMesh(g, new THREE.CylinderGeometry(4.8, 4.8, 7.4, 14), mats.churchPlaster, 0, 3.7, naveD / 2 + 1.4);
  putMesh(g, new THREE.ConeGeometry(5.1, 2.6, 14), mats.roof, 0, 8.7, naveD / 2 + 1.4);

  const tx = naveW / 2 + 2.8;
  const tz = -5.5;
  putMesh(g, new THREE.BoxGeometry(4.6, 20.5, 4.6), mats.brick, tx, 10.25, tz);
  [7.0, 14.0, 20.4].forEach((cy) => {
    putMesh(g, new THREE.BoxGeometry(5.0, 0.32, 5.0), mats.istrian, tx, cy, tz);
  });

  const clock = putMesh(g, new THREE.CircleGeometry(1.15, 16), mats.clockFace, tx, 17.2, tz - 2.34, SHADOW_MODE.RECEIVE_ONLY);
  clock.rotation.y = Math.PI;
  putMesh(g, new THREE.TorusGeometry(1.18, 0.1, 6, 16), mats.iron, tx, 17.2, tz - 2.35, SHADOW_MODE.RECEIVE_ONLY);

  [[-1.65, -1.65], [1.65, -1.65], [-1.65, 1.65], [1.65, 1.65]].forEach(([dx, dz]) => {
    putMesh(g, new THREE.BoxGeometry(0.78, 3.6, 0.78), mats.brick, tx + dx, 22.3, tz + dz);
  });
  putMesh(g, new THREE.CylinderGeometry(0.35, 0.85, 1.25, 10), mats.bronze, tx, 22.2, tz);
  putMesh(g, new THREE.BoxGeometry(5.1, 0.4, 5.1), mats.istrian, tx, 24.25, tz);

  const spire = putMesh(g, new THREE.ConeGeometry(3.45, 5.8, 4), mats.roof, tx, 27.3, tz);
  spire.rotation.y = Math.PI / 4;
  putMesh(g, new THREE.CylinderGeometry(0.05, 0.06, 2.2, 6), mats.iron, tx, 31.1, tz);
  putMesh(g, new THREE.BoxGeometry(1.15, 0.09, 0.09), mats.iron, tx, 31.5, tz);

  root.add(g);
}

// Casa tradicional romañola con zócalo de piedra, cornisas, balcones y contraventanas.
function addRomagnaHouse(root, mats, cfg) {
  const g = new THREE.Group();
  g.position.set(cfg.x, GROUND_Y, cfg.z);
  g.rotation.y = cfg.rotY;

  const { w, h, d } = cfg;
  const shadowMode = cfg.z < 125 ? SHADOW_MODE.CAST_AND_RECEIVE : SHADOW_MODE.RECEIVE_ONLY;

  // Zócalo inferior de piedra de Istria + cuerpo de estuco + cornisa moldurada.
  putMesh(g, new THREE.BoxGeometry(w + 0.18, 0.72, d + 0.18), mats.istrian, 0, 0.36, 0, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(g, new THREE.BoxGeometry(w, h, d), cfg.wallMat, 0, h / 2, 0, shadowMode);
  putMesh(g, new THREE.BoxGeometry(w + 0.45, 0.24, d + 0.45), mats.istrian, 0, h + 0.05, 0, SHADOW_MODE.RECEIVE_ONLY);

  const roofH = Math.min(2.9, Math.min(w, d) * 0.35);
  const roof = putMesh(g, new THREE.ConeGeometry(Math.SQRT1_2, roofH, 4), mats.roof, 0, h + roofH / 2 + 0.08, 0, shadowMode);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w + 1.0, 1, d + 1.0);

  if (cfg.hasChimney) {
    putMesh(g, new THREE.BoxGeometry(0.55, 1.45, 0.55), mats.brick, w * 0.25, h + roofH * 0.72, d * 0.15, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(g, new THREE.BoxGeometry(0.7, 0.14, 0.7), mats.istrian, w * 0.25, h + roofH * 0.72 + 0.76, d * 0.15, SHADOW_MODE.RECEIVE_ONLY);
  }

  const floors = h >= 7.2 ? 2 : 1;
  const cols = w >= 10 ? 3 : 2;
  for (let f = 0; f < floors; f++) {
    const wy = floors === 2 ? (f === 0 ? 2.45 : 5.65) : h * 0.56;
    for (let c = 0; c < cols; c++) {
      const wx = ((c + 0.5) / cols - 0.5) * (w - 2.2);
      putMesh(g, new THREE.BoxGeometry(0.96, 1.28, 0.08), mats.townWindow, wx, wy, -d / 2 - 0.03, SHADOW_MODE.RECEIVE_ONLY);
      putMesh(g, new THREE.BoxGeometry(1.18, 0.12, 0.2), mats.istrian, wx, wy - 0.68, -d / 2 - 0.06, SHADOW_MODE.RECEIVE_ONLY);
      putMesh(g, new THREE.BoxGeometry(0.32, 1.24, 0.07), mats.shutter, wx - 0.64, wy, -d / 2 - 0.05, SHADOW_MODE.RECEIVE_ONLY);
      putMesh(g, new THREE.BoxGeometry(0.32, 1.24, 0.07), mats.shutter, wx + 0.64, wy, -d / 2 - 0.05, SHADOW_MODE.RECEIVE_ONLY);
    }
  }

  // Balcón pequeño de hierro en segunda planta de las casas cercanas al mar.
  if (floors === 2 && cfg.hasBalcony) {
    putMesh(g, new THREE.BoxGeometry(2.6, 0.16, 0.85), mats.istrian, 0, 4.78, -d / 2 - 0.42, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(g, new THREE.BoxGeometry(2.55, 0.78, 0.06), mats.iron, 0, 5.22, -d / 2 - 0.82, SHADOW_MODE.RECEIVE_ONLY);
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
        hasChimney: rand() > 0.45,
        hasBalcony: rIdx <= 1 && rand() > 0.45
      });
    }
  });
}

// Pino piñonero mediterráneo (Pinus pinea) con ramas abiertas y copa orgánica multilobulada.
function addUmbrellaPine(root, mats, x, z, scale, rand, canopyGeo) {
  const g = new THREE.Group();
  g.position.set(x, GROUND_Y, z);

  const trunkH = 6.0 * scale;
  const trunk = putMesh(g, new THREE.CylinderGeometry(0.22 * scale, 0.39 * scale, trunkH, 8), mats.bark, 0, trunkH / 2, 0, SHADOW_MODE.RECEIVE_ONLY);
  trunk.rotation.z = (rand() - 0.5) * 0.09;
  trunk.rotation.x = (rand() - 0.5) * 0.07;

  // Tres ramas superiores inclinadas sosteniendo la copa aparasolada.
  for (let b = 0; b < 3; b++) {
    const ang = (b * Math.PI * 2) / 3 + rand() * 0.6;
    const branch = putMesh(
      g,
      new THREE.CylinderGeometry(0.08 * scale, 0.15 * scale, 2.2 * scale, 6),
      mats.bark,
      Math.cos(ang) * 0.65 * scale,
      trunkH - 0.3 * scale,
      Math.sin(ang) * 0.65 * scale,
      SHADOW_MODE.RECEIVE_ONLY
    );
    branch.rotation.z = -Math.cos(ang) * 0.58;
    branch.rotation.x = Math.sin(ang) * 0.58;
  }

  const cMain = rand() > 0.45 ? mats.pine : mats.pineLight;
  const cap1 = putMesh(g, canopyGeo, cMain, 0, trunkH + 0.7 * scale, 0, SHADOW_MODE.RECEIVE_ONLY);
  cap1.scale.set(3.4 * scale, 1.15 * scale, 3.2 * scale);
  cap1.rotation.y = rand() * Math.PI * 2;

  const cap2 = putMesh(g, canopyGeo, mats.pineLight, 1.1 * scale, trunkH + 1.05 * scale, -0.6 * scale, SHADOW_MODE.RECEIVE_ONLY);
  cap2.scale.set(2.3 * scale, 0.9 * scale, 2.2 * scale);

  const cap3 = putMesh(g, canopyGeo, mats.pineDark, -1.0 * scale, trunkH + 0.55 * scale, 0.75 * scale, SHADOW_MODE.RECEIVE_ONLY);
  cap3.scale.set(2.1 * scale, 0.85 * scale, 2.0 * scale);

  root.add(g);
}

// Ciprés esbelto esculpido en lóbulos irregulares para perfil orgánico.
function addCypress(root, mats, x, z, scale, cypressGeo) {
  const g = new THREE.Group();
  g.position.set(x, GROUND_Y, z);
  putMesh(g, new THREE.CylinderGeometry(0.16 * scale, 0.25 * scale, 1.6 * scale, 7), mats.bark, 0, 0.8 * scale, 0, SHADOW_MODE.RECEIVE_ONLY);

  const low = putMesh(g, cypressGeo, mats.cypress, 0, 3.3 * scale, 0, SHADOW_MODE.RECEIVE_ONLY);
  low.scale.set(1.05 * scale, 2.6 * scale, 1.05 * scale);
  const mid = putMesh(g, cypressGeo, mats.pineDark, 0, 5.5 * scale, 0, SHADOW_MODE.RECEIVE_ONLY);
  mid.scale.set(0.82 * scale, 2.4 * scale, 0.82 * scale);
  const top = putMesh(g, cypressGeo, mats.cypress, 0, 7.6 * scale, 0, SHADOW_MODE.RECEIVE_ONLY);
  top.scale.set(0.48 * scale, 1.8 * scale, 0.48 * scale);

  root.add(g);
}

// Arbolado costero (pinares de Igea Marina, cipreses históricos y casetas de playa).
function buildCoastalFlora(root, mats, rand, disposables) {
  const canopyGeo = makeSculptedGeo(new THREE.IcosahedronGeometry(1.0, 2), 0.22, 1.9, disposables);
  const cypressGeo = makeSculptedGeo(new THREE.IcosahedronGeometry(1.0, 1), 0.2, 2.2, disposables);

  const heroCypress = [
    [-22.5, 53], [-21.5, 62], [-6.5, 53], [-5.8, 63],
    [8.5, 64], [8.5, 78], [30.5, 64], [31.5, 78]
  ];
  heroCypress.forEach(([x, z]) => addCypress(root, mats, x, z, 0.95 + rand() * 0.25, cypressGeo));

  for (let i = 0; i < 65; i++) {
    const side = i < 24 ? -1 : 1;
    const x = side < 0 ? (-62 - rand() * 210) : (60 + rand() * 230);
    const z = 46 + rand() * 145;
    addUmbrellaPine(root, mats, x, z, 0.85 + rand() * 0.55, rand, canopyGeo);
  }

  for (let z = 84; z <= 220; z += 18) {
    addUmbrellaPine(root, mats, CANAL_WEST_X - 4.5, z + rand() * 4, 0.85 + rand() * 0.35, rand, canopyGeo);
    addUmbrellaPine(root, mats, CANAL_EAST_X + 4.5, z + rand() * 4, 0.85 + rand() * 0.35, rand, canopyGeo);
  }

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

// Combina mallas estaticas por material y atributos para reducir draw calls (~2000 -> ~30).
function mergeStaticMeshes(root, disposables) {
  root.updateMatrixWorld(true);
  const buckets = new Map();
  const toRemove = [];
  const origGeos = new Set();

  root.traverse((node) => {
    if (!node.isMesh || !node.geometry) {
      return;
    }
    const geo = node.geometry;
    const hasColor = Boolean(geo.attributes.color);
    const hasUv = Boolean(geo.attributes.uv);
    const key = `${node.material.uuid}|${hasColor ? 1 : 0}|${hasUv ? 1 : 0}|${node.castShadow ? 1 : 0}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { mat: node.material, castShadow: node.castShadow, geos: [] };
      buckets.set(key, bucket);
    }

    const baked = geo.index ? geo.toNonIndexed() : geo.clone();
    baked.applyMatrix4(node.matrixWorld);
    if (!baked.attributes.normal) {
      baked.computeVertexNormals();
    }
    // Elimina atributos sobrantes para garantizar compatibilidad en mergeGeometries.
    for (const attr of Object.keys(baked.attributes)) {
      if (attr !== 'position' && attr !== 'normal' && attr !== 'uv' && attr !== 'color') {
        baked.deleteAttribute(attr);
      }
    }
    bucket.geos.push(baked);
    toRemove.push(node);
    origGeos.add(geo);
  });

  toRemove.forEach((m) => m.parent?.remove(m));
  origGeos.forEach((g) => g.dispose());

  buckets.forEach((bucket) => {
    const merged = mergeGeometries(bucket.geos, false);
    bucket.geos.forEach((g) => g.dispose());
    if (!merged) {
      return;
    }
    disposables.push(merged);
    const mesh = new THREE.Mesh(merged, bucket.mat);
    mesh.castShadow = bucket.castShadow;
    mesh.receiveShadow = true;
    root.add(mesh);
  });
}

// Construye Bellaria-Igea Marina detrás del puerto: playas, canal del Uso, espigones, Torre Saracena, iglesia y pueblo.
export function buildBellariaTown(parent, sharedMats, textures) {
  const root = new THREE.Group();
  const disposables = [];
  const beacons = [];
  const rand = makeRng(1673);
  const mats = createTownMats(sharedMats, textures, disposables);

  buildCoastline(root, mats, disposables);
  buildCanalAndMoli(root, mats, rand, beacons, disposables);
  buildTorreSaracena(root, mats);
  buildChurch(root, mats);
  buildTownHouses(root, mats, rand);
  buildCoastalFlora(root, mats, rand, disposables);
  mergeStaticMeshes(root, disposables);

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
    beacons.forEach((b) => b.glow.material?.dispose());
    parent.remove(root);
    disposables.forEach((d) => d?.dispose?.());
    disposables.length = 0;
  }

  return { group: root, update, dispose };
}
