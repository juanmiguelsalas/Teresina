import * as THREE from 'three';
import { ZONES, CLAM_BANKS_INIT } from '../data/gameData.js';
import { PICK_KIND } from './WorldPicker.js';
import { buildBellariaTown } from './TownBuilder.js';

export const PIER_TOP_Y = 2.7;
const PIER_FRONT_Z = 15.0;
const PIER_WIDTH = 64;
const PIER_DEPTH = 26;
const PIER_HEIGHT = 4.2;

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

function addMesh(parent, geo, mat, x, y, z, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Muelle de piedra de Istria con borde biselado, pilastras, defensas de madera, norays y escalera al mar.
function buildPier(env, textures, mats) {
  addMesh(env, new THREE.BoxGeometry(PIER_WIDTH, PIER_HEIGHT, PIER_DEPTH), mats.stone, 0, PIER_TOP_Y - PIER_HEIGHT / 2, 28, false);

  // Franja de musgo y humedad en la línea de marea a lo largo del cantil del muelle.
  addMesh(env, new THREE.BoxGeometry(PIER_WIDTH + 0.08, 0.95, 0.14), mats.algae, 0, 0.18, PIER_FRONT_Z - 0.02, false);

  // Losa superior de borde en piedra de Istria
  addMesh(env, new THREE.BoxGeometry(PIER_WIDTH + 0.3, 0.24, 1.1), mats.istrian, 0, PIER_TOP_Y - 0.04, PIER_FRONT_Z + 0.45);

  // Pilastras y defensas verticales de madera en el cantil del muelle
  for (let x = -30; x <= 30; x += 6) {
    if (Math.abs(x) < 3) {
      continue;
    }
    addMesh(env, new THREE.BoxGeometry(0.65, 3.6, 0.32), mats.istrian, x, 0.85, PIER_FRONT_Z - 0.14);
    addMesh(env, new THREE.BoxGeometry(0.24, 2.9, 0.22), mats.timber, x, 1.15, PIER_FRONT_Z - 0.32);
  }

  // Escalera de piedra hacia el agua en el centro del muelle
  for (let s = 0; s < 5; s++) {
    const sy = PIER_TOP_Y - 0.32 - s * 0.42;
    const sz = PIER_FRONT_Z - 0.25 - s * 0.42;
    addMesh(env, new THREE.BoxGeometry(3.4, 0.38, 0.48), mats.istrian, 0, sy, sz);
  }

  // Norays (bolardos de amarre) de hierro fundido a lo largo del muelle
  [-24, -14, -4.5, 4.5, 14, 24].forEach((bx) => {
    const b = new THREE.Group();
    b.position.set(bx, PIER_TOP_Y + 0.08, PIER_FRONT_Z + 0.72);
    addMesh(b, new THREE.CylinderGeometry(0.24, 0.28, 0.12, 10), mats.iron, 0, 0.06, 0);
    addMesh(b, new THREE.CylinderGeometry(0.14, 0.17, 0.42, 10), mats.iron, 0, 0.3, 0);
    addMesh(b, new THREE.CylinderGeometry(0.2, 0.15, 0.12, 10), mats.iron, 0, 0.54, 0);
    env.add(b);
  });

  // Barriles y cajas estibados en el muelle (lejos de farolas y puertas)
  const addBarrel = (x, z) => {
    const g = new THREE.Group();
    g.position.set(x, PIER_TOP_Y + 0.08, z);
    addMesh(g, new THREE.CylinderGeometry(0.32, 0.3, 0.82, 10), mats.oak, 0, 0.41, 0);
    [-0.22, 0.22].forEach((hy) => {
      addMesh(g, new THREE.TorusGeometry(0.325, 0.018, 6, 12), mats.iron, 0, 0.41 + hy, 0).rotation.x = Math.PI / 2;
    });
    env.add(g);
  };

  addBarrel(-5.8, 22.8);
  addBarrel(-6.6, 23.2);
  addBarrel(5.2, 22.5);
  addMesh(env, new THREE.BoxGeometry(1.1, 0.65, 0.75), mats.larch, -5.2, PIER_TOP_Y + 0.4, 23.8);
  addMesh(env, new THREE.BoxGeometry(0.95, 0.55, 0.7), mats.larch, 4.2, PIER_TOP_Y + 0.36, 23.4);
}

// Marco de ventana con alféizar de piedra y contraventanas verdes venecianas.
function addFramedWindow(parent, mats, x, y, z) {
  addMesh(parent, new THREE.BoxGeometry(1.56, 0.13, 0.24), mats.istrian, x, y - 0.84, z - 0.05);
  addMesh(parent, new THREE.BoxGeometry(1.56, 0.15, 0.2), mats.istrian, x, y + 0.84, z - 0.04);
  [-0.75, 0.75].forEach((dx) => {
    addMesh(parent, new THREE.BoxGeometry(0.13, 1.6, 0.16), mats.istrian, x + dx, y, z - 0.03);
  });
  // Contraventanas abiertas a ambos lados
  [-1.12, 1.12].forEach((dx) => {
    addMesh(parent, new THREE.BoxGeometry(0.52, 1.54, 0.07), mats.shutter, x + dx, y, z - 0.07);
  });
}

// Squero (astillero tradicional): nave de ladrillo, tejado a dos aguas con aleros, chimenea y grada (scalo).
function buildSquero(env, mats) {
  const root = new THREE.Group();
  root.userData.pick = { kind: PICK_KIND.DOCK, id: 'squero', label: 'Squero — Astillero' };
  env.add(root);

  const cx = -16;
  const cz = 30;
  const w = 15;
  const h = 5.2;
  const d = 12;

  // Muros de ladrillo sobre zócalo de piedra
  addMesh(root, new THREE.BoxGeometry(w + 0.24, 0.75, d + 0.24), mats.istrian, cx, PIER_TOP_Y + 0.375, cz);
  addMesh(root, new THREE.BoxGeometry(w, h, d), mats.brick, cx, PIER_TOP_Y + h / 2, cz);

  // Tejado a dos aguas (ExtrudeGeometry triangular con alero)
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

  // Cumbrera de teja y vigas de alero
  addMesh(root, new THREE.BoxGeometry(w + overhang * 2 + 0.1, 0.22, 0.35), mats.istrian, cx, PIER_TOP_Y + h + ridgeH, cz);
  for (let rx = -7; rx <= 7; rx += 2.3) {
    addMesh(root, new THREE.BoxGeometry(0.18, 0.2, d + overhang * 2), mats.timber, cx + rx, PIER_TOP_Y + h - 0.12, cz);
  }

  // Chimenea veneciana de embudo
  addMesh(root, new THREE.BoxGeometry(0.75, 2.2, 0.75), mats.brick, cx - 5.2, PIER_TOP_Y + h + 2.1, cz + 2.8);
  addMesh(root, new THREE.CylinderGeometry(0.62, 0.38, 0.75, 8), mats.istrian, cx - 5.2, PIER_TOP_Y + h + 3.45, cz + 2.8);

  // Portón de madera del astillero en planta baja (y = 2.7..5.1, debajo de las ventanas altas)
  addMesh(root, new THREE.BoxGeometry(3.2, 2.4, 0.22), mats.timber, cx - 4.5, PIER_TOP_Y + 1.2, cz - d / 2 - 0.05);

  // Marcos de ventanas altas alineados con HarborLights.js (y = 6.4, z = 23.95)
  [-4.5, -1.5, 1.5, 4.5].forEach((dx) => {
    addFramedWindow(root, mats, cx + dx, 6.4, cz - d / 2);
  });

  // Grada de madera (scalo) sobre muelle y rampa inclinada hasta el agua para varar el bragozzo
  for (let i = 0; i < 6; i++) {
    addMesh(root, new THREE.BoxGeometry(3.6, 0.16, 0.3), mats.timber, cx - 4.8, PIER_TOP_Y + 0.1, 22.8 - i * 1.15);
  }
  [-1.25, 1.25].forEach((ox) => {
    addMesh(root, new THREE.BoxGeometry(0.24, 0.2, 7.2), mats.oak, cx - 4.8 + ox, PIER_TOP_Y + 0.2, 19.8);
  });

  // Rampa sumergida del scalo (z = 16.0 -> 9.8, y = 2.65 -> -0.45)
  const rampLen = 7.0;
  const rampSlope = Math.atan2(3.1, 6.2);
  const rampX = cx - 4.8;
  [-1.25, 1.25].forEach((ox) => {
    const rail = addMesh(root, new THREE.BoxGeometry(0.26, 0.24, rampLen), mats.oak, rampX + ox, 1.1, 12.9);
    rail.rotation.x = rampSlope;
  });
  for (let i = 0; i < 7; i++) {
    const frac = i / 6;
    const sz = 15.6 - frac * 5.6;
    const sy = 2.48 - frac * 2.75;
    const skid = addMesh(root, new THREE.BoxGeometry(3.8, 0.16, 0.34), i >= 5 ? mats.algae : mats.timber, rampX, sy, sz);
    skid.rotation.x = rampSlope;
  }

  // Pantalán de carenado junto al scalo (x = -24.2, z = 11..15) sobre pilotes de roble
  const jettyY = 1.45;
  addMesh(root, new THREE.BoxGeometry(2.0, 0.2, 4.4), mats.larch, -24.2, jettyY, 13.0);
  [-25.0, -23.4].forEach((px) => {
    [11.2, 13.0, 14.8].forEach((pz) => {
      addMesh(root, new THREE.CylinderGeometry(0.14, 0.17, 3.6, 8), mats.oak, px, 0.4, pz);
      addMesh(root, new THREE.CylinderGeometry(0.175, 0.185, 0.65, 8), mats.algae, px, 0.05, pz, false);
    });
  });

  // Grúa de madera (grua de astillero) junto al borde del muelle
  const crane = new THREE.Group();
  crane.position.set(-17.4, PIER_TOP_Y, 16.4);
  addMesh(crane, new THREE.CylinderGeometry(0.22, 0.26, 4.4, 8), mats.oak, 0, 2.2, 0);
  const boom = addMesh(crane, new THREE.BoxGeometry(0.2, 0.24, 3.8), mats.timber, 0, 4.2, -1.6);
  boom.rotation.x = 0.22;
  const strut = addMesh(crane, new THREE.BoxGeometry(0.16, 0.18, 2.3), mats.timber, 0, 3.0, -0.8);
  strut.rotation.x = -0.68;
  addMesh(crane, new THREE.CylinderGeometry(0.03, 0.03, 2.1, 6), mats.iron, 0, 3.45, -3.2);
  addMesh(crane, new THREE.BoxGeometry(0.26, 0.34, 0.26), mats.iron, 0, 2.35, -3.2);
  root.add(crane);

  // Caldero de brea sobre trípode y tablones de alerce apilados
  const cauldron = new THREE.Group();
  cauldron.position.set(-14.6, PIER_TOP_Y, 18.2);
  addMesh(cauldron, new THREE.CylinderGeometry(0.68, 0.74, 0.26, 10), mats.brick, 0, 0.13, 0);
  addMesh(cauldron, new THREE.SphereGeometry(0.54, 12, 8, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6), mats.iron, 0, 0.62, 0);
  addMesh(cauldron, new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10), mats.ember, 0, 0.28, 0, false);
  root.add(cauldron);

  // Caballetes con tablones de roble recién cortados
  for (let i = 0; i < 3; i++) {
    addMesh(root, new THREE.BoxGeometry(3.4, 0.12, 0.36), mats.larch, -12.4, PIER_TOP_Y + 0.56 + i * 0.14, 21.4 + i * 0.08);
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
  return tex;
}

// Marco de ventana veneciana orientado en pared oeste (-X) para la Veleria.
function addWestWindow(parent, mats, x, y, z) {
  addMesh(parent, new THREE.BoxGeometry(0.24, 0.13, 1.56), mats.istrian, x - 0.05, y - 0.84, z);
  addMesh(parent, new THREE.BoxGeometry(0.2, 0.15, 1.56), mats.istrian, x - 0.04, y + 0.84, z);
  [-0.75, 0.75].forEach((dz) => {
    addMesh(parent, new THREE.BoxGeometry(0.16, 1.6, 0.13), mats.istrian, x - 0.03, y, z + dz);
  });
  [-1.12, 1.12].forEach((dz) => {
    addMesh(parent, new THREE.BoxGeometry(0.07, 1.54, 0.52), mats.shutter, x - 0.07, y, z + dz);
  });
}

// Veleria (taller de velas): muelle propio al este, nave con galería de secado, tendederos de velas 3D y tinas de tinte.
function buildVeleria(env, textures, mats, animatedSails, disposables) {
  const root = new THREE.Group();
  root.userData.pick = { kind: PICK_KIND.DOCK, id: 'veleria', label: 'Veleria — Taller de Velas' };
  env.add(root);

  const qx = 44.5;
  const qz = -2.0;
  const qw = 15.0;
  const qd = 18.0;
  const westEdge = qx - qw / 2;

  // Muelle de piedra y losa superior de Istria
  addMesh(root, new THREE.BoxGeometry(qw, PIER_HEIGHT, qd), mats.stone, qx, PIER_TOP_Y - PIER_HEIGHT / 2, qz, false);
  addMesh(root, new THREE.BoxGeometry(1.1, 0.24, qd + 0.3), mats.istrian, westEdge + 0.45, PIER_TOP_Y - 0.04, qz);

  // Pilastras y defensas verticales en el cantil oeste del muelle
  for (let z = -9; z <= 5; z += 3.5) {
    addMesh(root, new THREE.BoxGeometry(0.32, 3.6, 0.65), mats.istrian, westEdge - 0.14, 0.85, z);
    addMesh(root, new THREE.BoxGeometry(0.22, 2.9, 0.24), mats.timber, westEdge - 0.32, 1.15, z);
  }

  // Pantalán bajo de madera al oeste del muelle para amarre directo (x = 34.8..37.0, z = -4.2..0.2)
  const jettyY = 1.45;
  addMesh(root, new THREE.BoxGeometry(2.4, 0.2, 4.8), mats.larch, 35.8, jettyY, -2.0);
  [34.8, 36.6].forEach((px) => {
    [-4.1, -2.0, 0.1].forEach((pz) => {
      addMesh(root, new THREE.CylinderGeometry(0.14, 0.17, 3.6, 8), mats.oak, px, 0.4, pz);
      addMesh(root, new THREE.CylinderGeometry(0.175, 0.185, 0.65, 8), mats.algae, px, 0.05, pz, false);
    });
  });

  // Escalera de madera desde el muelle al pantalán
  for (let s = 0; s < 4; s++) {
    addMesh(root, new THREE.BoxGeometry(0.45, 0.22, 1.8), mats.timber, 37.0 - s * 0.35, PIER_TOP_Y - 0.25 - s * 0.32, -2.0);
  }

  // Norays de amarre
  [-6.5, 2.5].forEach((bz) => {
    const b = new THREE.Group();
    b.position.set(westEdge + 0.72, PIER_TOP_Y + 0.08, bz);
    addMesh(b, new THREE.CylinderGeometry(0.22, 0.26, 0.12, 10), mats.iron, 0, 0.06, 0);
    addMesh(b, new THREE.CylinderGeometry(0.13, 0.16, 0.4, 10), mats.iron, 0, 0.28, 0);
    root.add(b);
  });

  // Nave principal de la Veleria mirando hacia el puerto (-X)
  const bx = 46.6;
  const bz = -2.2;
  const bw = 9.4;
  const bh = 5.4;
  const bd = 12.2;
  const frontX = bx - bw / 2;

  addMesh(root, new THREE.BoxGeometry(bw + 0.24, 0.75, bd + 0.24), mats.istrian, bx, PIER_TOP_Y + 0.375, bz);
  addMesh(root, new THREE.BoxGeometry(bw, bh, bd), mats.veleriaPlaster, bx, PIER_TOP_Y + bh / 2, bz);
  addMesh(root, new THREE.BoxGeometry(bw + 0.4, 0.28, bd + 0.4), mats.istrian, bx, PIER_TOP_Y + bh + 0.06, bz);

  // Tejado a dos aguas orientado con hastial hacia el mar (-X)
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

  // Cumbrera + viga de carga (trave di carico) saliendo del hastial para izar fardos de lona
  addMesh(root, new THREE.BoxGeometry(bw + overhang * 2 + 1.6, 0.22, 0.32), mats.timber, bx - 0.7, PIER_TOP_Y + bh + ridgeH - 0.15, bz);
  addMesh(root, new THREE.CylinderGeometry(0.028, 0.028, 2.2, 6), mats.iron, frontX - 1.35, PIER_TOP_Y + bh + ridgeH - 1.3, bz);
  addMesh(root, new THREE.BoxGeometry(0.24, 0.3, 0.24), mats.iron, frontX - 1.35, PIER_TOP_Y + bh + ridgeH - 2.4, bz);

  // Portón ancho del taller y 3 ventanas superiores alineadas con HarborLights.js (x = 41.88)
  addMesh(root, new THREE.BoxGeometry(0.22, 2.5, 3.4), mats.timber, frontX - 0.05, PIER_TOP_Y + 1.25, bz);
  [-3.2, 0, 3.2].forEach((dz) => {
    addWestWindow(root, mats, frontX, 6.5, bz + dz);
  });

  // Balcón de madera corrido para secar lonas
  addMesh(root, new THREE.BoxGeometry(1.15, 0.14, 9.6), mats.larch, frontX - 0.58, 5.25, bz);
  addMesh(root, new THREE.BoxGeometry(0.1, 0.1, 9.6), mats.timber, frontX - 1.1, 6.0, bz);
  for (let dz = -4.6; dz <= 4.6; dz += 1.53) {
    addMesh(root, new THREE.BoxGeometry(0.1, 0.78, 0.1), mats.timber, frontX - 1.1, 5.62, bz + dz);
  }

  // Tendederos de velas 3D en el frente del muelle (velas coloridas ondeando al viento)
  const rackSpots = [
    { x: 38.8, z: -8.6, rotY: 0.18 },
    { x: 38.6, z: -5.8, rotY: -0.1 },
    { x: 38.8, z: 3.6, rotY: 0.22 }
  ];

  rackSpots.forEach((spot, idx) => {
    const rack = new THREE.Group();
    rack.position.set(spot.x, PIER_TOP_Y, spot.z);
    rack.rotation.y = spot.rotY;

    // Postes y verga superior
    [-1.4, 1.4].forEach((rz) => {
      addMesh(rack, new THREE.CylinderGeometry(0.08, 0.11, 3.9, 8), mats.oak, 0, 1.95, rz);
    });
    const yard = addMesh(rack, new THREE.CylinderGeometry(0.065, 0.065, 3.3, 8), mats.timber, 0, 3.65, 0);
    yard.rotation.x = Math.PI / 2;

    // Paño de vela subdividido para animar el flameo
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

  // Tinas de tinte (ocre, terracota, azul) y mesa de corte con rollo de lona
  const dyeColors = [0xc8892b, 0xa8472e, 0x24577a];
  dyeColors.forEach((col, i) => {
    const vat = new THREE.Group();
    vat.position.set(39.6, PIER_TOP_Y, 0.2 + i * 1.05);
    addMesh(vat, new THREE.CylinderGeometry(0.42, 0.36, 0.72, 10), mats.oak, 0, 0.36, 0);
    addMesh(vat, new THREE.TorusGeometry(0.41, 0.02, 6, 12), mats.iron, 0, 0.54, 0).rotation.x = Math.PI / 2;
    const liquidMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, metalness: 0.1 });
    disposables.push(liquidMat);
    addMesh(vat, new THREE.CylinderGeometry(0.36, 0.36, 0.05, 10), liquidMat, 0, 0.66, 0, false);
    root.add(vat);
  });

  // Mesa de corte y rollo de tela cruda
  addMesh(root, new THREE.BoxGeometry(1.1, 0.12, 2.8), mats.larch, 40.6, PIER_TOP_Y + 0.82, -4.6);
  [-1.2, 1.2].forEach((dz) => {
    addMesh(root, new THREE.BoxGeometry(0.12, 0.82, 0.12), mats.timber, 40.2, PIER_TOP_Y + 0.41, -4.6 + dz);
    addMesh(root, new THREE.BoxGeometry(0.12, 0.82, 0.12), mats.timber, 41.0, PIER_TOP_Y + 0.41, -4.6 + dz);
  });
  const clothRoll = addMesh(root, new THREE.CylinderGeometry(0.22, 0.22, 1.7, 10), mats.istrian, 40.6, PIER_TOP_Y + 1.06, -4.6);
  clothRoll.rotation.x = Math.PI / 2;

  return root;
}

// Lonja / Pescheria veneciana: planta baja porticada con arcos, planta alta revocada y tejado a cuatro aguas.
function buildPescheria(env, mats) {
  const root = new THREE.Group();
  root.userData.pick = { kind: PICK_KIND.DOCK, id: 'muelle', label: 'Muelle y Pescheria' };
  env.add(root);

  const cx = 14;
  const cz = 30;
  const w = 18;
  const h = 5.6;
  const d = 11;

  // Cuerpo principal
  addMesh(root, new THREE.BoxGeometry(w, h, d), mats.plaster, cx, PIER_TOP_Y + h / 2, cz);

  // Cornisa superior y zócalo
  addMesh(root, new THREE.BoxGeometry(w + 0.5, 0.32, d + 0.5), mats.istrian, cx, PIER_TOP_Y + h + 0.08, cz);
  addMesh(root, new THREE.BoxGeometry(w + 0.2, 0.55, d + 0.2), mats.istrian, cx, PIER_TOP_Y + 0.275, cz);

  // Pórtico delantero con columnas de piedra y toldo de mercado (altura 2.4m, debajo de las ventanas en y=6.6)
  const porticoZ = cz - d / 2 - 1.4;
  for (let i = 0; i < 6; i++) {
    const px = cx - 7.5 + i * 3.0;
    addMesh(root, new THREE.CylinderGeometry(0.18, 0.22, 2.4, 10), mats.istrian, px, PIER_TOP_Y + 1.2, porticoZ);
    addMesh(root, new THREE.BoxGeometry(0.55, 0.2, 0.55), mats.istrian, px, PIER_TOP_Y + 2.48, porticoZ);
  }
  // Viga frontal del pórtico + tejadillo inclinado (remata en y = 5.55, bajo el alféizar en 5.76)
  addMesh(root, new THREE.BoxGeometry(16.2, 0.28, 0.42), mats.istrian, cx, PIER_TOP_Y + 2.66, porticoZ);
  const canopy = addMesh(root, new THREE.BoxGeometry(16.4, 0.14, 1.85), mats.roof, cx, PIER_TOP_Y + 2.86, porticoZ + 0.68);
  canopy.rotation.x = -0.18;

  // Ventanas superiores con marco (alineadas con HarborLights.js en y = 6.6, z = 24.45)
  [-6.5, -3.2, 0, 3.2, 6.5].forEach((dx) => {
    addFramedWindow(root, mats, cx + dx, 6.6, cz - d / 2);
  });

  // Tejado a cuatro aguas en teja cerámica
  const roof = addMesh(root, new THREE.ConeGeometry(13.2, 3.1, 4), mats.roof, cx, PIER_TOP_Y + h + 1.65, cz);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.12, 1, 0.72);

  return root;
}

// Faro adriático clásico centrado en (27, 19) con linterna acristalada en y = 17.2.
function buildLighthouse(env, mats) {
  const x = 27;
  const z = 19;
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  // Basamento octogonal de piedra de Istria
  addMesh(g, new THREE.CylinderGeometry(2.15, 2.45, 2.6, 8), mats.istrian, 0, PIER_TOP_Y + 1.3, 0);
  // Fuste troncocónico de ladrillo
  addMesh(g, new THREE.CylinderGeometry(1.38, 1.98, 10.2, 14), mats.brick, 0, PIER_TOP_Y + 7.7, 0);

  // Anillos decorativos de piedra
  [6.6, 10.5, 14.4].forEach((ry) => {
    const r = 1.98 - ((ry - 5.3) / 10.2) * 0.6;
    addMesh(g, new THREE.TorusGeometry(r + 0.04, 0.11, 8, 16), mats.istrian, 0, ry, 0).rotation.x = Math.PI / 2;
  });

  // Puerta de acceso en la base mirando al puerto
  addMesh(g, new THREE.BoxGeometry(1.05, 1.85, 0.35), mats.timber, -1.9, PIER_TOP_Y + 1.0, 0);

  // Galería en voladizo (y = 15.5) con barandilla de hierro
  const galleryY = 15.6;
  addMesh(g, new THREE.CylinderGeometry(2.02, 1.48, 0.65, 12), mats.istrian, 0, galleryY, 0);
  addMesh(g, new THREE.TorusGeometry(1.9, 0.055, 6, 16), mats.iron, 0, galleryY + 1.05, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    addMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.85, 5), mats.iron, Math.cos(a) * 1.9, galleryY + 0.65, Math.sin(a) * 1.9);
  }

  // Cámara de la linterna centrada en y = 17.2 (donde está el SpotLight del faro)
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: 0xffd27a,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.62,
    roughness: 0.15
  });
  addMesh(g, new THREE.CylinderGeometry(1.12, 1.12, 1.75, 10), glassMat, 0, 17.15, 0, false);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addMesh(g, new THREE.CylinderGeometry(0.045, 0.045, 1.85, 6), mats.iron, Math.cos(a) * 1.14, 17.15, Math.sin(a) * 1.14);
  }

  // Cúpula de cobre patinado y pararrayos
  addMesh(g, new THREE.SphereGeometry(1.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.copper, 0, 18.0, 0);
  addMesh(g, new THREE.SphereGeometry(0.22, 8, 8), mats.copper, 0, 19.35, 0);
  addMesh(g, new THREE.CylinderGeometry(0.025, 0.045, 0.9, 6), mats.iron, 0, 19.95, 0);

  env.add(g);
}

// Bricole venecianas: haces de 3 pilotes de roble zunchados con hierro y marca de canal.
function buildBricole(env, mats) {
  const algaeMat = new THREE.MeshStandardMaterial({ color: 0x263826, roughness: 0.95 });
  const redMark = new THREE.MeshStandardMaterial({ color: 0xb83828, roughness: 0.7 });
  const greenMark = new THREE.MeshStandardMaterial({ color: 0x2b6e44, roughness: 0.7 });

  for (let i = 0; i < 6; i++) {
    const bz = -14 - i * 20;
    [-15, 15].forEach((bx) => {
      const cluster = new THREE.Group();
      const offsets = [
        [0, 0, 0],
        [0.36, 0.22, 0.06],
        [-0.34, 0.25, -0.06]
      ];
      offsets.forEach(([ox, oz, tilt]) => {
        const pile = addMesh(cluster, new THREE.CylinderGeometry(0.16, 0.23, 5.2, 8), mats.oak, ox, 1.6, oz);
        pile.rotation.z = tilt;
        // Punta biselada del pilote
        addMesh(cluster, new THREE.ConeGeometry(0.16, 0.28, 8), mats.timber, ox, 4.34, oz);
        // Collarín verdoso en la línea de flotación
        addMesh(cluster, new THREE.CylinderGeometry(0.225, 0.24, 0.75, 8), algaeMat, ox, 0.15, oz, false);
      });

      // Zunchos de hierro que atan los 3 pilotes
      [2.6, 3.6].forEach((hy) => {
        const hoop = addMesh(cluster, new THREE.TorusGeometry(0.46, 0.032, 6, 14), mats.iron, 0, hy, 0.12);
        hoop.rotation.x = Math.PI / 2;
      });

      // Tablilla de señalización de canal (rojo babor / verde estribor)
      addMesh(cluster, new THREE.BoxGeometry(0.55, 0.42, 0.08), bx < 0 ? redMark : greenMark, 0, 3.9, -0.35);

      cluster.position.set(bx, 0, bz);
      env.add(cluster);
    });
  }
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

    // Trípode metálico de la boya
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const legCurve = new THREE.LineCurve3(
        new THREE.Vector3(Math.cos(a) * 0.62, 0.85, Math.sin(a) * 0.62),
        new THREE.Vector3(Math.cos(a) * 0.18, 2.55, Math.sin(a) * 0.18)
      );
      g.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 1, 0.045, 6, false), paint));
    }

    // Plataforma superior y baliza
    addMesh(g, new THREE.CylinderGeometry(0.32, 0.32, 0.08, 10), mats.iron, 0, 2.58, 0);
    addMesh(g, new THREE.ConeGeometry(0.24, 0.45, 8), paint, 0, 2.86, 0);
    addMesh(
      g,
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff0b5, emissive: color, emissiveIntensity: 0.6 }),
      0,
      3.18,
      0,
      false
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
      // Parte superior fija a la verga (y ~ +1.37), parte inferior flamea libre
      const hang = Math.max(0, (1.38 - y) / 2.75);
      const wave = Math.sin(t * 2.8 + s.phase + z * 1.6 + hang * 2.4) * amp * hang;
      pos.setX(i, s.baseX[i] + wave);
    }
    pos.needsUpdate = true;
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

  buildPier(env, textures, mats);
  const squeroRoot = buildSquero(env, mats);
  const veleriaRoot = buildVeleria(env, textures, mats, animatedSails, disposables);
  const pescheriaRoot = buildPescheria(env, mats);
  buildLighthouse(env, mats);
  buildBricole(env, mats);
  const buoyRoots = buildBuoys(env, mats);
  const town = buildBellariaTown(env, mats, textures);

  const pickables = [squeroRoot, veleriaRoot, pescheriaRoot, ...buoyRoots];

  const lighthouseBeacon = new THREE.SpotLight(0xffe19c, 0, 140, Math.PI / 6, 0.5);
  lighthouseBeacon.position.set(27, 17.2, 19);
  lighthouseBeacon.target.position.set(0, 0, -40);
  env.add(lighthouseBeacon, lighthouseBeacon.target);

  scene.add(env);
  return { env, lighthouseBeacon, animatedSails, disposables, pickables, buoys: buoyRoots, town };
}
