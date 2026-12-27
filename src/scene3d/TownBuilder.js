import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BREAKWATER_SEGMENTS, BREAKWATER_Z } from '../data/gameData.js';
import { createGlowSprite } from './HarborLights.js';

const GROUND_Y = 2.7;
const CANAL_WEST_X = -15;
const CANAL_EAST_X = 15;
const MOLO_WIDTH = 7.0;
const MOLO_ROOT_Z = 10;
const MOLO_SEA_Z = -72;
const BEACH_SEA_Z = -10;
const SHORE_Z = 38;
const TOWN_BACK_Z = 270;
const BRIDGE_NEAR_Z = 92;
const BRIDGE_FAR_Z = 185;
const SCOGLIERA_Z = -46;

const SHADOW_MODE = Object.freeze({
  CAST_AND_RECEIVE: 'cast_receive',
  RECEIVE_ONLY: 'receive_only'
});

const BEACON_SIDE = Object.freeze({
  PORT_RED: 'port_red',
  STARBOARD_GREEN: 'starboard_green'
});

const COAST_SIDE = Object.freeze({
  BELLARIA: -1,
  IGEA: 1
});

const COLORS = Object.freeze({
  SAND: 0xe8d5b0,
  SAND_WET: 0x8f7a58,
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
  BOAT_TRIM: 0xe5dcc8,
  LIFEGUARD_RED: 0xc9382b,
  CANVAS_CREAM: 0xf3ead8,
  CABIN_WHITE: 0xf0e7d6
});

const HOUSE_PALETTE = Object.freeze([
  0xe8cfa8,
  0xdfa980,
  0xeee3cc,
  0xd69272,
  0xdec08d,
  0xcf8364
]);

const HOTEL_PALETTE = Object.freeze([
  0xf2e6d0,
  0xebd2b0,
  0xe5c19c,
  0xdbe3e6
]);

// Colores clásicos de los stabilimenti balneari de la Riviera Romagnola.
const BAGNO_PALETTE = Object.freeze([
  0x22689c,
  0xc95238,
  0xd49a2a,
  0x2d7a58,
  0x3a7ca5
]);

function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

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

// Altura de la arena en función de z para asentar sombrillas, cabinas y pasarelas sin flotar.
function beachYAt(z) {
  const t = Math.max(0, Math.min(1, (z - BEACH_SEA_Z) / (SHORE_Z - BEACH_SEA_Z)));
  return -0.55 + Math.pow(t, 0.82) * (GROUND_Y + 0.55);
}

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

// Textura procedural con transparencia de racimos de acículas para copas de pinos y cipreses.
function makeFoliageTex(disposables) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const rand = makeRng(4242);
  const cx = size / 2;
  const cy = size / 2;

  for (let i = 0; i < 62; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.7) * (size * 0.36);
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    const rx = 8 + rand() * 13;
    const ry = 5 + rand() * 8;
    const shade = Math.round(180 + rand() * 75);
    ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang + (rand() - 0.5) * 0.9);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(tex);
  return tex;
}

function createTownMats(sharedMats, textures, disposables) {
  const makeStd = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };

  const plaster = pbrProps(textures?.plasterPBR, 0.75);
  const houseMats = HOUSE_PALETTE.map((color) => makeStd({ ...plaster, color, roughness: 0.9 }));
  const hotelMats = HOTEL_PALETTE.map((color) => makeStd({ ...plaster, color, roughness: 0.86 }));
  const bagnoMats = BAGNO_PALETTE.map((color) => makeStd({ color, roughness: 0.78 }));
  const foliageTex = makeFoliageTex(disposables);
  const leafBase = { map: foliageTex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.88 };

  return {
    ...sharedMats,
    sand: makeStd({ ...pbrProps(textures?.sandPBR, 0.9), color: COLORS.SAND, vertexColors: true, roughness: 0.95 }),
    grass: makeStd({ ...pbrProps(textures?.grassPBR, 0.85), color: COLORS.GRASS, roughness: 0.96 }),
    hills: makeStd({ ...pbrProps(textures?.grassPBR, 0.6), vertexColors: true, roughness: 0.97 }),
    road: makeStd({ ...pbrProps(textures?.roadPBR, 0.9), color: COLORS.ROAD, roughness: 0.92 }),
    riprap: makeStd({ ...pbrProps(textures?.rockPBR, 1.35), color: COLORS.RIPRAP, roughness: 0.93 }),
    pine: makeStd({ ...leafBase, color: COLORS.PINE_NEEDLE }),
    pineLight: makeStd({ ...leafBase, color: COLORS.PINE_LIGHT }),
    pineDark: makeStd({ ...leafBase, color: COLORS.PINE_DARK }),
    cypress: makeStd({ ...leafBase, color: COLORS.CYPRESS }),
    bark: makeStd({ ...pbrProps(textures?.barkPBR, 1.25), color: COLORS.BARK, roughness: 0.95 }),
    churchPlaster: makeStd({ ...plaster, color: COLORS.CHURCH_PLASTER, roughness: 0.86 }),
    clockFace: makeStd({ color: COLORS.CLOCK_FACE, roughness: 0.7 }),
    bronze: makeStd({ color: COLORS.BELL_BRONZE, metalness: 0.72, roughness: 0.36 }),
    boatHull: makeStd({ color: COLORS.BOAT_HULL, roughness: 0.82 }),
    boatTrim: makeStd({ color: COLORS.BOAT_TRIM, roughness: 0.8 }),
    lifeguardRed: makeStd({ color: COLORS.LIFEGUARD_RED, roughness: 0.7 }),
    canvasCream: makeStd({ color: COLORS.CANVAS_CREAM, roughness: 0.86 }),
    cabinWhite: makeStd({ color: COLORS.CABIN_WHITE, roughness: 0.85 }),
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
    houses: houseMats,
    hotels: hotelMats,
    bagni: bagnoMats
  };
}

// Playa amplia y continua con arena húmeda en la orilla y paseo marítimo (Lungomare) detrás.
function addSculptedBeach(root, mats, xMin, xMax, disposables) {
  const w = xMax - xMin;
  const cx = (xMin + xMax) / 2;
  const depth = SHORE_Z - BEACH_SEA_Z;
  const geo = new THREE.PlaneGeometry(w, depth, 64, 16);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const dryCol = new THREE.Color(COLORS.SAND);
  const wetCol = new THREE.Color(COLORS.SAND_WET);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const worldZ = (BEACH_SEA_Z + SHORE_Z) / 2 + lz;
    const t = Math.max(0, Math.min(1, (worldZ - BEACH_SEA_Z) / depth));
    const dune = (fbm2D((lx + cx) * 0.03, worldZ * 0.06, 3) - 0.5) * 0.22 * Math.sin(t * Math.PI);
    pos.setY(i, beachYAt(worldZ) + dune);

    const wetFactor = Math.max(0, Math.min(1, (t - 0.08) / 0.24));
    tmp.copy(wetCol).lerp(dryCol, wetFactor);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  disposables.push(geo);

  putMesh(root, geo, mats.sand, cx, 0, (BEACH_SEA_Z + SHORE_Z) / 2, SHADOW_MODE.RECEIVE_ONLY);

  // Paseo marítimo (Viale Colombo en Bellaria / Viale Pinzon en Igea Marina) y murete bajo.
  putMesh(root, new THREE.BoxGeometry(w, 0.16, 9.0), mats.road, cx, GROUND_Y + 0.06, SHORE_Z + 4.2, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(root, new THREE.BoxGeometry(w, 0.55, 0.55), mats.istrian, cx, GROUND_Y + 0.26, SHORE_Z - 0.1, SHADOW_MODE.RECEIVE_ONLY);
}

// Cadena de colinas de la Romaña al fondo del horizonte tierra adentro.
function buildRomagnaHills(root, mats, disposables) {
  const width = 860;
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
    const nz = (z + depth / 2) / depth;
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

  putMesh(root, geo, mats.hills, 0, 0, TOWN_BACK_Z + 110, SHADOW_MODE.RECEIVE_ONLY);
}

// Construye la costa de Bellaria (-X) e Igea Marina (+X) dejando abierto el río Uso en x = -15..15.
function buildCoastline(root, mats, disposables) {
  const bankH = 4.2;
  const bankY = GROUND_Y - bankH / 2;
  const landDepth = TOWN_BACK_Z - SHORE_Z;
  const landCenterZ = SHORE_Z + landDepth / 2;

  const westW = 355;
  putMesh(root, new THREE.BoxGeometry(westW, bankH, landDepth), mats.grass, CANAL_WEST_X - westW / 2, bankY, landCenterZ, SHADOW_MODE.RECEIVE_ONLY);

  const eastW = 355;
  putMesh(root, new THREE.BoxGeometry(eastW, bankH, landDepth), mats.grass, CANAL_EAST_X + eastW / 2, bankY, landCenterZ, SHADOW_MODE.RECEIVE_ONLY);

  // Playas continuas pegadas a ambos lados de los moli del puerto.
  addSculptedBeach(root, mats, -370, -22, disposables);
  addSculptedBeach(root, mats, 22, 370, disposables);

  // Calles paralelas al río Uso en ambas orillas.
  putMesh(root, new THREE.BoxGeometry(7.5, 0.12, 160), mats.road, -36, GROUND_Y + 0.05, 118, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(root, new THREE.BoxGeometry(7.5, 0.12, 160), mats.road, 36, GROUND_Y + 0.05, 118, SHADOW_MODE.RECEIVE_ONLY);

  buildRomagnaHills(root, mats, disposables);
}

// Farola de bocana en la punta del molo (verde estribor entrando en Bellaria, rojo babor en Igea Marina).
function buildPierBeacon(root, mats, x, z, side, beacons) {
  const g = new THREE.Group();
  g.position.set(x, GROUND_Y, z);

  const isRed = side === BEACON_SIDE.PORT_RED;
  const paintMat = isRed ? mats.beaconRed : mats.beaconGreen;
  const glowColor = isRed ? COLORS.BEACON_RED : COLORS.BEACON_GREEN;

  putMesh(g, new THREE.CylinderGeometry(1.05, 1.25, 1.4, 12), mats.istrian, 0, 0.7, 0);
  putMesh(g, new THREE.CylinderGeometry(0.58, 0.76, 4.0, 12), mats.plaster, 0, 3.4, 0);
  putMesh(g, new THREE.CylinderGeometry(0.66, 0.66, 0.65, 12), paintMat, 0, 3.4, 0);
  putMesh(g, new THREE.CylinderGeometry(0.82, 0.64, 0.26, 12), mats.istrian, 0, 5.5, 0);
  putMesh(g, new THREE.CylinderGeometry(0.45, 0.45, 0.9, 10), paintMat, 0, 6.08, 0, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(g, new THREE.ConeGeometry(0.58, 0.6, 10), mats.iron, 0, 6.8, 0);

  const glow = createGlowSprite(g, new THREE.Vector3(0, 6.1, 0), 8.5, glowColor);
  beacons.push({ glow, side });
  root.add(g);
}

// Escollera de bloques calizos esculpidos (borde exterior de los moli o arrecifes paralelos).
function buildRiprapLine(root, mats, xStart, xEnd, zStart, zEnd, step, yBase, scaleMult, rand, rockGeo) {
  const dist = Math.hypot(xEnd - xStart, zEnd - zStart);
  const count = Math.max(1, Math.floor(dist / step));

  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const rx = xStart + (xEnd - xStart) * t + (rand() - 0.5) * 1.5;
    const rz = zStart + (zEnd - zStart) * t + (rand() - 0.5) * 1.2;
    const r = putMesh(
      root,
      rockGeo,
      mats.riprap,
      rx,
      yBase + rand() * 0.75,
      rz,
      SHADOW_MODE.RECEIVE_ONLY
    );
    r.scale.set(
      (1.0 + rand() * 0.85) * scaleMult,
      (0.72 + rand() * 0.55) * scaleMult,
      (1.0 + rand() * 0.8) * scaleMult
    );
    r.rotation.set(rand() * 3.1, rand() * 3.1, rand() * 3.1);
  }
}

// Puente de ladrillo con 3 arcos rebajados uniendo Bellaria e Igea Marina sobre el río Uso.
function buildCanalBridge(root, mats, zCenter, disposables) {
  const g = new THREE.Group();
  g.position.set(0, GROUND_Y, zCenter);

  const span = CANAL_EAST_X - CANAL_WEST_X + 4;
  const deckW = 7.0;

  const bridgeShape = new THREE.Shape();
  bridgeShape.moveTo(-span / 2, -2.6);
  bridgeShape.lineTo(-span / 2, 1.55);
  bridgeShape.lineTo(span / 2, 1.55);
  bridgeShape.lineTo(span / 2, -2.6);

  const archCenters = [9.5, 0, -9.5];
  const archR = 3.6;
  archCenters.forEach((ax) => {
    bridgeShape.lineTo(ax + archR, -2.6);
    bridgeShape.absarc(ax, -1.6, archR, 0, Math.PI, false);
    bridgeShape.lineTo(ax - archR, -2.6);
  });
  bridgeShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bridgeShape, { depth: deckW, bevelEnabled: false });
  bodyGeo.translate(0, 0, -deckW / 2);
  disposables.push(bodyGeo);
  putMesh(g, bodyGeo, mats.brick, 0, 0, 0);

  putMesh(g, new THREE.BoxGeometry(span, 0.14, deckW - 0.8), mats.road, 0, 1.62, 0, SHADOW_MODE.RECEIVE_ONLY);

  [-deckW / 2 + 0.25, deckW / 2 - 0.25].forEach((dz) => {
    putMesh(g, new THREE.BoxGeometry(span, 0.92, 0.42), mats.brick, 0, 2.05, dz);
    putMesh(g, new THREE.BoxGeometry(span + 0.25, 0.18, 0.54), mats.istrian, 0, 2.58, dz);
  });

  [-1, 1].forEach((dir) => {
    const ramp = putMesh(g, new THREE.BoxGeometry(7.2, 0.5, deckW - 0.2), mats.road, dir * (span / 2 + 3.1), 0.62, 0, SHADOW_MODE.RECEIVE_ONLY);
    ramp.rotation.z = -dir * 0.18;
  });

  root.add(g);
}

// Pequeño barchino pesquero tradicional amarrado a lo largo del río Uso.
function buildMooredBoat(root, mats, x, z, rotY) {
  const b = new THREE.Group();
  b.position.set(x, 0.16, z);
  b.rotation.y = rotY;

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

  putMesh(b, new THREE.BoxGeometry(1.26, 0.08, 0.36), mats.larch, 0, 0.39, -0.45, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(b, new THREE.BoxGeometry(1.18, 0.08, 0.36), mats.larch, 0, 0.39, 0.72, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(b, new THREE.CylinderGeometry(0.045, 0.055, 0.42, 6), mats.oak, 0, 0.56, -2.18, SHADOW_MODE.RECEIVE_ONLY);

  root.add(b);
}

// Dos largos muros de piedra (moli foranei) en la salida del río Uso + tramo interior del río y puentes.
function buildCanalAndMoli(root, mats, rand, beacons, disposables) {
  const pierH = 4.2;
  const pierY = GROUND_Y - pierH / 2;
  const moloLen = MOLO_ROOT_Z - MOLO_SEA_Z;
  const moloCz = (MOLO_SEA_Z + MOLO_ROOT_Z) / 2;
  const rockGeo = makeSculptedGeo(new THREE.IcosahedronGeometry(1.2, 1), 0.3, 1.5, disposables);

  // Molo di Ponente (lado Bellaria, izquierda mirando al mar) y Molo di Levante (lado Igea Marina, derecha).
  const moli = [
    { side: COAST_SIDE.BELLARIA, cx: CANAL_WEST_X - MOLO_WIDTH / 2, innerEdge: CANAL_WEST_X, outerEdge: CANAL_WEST_X - MOLO_WIDTH, beacon: BEACON_SIDE.STARBOARD_GREEN },
    { side: COAST_SIDE.IGEA, cx: CANAL_EAST_X + MOLO_WIDTH / 2, innerEdge: CANAL_EAST_X, outerEdge: CANAL_EAST_X + MOLO_WIDTH, beacon: BEACON_SIDE.PORT_RED }
  ];

  moli.forEach((m) => {
    putMesh(root, new THREE.BoxGeometry(MOLO_WIDTH, pierH, moloLen), mats.stone, m.cx, pierY, moloCz);

    // Losa de coronación interior, parapeto exterior de piedra y cabeza semicircular.
    putMesh(root, new THREE.BoxGeometry(1.1, 0.24, moloLen + 0.2), mats.istrian, m.innerEdge - m.side * 0.5, GROUND_Y - 0.04, moloCz);
    putMesh(root, new THREE.BoxGeometry(0.85, 0.85, moloLen - 2), mats.stone, m.outerEdge + m.side * 0.45, GROUND_Y + 0.42, moloCz + 1);
    putMesh(root, new THREE.BoxGeometry(0.95, 0.16, moloLen - 2), mats.istrian, m.outerEdge + m.side * 0.45, GROUND_Y + 0.88, moloCz + 1);
    putMesh(root, new THREE.CylinderGeometry(MOLO_WIDTH / 2, MOLO_WIDTH / 2 + 0.3, pierH, 14), mats.stone, m.cx, pierY, MOLO_SEA_Z);

    // Escollera gruesa de piedra protegiendo el lado de mar y la punta del molo.
    const ripX = m.outerEdge + m.side * 1.4;
    buildRiprapLine(root, mats, ripX, ripX, MOLO_SEA_Z - 1, 2, 2.6, 0.2, 1.15, rand, rockGeo);
    buildRiprapLine(root, mats, ripX + m.side * 1.6, ripX + m.side * 1.6, MOLO_SEA_Z + 2, -6, 3.2, -0.15, 1.05, rand, rockGeo);
    buildRiprapLine(root, mats, m.cx - 2.6, m.cx + 2.6, MOLO_SEA_Z - 3.6, MOLO_SEA_Z - 3.6, 2.0, 0.1, 1.1, rand, rockGeo);

    // Norays a lo largo del molo.
    for (let z = MOLO_SEA_Z + 8; z <= MOLO_ROOT_Z - 4; z += 12) {
      putMesh(root, new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8), mats.iron, m.innerEdge - m.side * 0.8, GROUND_Y + 0.25, z, SHADOW_MODE.RECEIVE_ONLY);
    }

    buildPierBeacon(root, mats, m.cx, MOLO_SEA_Z + 1.5, m.beacon, beacons);
  });

  // Tramo interior del río Uso detrás de las banchine portuarias (z = 84..270).
  const innerLen = TOWN_BACK_Z - 84;
  const innerCz = 84 + innerLen / 2;
  putMesh(root, new THREE.BoxGeometry(1.1, 0.35, innerLen), mats.istrian, CANAL_WEST_X - 0.45, GROUND_Y - 0.02, innerCz, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(root, new THREE.BoxGeometry(1.1, 0.35, innerLen), mats.istrian, CANAL_EAST_X + 0.45, GROUND_Y - 0.02, innerCz, SHADOW_MODE.RECEIVE_ONLY);

  for (let z = 104; z <= 240; z += 14) {
    if (Math.abs(z - BRIDGE_FAR_Z) < 10) {
      continue;
    }
    putMesh(root, new THREE.CylinderGeometry(0.14, 0.17, 3.8, 7), mats.oak, CANAL_WEST_X + 0.6, 1.3, z, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(root, new THREE.CylinderGeometry(0.14, 0.17, 3.8, 7), mats.oak, CANAL_EAST_X - 0.6, 1.3, z, SHADOW_MODE.RECEIVE_ONLY);
  }

  buildCanalBridge(root, mats, BRIDGE_NEAR_Z, disposables);
  buildCanalBridge(root, mats, BRIDGE_FAR_Z, disposables);

  // Barcas locales amarradas en el canal (sin obstruir los 3 puntos de atraque ni el eje central).
  const mooredSpots = [
    [CANAL_WEST_X + 2.2, 16, 0.04],
    [CANAL_EAST_X - 2.2, 18, -0.05],
    [CANAL_EAST_X - 2.2, 54, -0.04],
    [CANAL_EAST_X - 2.2, 68, 0.03],
    [CANAL_WEST_X + 2.2, 72, -0.03],
    [CANAL_WEST_X + 2.2, 114, 0.05],
    [CANAL_EAST_X - 2.2, 128, -0.06],
    [CANAL_WEST_X + 2.2, 148, 0.03],
    [CANAL_EAST_X - 2.2, 162, -0.04]
  ];
  mooredSpots.forEach(([x, z, rot]) => buildMooredBoat(root, mats, x, z, rot));

  // Escolleras paralelas segmentadas con pasos navegables (sincronizadas con BREAKWATER_SEGMENTS).
  BREAKWATER_SEGMENTS.forEach((seg) => {
    const isWest = seg.maxX < 0;
    buildRiprapLine(root, mats, seg.minX, seg.maxX, BREAKWATER_Z, BREAKWATER_Z, 2.9, isWest ? 0.15 : -0.05, 1.25, rand, rockGeo);
    if (isWest) {
      buildRiprapLine(root, mats, seg.minX + 2, seg.maxX - 2, BREAKWATER_Z + 2.2, BREAKWATER_Z + 2.2, 3.2, -0.1, 1.15, rand, rockGeo);
    }
  });
}

// Establecimientos balnearios (Bagni) en ambas playas: estructuras fijas en root y sombrillas en seasonRoot.
function buildBeachesAndBagni(root, seasonRoot, mats, rand) {
  const umbrellaTopGeo = new THREE.ConeGeometry(1.45, 0.55, 8);
  const umbrellaPoleGeo = new THREE.CylinderGeometry(0.045, 0.055, 2.35, 6);
  const loungerGeo = new THREE.BoxGeometry(0.7, 0.18, 1.75);

  const addBagno = (centerX, idx) => {
    const themeMat = mats.bagni[idx % mats.bagni.length];

    // Pasarela de madera desde el paseo marítimo hacia el agua.
    for (let z = 0; z <= 34; z += 4.2) {
      const y = beachYAt(z) + 0.06;
      putMesh(root, new THREE.BoxGeometry(1.5, 0.1, 4.0), mats.larch, centerX, y, z, SHADOW_MODE.RECEIVE_ONLY);
    }

    // Filas ordenadas de sombrillas (ombrelloni) y tumbonas (lettini) solo en temporada cálida.
    const cols = [-10.5, -5.5, 5.5, 10.5];
    const rows = [4.5, 10.0, 15.5, 21.0];
    rows.forEach((z) => {
      const y = beachYAt(z);
      cols.forEach((dx) => {
        const ux = centerX + dx;
        putMesh(seasonRoot, umbrellaPoleGeo, mats.timber, ux, y + 1.15, z, SHADOW_MODE.RECEIVE_ONLY);
        putMesh(seasonRoot, umbrellaTopGeo, themeMat, ux, y + 2.25, z, SHADOW_MODE.RECEIVE_ONLY);
        putMesh(seasonRoot, loungerGeo, mats.canvasCream, ux - 0.72, y + 0.16, z + 0.1, SHADOW_MODE.RECEIVE_ONLY);
        putMesh(seasonRoot, loungerGeo, mats.canvasCream, ux + 0.72, y + 0.16, z + 0.1, SHADOW_MODE.RECEIVE_ONLY);
      });
    });

    // Pabellón / chiringuito del Bagno con pérgola y toldo de tela.
    const barZ = 28.5;
    const barY = beachYAt(barZ);
    putMesh(root, new THREE.BoxGeometry(8.2, 2.6, 4.2), mats.cabinWhite, centerX - 6.5, barY + 1.3, barZ, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(root, new THREE.BoxGeometry(8.8, 0.24, 5.2), themeMat, centerX - 6.5, barY + 2.7, barZ - 0.3, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(root, new THREE.BoxGeometry(5.8, 0.16, 4.4), mats.canvasCream, centerX + 5.8, barY + 2.55, barZ, SHADOW_MODE.RECEIVE_ONLY);
    [-2.5, 2.5].forEach((px) => {
      [-1.9, 1.9].forEach((pz) => {
        putMesh(root, new THREE.CylinderGeometry(0.08, 0.09, 2.6, 6), mats.timber, centerX + 5.8 + px, barY + 1.25, barZ + pz, SHADOW_MODE.RECEIVE_ONLY);
      });
    });

    // Fila de cabinas de madera (cabine balneari) en la parte trasera de la playa.
    const cabZ = 34.4;
    const cabY = beachYAt(cabZ);
    for (let cx = -11; cx <= 11; cx += 2.75) {
      if (Math.abs(cx) < 2.2) {
        continue;
      }
      putMesh(root, new THREE.BoxGeometry(2.2, 2.35, 2.1), mats.cabinWhite, centerX + cx, cabY + 1.15, cabZ, SHADOW_MODE.RECEIVE_ONLY);
      putMesh(root, new THREE.BoxGeometry(2.36, 0.22, 2.3), themeMat, centerX + cx, cabY + 2.4, cabZ, SHADOW_MODE.RECEIVE_ONLY);
    }

    // Torreta de socorrismo rojo/blanco y moscone en la orilla cada dos bagni.
    if (idx % 2 === 0) {
      const tx = centerX + 1.8;
      const tz = 1.2;
      const ty = beachYAt(tz);
      [-0.7, 0.7].forEach((lx) => {
        [-0.7, 0.7].forEach((lz) => {
          putMesh(root, new THREE.CylinderGeometry(0.06, 0.08, 2.6, 6), mats.timber, tx + lx, ty + 1.25, tz + lz, SHADOW_MODE.RECEIVE_ONLY);
        });
      });
      putMesh(root, new THREE.BoxGeometry(1.75, 0.16, 1.75), mats.larch, tx, ty + 2.55, tz, SHADOW_MODE.RECEIVE_ONLY);
      putMesh(root, new THREE.BoxGeometry(1.6, 1.0, 1.6), mats.lifeguardRed, tx, ty + 3.1, tz, SHADOW_MODE.RECEIVE_ONLY);
      putMesh(root, new THREE.ConeGeometry(1.35, 0.55, 4), mats.cabinWhite, tx, ty + 3.9, tz, SHADOW_MODE.RECEIVE_ONLY).rotation.y = Math.PI / 4;

      // Moscone (barca de socorrismo romañola) varado en la arena húmeda.
      const my = beachYAt(-3.2) + 0.18;
      putMesh(root, new THREE.BoxGeometry(0.45, 0.24, 3.2), mats.lifeguardRed, tx - 3.0, my, -3.2, SHADOW_MODE.RECEIVE_ONLY);
      putMesh(root, new THREE.BoxGeometry(0.45, 0.24, 3.2), mats.lifeguardRed, tx - 2.1, my, -3.2, SHADOW_MODE.RECEIVE_ONLY);
      putMesh(root, new THREE.BoxGeometry(1.2, 0.1, 1.1), mats.cabinWhite, tx - 2.55, my + 0.16, -3.2, SHADOW_MODE.RECEIVE_ONLY);
    }
  };

  // Stabilimenti en Bellaria (izquierda mirando al mar, pegados al Molo di Ponente).
  let idx = 0;
  for (let x = -40; x >= -240; x -= 32) {
    addBagno(x + (rand() - 0.5) * 1.5, idx++);
  }

  // Stabilimenti en Igea Marina (derecha mirando al mar, pegados al Molo di Levante).
  for (let x = 40; x <= 240; x += 32) {
    addBagno(x + (rand() - 0.5) * 1.5, idx++);
  }
}

// Torre Saracena (1673) en Bellaria, cerca del Porto Canale.
function buildTorreSaracena(root, mats) {
  const g = new THREE.Group();
  g.position.set(-54, GROUND_Y, 64);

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

// Iglesia de Santa Margherita en Bellaria con rosetón y campanile visible desde el Adriático.
function buildChurch(root, mats) {
  const g = new THREE.Group();
  g.position.set(-86, GROUND_Y, 88);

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

// Hotel / pensión costera típica de Bellaria e Igea Marina (3-4 plantas con balcones corridos hacia el mar).
function addCoastalHotel(root, mats, x, z, w, floors, d, wallMat, awningMat) {
  const g = new THREE.Group();
  g.position.set(x, GROUND_Y, z);

  const h = floors * 3.1 + 0.8;
  putMesh(g, new THREE.BoxGeometry(w, h, d), wallMat, 0, h / 2, 0, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(g, new THREE.BoxGeometry(w + 0.6, 0.35, d + 0.6), mats.istrian, 0, h + 0.12, 0, SHADOW_MODE.RECEIVE_ONLY);

  // Toldo de terraza en planta baja mirando al paseo marítimo (-Z).
  putMesh(g, new THREE.BoxGeometry(w - 1.2, 0.16, 2.2), awningMat, 0, 2.8, -d / 2 - 1.1, SHADOW_MODE.RECEIVE_ONLY);

  const cols = Math.max(3, Math.floor(w / 3.4));
  for (let f = 1; f < floors; f++) {
    const fy = f * 3.1;
    // Balcón corrido con barandilla blanca.
    putMesh(g, new THREE.BoxGeometry(w + 0.2, 0.18, 1.15), mats.istrian, 0, fy + 0.1, -d / 2 - 0.55, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(g, new THREE.BoxGeometry(w + 0.1, 0.82, 0.12), mats.cabinWhite, 0, fy + 0.6, -d / 2 - 1.06, SHADOW_MODE.RECEIVE_ONLY);

    for (let c = 0; c < cols; c++) {
      const wx = ((c + 0.5) / cols - 0.5) * (w - 2.2);
      putMesh(g, new THREE.BoxGeometry(1.1, 1.6, 0.08), mats.townWindow, wx, fy + 1.35, -d / 2 - 0.03, SHADOW_MODE.RECEIVE_ONLY);
    }
  }

  root.add(g);
}

// Casa tradicional romañola con zócalo de piedra, cornisas, balcones y contraventanas.
function addRomagnaHouse(root, mats, cfg) {
  const g = new THREE.Group();
  g.position.set(cfg.x, GROUND_Y, cfg.z);
  g.rotation.y = cfg.rotY;

  const { w, h, d } = cfg;
  const shadowMode = cfg.z < 115 ? SHADOW_MODE.CAST_AND_RECEIVE : SHADOW_MODE.RECEIVE_ONLY;

  putMesh(g, new THREE.BoxGeometry(w + 0.18, 0.72, d + 0.18), mats.istrian, 0, 0.36, 0, SHADOW_MODE.RECEIVE_ONLY);
  putMesh(g, new THREE.BoxGeometry(w, h, d), cfg.wallMat, 0, h / 2, 0, shadowMode);
  putMesh(g, new THREE.BoxGeometry(w + 0.45, 0.24, d + 0.45), mats.istrian, 0, h + 0.05, 0, SHADOW_MODE.RECEIVE_ONLY);

  const roofH = Math.min(2.9, Math.min(w, d) * 0.35);
  const roof = putMesh(g, new THREE.ConeGeometry(Math.SQRT1_2, roofH, 4), mats.roof, 0, h + roofH / 2 + 0.08, 0, shadowMode);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w + 1.0, 1, d + 1.0);

  if (cfg.hasChimney) {
    putMesh(g, new THREE.BoxGeometry(0.55, 1.45, 0.55), mats.brick, w * 0.25, h + roofH * 0.72, d * 0.15, SHADOW_MODE.RECEIVE_ONLY);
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

  if (floors === 2 && cfg.hasBalcony) {
    putMesh(g, new THREE.BoxGeometry(2.6, 0.16, 0.85), mats.istrian, 0, 4.78, -d / 2 - 0.42, SHADOW_MODE.RECEIVE_ONLY);
    putMesh(g, new THREE.BoxGeometry(2.55, 0.78, 0.06), mats.iron, 0, 5.22, -d / 2 - 0.82, SHADOW_MODE.RECEIVE_ONLY);
  }

  root.add(g);
}

// Distribuye hoteles por era frente a las playas y los barrios tradicionales de Bellaria (-X) e Igea (+X).
function buildTownBuildings(root, era2Root, era3Root, mats, rand) {
  const isReserved = (x, z) => {
    // Reserva canal del Uso, banchine y edificios portuarios (Pescheria, Squero, Veleria).
    if (x > -42 && x < 42 && z < 88) {
      return true;
    }
    if (x > CANAL_WEST_X - 9 && x < CANAL_EAST_X + 9) {
      return true;
    }
    if (Math.hypot(x - (-54), z - 64) < 16) {
      return true;
    }
    if (Math.hypot(x - (-86), z - 88) < 23) {
      return true;
    }
    return false;
  };

  // Primera línea frente al Lungomare: pocos hoteles en Era II, boom completo en Era III+.
  let hotelIdx = 0;
  for (let x = -235; x <= 235; x += 22) {
    if (Math.abs(x) < 46 || Math.abs(x - (-54)) < 14) {
      continue;
    }
    const w = 12.5 + rand() * 4.5;
    const d = 10.5 + rand() * 3.0;
    const floors = 3 + (rand() > 0.55 ? 1 : 0);
    const wallMat = mats.hotels[hotelIdx % mats.hotels.length];
    const awningMat = mats.bagni[hotelIdx % mats.bagni.length];
    const targetLayer = hotelIdx % 2 === 0 ? era2Root : era3Root;
    addCoastalHotel(targetLayer, mats, x + (rand() - 0.5) * 2.5, 55.5 + (rand() - 0.5) * 2.0, w, floors, d, wallMat, awningMat);
    hotelIdx++;
  }

  // Filas interiores: Borgata Vecchia (Bellaria) y barrio residencial / villette (Igea Marina).
  const rows = [
    { z: 78, xMin: -230, xMax: 230, step: 16.5, jitterZ: 3.0 },
    { z: 104, xMin: -220, xMax: 220, step: 18.0, jitterZ: 4.0 },
    { z: 132, xMin: -205, xMax: 205, step: 20.5, jitterZ: 5.0 },
    { z: 164, xMin: -190, xMax: 190, step: 23.0, jitterZ: 6.0 }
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
      const h = (rIdx === 0 && rand() > 0.35) ? (7.4 + rand() * 2.6) : (4.8 + rand() * 3.6);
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
        hasBalcony: rIdx === 0 && rand() > 0.45
      });
    }
  });
}

// Pino piñonero mediterráneo (Pinus pinea) con copa en capas de follaje alfa recortado.
function addUmbrellaPine(root, mats, x, z, scale, rand, cardGeo) {
  const g = new THREE.Group();
  g.position.set(x, GROUND_Y, z);

  const trunkH = 6.0 * scale;
  const trunk = putMesh(g, new THREE.CylinderGeometry(0.2 * scale, 0.38 * scale, trunkH, 8), mats.bark, 0, trunkH / 2, 0, SHADOW_MODE.RECEIVE_ONLY);
  trunk.rotation.z = (rand() - 0.5) * 0.09;
  trunk.rotation.x = (rand() - 0.5) * 0.07;

  for (let b = 0; b < 4; b++) {
    const ang = (b * Math.PI * 2) / 4 + rand() * 0.5;
    const branch = putMesh(
      g,
      new THREE.CylinderGeometry(0.07 * scale, 0.14 * scale, 2.3 * scale, 6),
      mats.bark,
      Math.cos(ang) * 0.72 * scale,
      trunkH - 0.25 * scale,
      Math.sin(ang) * 0.72 * scale,
      SHADOW_MODE.RECEIVE_ONLY
    );
    branch.rotation.z = -Math.cos(ang) * 0.62;
    branch.rotation.x = Math.sin(ang) * 0.62;
  }

  // Capas horizontales y diagonales de racimos de acículas formando la sombrilla característica.
  const layers = [
    { y: 0.42, r: 1.35, w: 3.6, h: 3.4, mat: mats.pineDark, count: 3, tilt: 0.28 },
    { y: 0.95, r: 1.05, w: 4.1, h: 3.9, mat: mats.pine, count: 4, tilt: 0.22 },
    { y: 1.48, r: 0.55, w: 3.5, h: 3.3, mat: mats.pineLight, count: 3, tilt: 0.16 }
  ];

  layers.forEach((layer) => {
    for (let i = 0; i < layer.count; i++) {
      const a = (i / layer.count) * Math.PI * 2 + rand() * 0.8;
      const dist = (0.35 + rand() * 0.65) * layer.r * scale;
      const card = putMesh(
        g,
        cardGeo,
        layer.mat,
        Math.cos(a) * dist,
        trunkH + layer.y * scale + (rand() - 0.5) * 0.25 * scale,
        Math.sin(a) * dist,
        SHADOW_MODE.RECEIVE_ONLY
      );
      card.scale.set(layer.w * scale, layer.h * scale, 1);
      card.rotation.set(
        -Math.PI / 2 + (rand() - 0.5) * layer.tilt,
        rand() * Math.PI * 2,
        (rand() - 0.5) * layer.tilt
      );
    }
  });

  // Planos verticales cruzados en el corazón de la copa para mantener densidad a ras de mar.
  for (let v = 0; v < 2; v++) {
    const vCard = putMesh(g, cardGeo, v === 0 ? mats.pine : mats.pineDark, 0, trunkH + 1.0 * scale, 0, SHADOW_MODE.RECEIVE_ONLY);
    vCard.scale.set(5.4 * scale, 2.1 * scale, 1);
    vCard.rotation.y = v * (Math.PI / 2) + rand() * 0.5;
  }

  root.add(g);
}

// Ciprés mediterráneo con planos cruzados escalonados para silueta afilada y orgánica.
function addCypress(root, mats, x, z, scale, cardGeo) {
  const g = new THREE.Group();
  g.position.set(x, GROUND_Y, z);
  putMesh(g, new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, 1.8 * scale, 7), mats.bark, 0, 0.9 * scale, 0, SHADOW_MODE.RECEIVE_ONLY);

  const tiers = [
    { y: 2.8, w: 2.35, h: 3.1, mat: mats.pineDark },
    { y: 5.0, w: 1.95, h: 3.0, mat: mats.cypress },
    { y: 7.0, w: 1.35, h: 2.6, mat: mats.pineDark },
    { y: 8.5, w: 0.78, h: 1.8, mat: mats.cypress }
  ];

  tiers.forEach((tier, tIdx) => {
    for (let p = 0; p < 3; p++) {
      const card = putMesh(g, cardGeo, tier.mat, 0, tier.y * scale, 0, SHADOW_MODE.RECEIVE_ONLY);
      card.scale.set(tier.w * scale, tier.h * scale, 1);
      card.rotation.y = (p * Math.PI) / 3 + tIdx * 0.35;
    }
  });

  root.add(g);
}

// Arbolado costero: paseo marítimo arbolado, cipreses junto a Torre Saracena e Iglesia, y pinares de Igea Marina.
function buildCoastalFlora(root, mats, rand, disposables) {
  const foliageCardGeo = new THREE.PlaneGeometry(1, 1);
  disposables.push(foliageCardGeo);

  const heroCypress = [
    [-62.5, 59], [-61.5, 68], [-45.5, 59], [-44.8, 69],
    [-96.5, 76], [-96.5, 92], [-74.5, 76], [-74.5, 92]
  ];
  heroCypress.forEach(([x, z]) => addCypress(root, mats, x, z, 0.95 + rand() * 0.25, foliageCardGeo));

  // Pinos alineados a lo largo de Viale Colombo (-X) y Viale Pinzon (+X).
  for (let x = -230; x <= 230; x += 26) {
    if (Math.abs(x) < 40) {
      continue;
    }
    addUmbrellaPine(root, mats, x + (rand() - 0.5) * 3, 45.2, 0.72 + rand() * 0.22, rand, foliageCardGeo);
  }

  // Pinares interiores (más densos en Igea Marina / Parco del Gelso).
  for (let i = 0; i < 72; i++) {
    const side = i < 26 ? COAST_SIDE.BELLARIA : COAST_SIDE.IGEA;
    const x = side * (46 + rand() * 215);
    const z = 68 + rand() * 145;
    if (side === COAST_SIDE.BELLARIA && Math.hypot(x - (-86), z - 88) < 20) {
      continue;
    }
    addUmbrellaPine(root, mats, x, z, 0.85 + rand() * 0.55, rand, foliageCardGeo);
  }

  // Arbolado a lo largo de ambas riberas del río Uso hacia el interior.
  for (let z = 106; z <= 240; z += 18) {
    addUmbrellaPine(root, mats, CANAL_WEST_X - 5.0, z + rand() * 4, 0.82 + rand() * 0.35, rand, foliageCardGeo);
    addUmbrellaPine(root, mats, CANAL_EAST_X + 5.0, z + rand() * 4, 0.82 + rand() * 0.35, rand, foliageCardGeo);
  }
}

// Combina mallas estáticas por material y atributos para mantener draw calls bajos.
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

// Construye Bellaria (-X) e Igea Marina (+X) con capas por era (hoteles) y temporada (sombrillas).
export function buildBellariaTown(parent, sharedMats, textures) {
  const root = new THREE.Group();
  const baseRoot = new THREE.Group();
  const seasonRoot = new THREE.Group();
  const era2Root = new THREE.Group();
  const era3Root = new THREE.Group();
  const disposables = [];
  const beacons = [];
  const rand = makeRng(1673);
  const mats = createTownMats(sharedMats, textures, disposables);

  buildCoastline(baseRoot, mats, disposables);
  buildCanalAndMoli(baseRoot, mats, rand, beacons, disposables);
  buildBeachesAndBagni(baseRoot, seasonRoot, mats, rand);
  buildTorreSaracena(baseRoot, mats);
  buildChurch(baseRoot, mats);
  buildTownBuildings(baseRoot, era2Root, era3Root, mats, rand);
  buildCoastalFlora(baseRoot, mats, rand, disposables);

  mergeStaticMeshes(baseRoot, disposables);
  mergeStaticMeshes(seasonRoot, disposables);
  mergeStaticMeshes(era2Root, disposables);
  mergeStaticMeshes(era3Root, disposables);

  root.add(baseRoot, seasonRoot, era2Root, era3Root);
  parent.add(root);

  function setEra(eraIdx) {
    era2Root.visible = eraIdx >= 1;
    era3Root.visible = eraIdx >= 2;
  }

  // Sombrillas desplegadas en Primavera (0) y Verano (1), recogidas en Otoño (2) e Invierno (3).
  function setSeason(seasonIdx) {
    seasonRoot.visible = seasonIdx === 0 || seasonIdx === 1;
  }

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

  setEra(0);
  setSeason(0);
  return { group: root, setEra, setSeason, update, dispose };
}
