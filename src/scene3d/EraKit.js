import * as THREE from 'three';

const DECK_Y = 0.86;
const SMOKE_COUNT = 22;
const SMOKE_LIFE = 2.4;
const SMOKE_RATE = 9;
const STACK_LOCAL = new THREE.Vector3(-0.55, 2.85, 2.3);
const ERA_HOTEL = 2;
const ERA_DREDGE = 3;

// Colores por era: [timonera, techo, ribete del casco]
const ERA_PAINT = [
  [0x8a5a30, 0x4a3320, 0x1d4b63],
  [0x8a5a30, 0x4a3320, 0x7a3b22],
  [0xe6e2d6, 0x2f5f8f, 0x264a7a],
  [0x7a8791, 0x3a4249, 0xc24a1a]
];

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });

function add(parent, mesh, x, y, z) {
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildWheelhouse(mats) {
  const g = new THREE.Group();
  add(g, new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.7), mats.cabin), 0, DECK_Y + 0.55, 2.5);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.9), mats.roof), 0, DECK_Y + 1.15, 2.5);

  const glass = std(0x1b2a33, { roughness: 0.15, metalness: 0.4 });
  add(g, new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 0.04), glass), 0, DECK_Y + 0.72, 1.64);
  [-0.76, 0.76].forEach((x) => add(g, new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.8), glass), x, DECK_Y + 0.72, 2.3));
  return g;
}

// Era III: toldo, antena de radio, defensas de neumático y luces de posición.
function buildHotelKit(mats) {
  const g = new THREE.Group();

  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 2.3), mats.awning);
  awning.position.set(0, DECK_Y + 2.1, 3.6);
  awning.rotation.x = -0.08;
  awning.castShadow = true;
  g.add(awning);

  const postMat = std(0xb9b6ad, { metalness: 0.6 });
  [[-1.1, 2.7], [1.1, 2.7], [-1.1, 4.4], [1.1, 4.4]].forEach(([x, z]) => {
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 6), postMat), x, DECK_Y + 1.1, z);
  });

  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 2.2, 5), postMat), 0.5, DECK_Y + 2.35, 2.2);
  const tip = add(g, new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), std(0xff3b30, { emissive: 0xff3b30, emissiveIntensity: 1 })), 0.5, DECK_Y + 3.5, 2.2);

  const tire = std(0x151515, { roughness: 0.95 });
  [-1.45, 1.45].forEach((x) => [-1.4, 0.6, 2.6].forEach((z) => {
    const t = add(g, new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.07, 6, 12), tire), x, 0.95, z);
    t.rotation.y = Math.PI / 2;
  }));

  const port = add(g, new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mats.portLamp), -1.38, 1.4, -2.2);
  const star = add(g, new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mats.starLamp), 1.38, 1.4, -2.2);
  return { group: g, lamps: [port, star], tip };
}

// Era IV: caballete, jaula de dragado hidráulica y manguera del turbosoplante.
function buildDredgeKit() {
  const g = new THREE.Group();
  const steel = std(0x5b6770, { metalness: 0.75, roughness: 0.4 });
  const orange = std(0xd2691e, { metalness: 0.3 });

  [-0.9, 0.9].forEach((x) => {
    const leg = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 6), steel), x * 0.6, DECK_Y + 1.3, -3.0);
    leg.rotation.z = -x * 0.22;
  });
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.14), steel), 0, DECK_Y + 2.62, -3.0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 8), steel), 0, DECK_Y + 2.8, -3.0).rotation.z = Math.PI / 2;

  const cage = add(g, new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 1.0), new THREE.MeshStandardMaterial({ color: 0xd2691e, wireframe: true })), 1.95, 0.3, -2.4);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 1.0), orange), 1.95, 0.08, -2.4);

  const chain = std(0x2a2d30, { metalness: 0.8 });
  [-0.5, 0.5].forEach((dz) => {
    const c = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 4), chain), 1.2, 1.5, -3.0 + dz * 0.4);
    c.rotation.z = -0.38;
  });

  const hose = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 4.2, 10), std(0x2f5568, { roughness: 0.55 })), -0.95, DECK_Y + 0.28, -0.4);
  hose.rotation.x = Math.PI / 2;
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.7, 12), steel), -0.95, DECK_Y + 0.4, 2.0);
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
  [wheelhouse, hotel.group, dredge.group].forEach((g) => { g.visible = false; rig.group.add(g); });

  return { mats, wheelhouse, hotel, dredge, rig };
}

export function applyEra(kit, eraIdx, ship) {
  const paint = ERA_PAINT[Math.min(ERA_PAINT.length - 1, Math.max(0, eraIdx))];
  kit.mats.cabin.color.setHex(paint[0]);
  kit.mats.roof.color.setHex(paint[1]);
  kit.rig.trimMat.color.setHex(paint[2]);

  kit.wheelhouse.visible = ship.hasMotor;
  kit.hotel.group.visible = eraIdx >= ERA_HOTEL;
  kit.dredge.group.visible = eraIdx >= ERA_DREDGE;

  // Con draga y motor, la vela de proa se arría
  kit.rig.sails[0].mesh.visible = eraIdx < ERA_DREDGE;
}

// Luces de posición y baliza de antena: se encienden de noche.
export function updateEraLights(kit, lamps) {
  if (!kit.hotel.group.visible) { return; }
  kit.mats.portLamp.emissiveIntensity = lamps * 3;
  kit.mats.starLamp.emissiveIntensity = lamps * 3;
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
      const mat = new THREE.SpriteMaterial({ map: this.tex, transparent: true, opacity: 0, depthWrite: false, color: 0x8a8a8a });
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
      if (!live) { return; }
      const u = p.age / SMOKE_LIFE;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += (1.1 - u * 0.5) * dt;
      p.sprite.position.z += p.vz * dt;
      p.sprite.scale.setScalar(0.4 + u * 1.6);
      p.sprite.material.opacity = 0.4 * (1 - u);
    });
  }

  dispose() {
    this.puffs.forEach((p) => { this.scene.remove(p.sprite); p.sprite.material.dispose(); });
    this.tex.dispose();
  }
}
