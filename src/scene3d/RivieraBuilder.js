import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PORTS } from '../data/gameData.js';
import { PICK_KIND } from './WorldPicker.js';
import { createGlowSprite } from './HarborLights.js';

const GROUND_Y = 2.7;
const CESENATICO_X = PORTS.cesenatico.x;
const RIMINI_X = PORTS.rimini.x;
const MOUTH_HALF_W = 15;
const MOLO_W = 7;
const MOLO_SEA_Z = -58;
const MOLO_ROOT_Z = 10;

const COLORS = Object.freeze({
  SAND: 0xe6d2ab,
  GRASS: 0x84965f,
  APENNINE_LOW: 0x4f634c,
  APENNINE_HIGH: 0x6b7b72,
  TITANO_ROCK: 0x8e968f,
  TOWER_STONE: 0xd8d0be,
  CESENATICO_HOUSES: [0xd98a5b, 0xe8c77b, 0xc95f4a, 0xd8d0bd, 0x5c8aa6],
  GRATTACIELO: 0xebe6db,
  GRAND_HOTEL: 0xf4eee0,
  HOTEL_DOME: 0x5d8278,
  RIMINI_HOTELS: [0xefe4cf, 0xe6cda8, 0xdce4e8, 0xe8c4a6],
  NEON_WARM: 0xff9b42,
  NEON_CYAN: 0x59d4ff,
  BEACON_RED: 0xe03a2b,
  BEACON_GREEN: 0x27b05a
});

function putMesh(parent, geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Combina mallas estáticas de un subgrupo por material para ahorrar draw calls.
function mergeGroup(group, disposables) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  const toRemove = [];
  const origGeos = new Set();

  group.traverse((node) => {
    if (!node.isMesh || !node.geometry) {
      return;
    }
    const geo = node.geometry;
    const hasColor = Boolean(geo.attributes.color);
    const hasUv = Boolean(geo.attributes.uv);
    const key = `${node.material.uuid}|${hasColor ? 1 : 0}|${hasUv ? 1 : 0}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { mat: node.material, geos: [] };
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
    mesh.receiveShadow = true;
    group.add(mesh);
  });
}

// Franjas de costa exterior conectando Bellaria con Cesenatico (-X) y Rimini (+X).
function buildOuterCoast(base, mats) {
  const strips = [
    [-640, CESENATICO_X - MOUTH_HALF_W],
    [CESENATICO_X + MOUTH_HALF_W, -370],
    [370, RIMINI_X - MOUTH_HALF_W],
    [RIMINI_X + MOUTH_HALF_W, 640]
  ];

  strips.forEach(([x0, x1]) => {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    putMesh(base, new THREE.BoxGeometry(w, 4.2, 240), mats.grass, cx, GROUND_Y - 2.1, 158);
    putMesh(base, new THREE.BoxGeometry(w, 1.8, 46), mats.sand, cx, GROUND_Y - 1.1, 16);
  });

  // Cierre de fondo de dársena en ambos puertos secundarios.
  putMesh(base, new THREE.BoxGeometry(36, 4.2, 180), mats.grass, CESENATICO_X, GROUND_Y - 2.1, 102);
  putMesh(base, new THREE.BoxGeometry(36, 4.2, 180), mats.grass, RIMINI_X, GROUND_Y - 2.1, 102);
}

// Espigones y farolas de bocana para un puerto secundario.
function buildPortMouth(base, mats, centerX, beacons) {
  const len = MOLO_ROOT_Z - MOLO_SEA_Z;
  const cz = (MOLO_SEA_Z + MOLO_ROOT_Z) / 2;
  const sides = [
    { x: centerX - MOUTH_HALF_W - MOLO_W / 2, mat: mats.beaconGreen, col: COLORS.BEACON_GREEN },
    { x: centerX + MOUTH_HALF_W + MOLO_W / 2, mat: mats.beaconRed, col: COLORS.BEACON_RED }
  ];

  sides.forEach((s) => {
    putMesh(base, new THREE.BoxGeometry(MOLO_W, 4.2, len), mats.stone, s.x, GROUND_Y - 2.1, cz);
    putMesh(base, new THREE.CylinderGeometry(MOLO_W / 2, MOLO_W / 2 + 0.3, 4.2, 10), mats.stone, s.x, GROUND_Y - 2.1, MOLO_SEA_Z);
    putMesh(base, new THREE.CylinderGeometry(0.6, 0.85, 4.6, 8), mats.plaster, s.x, GROUND_Y + 2.3, MOLO_SEA_Z + 1.5);
    putMesh(base, new THREE.CylinderGeometry(0.55, 0.55, 1.1, 8), s.mat, s.x, GROUND_Y + 5.1, MOLO_SEA_Z + 1.5);
    const glow = createGlowSprite(base, new THREE.Vector3(s.x, GROUND_Y + 5.2, MOLO_SEA_Z + 1.5), 11, s.col);
    beacons.push(glow);
  });
}

// Cesenatico (NO): Porto Canale Leonardesco, casas coloridas y Grattacielo (desde Era II / 1958).
function buildCesenatico(base, era2, era3, mats, beacons) {
  buildPortMouth(base, mats, CESENATICO_X, beacons);

  // Fachadas históricas del Porto Canale a ambos lados de la dársena.
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = CESENATICO_X + side * (24 + Math.floor(i / 2) * 14);
    const z = 26 + (i % 3) * 18;
    const h = 7 + (i % 4) * 2.4;
    const w = 10 + (i % 3) * 2;
    const mat = mats.cesenatico[i % mats.cesenatico.length];
    putMesh(base, new THREE.BoxGeometry(w, h, 9), mat, x, GROUND_Y + h / 2, z);
    putMesh(base, new THREE.ConeGeometry(w * 0.72, 2.8, 4), mats.roof, x, GROUND_Y + h + 1.4, z).rotation.y = Math.PI / 4;
  }

  // Mástiles del Museo della Marineria en el canal.
  for (let i = 0; i < 5; i++) {
    const mz = 8 + i * 11;
    const mx = CESENATICO_X + (i % 2 === 0 ? -6 : 6);
    putMesh(base, new THREE.CylinderGeometry(0.12, 0.16, 11, 6), mats.timber, mx, GROUND_Y + 4.5, mz);
  }

  // Grattacielo di Cesenatico (inaugurado en 1958 -> visible en Era II+).
  const gx = CESENATICO_X + 46;
  const gz = 48;
  putMesh(era2, new THREE.BoxGeometry(16, 56, 12), mats.grattacielo, gx, GROUND_Y + 28, gz);
  putMesh(era2, new THREE.BoxGeometry(17, 1.6, 13), mats.istrian, gx, GROUND_Y + 56.8, gz);
  putMesh(era2, new THREE.CylinderGeometry(0.25, 0.4, 9, 6), mats.iron, gx, GROUND_Y + 61.5, gz);
  for (let fy = 8; fy <= 50; fy += 6) {
    putMesh(era2, new THREE.BoxGeometry(14.5, 1.4, 12.2), mats.window, gx, GROUND_Y + fy, gz);
  }

  // Expansión hotelera de Cesenatico en Era III+.
  for (let i = 0; i < 6; i++) {
    const hx = CESENATICO_X - 55 - i * 22;
    const h = 14 + (i % 3) * 5;
    putMesh(era3, new THREE.BoxGeometry(14, h, 11), mats.riminiHotels[i % mats.riminiHotels.length], hx, GROUND_Y + h / 2, 54);
    putMesh(era3, new THREE.BoxGeometry(12, 0.9, 0.4), mats.neonWarm, hx, GROUND_Y + h - 1.5, 48.4);
  }
}

// Rimini (SE): Grand Hotel (1908), molo largo y skyline turístico creciente en Eras II–IV.
function buildRimini(base, era2, era3, mats, beacons) {
  buildPortMouth(base, mats, RIMINI_X, beacons);

  // Grand Hotel di Rimini (palacio blanco con cúpulas, siempre visible desde 1948).
  const gx = RIMINI_X + 54;
  const gz = 52;
  putMesh(base, new THREE.BoxGeometry(34, 15, 14), mats.grandHotel, gx, GROUND_Y + 7.5, gz);
  putMesh(base, new THREE.BoxGeometry(12, 20, 15), mats.grandHotel, gx, GROUND_Y + 10, gz);
  [-12, 0, 12].forEach((dx, idx) => {
    const r = idx === 1 ? 4.4 : 3.2;
    const dy = idx === 1 ? 20.5 : 15.5;
    putMesh(base, new THREE.SphereGeometry(r, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), mats.dome, gx + dx, GROUND_Y + dy, gz);
  });
  putMesh(base, new THREE.BoxGeometry(31, 1.6, 14.3), mats.window, gx, GROUND_Y + 11, gz);
  putMesh(base, new THREE.BoxGeometry(31, 1.6, 14.3), mats.window, gx, GROUND_Y + 6, gz);

  // Casco antiguo bajo junto a la dársena de Rimini.
  for (let i = 0; i < 8; i++) {
    const x = RIMINI_X - 30 - i * 16;
    const h = 7.5 + (i % 3) * 2.5;
    putMesh(base, new THREE.BoxGeometry(11, h, 10), mats.cesenatico[i % mats.cesenatico.length], x, GROUND_Y + h / 2, 46);
  }

  // Hoteles de Rimini Marina Centro (Era II+).
  for (let i = 0; i < 7; i++) {
    const x = RIMINI_X + 96 + i * 21;
    const h = 15 + (i % 4) * 4;
    putMesh(era2, new THREE.BoxGeometry(14, h, 11), mats.riminiHotels[i % mats.riminiHotels.length], x, GROUND_Y + h / 2, 56);
    putMesh(era2, new THREE.BoxGeometry(12.2, 1.2, 11.2), mats.window, x, GROUND_Y + h * 0.65, 56);
  }

  // Boom turístico y noria/torres costeras de Rimini (Era III+).
  for (let i = 0; i < 6; i++) {
    const x = RIMINI_X - 48 - i * 24;
    const h = 18 + (i % 3) * 6;
    putMesh(era3, new THREE.BoxGeometry(15, h, 12), mats.riminiHotels[(i + 1) % mats.riminiHotels.length], x, GROUND_Y + h / 2, 64);
    putMesh(era3, new THREE.BoxGeometry(11, 0.9, 0.4), i % 2 === 0 ? mats.neonWarm : mats.neonCyan, x, GROUND_Y + h - 1.4, 57.9);
  }

  // Silueta de la noria costera junto al molo de Rimini (Era III+).
  const wx = RIMINI_X + 26;
  const wz = 22;
  const wheel = putMesh(era3, new THREE.TorusGeometry(13, 0.65, 8, 24), mats.neonWarm, wx, GROUND_Y + 17, wz);
  wheel.rotation.y = 0.15;
  putMesh(era3, new THREE.CylinderGeometry(0.45, 0.7, 17, 6), mats.iron, wx - 4, GROUND_Y + 8.5, wz).rotation.z = -0.22;
  putMesh(era3, new THREE.CylinderGeometry(0.45, 0.7, 17, 6), mats.iron, wx + 4, GROUND_Y + 8.5, wz).rotation.z = 0.22;
}

// Cadena de los Apeninos al fondo con el perfil de Monte Titano (San Marino) y sus 3 torres.
function buildApenninesAndSanMarino(base, mats) {
  const peaks = [
    [-520, 520, 140, 55],
    [-340, 540, 160, 68],
    [-160, 560, 150, 62],
    [40, 545, 170, 72],
    [230, 520, 165, 84],
    [430, 535, 155, 66],
    [590, 550, 140, 58]
  ];

  peaks.forEach(([x, z, r, h]) => {
    const ridge = putMesh(base, new THREE.ConeGeometry(r, h, 7), mats.apennine, x, GROUND_Y + h / 2 - 4, z);
    ridge.scale.set(1.45, 1, 0.65);
  });

  // Monte Titano (San Marino): cresta caliza asimétrica detrás de Rimini / Igea.
  const tx = 215;
  const tz = 490;
  const titano = putMesh(base, new THREE.CylinderGeometry(42, 84, 96, 7), mats.titano, tx, GROUND_Y + 44, tz);
  titano.scale.set(1.35, 1, 0.55);

  // Tres torres de San Marino (Guaita, Cesta, Montale) en silueta.
  [
    [tx - 28, GROUND_Y + 95, tz - 6, 11],
    [tx + 2, GROUND_Y + 99, tz - 4, 13],
    [tx + 28, GROUND_Y + 93, tz - 8, 10]
  ].forEach(([x, y, z, h]) => {
    putMesh(base, new THREE.BoxGeometry(5.5, h, 5.5), mats.tower, x, y, z);
    putMesh(base, new THREE.ConeGeometry(4.2, 4.5, 4), mats.roof, x, y + h / 2 + 2.2, z).rotation.y = Math.PI / 4;
  });
}

// Boya de recalada clicable en la bocana de cada puerto secundario.
function buildPortPickable(parent, port, mats, disposables) {
  const g = new THREE.Group();
  g.position.set(port.entryX, 0, port.entryZ);
  g.userData.pick = { kind: PICK_KIND.PORT, id: port.id, label: port.name };

  const baseGeo = new THREE.CylinderGeometry(1.5, 1.8, 1.3, 10);
  const mastGeo = new THREE.CylinderGeometry(0.16, 0.24, 3.6, 8);
  const topGeo = new THREE.OctahedronGeometry(0.95);
  disposables.push(baseGeo, mastGeo, topGeo);

  const b = new THREE.Mesh(baseGeo, mats.portBuoy);
  b.position.y = 0.5;
  const m = new THREE.Mesh(mastGeo, mats.iron);
  m.position.y = 2.6;
  const t = new THREE.Mesh(topGeo, mats.neonWarm);
  t.position.y = 4.6;

  g.add(b, m, t);
  parent.add(g);
  return g;
}

export function buildRivieraHorizon(parent, sharedMats) {
  const root = new THREE.Group();
  const base = new THREE.Group();
  const era2 = new THREE.Group();
  const era3 = new THREE.Group();
  const disposables = [];
  const beacons = [];

  const makeStd = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };

  const mats = {
    ...sharedMats,
    sand: makeStd({ color: COLORS.SAND, roughness: 0.95 }),
    grass: makeStd({ color: COLORS.GRASS, roughness: 0.96 }),
    apennine: makeStd({ color: COLORS.APENNINE_LOW, roughness: 0.98 }),
    titano: makeStd({ color: COLORS.TITANO_ROCK, roughness: 0.95 }),
    tower: makeStd({ color: COLORS.TOWER_STONE, roughness: 0.9 }),
    grattacielo: makeStd({ color: COLORS.GRATTACIELO, roughness: 0.78 }),
    grandHotel: makeStd({ color: COLORS.GRAND_HOTEL, roughness: 0.8 }),
    dome: makeStd({ color: COLORS.HOTEL_DOME, roughness: 0.55, metalness: 0.25 }),
    portBuoy: makeStd({ color: 0xd49a2a, roughness: 0.45, metalness: 0.25 }),
    window: makeStd({ color: 0x1b1a18, emissive: 0xffc266, emissiveIntensity: 0, roughness: 0.3 }),
    neonWarm: makeStd({ color: COLORS.NEON_WARM, emissive: COLORS.NEON_WARM, emissiveIntensity: 0.25, roughness: 0.35 }),
    neonCyan: makeStd({ color: COLORS.NEON_CYAN, emissive: COLORS.NEON_CYAN, emissiveIntensity: 0.25, roughness: 0.35 }),
    beaconRed: makeStd({ color: COLORS.BEACON_RED, emissive: COLORS.BEACON_RED, emissiveIntensity: 0.4, roughness: 0.3 }),
    beaconGreen: makeStd({ color: COLORS.BEACON_GREEN, emissive: COLORS.BEACON_GREEN, emissiveIntensity: 0.4, roughness: 0.3 }),
    cesenatico: COLORS.CESENATICO_HOUSES.map((color) => makeStd({ color, roughness: 0.9 })),
    riminiHotels: COLORS.RIMINI_HOTELS.map((color) => makeStd({ color, roughness: 0.85 }))
  };

  buildOuterCoast(base, mats);
  buildCesenatico(base, era2, era3, mats, beacons);
  buildRimini(base, era2, era3, mats, beacons);
  buildApenninesAndSanMarino(base, mats);

  mergeGroup(base, disposables);
  mergeGroup(era2, disposables);
  mergeGroup(era3, disposables);

  root.add(base, era2, era3);
  parent.add(root);

  const pickables = [
    buildPortPickable(root, PORTS.cesenatico, mats, disposables),
    buildPortPickable(root, PORTS.rimini, mats, disposables)
  ];

  function setEra(eraIdx) {
    era2.visible = eraIdx >= 1;
    era3.visible = eraIdx >= 2;
  }

  function update(lamps, t) {
    const pulse = 0.72 + 0.28 * Math.sin(t * 2.2);
    mats.window.emissiveIntensity = lamps * 1.65;
    mats.neonWarm.emissiveIntensity = 0.2 + lamps * 2.2;
    mats.neonCyan.emissiveIntensity = 0.2 + lamps * 2.2;
    mats.beaconRed.emissiveIntensity = 0.35 + lamps * 2.4 * pulse;
    mats.beaconGreen.emissiveIntensity = 0.35 + lamps * 2.4 * pulse;

    beacons.forEach((glow) => {
      glow.material.opacity = (0.12 + lamps * 0.78) * pulse;
    });

    pickables.forEach((p, idx) => {
      p.position.y = Math.sin(t * 1.8 + idx) * 0.16;
      p.rotation.z = Math.sin(t * 1.4 + idx) * 0.08;
    });
  }

  function dispose() {
    beacons.forEach((g) => g.material?.dispose());
    parent.remove(root);
    disposables.forEach((d) => d?.dispose?.());
    disposables.length = 0;
  }

  setEra(0);
  return { group: root, pickables, setEra, update, dispose };
}
