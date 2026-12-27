import * as THREE from 'three';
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
const SCHOOL_PARTICLES = 70;
const SCHOOL_RADIUS = 7;
const SCHOOL_BOOST = 1.25;
const SCHOOL_MAX_FORCE = 2;
const DOLPHIN_COUNT = 2;
const DOLPHIN_JUMPS = 3;
const JUMP_DURATION = 1.7;
const JUMP_HEIGHT = 2.6;
const DOLPHIN_SPEED = 8;
const DOLPHIN_DELAY_MIN = 18;
const DOLPHIN_DELAY_SPAN = 30;
const SEA_PHASE = 'mar';

function makeGull() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.78 });
  const mantleMat = new THREE.MeshStandardMaterial({ color: 0x9aa6b0, roughness: 0.75, side: THREE.DoubleSide });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.7, side: THREE.DoubleSide });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xe3a82b, roughness: 0.55 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bodyMat);
  body.scale.set(0.68, 0.62, 2.05);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bodyMat);
  head.position.set(0, 0.08, -0.44);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 6), beakMat);
  beak.rotation.x = -Math.PI / 2;
  beak.position.set(0, 0.06, -0.58);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), bodyMat);
  tail.rotation.x = Math.PI / 2;
  tail.scale.set(1.2, 1, 0.18);
  tail.position.set(0, 0.02, 0.48);

  // Ala acodada en 2 tramos (manto gris + punta primaria negra)
  const makeWing = (mirror) => {
    const pivot = new THREE.Group();
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.035, 0.36), mantleMat);
    inner.position.set(0.37, 0.04, 0.02);
    inner.rotation.z = 0.14;

    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.028, 0.24), tipMat);
    outer.position.set(1.02, 0.02, 0.08);
    outer.rotation.z = -0.18;
    outer.rotation.y = -0.14;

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

  // Aletas pectorales barridas hacia atrás
  [-1, 1].forEach((side) => {
    const flip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.2), skin);
    flip.position.set(side * 0.36, -0.12, -0.35);
    flip.rotation.set(0.15, side * -0.45, side * -0.32);
    g.add(flip);
  });

  // Cola bilobulada
  [-1, 1].forEach((side) => {
    const fluke = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.045, 0.26), skin);
    fluke.position.set(side * 0.24, 0, 1.52);
    fluke.rotation.y = side * -0.34;
    g.add(fluke);
  });

  g.add(body, under, fin);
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
 * banco si hay cardumen), sombras de cardúmenes proporcionales a la salud
 * del banco y delfines que saltan de vez en cuando.
 */
export class SeaLife {
  constructor(scene) {
    this.scene = scene;
    this.gulls = [];
    this.schools = [];
    this.dolphins = [];
    this._prev = new THREE.Vector3();

    this.buildGulls();
    this.buildSchools();
    this.buildDolphins();
  }

  buildGulls() {
    for (let i = 0; i < GULL_COUNT; i++) {
      const rig = makeGull();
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
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SCHOOL_PARTICLES * 3), 3));
      const mat = new THREE.PointsMaterial({
        color: 0x08202e, size: 1.1, transparent: true, opacity: 0.6, depthWrite: false
      });
      const points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      points.visible = false;
      this.scene.add(points);

      const seeds = Array.from({ length: SCHOOL_PARTICLES }, () => ({
        a: Math.random() * Math.PI * 2,
        r: 0.3 + Math.random() * 0.7,
        w: 0.25 + Math.random() * 0.45,
        p: Math.random() * 10
      }));
      this.schools.push({ zone, points, geo, seeds });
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

    let cx = PORT_CENTER.x, cz = PORT_CENTER.z;
    if (atSea) {
      const c = bankSignal ? this.getTarget(G) : boat;
      cx = c.x; cz = c.z;
    }

    const k = 1 - Math.exp(-dt * GULL_FOLLOW_RATE);
    const prev = this._prev;

    this.gulls.forEach((gull, i) => {
      gull.group.visible = i < visible && !stormy;
      if (!gull.group.visible) { return; }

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

  updateSchools(t, G, weather, amp) {
    const atSea = G.phase === SEA_PHASE && G.eraIdx !== 3;
    const boost = weather.special === 'bank' ? SCHOOL_BOOST : 1;

    this.schools.forEach((s) => {
      s.points.visible = atSea;
      if (!atSea) { return; }

      const health = (G.fishBankHealth[s.zone.id] ?? 100) / 100;
      const density = Math.min(1, health * boost);
      const count = Math.round(SCHOOL_PARTICLES * density);
      s.geo.setDrawRange(0, count);
      s.points.material.opacity = 0.35 + 0.35 * density;

      const pos = s.geo.attributes.position;
      const swirl = Math.min(weather.force, SCHOOL_MAX_FORCE) * 0.04 + 1;
      for (let i = 0; i < count; i++) {
        const d = s.seeds[i];
        const a = d.a + t * d.w * swirl;
        const r = SCHOOL_RADIUS * d.r * (1 + Math.sin(t * 0.6 + d.p) * 0.18);
        const x = s.zone.x + Math.cos(a) * r;
        const z = s.zone.z + Math.sin(a * 1.3) * r * 0.7;
        pos.setXYZ(i, x, getOceanHeightJS(x, z, t, amp) + 0.1, z);
      }
      pos.needsUpdate = true;
    });
  }

  startJump(d, boat) {
    const ang = Math.random() * Math.PI * 2;
    const dist = 18 + Math.random() * 14;
    d.x = boat.x + Math.cos(ang) * dist;
    d.z = boat.z + Math.sin(ang) * dist;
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
        if (!allowed) { return; }
        d.wait -= dt;
        if (d.wait <= 0) { this.startJump(d, boat); }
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
    this.updateSchools(t, G, weather, amp);
    this.updateDolphins(dt, t, G, boat, weather, amp);
  }

  dispose() {
    const free = (obj) => obj.traverse((n) => {
      if (!n.isMesh && !n.isPoints) { return; }
      n.geometry.dispose();
      n.material.dispose();
    });
    this.gulls.forEach((g) => { this.scene.remove(g.group); free(g.group); });
    this.schools.forEach((s) => { this.scene.remove(s.points); free(s.points); });
    this.dolphins.forEach((d) => { this.scene.remove(d.group); free(d.group); });
  }
}
