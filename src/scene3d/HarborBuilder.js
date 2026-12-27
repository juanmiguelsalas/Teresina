import * as THREE from 'three';
import { ZONES, CLAM_BANKS_INIT } from '../data/gameData.js';
import { PICK_KIND } from './WorldPicker.js';
import { buildBellariaTown } from './TownBuilder.js';
import { buildRivieraHorizon } from './RivieraBuilder.js';

export const PIER_TOP_Y = 2.7;
export const LIGHTHOUSE_POS = Object.freeze({ x: -20, z: 10 });

const CANAL_WEST_X = -15.0;
const CANAL_EAST_X = 15.0;
const QUAY_START_Z = 10.0;
const QUAY_END_Z = 84.0;
const QUAY_WIDTH = 20.0;
const QUAY_HEIGHT = 4.2;

const SHADOW_OPT = Object.freeze({
  CAST: 'cast',
  RECEIVE_ONLY: 'receive_only'
});

const FACING_DIR = Object.freeze({
  EAST: 1,
  WEST: -1
});

const ISTRIAN_STONE = 0xd6cbb8;
const PLASTER_WARM = 0xe3d1b4;
const PLASTER_VELERIA = 0xdcb98a;
const SHUTTER_GREEN = 0x2c5243;
const IRON_DARK = 0x22262a;
const COPPER_PATINA = 0x457367;
const TIMBER_DARK = 0x4a2f1a;
const ALGAE_GREEN = 0x263826;
const EMBER_GLOW = 0xd85722;
const SAIL_PALETTE = [
  { base: '#c8892b', stripe: '#a8472e' },
  { base: '#a8472e', stripe: '#e8e0cf' },
  { base: '#24577a', stripe: '#c8892b' }
];

function addMesh(parent, geo, mat, x, y, z, shadowOpt = SHADOW_OPT.CAST) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadowOpt === SHADOW_OPT.CAST;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Banchina portuaria en una orilla del río Uso (cantil, algas, pilastras, defensas, norays y escaleras).
function buildQuayBank(env, mats, edgeX, facing) {
  const quayLen = QUAY_END_Z - QUAY_START_Z;
  const centerZ = (QUAY_START_Z + QUAY_END_Z) / 2;
  const centerX = edgeX - facing * (QUAY_WIDTH / 2);

  addMesh(env, new THREE.BoxGeometry(QUAY_WIDTH, QUAY_HEIGHT, quayLen), mats.stone, centerX, PIER_TOP_Y - QUAY_HEIGHT / 2, centerZ, SHADOW_OPT.RECEIVE_ONLY);

  // Franja húmeda con musgo y losa superior de piedra de Istria en el borde del canal.
  addMesh(env, new THREE.BoxGeometry(0.14, 0.95, quayLen + 0.08), mats.algae, edgeX + facing * 0.02, 0.18, centerZ, SHADOW_OPT.RECEIVE_ONLY);
  addMesh(env, new THREE.BoxGeometry(1.1, 0.24, quayLen + 0.3), mats.istrian, edgeX - facing * 0.45, PIER_TOP_Y - 0.04, centerZ);

  // Pilastras y defensas verticales de madera a lo largo del canal.
  for (let z = QUAY_START_Z + 4; z <= QUAY_END_Z - 4; z += 7) {
    if (facing === FACING_DIR.EAST && z >= 48 && z <= 59) {
      continue;
    }
    if (facing === FACING_DIR.WEST && z >= 32 && z <= 40) {
      continue;
    }
    addMesh(env, new THREE.BoxGeometry(0.32, 3.6, 0.65), mats.istrian, edgeX + facing * 0.14, 0.85, z);
    addMesh(env, new THREE.BoxGeometry(0.22, 2.9, 0.24), mats.timber, edgeX + facing * 0.32, 1.15, z);
  }

  // Norays de hierro fundido para amarre de pesqueros en el Porto Canale.
  for (let z = QUAY_START_Z + 6; z <= QUAY_END_Z - 6; z += 11) {
    const b = new THREE.Group();
    b.position.set(edgeX - facing * 0.72, PIER_TOP_Y + 0.08, z);
    addMesh(b, new THREE.CylinderGeometry(0.24, 0.28, 0.12, 10), mats.iron, 0, 0.06, 0);
    addMesh(b, new THREE.CylinderGeometry(0.14, 0.17, 0.42, 10), mats.iron, 0, 0.3, 0);
    addMesh(b, new THREE.CylinderGeometry(0.2, 0.15, 0.12, 10), mats.iron, 0, 0.54, 0);
    env.add(b);
  }
}

// Ambas orillas banchinadas del Porto Canale (Bellaria a poniente, Igea Marina a levante) con carga estibada.
function buildCanalQuays(env, mats) {
  buildQuayBank(env, mats, CANAL_WEST_X, FACING_DIR.EAST);
  buildQuayBank(env, mats, CANAL_EAST_X, FACING_DIR.WEST);

  // Escalera de piedra al agua junto a la Pescheria (retranqueada contra el muro para no rozar el casco).
  for (let s = 0; s < 5; s++) {
    const sy = PIER_TOP_Y - 0.32 - s * 0.42;
    const sx = CANAL_WEST_X + 0.18 + s * 0.22;
    addMesh(env, new THREE.BoxGeometry(0.32, 0.38, 3.2), mats.istrian, sx, sy, 26);
  }

  // Barriles y cajas de pescado estibados junto a las banchine.
  const addBarrel = (x, z) => {
    const g = new THREE.Group();
    g.position.set(x, PIER_TOP_Y + 0.08, z);
    addMesh(g, new THREE.CylinderGeometry(0.32, 0.3, 0.82, 10), mats.oak, 0, 0.41, 0);
    [-0.22, 0.22].forEach((hy) => {
      addMesh(g, new THREE.TorusGeometry(0.325, 0.018, 6, 12), mats.iron, 0, 0.41 + hy, 0).rotation.x = Math.PI / 2;
    });
    env.add(g);
  };

  addBarrel(-17.8, 18.8);
  addBarrel(-18.6, 19.3);
  addBarrel(-17.6, 33.2);
  addBarrel(17.8, 22.4);
  addMesh(env, new THREE.BoxGeometry(0.75, 0.65, 1.1), mats.larch, -18.2, PIER_TOP_Y + 0.4, 20.5);
  addMesh(env, new THREE.BoxGeometry(0.7, 0.55, 0.95), mats.larch, 18.0, PIER_TOP_Y + 0.36, 24.0);
}

// Marco de ventana veneciana orientado en pared lateral (+X hacia Bellaria o -X hacia Igea).
function addCanalWindow(parent, mats, x, y, z, facing) {
  addMesh(parent, new THREE.BoxGeometry(0.24, 0.13, 1.56), mats.istrian, x + facing * 0.05, y - 0.84, z);
  addMesh(parent, new THREE.BoxGeometry(0.2, 0.15, 1.56), mats.istrian, x + facing * 0.04, y + 0.84, z);
  [-0.75, 0.75].forEach((dz) => {
    addMesh(parent, new THREE.BoxGeometry(0.16, 1.6, 0.13), mats.istrian, x + facing * 0.03, y, z + dz);
  });
  [-1.12, 1.12].forEach((dz) => {
    addMesh(parent, new THREE.BoxGeometry(0.07, 1.54, 0.52), mats.shutter, x + facing * 0.07, y, z + dz);
  });
}

// Lonja / Pescheria en la orilla de Bellaria (x = -27.5, z = 26) mirando hacia el canal (+X).
function buildPescheria(env, mats) {
  const root = new THREE.Group();
  root.userData.pick = { kind: PICK_KIND.DOCK, id: 'muelle', label: 'Muelle y Pescheria (Bellaria)' };
  env.add(root);

  const cx = -27.5;
  const cz = 26.0;
  const w = 9.5;
  const h = 5.6;
  const d = 16.0;
  const frontX = cx + w / 2;

  addMesh(root, new THREE.BoxGeometry(w, h, d), mats.plaster, cx, PIER_TOP_Y + h / 2, cz);
  addMesh(root, new THREE.BoxGeometry(w + 0.5, 0.32, d + 0.5), mats.istrian, cx, PIER_TOP_Y + h + 0.08, cz);
  addMesh(root, new THREE.BoxGeometry(w + 0.2, 0.55, d + 0.2), mats.istrian, cx, PIER_TOP_Y + 0.275, cz);

  // Pórtico de lonja mirando al canal (+X) con columnas de piedra y toldo cerámico.
  const porticoX = frontX + 1.4;
  for (let i = 0; i < 6; i++) {
    const pz = cz - 6.75 + i * 2.7;
    addMesh(root, new THREE.CylinderGeometry(0.18, 0.22, 2.4, 10), mats.istrian, porticoX, PIER_TOP_Y + 1.2, pz);
    addMesh(root, new THREE.BoxGeometry(0.55, 0.2, 0.55), mats.istrian, porticoX, PIER_TOP_Y + 2.48, pz);
  }
  addMesh(root, new THREE.BoxGeometry(0.42, 0.28, 14.8), mats.istrian, porticoX, PIER_TOP_Y + 2.66, cz);
  const canopy = addMesh(root, new THREE.BoxGeometry(1.85, 0.14, 15.0), mats.roof, porticoX - 0.68, PIER_TOP_Y + 2.86, cz);
  canopy.rotation.z = -0.18;

  // Ventanas superiores alineadas con HarborLights.js (x = -22.72, y = 6.6).
  [-5.4, -2.7, 0, 2.7, 5.4].forEach((dz) => {
    addCanalWindow(root, mats, frontX, 6.6, cz + dz, FACING_DIR.EAST);
  });

  const roof = addMesh(root, new THREE.ConeGeometry(12.2, 3.1, 4), mats.roof, cx, PIER_TOP_Y + h + 1.65, cz);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(0.68, 1, 1.1);

  return root;
}

// Squero (astillero tradicional) en la orilla de Bellaria (x = -27.5, z = 54) con grada al canal (+X).
function buildSquero(env, mats) {
  const root = new THREE.Group();
  root.userData.pick = { kind: PICK_KIND.DOCK, id: 'squero', label: 'Squero — Astillero' };
  env.add(root);

  const cx = -27.5;
  const cz = 54.0;
  const w = 9.5;
  const h = 5.2;
  const d = 14.0;
  const frontX = cx + w / 2;

  addMesh(root, new THREE.BoxGeometry(w + 0.24, 0.75, d + 0.24), mats.istrian, cx, PIER_TOP_Y + 0.375, cz);
  addMesh(root, new THREE.BoxGeometry(w, h, d), mats.brick, cx, PIER_TOP_Y + h / 2, cz);

  // Tejado a dos aguas con hastial orientado hacia el canal (+X).
  const ridgeH = 3.2;
  const overhang = 0.75;
  const gable = new THREE.Shape();
  gable.moveTo(-(d / 2 + overhang), 0);
  gable.lineTo(0, ridgeH);
  gable.lineTo(d / 2 + overhang, 0);
  gable.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(gable, { depth: w + overhang * 2, bevelEnabled: false });
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(cx - (w / 2 + overhang), PIER_TOP_Y + h - 0.05, cz);
  const roof = new THREE.Mesh(roofGeo, mats.roof);
  roof.castShadow = true;
  roof.receiveShadow = true;
  root.add(roof);

  addMesh(root, new THREE.BoxGeometry(w + overhang * 2 + 0.1, 0.22, 0.35), mats.istrian, cx, PIER_TOP_Y + h + ridgeH, cz);

  // Chimenea veneciana de embudo.
  addMesh(root, new THREE.BoxGeometry(0.75, 2.2, 0.75), mats.brick, cx - 2.2, PIER_TOP_Y + h + 2.1, cz + 4.4);
  addMesh(root, new THREE.CylinderGeometry(0.62, 0.38, 0.75, 8), mats.istrian, cx - 2.2, PIER_TOP_Y + h + 3.45, cz + 4.4);

  // Portón del astillero y ventanas altas alineadas con HarborLights.js (x = -22.72, y = 6.4).
  addMesh(root, new THREE.BoxGeometry(0.22, 2.4, 3.6), mats.timber, frontX + 0.05, PIER_TOP_Y + 1.2, cz);
  [-4.5, -1.5, 1.5, 4.5].forEach((dz) => {
    addCanalWindow(root, mats, frontX, 6.4, cz + dz, FACING_DIR.EAST);
  });

  // Grada de madera (scalo) sobre banchina y rampa sumergida bajando al canal (x = -15.2 -> -11.6).
  for (let i = 0; i < 6; i++) {
    addMesh(root, new THREE.BoxGeometry(0.3, 0.16, 3.6), mats.timber, -22.0 + i * 1.25, PIER_TOP_Y + 0.1, cz);
  }
  [-1.25, 1.25].forEach((oz) => {
    addMesh(root, new THREE.BoxGeometry(7.2, 0.2, 0.24), mats.oak, -18.8, PIER_TOP_Y + 0.2, cz + oz);
  });

  const rampLen = 4.6;
  const rampSlope = -Math.atan2(2.9, 3.6);
  [-1.25, 1.25].forEach((oz) => {
    const rail = addMesh(root, new THREE.BoxGeometry(rampLen, 0.24, 0.26), mats.oak, -13.4, 1.15, cz + oz);
    rail.rotation.z = rampSlope;
  });
  for (let i = 0; i < 6; i++) {
    const frac = i / 5;
    const sx = -15.0 + frac * 3.2;
    const sy = 2.42 - frac * 2.6;
    const skid = addMesh(root, new THREE.BoxGeometry(0.34, 0.16, 3.8), i >= 4 ? mats.algae : mats.timber, sx, sy, cz);
    skid.rotation.z = rampSlope;
  }

  // Pantalán de carenado junto al scalo (x = -14.8..-12.6, z = 48.0..50.6).
  const jettyY = 1.45;
  addMesh(root, new THREE.BoxGeometry(2.2, 0.2, 2.8), mats.larch, -13.7, jettyY, 49.4);
  [-14.6, -12.8].forEach((px) => {
    [48.2, 50.6].forEach((pz) => {
      addMesh(root, new THREE.CylinderGeometry(0.14, 0.17, 3.6, 8), mats.oak, px, 0.4, pz);
      addMesh(root, new THREE.CylinderGeometry(0.175, 0.185, 0.65, 8), mats.algae, px, 0.05, pz, SHADOW_OPT.RECEIVE_ONLY);
    });
  });

  // Grúa de madera del astillero orientada sobre el canal (+X).
  const crane = new THREE.Group();
  crane.position.set(-16.2, PIER_TOP_Y, 57.6);
  addMesh(crane, new THREE.CylinderGeometry(0.22, 0.26, 4.4, 8), mats.oak, 0, 2.2, 0);
  const boom = addMesh(crane, new THREE.BoxGeometry(3.8, 0.24, 0.2), mats.timber, 1.6, 4.2, 0);
  boom.rotation.z = 0.22;
  const strut = addMesh(crane, new THREE.BoxGeometry(2.3, 0.18, 0.16), mats.timber, 0.8, 3.0, 0);
  strut.rotation.z = -0.68;
  addMesh(crane, new THREE.CylinderGeometry(0.03, 0.03, 2.1, 6), mats.iron, 3.2, 3.45, 0);
  addMesh(crane, new THREE.BoxGeometry(0.26, 0.34, 0.26), mats.iron, 3.2, 2.35, 0);
  root.add(crane);

  // Caldero de brea y tablones de alerce apilados.
  const cauldron = new THREE.Group();
  cauldron.position.set(-18.2, PIER_TOP_Y, 58.6);
  addMesh(cauldron, new THREE.CylinderGeometry(0.68, 0.74, 0.26, 10), mats.brick, 0, 0.13, 0);
  addMesh(cauldron, new THREE.SphereGeometry(0.54, 12, 8, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6), mats.iron, 0, 0.62, 0);
  addMesh(cauldron, new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10), mats.ember, 0, 0.28, 0, SHADOW_OPT.RECEIVE_ONLY);
  root.add(cauldron);

  for (let i = 0; i < 3; i++) {
    addMesh(root, new THREE.BoxGeometry(0.36, 0.12, 3.4), mats.larch, -20.2 + i * 0.08, PIER_TOP_Y + 0.56 + i * 0.14, 49.0);
  }

  return root;
}

// Textura procedural para las velas colgadas en el tendedero de la Veleria.
function makeDisplaySailTex(baseHex, stripeHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 44, 256, 32);
  ctx.fillRect(0, 174, 256, 32);
  ctx.strokeStyle = 'rgba(30,20,10,0.22)';
  ctx.lineWidth = 2;
  for (let x = 32; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Veleria (taller de velas) en la orilla de Igea Marina (x = 27.5, z = 36) mirando al canal (-X).
function buildVeleria(env, textures, mats, animatedSails, disposables) {
  const root = new THREE.Group();
  root.userData.pick = { kind: PICK_KIND.DOCK, id: 'veleria', label: 'Veleria — Taller de Velas (Igea Marina)' };
  env.add(root);

  // Pantalán bajo de madera sobresaliendo hacia el canal (x = 12.6..15.0, z = 33.6..38.4).
  const jettyY = 1.45;
  addMesh(root, new THREE.BoxGeometry(2.4, 0.2, 4.8), mats.larch, 13.8, jettyY, 36.0);
  [12.8, 14.6].forEach((px) => {
    [33.9, 36.0, 38.1].forEach((pz) => {
      addMesh(root, new THREE.CylinderGeometry(0.14, 0.17, 3.6, 8), mats.oak, px, 0.4, pz);
      addMesh(root, new THREE.CylinderGeometry(0.175, 0.185, 0.65, 8), mats.algae, px, 0.05, pz, SHADOW_OPT.RECEIVE_ONLY);
    });
  });

  // Escalera de madera desde la banchina al pantalán.
  for (let s = 0; s < 4; s++) {
    addMesh(root, new THREE.BoxGeometry(0.45, 0.22, 1.8), mats.timber, 15.0 - s * 0.35, PIER_TOP_Y - 0.25 - s * 0.32, 36.0);
  }

  // Nave principal de la Veleria mirando al oeste (-X) hacia el canal.
  const bx = 27.5;
  const bz = 36.0;
  const bw = 9.4;
  const bh = 5.4;
  const bd = 13.0;
  const frontX = bx - bw / 2;

  addMesh(root, new THREE.BoxGeometry(bw + 0.24, 0.75, bd + 0.24), mats.istrian, bx, PIER_TOP_Y + 0.375, bz);
  addMesh(root, new THREE.BoxGeometry(bw, bh, bd), mats.veleriaPlaster, bx, PIER_TOP_Y + bh / 2, bz);
  addMesh(root, new THREE.BoxGeometry(bw + 0.4, 0.28, bd + 0.4), mats.istrian, bx, PIER_TOP_Y + bh + 0.06, bz);

  const ridgeH = 3.1;
  const overhang = 0.75;
  const gable = new THREE.Shape();
  gable.moveTo(-(bd / 2 + overhang), 0);
  gable.lineTo(0, ridgeH);
  gable.lineTo(bd / 2 + overhang, 0);
  gable.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(gable, { depth: bw + overhang * 2, bevelEnabled: false });
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(bx - (bw / 2 + overhang), PIER_TOP_Y + bh - 0.04, bz);
  const roof = new THREE.Mesh(roofGeo, mats.roof);
  roof.castShadow = true;
  roof.receiveShadow = true;
  root.add(roof);

  // Viga de carga saliendo del hastial para izar fardos de lona.
  addMesh(root, new THREE.BoxGeometry(bw + overhang * 2 + 1.6, 0.22, 0.32), mats.timber, bx - 0.7, PIER_TOP_Y + bh + ridgeH - 0.15, bz);
  addMesh(root, new THREE.CylinderGeometry(0.028, 0.028, 2.2, 6), mats.iron, frontX - 1.35, PIER_TOP_Y + bh + ridgeH - 1.3, bz);
  addMesh(root, new THREE.BoxGeometry(0.24, 0.3, 0.24), mats.iron, frontX - 1.35, PIER_TOP_Y + bh + ridgeH - 2.4, bz);

  // Portón ancho del taller y 3 ventanas superiores alineadas con HarborLights.js (x = 22.76).
  addMesh(root, new THREE.BoxGeometry(0.22, 2.5, 3.4), mats.timber, frontX - 0.05, PIER_TOP_Y + 1.25, bz);
  [-3.4, 0, 3.4].forEach((dz) => {
    addCanalWindow(root, mats, frontX, 6.5, bz + dz, FACING_DIR.WEST);
  });

  // Balcón de madera corrido para secar lonas.
  addMesh(root, new THREE.BoxGeometry(1.15, 0.14, 10.2), mats.larch, frontX - 0.58, 5.25, bz);
  addMesh(root, new THREE.BoxGeometry(0.1, 0.1, 10.2), mats.timber, frontX - 1.1, 6.0, bz);
  for (let dz = -4.8; dz <= 4.81; dz += 1.6) {
    addMesh(root, new THREE.BoxGeometry(0.1, 0.78, 0.1), mats.timber, frontX - 1.1, 5.62, bz + dz);
  }

  // Tendederos de velas 3D en la banchina de Igea Marina.
  const rackSpots = [
    { x: 18.4, z: 27.4, rotY: 0.14 },
    { x: 18.2, z: 30.8, rotY: -0.08 },
    { x: 18.4, z: 43.4, rotY: 0.18 }
  ];

  rackSpots.forEach((spot, idx) => {
    const rack = new THREE.Group();
    rack.position.set(spot.x, PIER_TOP_Y, spot.z);
    rack.rotation.y = spot.rotY;

    [-1.4, 1.4].forEach((rz) => {
      addMesh(rack, new THREE.CylinderGeometry(0.08, 0.11, 3.9, 8), mats.oak, 0, 1.95, rz);
    });
    const yard = addMesh(rack, new THREE.CylinderGeometry(0.065, 0.065, 3.3, 8), mats.timber, 0, 3.65, 0);
    yard.rotation.x = Math.PI / 2;

    const pal = SAIL_PALETTE[idx % SAIL_PALETTE.length];
    const tex = makeDisplaySailTex(pal.base, pal.stripe);
    disposables.push(tex);
    const sailMat = new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: textures.canvasBump,
      bumpScale: 0.03,
      roughness: 0.85,
      side: THREE.DoubleSide
    });
    disposables.push(sailMat);

    const geo = new THREE.PlaneGeometry(2.5, 2.75, 6, 8);
    geo.rotateY(Math.PI / 2);
    const pos = geo.attributes.position;
    const baseX = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      baseX[i] = pos.getX(i);
    }

    const sailMesh = new THREE.Mesh(geo, sailMat);
    sailMesh.position.set(0.05, 2.25, 0);
    sailMesh.castShadow = true;
    sailMesh.receiveShadow = true;
    rack.add(sailMesh);

    animatedSails.push({ mesh: sailMesh, baseX, phase: idx * 1.9 });
    root.add(rack);
  });

  // Tinas de tinte (ocre, terracota, azul) y mesa de corte con rollo de lona.
  const dyeColors = [0xc8892b, 0xa8472e, 0x24577a];
  dyeColors.forEach((col, i) => {
    const vat = new THREE.Group();
    vat.position.set(20.0, PIER_TOP_Y, 39.2 + i * 1.05);
    addMesh(vat, new THREE.CylinderGeometry(0.42, 0.36, 0.72, 10), mats.oak, 0, 0.36, 0);
    addMesh(vat, new THREE.TorusGeometry(0.41, 0.02, 6, 12), mats.iron, 0, 0.54, 0).rotation.x = Math.PI / 2;
    const liquidMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, metalness: 0.1 });
    disposables.push(liquidMat);
    addMesh(vat, new THREE.CylinderGeometry(0.36, 0.36, 0.05, 10), liquidMat, 0, 0.66, 0, SHADOW_OPT.RECEIVE_ONLY);
    root.add(vat);
  });

  addMesh(root, new THREE.BoxGeometry(1.1, 0.12, 2.8), mats.larch, 20.6, PIER_TOP_Y + 0.82, 33.4);
  [-1.2, 1.2].forEach((dz) => {
    addMesh(root, new THREE.BoxGeometry(0.12, 0.82, 0.12), mats.timber, 20.2, PIER_TOP_Y + 0.41, 33.4 + dz);
    addMesh(root, new THREE.BoxGeometry(0.12, 0.82, 0.12), mats.timber, 21.0, PIER_TOP_Y + 0.41, 33.4 + dz);
  });
  const clothRoll = addMesh(root, new THREE.CylinderGeometry(0.22, 0.22, 1.7, 10), mats.istrian, 20.6, PIER_TOP_Y + 1.06, 33.4);
  clothRoll.rotation.x = Math.PI / 2;

  return root;
}

// Faro adriático en la raíz del Molo di Ponente (lado Bellaria, x = -20, z = 10) con linterna en y = 17.2.
function buildLighthouse(env, mats) {
  const g = new THREE.Group();
  g.position.set(LIGHTHOUSE_POS.x, 0, LIGHTHOUSE_POS.z);

  addMesh(g, new THREE.CylinderGeometry(2.15, 2.45, 2.6, 8), mats.istrian, 0, PIER_TOP_Y + 1.3, 0);
  addMesh(g, new THREE.CylinderGeometry(1.38, 1.98, 10.2, 14), mats.brick, 0, PIER_TOP_Y + 7.7, 0);

  [6.6, 10.5, 14.4].forEach((ry) => {
    const r = 1.98 - ((ry - 5.3) / 10.2) * 0.6;
    addMesh(g, new THREE.TorusGeometry(r + 0.04, 0.11, 8, 16), mats.istrian, 0, ry, 0).rotation.x = Math.PI / 2;
  });

  // Puerta de acceso mirando al canal (+X).
  addMesh(g, new THREE.BoxGeometry(0.35, 1.85, 1.05), mats.timber, 1.9, PIER_TOP_Y + 1.0, 0);

  const galleryY = 15.6;
  addMesh(g, new THREE.CylinderGeometry(2.02, 1.48, 0.65, 12), mats.istrian, 0, galleryY, 0);
  addMesh(g, new THREE.TorusGeometry(1.9, 0.055, 6, 16), mats.iron, 0, galleryY + 1.05, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    addMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.85, 5), mats.iron, Math.cos(a) * 1.9, galleryY + 0.65, Math.sin(a) * 1.9);
  }

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: 0xffd27a,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.62,
    roughness: 0.15
  });
  addMesh(g, new THREE.CylinderGeometry(1.12, 1.12, 1.75, 10), glassMat, 0, 17.15, 0, SHADOW_OPT.RECEIVE_ONLY);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addMesh(g, new THREE.CylinderGeometry(0.045, 0.045, 1.85, 6), mats.iron, Math.cos(a) * 1.14, 17.15, Math.sin(a) * 1.14);
  }

  addMesh(g, new THREE.SphereGeometry(1.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.copper, 0, 18.0, 0);
  addMesh(g, new THREE.SphereGeometry(0.22, 8, 8), mats.copper, 0, 19.35, 0);
  addMesh(g, new THREE.CylinderGeometry(0.025, 0.045, 0.9, 6), mats.iron, 0, 19.95, 0);

  env.add(g);
}

// Boyas marítimas con flotador troncocónico, torre de celosía, marca de tope y baliza.
function buildBuoys(env, mats) {
  const buoyRoots = [];
  const addBuoy = (x, z, color, id, label, eraGroup) => {
    const g = new THREE.Group();
    g.userData.pick = { kind: PICK_KIND.ZONE, id, label, eraGroup };
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.25 });

    addMesh(g, new THREE.CylinderGeometry(1.15, 0.9, 0.75, 12), paint, 0, 0.05, 0);
    addMesh(g, new THREE.CylinderGeometry(1.22, 1.22, 0.16, 12), mats.iron, 0, 0.46, 0);
    addMesh(g, new THREE.CylinderGeometry(0.65, 1.05, 0.45, 12), paint, 0, 0.72, 0);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const legCurve = new THREE.LineCurve3(
        new THREE.Vector3(Math.cos(a) * 0.62, 0.85, Math.sin(a) * 0.62),
        new THREE.Vector3(Math.cos(a) * 0.18, 2.55, Math.sin(a) * 0.18)
      );
      g.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 1, 0.045, 6, false), paint));
    }

    addMesh(g, new THREE.CylinderGeometry(0.32, 0.32, 0.08, 10), mats.iron, 0, 2.58, 0);
    addMesh(g, new THREE.ConeGeometry(0.24, 0.45, 8), paint, 0, 2.86, 0);
    addMesh(
      g,
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff0b5, emissive: color, emissiveIntensity: 0.6 }),
      0,
      3.18,
      0,
      SHADOW_OPT.RECEIVE_ONLY
    );

    g.position.set(x, 0, z);
    env.add(g);
    buoyRoots.push(g);
  };

  Object.values(ZONES).forEach((z, i) => addBuoy(z.x, z.z, [0x4caf50, 0xff9800, 0xe53935][i], z.id, z.name, 'fish'));
  CLAM_BANKS_INIT.forEach((c) => addBuoy(c.x, c.z, 0x00bcd4, c.id, c.name, 'clam'));
  return buoyRoots;
}

export function animateHarborSails(animatedSails, t, puff) {
  if (!animatedSails || animatedSails.length === 0) {
    return;
  }
  const amp = 0.08 + puff * 0.22;
  for (const s of animatedSails) {
    const pos = s.mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const hang = Math.max(0, (1.38 - y) / 2.75);
      const wave = Math.sin(t * 2.8 + s.phase + z * 1.6 + hang * 2.4) * amp * hang;
      pos.setX(i, s.baseX[i] + wave);
    }
    pos.needsUpdate = true;
    s.mesh.geometry.computeVertexNormals();
  }
}

export function buildHarborEnvironment(scene, textures) {
  const env = new THREE.Group();
  const animatedSails = [];
  const disposables = [];
  const mats = {
    stone: new THREE.MeshStandardMaterial({
      map: textures.stonePBR.map,
      normalMap: textures.stonePBR.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: textures.stonePBR.roughnessMap,
      roughness: 0.92
    }),
    brick: new THREE.MeshStandardMaterial({
      map: textures.brickPBR.map,
      normalMap: textures.brickPBR.normalMap,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: textures.brickPBR.roughnessMap,
      roughness: 0.9
    }),
    roof: new THREE.MeshStandardMaterial({
      map: textures.roofPBR.map,
      normalMap: textures.roofPBR.normalMap,
      normalScale: new THREE.Vector2(1.3, 1.3),
      roughnessMap: textures.roofPBR.roughnessMap,
      roughness: 0.88
    }),
    oak: new THREE.MeshStandardMaterial({
      map: textures.oakTex.map,
      normalMap: textures.oakTex.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.oakTex.roughnessMap,
      roughness: 0.92
    }),
    larch: new THREE.MeshStandardMaterial({
      map: textures.larchTex.map,
      normalMap: textures.larchTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.larchTex.roughnessMap,
      roughness: 0.88
    }),
    istrian: new THREE.MeshStandardMaterial({
      map: textures.plasterPBR.map,
      normalMap: textures.plasterPBR.normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughnessMap: textures.plasterPBR.roughnessMap,
      color: ISTRIAN_STONE,
      roughness: 0.86
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: textures.plasterPBR.map,
      normalMap: textures.plasterPBR.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.plasterPBR.roughnessMap,
      color: PLASTER_WARM,
      roughness: 0.88
    }),
    veleriaPlaster: new THREE.MeshStandardMaterial({
      map: textures.plasterPBR.map,
      normalMap: textures.plasterPBR.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.plasterPBR.roughnessMap,
      color: PLASTER_VELERIA,
      roughness: 0.88
    }),
    shutter: new THREE.MeshStandardMaterial({ color: SHUTTER_GREEN, roughness: 0.76 }),
    iron: new THREE.MeshStandardMaterial({ color: IRON_DARK, metalness: 0.8, roughness: 0.38 }),
    copper: new THREE.MeshStandardMaterial({ color: COPPER_PATINA, metalness: 0.62, roughness: 0.42 }),
    timber: new THREE.MeshStandardMaterial({
      map: textures.oakTex.map,
      normalMap: textures.oakTex.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      color: TIMBER_DARK,
      roughness: 0.88
    }),
    algae: new THREE.MeshStandardMaterial({ color: ALGAE_GREEN, roughness: 0.45, metalness: 0.05 }),
    ember: new THREE.MeshStandardMaterial({ color: EMBER_GLOW, emissive: EMBER_GLOW, emissiveIntensity: 0.8, roughness: 0.6 })
  };

  buildCanalQuays(env, mats);
  const squeroRoot = buildSquero(env, mats);
  const veleriaRoot = buildVeleria(env, textures, mats, animatedSails, disposables);
  const pescheriaRoot = buildPescheria(env, mats);
  buildLighthouse(env, mats);
  const buoyRoots = buildBuoys(env, mats);
  const town = buildBellariaTown(env, mats, textures);
  const riviera = buildRivieraHorizon(env, mats);

  const pickables = [squeroRoot, veleriaRoot, pescheriaRoot, ...buoyRoots, ...riviera.pickables];

  const lighthouseBeacon = new THREE.SpotLight(0xffe19c, 0, 150, Math.PI / 6, 0.5);
  lighthouseBeacon.position.set(LIGHTHOUSE_POS.x, 17.2, LIGHTHOUSE_POS.z);
  lighthouseBeacon.target.position.set(0, 0, -60);
  env.add(lighthouseBeacon, lighthouseBeacon.target);

  scene.add(env);
  return { env, lighthouseBeacon, animatedSails, disposables, pickables, buoys: buoyRoots, town, riviera };
}
