import * as THREE from 'three';
import { ZONES, CLAM_BANKS_INIT } from '../data/gameData.js';

export const PIER_TOP_Y = 2.7;
const PIER_FRONT_Z = 15.0;
const PIER_WIDTH = 64;
const PIER_DEPTH = 26;
const PIER_HEIGHT = 4.2;

const ISTRIAN_STONE = 0xd6cbb8;
const PLASTER_WARM = 0xe3d1b4;
const SHUTTER_GREEN = 0x2c5243;
const IRON_DARK = 0x22262a;
const COPPER_PATINA = 0x457367;
const TIMBER_DARK = 0x4a2f1a;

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
  const cx = -16;
  const cz = 30;
  const w = 15;
  const h = 5.2;
  const d = 12;

  // Muros de ladrillo sobre zócalo de piedra
  addMesh(env, new THREE.BoxGeometry(w + 0.24, 0.75, d + 0.24), mats.istrian, cx, PIER_TOP_Y + 0.375, cz);
  addMesh(env, new THREE.BoxGeometry(w, h, d), mats.brick, cx, PIER_TOP_Y + h / 2, cz);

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
  env.add(roof);

  // Cumbrera de teja y vigas de alero
  addMesh(env, new THREE.BoxGeometry(w + overhang * 2 + 0.1, 0.22, 0.35), mats.istrian, cx, PIER_TOP_Y + h + ridgeH, cz);
  for (let rx = -7; rx <= 7; rx += 2.3) {
    addMesh(env, new THREE.BoxGeometry(0.18, 0.2, d + overhang * 2), mats.timber, cx + rx, PIER_TOP_Y + h - 0.12, cz);
  }

  // Chimenea veneciana de embudo
  addMesh(env, new THREE.BoxGeometry(0.75, 2.2, 0.75), mats.brick, cx - 5.2, PIER_TOP_Y + h + 2.1, cz + 2.8);
  addMesh(env, new THREE.CylinderGeometry(0.62, 0.38, 0.75, 8), mats.istrian, cx - 5.2, PIER_TOP_Y + h + 3.45, cz + 2.8);

  // Portón de madera del astillero en planta baja (y = 2.7..5.1, debajo de las ventanas altas)
  addMesh(env, new THREE.BoxGeometry(3.2, 2.4, 0.22), mats.timber, cx - 4.5, PIER_TOP_Y + 1.2, cz - d / 2 - 0.05);

  // Marcos de ventanas altas alineados con HarborLights.js (y = 6.4, z = 23.95)
  [-4.5, -1.5, 1.5, 4.5].forEach((dx) => {
    addFramedWindow(env, mats, cx + dx, 6.4, cz - d / 2);
  });

  // Grada de madera (scalo) y troncos apilados frente al astillero
  for (let i = 0; i < 6; i++) {
    addMesh(env, new THREE.BoxGeometry(3.4, 0.16, 0.28), mats.timber, cx - 4.8, PIER_TOP_Y + 0.1, 22.8 - i * 1.15);
  }
  [-1.2, 1.2].forEach((ox) => {
    addMesh(env, new THREE.BoxGeometry(0.24, 0.2, 7.2), mats.oak, cx - 4.8 + ox, PIER_TOP_Y + 0.2, 19.8);
  });
}

// Lonja / Pescheria veneciana: planta baja porticada con arcos, planta alta revocada y tejado a cuatro aguas.
function buildPescheria(env, mats) {
  const cx = 14;
  const cz = 30;
  const w = 18;
  const h = 5.6;
  const d = 11;

  // Cuerpo principal
  addMesh(env, new THREE.BoxGeometry(w, h, d), mats.plaster, cx, PIER_TOP_Y + h / 2, cz);

  // Cornisa superior y zócalo
  addMesh(env, new THREE.BoxGeometry(w + 0.5, 0.32, d + 0.5), mats.istrian, cx, PIER_TOP_Y + h + 0.08, cz);
  addMesh(env, new THREE.BoxGeometry(w + 0.2, 0.55, d + 0.2), mats.istrian, cx, PIER_TOP_Y + 0.275, cz);

  // Pórtico delantero con columnas de piedra y toldo de mercado (altura 2.4m, debajo de las ventanas en y=6.6)
  const porticoZ = cz - d / 2 - 1.4;
  for (let i = 0; i < 6; i++) {
    const px = cx - 7.5 + i * 3.0;
    addMesh(env, new THREE.CylinderGeometry(0.18, 0.22, 2.4, 10), mats.istrian, px, PIER_TOP_Y + 1.2, porticoZ);
    addMesh(env, new THREE.BoxGeometry(0.55, 0.2, 0.55), mats.istrian, px, PIER_TOP_Y + 2.48, porticoZ);
  }
  // Viga frontal del pórtico + tejadillo inclinado (remata en y = 5.55, bajo el alféizar en 5.76)
  addMesh(env, new THREE.BoxGeometry(16.2, 0.28, 0.42), mats.istrian, cx, PIER_TOP_Y + 2.66, porticoZ);
  const canopy = addMesh(env, new THREE.BoxGeometry(16.4, 0.14, 1.85), mats.roof, cx, PIER_TOP_Y + 2.86, porticoZ + 0.68);
  canopy.rotation.x = -0.18;

  // Ventanas superiores con marco (alineadas con HarborLights.js en y = 6.6, z = 24.45)
  [-6.5, -3.2, 0, 3.2, 6.5].forEach((dx) => {
    addFramedWindow(env, mats, cx + dx, 6.6, cz - d / 2);
  });

  // Tejado a cuatro aguas en teja cerámica
  const roof = addMesh(env, new THREE.ConeGeometry(13.2, 3.1, 4), mats.roof, cx, PIER_TOP_Y + h + 1.65, cz);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.12, 1, 0.72);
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
  const addBuoy = (x, z, color) => {
    const g = new THREE.Group();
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
  };

  Object.values(ZONES).forEach((z, i) => addBuoy(z.x, z.z, [0x4caf50, 0xff9800, 0xe53935][i]));
  CLAM_BANKS_INIT.forEach((c) => addBuoy(c.x, c.z, 0x00bcd4));
}

export function buildHarborEnvironment(scene, textures) {
  const env = new THREE.Group();
  const mats = {
    stone: new THREE.MeshStandardMaterial({ map: textures.stoneTex, roughness: 0.88 }),
    brick: new THREE.MeshStandardMaterial({ map: textures.brickTex, roughness: 0.85 }),
    roof: new THREE.MeshStandardMaterial({ map: textures.roofTex, roughness: 0.82 }),
    oak: new THREE.MeshStandardMaterial({ map: textures.oakTex.map, roughness: 0.9 }),
    larch: new THREE.MeshStandardMaterial({ map: textures.larchTex.map, roughness: 0.85 }),
    istrian: new THREE.MeshStandardMaterial({ color: ISTRIAN_STONE, roughness: 0.82 }),
    plaster: new THREE.MeshStandardMaterial({ color: PLASTER_WARM, roughness: 0.84 }),
    shutter: new THREE.MeshStandardMaterial({ color: SHUTTER_GREEN, roughness: 0.78 }),
    iron: new THREE.MeshStandardMaterial({ color: IRON_DARK, metalness: 0.75, roughness: 0.42 }),
    copper: new THREE.MeshStandardMaterial({ color: COPPER_PATINA, metalness: 0.55, roughness: 0.48 }),
    timber: new THREE.MeshStandardMaterial({ color: TIMBER_DARK, roughness: 0.86 })
  };

  buildPier(env, textures, mats);
  buildSquero(env, mats);
  buildPescheria(env, mats);
  buildLighthouse(env, mats);
  buildBricole(env, mats);
  buildBuoys(env, mats);

  const lighthouseBeacon = new THREE.SpotLight(0xffe19c, 0, 140, Math.PI / 6, 0.5);
  lighthouseBeacon.position.set(27, 17.2, 19);
  lighthouseBeacon.target.position.set(0, 0, -40);
  env.add(lighthouseBeacon, lighthouseBeacon.target);

  scene.add(env);
  return { env, lighthouseBeacon };
}
