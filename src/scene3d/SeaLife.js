import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ZONES } from '../data/gameData.js';
import { getOceanHeightJS } from './OceanShader.js';

const GULL_COUNT = 14;
const GULLS_CALM = 7;
const GULL_ORBIT_MIN = 14;
const GULL_ORBIT_MAX = 34;
const GULL_FOLLOW_RATE = 1.1;
const PORT_CENTER = { x: 0, z: 22 };
const BANK_ALT = 7;
const FREE_ALT = 14;
const SCHOOL_FISH_COUNT = 70;
const SCHOOL_RADIUS = 7.2;
const SCHOOL_BOOST = 1.25;
const SCHOOL_MAX_FORCE = 2;
const FISH_WIGGLE_FREQ = 9.5;
const FISH_WIGGLE_AMP = 0.2;
const DOLPHIN_COUNT = 2;
const DOLPHIN_JUMPS = 3;
const JUMP_DURATION = 1.7;
const JUMP_HEIGHT = 2.6;
const DOLPHIN_SPEED = 8;
const DOLPHIN_DELAY_MIN = 18;
const DOLPHIN_DELAY_SPAN = 30;
const SEA_PHASE = 'mar';

// Normaliza atributos para fusionar varias geometrías en un solo BufferGeometry.
function prepForMerge(geo) {
  const out = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!out.attributes.normal) {
    out.computeVertexNormals();
  }
  for (const attr of Object.keys(out.attributes)) {
    if (attr !== 'position' && attr !== 'normal') {
      out.deleteAttribute(attr);
    }
  }
  return out;
}

// Geometría 3D de pez fusiforme con aleta dorsal y cola ahorquillada (proa en -Z).
export function createFishGeometry() {
  const profile = [
    new THREE.Vector2(0.001, -0.34),
    new THREE.Vector2(0.055, -0.26),
    new THREE.Vector2(0.105, -0.1),
    new THREE.Vector2(0.095, 0.08),
    new THREE.Vector2(0.052, 0.21),
    new THREE.Vector2(0.022, 0.3)
  ];
  const body = new THREE.LatheGeometry(profile, 8);
  body.rotateX(Math.PI / 2);
  body.scale(0.46, 0.9, 1);

  // Cola ahorquillada vertical
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0.26, 0.022);
  tailShape.lineTo(0.45, 0.13);
  tailShape.lineTo(0.39, 0);
  tailShape.lineTo(0.45, -0.13);
  tailShape.lineTo(0.26, -0.022);
  tailShape.closePath();
  const tail = new THREE.ExtrudeGeometry(tailShape, { depth: 0.022, bevelEnabled: false });
  tail.translate(0, 0, -0.011);
  tail.rotateY(-Math.PI / 2);

  // Aleta dorsal pequeña
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(-0.08, 0.075);
  dorsalShape.quadraticCurveTo(0.02, 0.16, 0.1, 0.13);
  dorsalShape.lineTo(0.08, 0.065);
  dorsalShape.closePath();
  const dorsal = new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.018, bevelEnabled: false });
  dorsal.translate(0, 0, -0.009);
  dorsal.rotateY(-Math.PI / 2);

  const parts = [prepForMerge(body), prepForMerge(tail), prepForMerge(dorsal)];
  body.dispose();
  tail.dispose();
  dorsal.dispose();

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

// Geometrías esculpidas de ala interior, punta primaria y abanico caudal de gaviota.
function createGullWingGeos() {
  const innerShape = new THREE.Shape();
  innerShape.moveTo(0, -0.18);
  innerShape.quadraticCurveTo(0.38, -0.21, 0.74, -0.14);
  innerShape.lineTo(0.74, 0.15);
  innerShape.quadraticCurveTo(0.36, 0.22, 0, 0.18);
  innerShape.closePath();
  const inner = new THREE.ExtrudeGeometry(innerShape, { depth: 0.032, bevelEnabled: false });
  inner.rotateX(Math.PI / 2);
  inner.translate(0, 0.016, 0);

  const outerShape = new THREE.Shape();
  outerShape.moveTo(0, -0.14);
  outerShape.quadraticCurveTo(0.42, -0.1, 0.76, 0.05);
  outerShape.quadraticCurveTo(0.36, 0.14, 0, 0.15);
  outerShape.closePath();
  const outer = new THREE.ExtrudeGeometry(outerShape, { depth: 0.024, bevelEnabled: false });
  outer.rotateX(Math.PI / 2);
  outer.translate(0, 0.012, 0);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.07, 0);
  tailShape.lineTo(-0.22, 0.34);
  tailShape.quadraticCurveTo(0, 0.39, 0.22, 0.34);
  tailShape.lineTo(0.07, 0);
  tailShape.closePath();
  const tail = new THREE.ExtrudeGeometry(tailShape, { depth: 0.024, bevelEnabled: false });
  tail.rotateX(Math.PI / 2);
  tail.translate(0, 0.012, 0);

  return { inner, outer, tail };
}

function createGullAssets() {
  const wingGeos = createGullWingGeos();
  return {
    bodyMat: new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.78 }),
    mantleMat: new THREE.MeshStandardMaterial({ color: 0x9aa6b0, roughness: 0.75, side: THREE.DoubleSide }),
    tipMat: new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.7, side: THREE.DoubleSide }),
    beakMat: new THREE.MeshStandardMaterial({ color: 0xe3a82b, roughness: 0.55 }),
    bodyGeo: new THREE.SphereGeometry(0.2, 10, 8),
    headGeo: new THREE.SphereGeometry(0.11, 8, 8),
    beakGeo: new THREE.ConeGeometry(0.032, 0.16, 6),
    wingGeos
  };
}

function makeGull(assets) {
  const g = new THREE.Group();
  const { bodyMat, mantleMat, tipMat, beakMat, bodyGeo, headGeo, beakGeo, wingGeos } = assets;

  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.scale.set(0.68, 0.62, 2.05);

  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 0.08, -0.44);

  const beak = new THREE.Mesh(beakGeo, beakMat);
  beak.rotation.x = -Math.PI / 2;
  beak.position.set(0, 0.06, -0.58);

  const tail = new THREE.Mesh(wingGeos.tail, bodyMat);
  tail.position.set(0, 0.02, 0.32);

  // Ala acodada en 2 tramos esculpidos (manto gris + punta primaria negra afilada)
  const makeWing = (mirror) => {
    const pivot = new THREE.Group();
    const inner = new THREE.Mesh(wingGeos.inner, mantleMat);
    inner.position.set(0.04, 0.03, 0.02);
    inner.rotation.z = 0.14;

    const outer = new THREE.Mesh(wingGeos.outer, tipMat);
    outer.position.set(0.76, 0.12, 0.02);
    outer.rotation.z = -0.18;
    outer.rotation.y = -0.1;

    pivot.add(inner, outer);
    pivot.scale.x = mirror;
    return pivot;
  };

  const wingL = makeWing(1);
  const wingR = makeWing(-1);
  g.add(body, head, beak, tail, wingL, wingR);
  return { group: g, wingL, wingR };
}

function makeDolphin() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0x4b6375, roughness: 0.32, metalness: 0.12 });
  const belly = new THREE.MeshStandardMaterial({ color: 0xb9c7d0, roughness: 0.4 });

  // Perfil hidrodinámico torneado (LatheGeometry) de pico a pedúnculo caudal
  const profile = [
    new THREE.Vector2(0.001, -1.65),
    new THREE.Vector2(0.07, -1.42),
    new THREE.Vector2(0.11, -1.18),
    new THREE.Vector2(0.28, -0.82),
    new THREE.Vector2(0.36, -0.25),
    new THREE.Vector2(0.32, 0.35),
    new THREE.Vector2(0.19, 0.92),
    new THREE.Vector2(0.09, 1.38),
    new THREE.Vector2(0.04, 1.55)
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 14);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, skin);

  // Vientre claro
  const under = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), belly);
  under.scale.set(0.75, 0.45, 2.4);
  under.position.set(0, -0.16, -0.1);

  // Aleta dorsal curvada
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.quadraticCurveTo(0.12, 0.38, 0.42, 0.52);
  finShape.quadraticCurveTo(0.34, 0.22, 0.45, 0);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.05, bevelEnabled: false });
  finGeo.translate(0, 0, -0.025);
  finGeo.rotateY(-Math.PI / 2);
  const fin = new THREE.Mesh(finGeo, skin);
  fin.position.set(0, 0.28, -0.15);

  // Aletas pectorales esculpidas en flecha
  const flipShape = new THREE.Shape();
  flipShape.moveTo(0, -0.12);
  flipShape.quadraticCurveTo(0.36, -0.04, 0.62, 0.26);
  flipShape.quadraticCurveTo(0.32, 0.24, 0.04, 0.14);
  flipShape.closePath();
  const flipGeo = new THREE.ExtrudeGeometry(flipShape, { depth: 0.036, bevelEnabled: false });
  flipGeo.rotateX(Math.PI / 2);
  flipGeo.translate(0, 0.018, 0);

  [-1, 1].forEach((side) => {
    const flip = new THREE.Mesh(flipGeo, skin);
    flip.position.set(side * 0.24, -0.12, -0.4);
    flip.scale.x = side;
    flip.rotation.set(0.12, 0, side * -0.34);
    g.add(flip);
  });

  // Cola caudal bilobulada en media luna
  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, -0.14);
  flukeShape.quadraticCurveTo(0.38, -0.08, 0.68, 0.24);
  flukeShape.quadraticCurveTo(0.3, 0.16, 0, 0.06);
  flukeShape.quadraticCurveTo(-0.3, 0.16, -0.68, 0.24);
  flukeShape.quadraticCurveTo(-0.38, -0.08, 0, -0.14);
  flukeShape.closePath();
  const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, { depth: 0.04, bevelEnabled: false });
  flukeGeo.rotateX(Math.PI / 2);
  flukeGeo.translate(0, 0.02, 0);
  const fluke = new THREE.Mesh(flukeGeo, skin);
  fluke.position.set(0, 0, 1.48);

  g.add(body, under, fin, fluke);
  g.visible = false;
  g.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true;
    }
  });
  return g;
}

/**
 * Vida marina y aérea: gaviotas que siguen al barco (o se agolpan sobre el
 * banco si hay cardumen), cardúmenes 3D proporcionales a la salud del banco
 * y delfines que saltan de vez en cuando.
 */
export class SeaLife {
  constructor(scene) {
    this.scene = scene;
    this.gulls = [];
    this.schools = [];
    this.dolphins = [];
    this._prev = new THREE.Vector3();
    this._dummy = new THREE.Object3D();

    this.fishGeo = createFishGeometry();
    this.fishMat = new THREE.MeshStandardMaterial({
      color: 0x1b455e,
      metalness: 0.55,
      roughness: 0.28
    });

    this.buildGulls();
    this.buildSchools();
    this.buildDolphins();
  }

  buildGulls() {
    const assets = createGullAssets();
    for (let i = 0; i < GULL_COUNT; i++) {
      const rig = makeGull(assets);
      const ang = Math.random() * Math.PI * 2;
      this.gulls.push({
        ...rig,
        angle: ang,
        orbit: GULL_ORBIT_MIN + Math.random() * (GULL_ORBIT_MAX - GULL_ORBIT_MIN),
        speed: (0.18 + Math.random() * 0.14) * (i % 2 ? 1 : -1),
        altOffset: Math.random() * 5,
        phase: Math.random() * 10,
        flap: 5 + Math.random() * 3,
        pos: new THREE.Vector3(Math.cos(ang) * 20, FREE_ALT, Math.sin(ang) * 20)
      });
      rig.group.position.copy(this.gulls[i].pos);
      this.scene.add(rig.group);
    }
  }

  buildSchools() {
    Object.values(ZONES).forEach((zone) => {
      const mesh = new THREE.InstancedMesh(this.fishGeo, this.fishMat, SCHOOL_FISH_COUNT);
      mesh.frustumCulled = false;
      mesh.visible = false;
      this.scene.add(mesh);

      const seeds = Array.from({ length: SCHOOL_FISH_COUNT }, () => ({
        a: Math.random() * Math.PI * 2,
        r: 0.3 + Math.random() * 0.7,
        w: 0.25 + Math.random() * 0.45,
        p: Math.random() * 10,
        s: 0.95 + Math.random() * 0.55
      }));
      this.schools.push({ zone, mesh, seeds });
    });
  }

  buildDolphins() {
    for (let i = 0; i < DOLPHIN_COUNT; i++) {
      const group = makeDolphin();
      group.rotation.order = 'YXZ';
      this.scene.add(group);
      this.dolphins.push({
        group, t: -1, wait: 8 + Math.random() * DOLPHIN_DELAY_SPAN,
        x: 0, z: 0, heading: 0
      });
    }
  }

  getTarget(G) {
    if (G.eraIdx === 3) {
      return G.clamBanks.find((b) => b.id === G.dayState.zoneId) || G.clamBanks[0];
    }
    return ZONES[G.dayState.zoneId] || ZONES.sotto;
  }

  updateGulls(dt, t, G, boat, weather) {
    const atSea = G.phase === SEA_PHASE;
    const bankSignal = atSea && (weather.special === 'bank' || weather.special === 'gull');
    const visible = bankSignal ? GULL_COUNT : GULLS_CALM;
    const stormy = weather.force >= 3;

    let cx = PORT_CENTER.x;
    let cz = PORT_CENTER.z;
    if (atSea) {
      const c = bankSignal ? this.getTarget(G) : boat;
      cx = c.x;
      cz = c.z;
    }

    const k = 1 - Math.exp(-dt * GULL_FOLLOW_RATE);
    const prev = this._prev;

    this.gulls.forEach((gull, i) => {
      gull.group.visible = i < visible && !stormy;
      if (!gull.group.visible) {
        return;
      }

      gull.angle += gull.speed * dt;
      const orbit = bankSignal ? 6 + (gull.orbit - GULL_ORBIT_MIN) * 0.4 : gull.orbit;
      const alt = (bankSignal ? BANK_ALT : FREE_ALT) + gull.altOffset + Math.sin(t * 0.7 + gull.phase) * 1.5;

      prev.copy(gull.pos);
      gull.pos.x += (cx + Math.cos(gull.angle) * orbit - gull.pos.x) * k;
      gull.pos.y += (alt - gull.pos.y) * k;
      gull.pos.z += (cz + Math.sin(gull.angle) * orbit - gull.pos.z) * k;

      const vx = gull.pos.x - prev.x;
      const vz = gull.pos.z - prev.z;
      gull.group.position.copy(gull.pos);
      if (Math.abs(vx) + Math.abs(vz) > 1e-5) {
        gull.group.rotation.y = Math.atan2(-vx, -vz);
      }

      // Aleteo con tramos de planeo
      const glide = Math.sin(t * 0.35 + gull.phase) > 0.35 ? 0.15 : 1;
      const flap = Math.sin(t * gull.flap + gull.phase) * 0.55 * glide;
      gull.wingL.rotation.z = flap;
      gull.wingR.rotation.z = flap;
      gull.group.rotation.z = Math.sin(t * 0.5 + gull.phase) * 0.18;
    });
  }

  updateSchools(t, G, weather, amp, boat) {
    const atSea = G.phase === SEA_PHASE && G.eraIdx !== 3;
    const boost = weather.special === 'bank' ? SCHOOL_BOOST : 1;
    const dummy = this._dummy;

    this.schools.forEach((s) => {
      const nearBoat = boat ? Math.hypot(s.zone.x - boat.x, s.zone.z - boat.z) < 120 : true;
      s.mesh.visible = atSea && nearBoat;
      if (!s.mesh.visible) {
        return;
      }

      const health = (G.fishBankHealth[s.zone.id] ?? 100) / 100;
      const density = Math.min(1, health * boost);
      const count = Math.round(SCHOOL_FISH_COUNT * density);
      s.mesh.count = count;

      const swirl = Math.min(weather.force, SCHOOL_MAX_FORCE) * 0.04 + 1;
      for (let i = 0; i < count; i++) {
        const d = s.seeds[i];
        const omega = d.w * swirl;
        const a = d.a + t * omega;
        const r = SCHOOL_RADIUS * d.r * (1 + Math.sin(t * 0.6 + d.p) * 0.18);
        const x = s.zone.x + Math.cos(a) * r;
        const z = s.zone.z + Math.sin(a * 1.3) * r * 0.7;

        // Tangente de nado para orientar la proa del pez (-Z) + coleo
        const vx = -Math.sin(a) * r * omega;
        const vz = Math.cos(a * 1.3) * 1.3 * r * 0.7 * omega;
        const heading = Math.atan2(-vx, -vz);
        const wiggle = Math.sin(t * FISH_WIGGLE_FREQ + d.p) * FISH_WIGGLE_AMP;
        const y = getOceanHeightJS(x, z, t, amp) - 0.04 + Math.sin(t * 2.4 + d.p) * 0.08;

        dummy.position.set(x, y, z);
        dummy.rotation.set(0, heading + wiggle, 0);
        dummy.scale.setScalar(d.s);
        dummy.updateMatrix();
        s.mesh.setMatrixAt(i, dummy.matrix);
      }
      s.mesh.instanceMatrix.needsUpdate = true;
    });
  }

  startJump(d, boat) {
    // Restringe saltos de delfines a aguas abiertas para evitar atravesar moli y playa.
    if (boat.z > -95) {
      d.wait = 3;
      return;
    }
    const ang = Math.random() * Math.PI * 2;
    const dist = 18 + Math.random() * 14;
    const x = boat.x + Math.cos(ang) * dist;
    const z = Math.min(-80, boat.z + Math.sin(ang) * dist);
    d.x = x;
    d.z = z;
    // Cruza por delante de la proa, tangente a la órbita
    d.heading = ang + Math.PI / 2 + (Math.random() - 0.5) * 0.5;
    d.t = 0;
    d.group.visible = true;
  }

  updateDolphins(dt, t, G, boat, weather, amp) {
    const allowed = G.phase === SEA_PHASE && weather.force < 3;
    const total = JUMP_DURATION * DOLPHIN_JUMPS;

    this.dolphins.forEach((d) => {
      if (d.t < 0) {
        d.group.visible = false;
        if (!allowed) {
          return;
        }
        d.wait -= dt;
        if (d.wait <= 0) {
          this.startJump(d, boat);
        }
        return;
      }

      d.t += dt;
      if (d.t >= total || !allowed) {
        d.t = -1;
        d.wait = DOLPHIN_DELAY_MIN + Math.random() * DOLPHIN_DELAY_SPAN;
        d.group.visible = false;
        return;
      }

      const u = (d.t % JUMP_DURATION) / JUMP_DURATION;
      d.x += -Math.sin(d.heading) * DOLPHIN_SPEED * dt;
      d.z += -Math.cos(d.heading) * DOLPHIN_SPEED * dt;

      const sea = getOceanHeightJS(d.x, d.z, t, amp);
      const arc = Math.sin(Math.PI * u) * JUMP_HEIGHT - 0.9;
      const slope = Math.cos(Math.PI * u) * Math.PI * JUMP_HEIGHT / (DOLPHIN_SPEED * JUMP_DURATION);

      d.group.position.set(d.x, sea + arc, d.z);
      d.group.rotation.set(Math.atan(slope), d.heading, 0);
    });
  }

  update(dt, t, G, boat, weather, amp) {
    this.updateGulls(dt, t, G, boat, weather);
    this.updateSchools(t, G, weather, amp, boat);
    this.updateDolphins(dt, t, G, boat, weather, amp);
  }

  dispose() {
    const geos = new Set();
    const mats = new Set();
    const collect = (obj) => obj.traverse((n) => {
      if (!n.isMesh && !n.isPoints) {
        return;
      }
      if (n.geometry) {
        geos.add(n.geometry);
      }
      if (n.material) {
        mats.add(n.material);
      }
    });

    this.gulls.forEach((g) => {
      this.scene.remove(g.group);
      collect(g.group);
    });
    this.schools.forEach((s) => {
      this.scene.remove(s.mesh);
      s.mesh.dispose();
    });
    this.dolphins.forEach((d) => {
      this.scene.remove(d.group);
      collect(d.group);
    });

    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    this.fishGeo.dispose();
    this.fishMat.dispose();
  }
}
