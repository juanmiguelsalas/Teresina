import * as THREE from 'three';
import { DECK_Y, hullBeamAt, hullSheerAt, hullSurfaceX, hullSlopeY } from './BragozzoBuilder.js';

const SMOKE_COUNT = 22;
const SMOKE_LIFE = 2.4;
const SMOKE_RATE = 9;
// Coincide exactamente con la boca del tubo de escape en BragozzoBuilder.js
const STACK_LOCAL = new THREE.Vector3(-0.84, DECK_Y + 2.42, 2.45);
const ERA_HOTEL = 2;
const ERA_DREDGE = 3;

const CABIN_Z = 2.58;
const CABIN_W = 1.44;
const CABIN_H = 1.32;
const CABIN_L = 1.46;

// Colores por era: [timonera, techo, ribete del casco]
const ERA_PAINT = [
  [0x8a5a30, 0x4a3320, 0x1d4b63],
  [0x8a5a30, 0x4a3320, 0x7a3b22],
  [0xe6e2d6, 0x2f5f8f, 0x264a7a],
  [0x7a8791, 0x3a4249, 0xc24a1a]
];

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });

function place(parent, mesh, x, y, z) {
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// Timonera con techo biselado, ventanas translúcidas con rueda de timón interior y pasamanos.
function buildWheelhouse(mats) {
  const g = new THREE.Group();
  const trim = std(0x3a2515, { roughness: 0.75 });
  const glass = std(0x162733, { roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.58 });
  const brass = std(0xc89b3c, { metalness: 0.8, roughness: 0.3 });
  const interiorMat = std(0x281c14, { roughness: 0.9 });

  // Cuerpo principal asentado sobre la cubierta
  place(g, new THREE.Mesh(new THREE.BoxGeometry(CABIN_W, CABIN_H, CABIN_L), mats.cabin), 0, DECK_Y + CABIN_H / 2, CABIN_Z);

  // Pilastras de esquina para relieve arquitectónico
  [-CABIN_W / 2, CABIN_W / 2].forEach((cx) => {
    [-CABIN_L / 2, CABIN_L / 2].forEach((cz) => {
      place(g, new THREE.Mesh(new THREE.BoxGeometry(0.08, CABIN_H + 0.02, 0.08), trim), cx, DECK_Y + CABIN_H / 2, CABIN_Z + cz);
    });
  });

  // Techo biselado con visera y pasamanos laterales de madera
  const roofY = DECK_Y + CABIN_H + 0.06;
  const roofW = CABIN_W + 0.24;
  const roofL = CABIN_L + 0.32;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-roofW / 2, -roofL / 2);
  roofShape.lineTo(roofW / 2, -roofL / 2);
  roofShape.lineTo(roofW / 2, roofL / 2);
  roofShape.lineTo(-roofW / 2, roofL / 2);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2
  });
  roofGeo.rotateX(Math.PI / 2);
  const roof = place(g, new THREE.Mesh(roofGeo, mats.roof), 0, roofY + 0.04, CABIN_Z - 0.04);
  roof.rotation.x = 0.035;

  [-roofW / 2 + 0.14, roofW / 2 - 0.14].forEach((rx) => {
    const rail = place(g, new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, roofL - 0.28, 6), trim), rx, roofY + 0.14, CABIN_Z - 0.04);
    rail.rotation.x = Math.PI / 2 + 0.035;
    [-0.48, 0.48].forEach((rz) => {
      place(g, new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 6), brass), rx, roofY + 0.08, CABIN_Z - 0.04 + rz);
    });
  });

  // Moldura de visera delantera
  place(g, new THREE.Mesh(new THREE.BoxGeometry(CABIN_W + 0.26, 0.05, 0.08), trim), 0, roofY - 0.01, CABIN_Z - CABIN_L / 2 - 0.18);

  // Rueda de timón interior visible por las ventanas frontales
  const wheelZ = CABIN_Z - CABIN_L / 2 + 0.28;
  const wheelY = DECK_Y + 0.84;
  place(g, new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.24), interiorMat), 0, DECK_Y + 0.56, wheelZ - 0.06);
  const wheelRing = place(g, new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 12), trim), 0, wheelY, wheelZ + 0.08);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 5), brass);
    spoke.rotation.z = (i * Math.PI) / 4;
    wheelRing.add(spoke);
  }

  // Ventana frontal dividida en 3 hojas con marco de madera
  const frontZ = CABIN_Z - CABIN_L / 2 - 0.015;
  const winY = DECK_Y + 0.88;
  place(g, new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.48, 0.045), trim), 0, winY, frontZ);
  place(g, new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.38, 0.055), glass), 0, winY, frontZ - 0.005);
  [-0.36, 0.36].forEach((mx) => {
    place(g, new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.065), trim), mx, winY, frontZ - 0.008);
  });

  // Ventanas laterales con marco
  [-1, 1].forEach((side) => {
    const sx = side * (CABIN_W / 2 + 0.015);
    place(g, new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.92), trim), sx, winY, CABIN_Z - 0.08);
    place(g, new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.82), glass), sx + side * 0.004, winY, CABIN_Z - 0.08);
    place(g, new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.4, 0.045), trim), sx + side * 0.006, winY, CABIN_Z - 0.08);
  });

  // Salvavidas circular en el costado de estribor con cintas blancas
  const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 16), std(0xd94e2a, { roughness: 0.6 }));
  buoy.rotation.y = Math.PI / 2;
  place(g, buoy, CABIN_W / 2 + 0.065, DECK_Y + 0.45, CABIN_Z + 0.28);

  // Bitácora y foco de cubierta en latón sobre el techo
  place(g, new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 8), brass), 0, roofY + 0.14, CABIN_Z - 0.35);
  const lamp = place(g, new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.16, 10), brass), -0.34, roofY + 0.16, CABIN_Z - 0.56);
  lamp.rotation.x = Math.PI / 2;

  return g;
}

// Era III: toldo anclado a la regala exacta, mástil de radio, defensas ajustadas al casco y luces.
function buildHotelKit(mats) {
  const g = new THREE.Group();
  const postMat = std(0xb9b6ad, { metalness: 0.65, roughness: 0.35 });
  const brass = std(0xc59a3d, { metalness: 0.8, roughness: 0.3 });
  const ropeMat = std(0x6b563a, { roughness: 0.95 });

  // Toldo de popa con puntales anclados a la regala real (nunca flotan fuera del casco)
  const zFore = 3.38;
  const zAft = 4.42;
  // Despeje suficiente sobre la cámara de caña (y = 2.75) para evitar clipping de near plane.
  const awningY = DECK_Y + 2.38;
  const wFore = hullBeamAt(zFore) * 2 - 0.14;
  const wAft = hullBeamAt(zAft) * 2 - 0.14;

  // Lona trapezoidal ajustada a la manga de popa
  const awnShape = new THREE.Shape();
  awnShape.moveTo(-wFore / 2, 0);
  awnShape.lineTo(wFore / 2, 0);
  awnShape.lineTo(wAft / 2, zAft - zFore);
  awnShape.lineTo(-wAft / 2, zAft - zFore);
  awnShape.closePath();

  const awnGeo = new THREE.ExtrudeGeometry(awnShape, { depth: 0.045, bevelEnabled: false });
  awnGeo.rotateX(Math.PI / 2);
  const awning = place(g, new THREE.Mesh(awnGeo, mats.awning), 0, awningY, zFore);
  awning.rotation.x = -0.04;

  // 4 puntales metálicos desde la regala exacta hasta las esquinas del toldo
  [
    [zFore + 0.05, wFore / 2 - 0.04],
    [zAft - 0.05, wAft / 2 - 0.04]
  ].forEach(([pz, halfW]) => {
    const baseY = hullSheerAt(pz);
    const h = awningY - baseY;
    [-1, 1].forEach((side) => {
      place(g, new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, h, 8), postMat), side * halfW, baseY + h / 2, pz);
    });
  });

  // Travesaños longitudinales bajo el toldo
  [-1, 1].forEach((side) => {
    const railCurve = new THREE.LineCurve3(
      new THREE.Vector3(side * (wFore / 2 - 0.04), awningY - 0.02, zFore + 0.05),
      new THREE.Vector3(side * (wAft / 2 - 0.04), awningY - 0.06, zAft - 0.05)
    );
    g.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 1, 0.022, 6, false), postMat));
  });

  // Antena de radio con cruceta sobre el techo de la timonera (solo visible con timonera/motor)
  const antenna = new THREE.Group();
  const roofTopY = DECK_Y + CABIN_H + 0.12;
  const antX = 0.48;
  const antZ = CABIN_Z - 0.1;
  place(antenna, new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 2.05, 8), postMat), antX, roofTopY + 1.02, antZ);
  place(antenna, new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.65, 6), postMat), antX, roofTopY + 1.55, antZ).rotation.z = Math.PI / 2;
  const tip = place(
    antenna,
    new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), std(0xff3b30, { emissive: 0xff3b30, emissiveIntensity: 1 })),
    antX,
    roofTopY + 2.08,
    antZ
  );
  g.add(antenna);

  // Defensas de neumático apoyadas exactamente sobre la curvatura del costado
  const tireMat = std(0x18191b, { roughness: 0.94 });
  [-1.65, 0.45, 2.45].forEach((fz) => {
    const fy = 0.88;
    const surfX = hullSurfaceX(fz, fy) + 0.075;
    const slope = hullSlopeY(fz);
    const sheerY = hullSheerAt(fz);

    [-1, 1].forEach((side) => {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.068, 8, 14), tireMat);
      tire.rotation.y = Math.PI / 2 + side * slope;
      place(g, tire, side * surfX, fy, fz);

      // Cabo de sujeción a la regala
      const lanyard = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, sheerY - fy, 5), ropeMat);
      place(g, lanyard, side * (surfX - 0.03), (sheerY + fy) / 2, fz);
    });
  });

  // Luces de posición con carcasa de latón sobre la regala de proa
  const lampZ = -2.25;
  const lampX = hullBeamAt(lampZ) - 0.02;
  const lampY = hullSheerAt(lampZ) + 0.12;

  const makeNavLamp = (side, mat) => {
    const housing = new THREE.Group();
    housing.position.set(side * lampX, lampY, lampZ);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.2), brass);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mat);
    lens.position.set(side * 0.04, 0, -0.08);
    housing.add(hood, lens);
    g.add(housing);
    return lens;
  };

  const port = makeNavLamp(-1, mats.portLamp);
  const star = makeNavLamp(1, mats.starLamp);
  return { group: g, lamps: [port, star], tip, antenna };
}

// Era IV: pórtico en A, jaula turbosoffiante detallada, bomba centrífuga y manguera curva sin colisiones.
function buildDredgeKit() {
  const g = new THREE.Group();
  const steel = std(0x52606b, { metalness: 0.78, roughness: 0.38 });
  const darkSteel = std(0x282d33, { metalness: 0.82, roughness: 0.42 });
  const orange = std(0xc95a1e, { metalness: 0.35, roughness: 0.5 });
  const hoseMat = std(0x274c5e, { roughness: 0.55 });

  // Pórtico en A montado en cubierta de proa (z = -3.15, dentro de hullBeamAt = 1.21)
  const gantryZ = -3.15;
  const legSpread = 0.86;
  const topY = DECK_Y + 2.48;

  [-1, 1].forEach((side) => {
    // Placa base atornillada a cubierta
    place(g, new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.28), darkSteel), side * legSpread, DECK_Y + 0.04, gantryZ);

    const legCurve = new THREE.LineCurve3(
      new THREE.Vector3(side * legSpread, DECK_Y + 0.05, gantryZ),
      new THREE.Vector3(side * 0.32, topY, gantryZ)
    );
    const leg = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 1, 0.065, 8, false), steel);
    leg.castShadow = true;
    g.add(leg);

    // Tornapunta trasera de refuerzo hacia cubierta
    const braceCurve = new THREE.LineCurve3(
      new THREE.Vector3(side * 0.55, DECK_Y + 1.45, gantryZ),
      new THREE.Vector3(side * 0.82, DECK_Y + 0.06, gantryZ + 0.65)
    );
    g.add(new THREE.Mesh(new THREE.TubeGeometry(braceCurve, 1, 0.036, 6, false), steel));
  });

  // Travesaño superior + tambor de maquinilla hidráulica
  place(g, new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.18), steel), 0, topY, gantryZ);
  const winchDrum = place(g, new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 12), darkSteel), 0, topY + 0.18, gantryZ);
  winchDrum.rotation.z = Math.PI / 2;

  // Pescante voladizo hacia estribor para suspender la jaula fuera del casco
  const boomCurve = new THREE.LineCurve3(
    new THREE.Vector3(0.32, topY, gantryZ),
    new THREE.Vector3(2.05, topY + 0.12, -2.65)
  );
  g.add(new THREE.Mesh(new THREE.TubeGeometry(boomCurve, 1, 0.055, 8, false), steel));

  // Jaula de dragado hidráulica (turbosoffiante) fuera de la manga máxima (x = 2.05)
  const cage = new THREE.Group();
  cage.position.set(2.05, 0.34, -2.65);

  // Patines inferiores y bandeja base
  place(cage, new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.92), orange), 0, -0.22, 0);
  [-0.52, 0.52].forEach((sx) => {
    place(cage, new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 1.08), darkSteel), sx, -0.27, 0);
  });

  // Estructura de rejilla de acero (barrotes reales en lugar de wireframe)
  [-0.55, 0.55].forEach((px) => {
    [-0.44, 0.44].forEach((pz) => {
      place(cage, new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.05), orange), px, 0, pz);
    });
  });
  for (let i = -3; i <= 3; i++) {
    place(cage, new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.44, 0.025), steel), i * 0.16, 0, -0.44);
    place(cage, new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.44, 0.025), steel), i * 0.16, 0, 0.44);
  }
  place(cage, new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.96), orange), 0, 0.24, 0);

  // Barra frontal de inyectores de agua a presión
  const jetBar = place(cage, new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.16, 8), darkSteel), 0, -0.14, -0.52);
  jetBar.rotation.z = Math.PI / 2;

  g.add(cage);

  // Cadenas de suspensión desde el voladizo hasta la jaula
  [-0.36, 0.36].forEach((dz) => {
    const chainCurve = new THREE.LineCurve3(
      new THREE.Vector3(2.05, topY + 0.1, -2.65),
      new THREE.Vector3(2.05, 0.58, -2.65 + dz)
    );
    g.add(new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 1, 0.018, 5, false), darkSteel));
  });

  // Bomba centrífuga en pasillo de babor (entre escotilla z=0.94 y timonera z=1.85)
  const pumpX = -1.0;
  const pumpZ = 1.38;
  place(g, new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.48), darkSteel), pumpX, DECK_Y + 0.05, pumpZ);
  const pumpBody = place(g, new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 12), steel), pumpX, DECK_Y + 0.28, pumpZ);
  pumpBody.rotation.z = Math.PI / 2;
  place(g, new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 10), orange), pumpX + 0.22, DECK_Y + 0.28, pumpZ).rotation.z = Math.PI / 2;

  // Manguera flexible curvada por el pasillo de babor (rodea la escotilla y el palo sin atravesarlos)
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(pumpX, DECK_Y + 0.42, pumpZ - 0.14),
    new THREE.Vector3(-1.14, DECK_Y + 0.2, 0.5),
    new THREE.Vector3(-1.14, DECK_Y + 0.2, -1.1),
    new THREE.Vector3(-0.92, DECK_Y + 0.24, -2.7),
    new THREE.Vector3(0.45, DECK_Y + 0.35, -3.45),
    new THREE.Vector3(1.52, hullSheerAt(-2.9) + 0.12, -2.95),
    new THREE.Vector3(2.05, 0.35, -3.15)
  ]);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 36, 0.09, 10, false), hoseMat);
  hose.castShadow = true;
  g.add(hose);

  return { group: g, cage };
}

/**
 * Mejoras visibles del barco por era: timonera, toldo y antena, y el
 * aparejo de dragado. El humo del escape sale de la chimenea del motor.
 *
 *   Era I  vela pura         Era II  timonera + motor
 *   Era III toldo, antena    Era IV  caballete + jaula + manguera
 */
export function buildEraKit(rig) {
  const mats = {
    cabin: std(ERA_PAINT[0][0]),
    roof: std(ERA_PAINT[0][1]),
    awning: new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.9, side: THREE.DoubleSide }),
    portLamp: std(0x330000, { emissive: 0xff2a1a, emissiveIntensity: 0 }),
    starLamp: std(0x003300, { emissive: 0x2aff5a, emissiveIntensity: 0 })
  };

  const wheelhouse = buildWheelhouse(mats);
  const hotel = buildHotelKit(mats);
  const dredge = buildDredgeKit();
  [wheelhouse, hotel.group, dredge.group].forEach((g) => {
    g.visible = false;
    rig.group.add(g);
  });

  return { mats, wheelhouse, hotel, dredge, rig };
}

export function applyEra(kit, eraIdx, ship) {
  const paint = ERA_PAINT[Math.min(ERA_PAINT.length - 1, Math.max(0, eraIdx))];
  kit.mats.cabin.color.setHex(paint[0]);
  kit.mats.roof.color.setHex(paint[1]);
  kit.rig.trimMat.color.setHex(paint[2]);

  kit.wheelhouse.visible = ship.hasMotor;
  kit.hotel.group.visible = eraIdx >= ERA_HOTEL;
  if (kit.hotel.antenna) {
    kit.hotel.antenna.visible = ship.hasMotor;
  }
  kit.dredge.group.visible = eraIdx >= ERA_DREDGE;

  // Con draga y motor, se arría todo el aparejo de proa (vela, entena y botavara).
  if (kit.rig.sails[0]?.pivot) {
    kit.rig.sails[0].pivot.visible = eraIdx < ERA_DREDGE;
  } else if (kit.rig.sails[0]?.mesh) {
    kit.rig.sails[0].mesh.visible = eraIdx < ERA_DREDGE;
  }
  if (kit.rig.glbSails?.[0]) {
    kit.rig.glbSails[0].visible = eraIdx < ERA_DREDGE;
  }
}

// Luces de posición y baliza de antena: se encienden de noche.
export function updateEraLights(kit, lamps) {
  if (!kit.hotel.group.visible) {
    return;
  }
  kit.mats.portLamp.emissiveIntensity = lamps * 3;
  kit.mats.starLamp.emissiveIntensity = lamps * 3;
  if (kit.hotel.tip?.material) {
    kit.hotel.tip.material.emissiveIntensity = lamps * 2;
  }
}

/** Humo del escape: sprites que suben, crecen y se desvanecen. */
export class ExhaustSmoke {
  constructor(scene) {
    this.scene = scene;
    this.acc = 0;
    this.cursor = 0;
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
    g.addColorStop(0, 'rgba(210,210,210,0.9)');
    g.addColorStop(1, 'rgba(210,210,210,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    this.tex = new THREE.CanvasTexture(c);

    this.puffs = Array.from({ length: SMOKE_COUNT }, () => {
      const mat = new THREE.SpriteMaterial({
        map: this.tex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        color: 0x8a8a8a
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      scene.add(sprite);
      return { sprite, age: SMOKE_LIFE, vx: 0, vz: 0 };
    });
    this.world = new THREE.Vector3();
  }

  update(dt, rig, speed, active, wind) {
    if (active) {
      this.acc += dt * SMOKE_RATE * (0.4 + Math.min(1, Math.abs(speed) / 10));
    }
    while (this.acc >= 1) {
      this.acc -= 1;
      const p = this.puffs[this.cursor];
      this.cursor = (this.cursor + 1) % SMOKE_COUNT;
      this.world.copy(STACK_LOCAL);
      rig.group.localToWorld(this.world);
      p.sprite.position.copy(this.world);
      p.age = 0;
      p.vx = wind.x * 1.4 + (Math.random() - 0.5) * 0.4;
      p.vz = wind.z * 1.4 + (Math.random() - 0.5) * 0.4;
    }

    this.puffs.forEach((p) => {
      p.age += dt;
      const live = p.age < SMOKE_LIFE;
      p.sprite.visible = live;
      if (!live) {
        return;
      }
      const u = p.age / SMOKE_LIFE;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += (1.1 - u * 0.5) * dt;
      p.sprite.position.z += p.vz * dt;
      p.sprite.scale.setScalar(0.4 + u * 1.6);
      p.sprite.material.opacity = 0.4 * (1 - u);
    });
  }

  dispose() {
    this.puffs.forEach((p) => {
      this.scene.remove(p.sprite);
      p.sprite.material.dispose();
    });
    this.tex.dispose();
  }
}
