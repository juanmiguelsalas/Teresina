import * as THREE from 'three';
import { getOceanHeightJS } from './OceanShader.js';

const MAX_NODES = 56;
const TRAIL_LIFE = 6.5;
const SAMPLE_DIST = 0.85;
const STERN_OFFSET = 4.6;
const MIN_SPEED = 0.8;
const BASE_HALF_W = 1.05;
const EXPAND_HALF_W = 3.2;
const WAVE_LIFT = 0.08;
const FADE_IN_SEC = 0.18;

const PUFF_COUNT = 64;
const PUFF_LIFE = 2.6;
const PUFF_SPAWN_RATE = 18;
const PUFF_SPREAD = 1.1;
const PUFF_PEAK = 0.65;
const MAX_SPEED_FOR_RATE = 12;

const SPRAY_COUNT = 44;
const SPRAY_LIFE = 0.95;
const SPRAY_GRAVITY = 7.2;
const BOW_OFFSET = 4.6;

// Textura procedural de espuma con brazos en V suaves y bordes transparentes.
function makeWakeFoamTex() {
  const w = 128;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Dos bandas laterales de espuma tipo estela Kelvin + turbulencia central
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, 'rgba(220,238,245,0)');
  grad.addColorStop(0.14, 'rgba(235,246,250,0.85)');
  grad.addColorStop(0.28, 'rgba(225,240,248,0.35)');
  grad.addColorStop(0.5, 'rgba(232,244,250,0.58)');
  grad.addColorStop(0.72, 'rgba(225,240,248,0.35)');
  grad.addColorStop(0.86, 'rgba(235,246,250,0.85)');
  grad.addColorStop(1.0, 'rgba(220,238,245,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Motas orgánicas de espuma para romper la uniformidad
  for (let i = 0; i < 240; i++) {
    const u = Math.random();
    const edgeFade = Math.sin(u * Math.PI);
    const x = u * w;
    const y = Math.random() * h;
    const r = 2 + Math.random() * 6;
    const alpha = (0.12 + Math.random() * 0.25) * edgeFade;
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${alpha.toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Textura radial orgánica para burbujas de espuma tras la popa (evita cuadrados).
function makeFoamPuffTex() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;

  const base = ctx.createRadialGradient(cx, cx, 2, cx, cx, cx);
  base.addColorStop(0, 'rgba(245,252,255,0.85)');
  base.addColorStop(0.45, 'rgba(225,242,248,0.42)');
  base.addColorStop(1, 'rgba(210,232,242,0)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Pequeños grumos de espuma dentro del halo
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const d = 4 + Math.random() * 14;
    const r = 3 + Math.random() * 5;
    const px = cx + Math.cos(a) * d;
    const py = cx + Math.sin(a) * d;
    const g = ctx.createRadialGradient(px, py, 0.5, px, py, r);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return new THREE.CanvasTexture(c);
}

/**
 * Estela de espuma persistente tras la popa: cinta continua adaptada a las olas
 * que sigue las curvas del barco + motas suaves de turbulencia en la popa.
 */
export class WakeTrail {
  constructor(scene) {
    this.scene = scene;
    this.nodes = [];
    this.vScroll = 0;

    this.ribbonTex = makeWakeFoamTex();
    this.ribbonPos = new Float32Array(MAX_NODES * 2 * 3);
    this.ribbonCol = new Float32Array(MAX_NODES * 2 * 3);
    this.ribbonUv = new Float32Array(MAX_NODES * 2 * 2);

    const indices = [];
    for (let i = 0; i < MAX_NODES - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }

    this.ribbonGeo = new THREE.BufferGeometry();
    this.ribbonGeo.setAttribute('position', new THREE.BufferAttribute(this.ribbonPos, 3));
    this.ribbonGeo.setAttribute('color', new THREE.BufferAttribute(this.ribbonCol, 3));
    this.ribbonGeo.setAttribute('uv', new THREE.BufferAttribute(this.ribbonUv, 2));
    this.ribbonGeo.setIndex(indices);
    this.ribbonGeo.setDrawRange(0, 0);

    this.ribbonMat = new THREE.MeshBasicMaterial({
      map: this.ribbonTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    this.ribbon = new THREE.Mesh(this.ribbonGeo, this.ribbonMat);
    this.ribbon.frustumCulled = false;
    scene.add(this.ribbon);

    // Motas secundarias de espuma cerca de la popa con textura radial suave
    this.puffAcc = 0;
    this.puffCursor = 0;
    this.puffAge = new Float32Array(PUFF_COUNT).fill(PUFF_LIFE);
    this.puffPos = new Float32Array(PUFF_COUNT * 3);
    this.puffVel = new Float32Array(PUFF_COUNT * 2);
    this.puffCol = new Float32Array(PUFF_COUNT * 3);

    this.puffTex = makeFoamPuffTex();
    this.puffGeo = new THREE.BufferGeometry();
    this.puffGeo.setAttribute('position', new THREE.BufferAttribute(this.puffPos, 3));
    this.puffGeo.setAttribute('color', new THREE.BufferAttribute(this.puffCol, 3));
    this.puffMat = new THREE.PointsMaterial({
      map: this.puffTex,
      size: 2.4,
      vertexColors: true,
      transparent: true,
      alphaTest: 0.01,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.puffs = new THREE.Points(this.puffGeo, this.puffMat);
    this.puffs.frustumCulled = false;
    scene.add(this.puffs);

    // Salpicaduras de proa (bow spray) con arco balístico al cortar olas.
    this.sprayAcc = 0;
    this.sprayCursor = 0;
    this.sprayAge = new Float32Array(SPRAY_COUNT).fill(SPRAY_LIFE);
    this.sprayPos = new Float32Array(SPRAY_COUNT * 3);
    this.sprayVel = new Float32Array(SPRAY_COUNT * 3);
    this.sprayCol = new Float32Array(SPRAY_COUNT * 3);

    this.sprayGeo = new THREE.BufferGeometry();
    this.sprayGeo.setAttribute('position', new THREE.BufferAttribute(this.sprayPos, 3));
    this.sprayGeo.setAttribute('color', new THREE.BufferAttribute(this.sprayCol, 3));
    this.sprayMat = new THREE.PointsMaterial({
      map: this.puffTex,
      size: 1.35,
      vertexColors: true,
      transparent: true,
      alphaTest: 0.01,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.spray = new THREE.Points(this.sprayGeo, this.sprayMat);
    this.spray.frustumCulled = false;
    scene.add(this.spray);
  }

  spawnPuff(boat) {
    const i = this.puffCursor;
    this.puffCursor = (this.puffCursor + 1) % PUFF_COUNT;
    const side = (Math.random() - 0.5) * PUFF_SPREAD;
    const sx = Math.sin(boat.heading);
    const sz = Math.cos(boat.heading);

    this.puffPos[i * 3] = boat.x + sx * STERN_OFFSET + sz * side;
    this.puffPos[i * 3 + 2] = boat.z + sz * STERN_OFFSET - sx * side;
    this.puffVel[i * 2] = sz * side * 0.45;
    this.puffVel[i * 2 + 1] = -sx * side * 0.45;
    this.puffAge[i] = 0;
  }

  reset() {
    this.nodes.length = 0;
    this.ribbonGeo.setDrawRange(0, 0);
    this.puffAcc = 0;
    this.sprayAcc = 0;
    this.puffAge.fill(PUFF_LIFE);
    this.puffCol.fill(0);
    if (this.puffGeo?.attributes?.color) {
      this.puffGeo.attributes.color.needsUpdate = true;
    }
    this.sprayAge.fill(SPRAY_LIFE);
    this.sprayCol.fill(0);
    if (this.sprayGeo?.attributes?.color) {
      this.sprayGeo.attributes.color.needsUpdate = true;
    }
  }

  updateRibbon(dt, t, amp, boat, active, speed) {
    const sx = Math.sin(boat.heading);
    const sz = Math.cos(boat.heading);
    const sternX = boat.x + sx * STERN_OFFSET;
    const sternZ = boat.z + sz * STERN_OFFSET;
    const rx = sz;
    const rz = -sx;

    for (let i = 0; i < this.nodes.length; i++) {
      this.nodes[i].age += dt;
    }
    while (this.nodes.length > 0 && this.nodes[this.nodes.length - 1].age >= TRAIL_LIFE) {
      this.nodes.pop();
    }

    if (active && speed > MIN_SPEED) {
      const head = this.nodes[0];
      const dist = head ? Math.hypot(sternX - head.x, sternZ - head.z) : Infinity;

      // Si el barco se teletransporta (p. ej. regreso a puerto), reinicia la cinta para no estirarla.
      if (head && dist > 25) {
        this.reset();
      } else if (dist >= SAMPLE_DIST) {
        this.vScroll += Math.min(dist, SAMPLE_DIST * 2) * 0.22;
        this.nodes.unshift({ x: sternX, z: sternZ, rx, rz, age: 0, v: this.vScroll });
        if (this.nodes.length > MAX_NODES) {
          this.nodes.pop();
        }
      } else if (head && head.age < FADE_IN_SEC) {
        head.x = sternX;
        head.z = sternZ;
        head.rx = rx;
        head.rz = rz;
      }
    }

    const count = this.nodes.length;
    if (count < 2) {
      this.ribbonGeo.setDrawRange(0, 0);
      return;
    }

    const speedFactor = Math.min(1, Math.max(0.25, speed / 9));

    for (let i = 0; i < count; i++) {
      const n = this.nodes[i];
      const u = Math.min(1, n.age / TRAIL_LIFE);
      const halfW = BASE_HALF_W + u * EXPAND_HALF_W;

      const lx = n.x - n.rx * halfW;
      const lz = n.z - n.rz * halfW;
      const rvx = n.x + n.rx * halfW;
      const rvz = n.z + n.rz * halfW;

      const ly = getOceanHeightJS(lx, lz, t, amp) + WAVE_LIFT;
      const ry = getOceanHeightJS(rvx, rvz, t, amp) + WAVE_LIFT;

      const tailFade = Math.min(1, (count - 1 - i) / 3);
      const headFade = Math.min(1, i / 2);
      const fade = (1 - u) * (1 - u) * tailFade * (0.35 + 0.65 * headFade) * speedFactor;

      const vi = i * 2;
      this.ribbonPos[vi * 3] = lx;
      this.ribbonPos[vi * 3 + 1] = ly;
      this.ribbonPos[vi * 3 + 2] = lz;

      this.ribbonPos[(vi + 1) * 3] = rvx;
      this.ribbonPos[(vi + 1) * 3 + 1] = ry;
      this.ribbonPos[(vi + 1) * 3 + 2] = rvz;

      this.ribbonUv[vi * 2] = 0;
      this.ribbonUv[vi * 2 + 1] = n.v;
      this.ribbonUv[(vi + 1) * 2] = 1;
      this.ribbonUv[(vi + 1) * 2 + 1] = n.v;

      this.ribbonCol[vi * 3] = fade;
      this.ribbonCol[vi * 3 + 1] = fade;
      this.ribbonCol[vi * 3 + 2] = fade;
      this.ribbonCol[(vi + 1) * 3] = fade;
      this.ribbonCol[(vi + 1) * 3 + 1] = fade;
      this.ribbonCol[(vi + 1) * 3 + 2] = fade;
    }

    this.ribbonGeo.setDrawRange(0, (count - 1) * 6);
    this.ribbonGeo.attributes.position.needsUpdate = true;
    this.ribbonGeo.attributes.color.needsUpdate = true;
    this.ribbonGeo.attributes.uv.needsUpdate = true;
  }

  updatePuffs(dt, t, amp, boat, active, speed) {
    if (active && speed > MIN_SPEED) {
      this.puffAcc += dt * PUFF_SPAWN_RATE * Math.min(1, speed / MAX_SPEED_FOR_RATE);
    }
    while (this.puffAcc >= 1) {
      this.puffAcc -= 1;
      this.spawnPuff(boat);
    }

    for (let i = 0; i < PUFF_COUNT; i++) {
      this.puffAge[i] += dt;
      if (this.puffAge[i] >= PUFF_LIFE) {
        this.puffCol[i * 3] = 0;
        this.puffCol[i * 3 + 1] = 0;
        this.puffCol[i * 3 + 2] = 0;
        continue;
      }

      this.puffPos[i * 3] += this.puffVel[i * 2] * dt;
      this.puffPos[i * 3 + 2] += this.puffVel[i * 2 + 1] * dt;
      this.puffPos[i * 3 + 1] = getOceanHeightJS(this.puffPos[i * 3], this.puffPos[i * 3 + 2], t, amp) + WAVE_LIFT;

      const u = this.puffAge[i] / PUFF_LIFE;
      const v = (1 - u) * PUFF_PEAK * (u < 0.08 ? u / 0.08 : 1);
      this.puffCol[i * 3] = v;
      this.puffCol[i * 3 + 1] = v;
      this.puffCol[i * 3 + 2] = v;
    }

    this.puffGeo.attributes.position.needsUpdate = true;
    this.puffGeo.attributes.color.needsUpdate = true;
  }

  spawnSpray(boat, t, amp) {
    const i = this.sprayCursor;
    this.sprayCursor = (i + 1) % SPRAY_COUNT;
    const sinH = Math.sin(boat.heading);
    const cosH = Math.cos(boat.heading);
    const side = Math.random() > 0.5 ? 1 : -1;

    const bx = boat.x - sinH * BOW_OFFSET + cosH * side * 0.65;
    const bz = boat.z - cosH * BOW_OFFSET - sinH * side * 0.65;
    const by = getOceanHeightJS(bx, bz, t, amp) + 0.35;

    this.sprayPos[i * 3] = bx;
    this.sprayPos[i * 3 + 1] = by;
    this.sprayPos[i * 3 + 2] = bz;

    const outSpeed = 1.6 + Math.random() * 2.1;
    this.sprayVel[i * 3] = cosH * side * outSpeed + (Math.random() - 0.5) * 0.8;
    this.sprayVel[i * 3 + 1] = 2.4 + Math.random() * 2.2 + amp * 1.1;
    this.sprayVel[i * 3 + 2] = -sinH * side * outSpeed + (Math.random() - 0.5) * 0.8;
    this.sprayAge[i] = 0;
  }

  updateSpray(dt, t, amp, boat, active, speed) {
    if (active && (speed > 4.2 || amp > 0.78)) {
      const rate = (speed * 1.9 + amp * 8) * Math.min(1.4, 0.4 + amp * 0.7);
      this.sprayAcc += dt * rate;
    }
    while (this.sprayAcc >= 1) {
      this.sprayAcc -= 1;
      this.spawnSpray(boat, t, amp);
    }

    for (let i = 0; i < SPRAY_COUNT; i++) {
      this.sprayAge[i] += dt;
      if (this.sprayAge[i] >= SPRAY_LIFE) {
        this.sprayCol[i * 3] = 0;
        this.sprayCol[i * 3 + 1] = 0;
        this.sprayCol[i * 3 + 2] = 0;
        continue;
      }

      this.sprayVel[i * 3 + 1] -= SPRAY_GRAVITY * dt;
      this.sprayPos[i * 3] += this.sprayVel[i * 3] * dt;
      this.sprayPos[i * 3 + 1] += this.sprayVel[i * 3 + 1] * dt;
      this.sprayPos[i * 3 + 2] += this.sprayVel[i * 3 + 2] * dt;

      const u = this.sprayAge[i] / SPRAY_LIFE;
      const v = (1 - u) * 0.85;
      this.sprayCol[i * 3] = v;
      this.sprayCol[i * 3 + 1] = v;
      this.sprayCol[i * 3 + 2] = v;
    }

    this.sprayGeo.attributes.position.needsUpdate = true;
    this.sprayGeo.attributes.color.needsUpdate = true;
  }

  update(dt, t, amp, boat, active) {
    const speed = Math.abs(boat.speed);
    this.updateRibbon(dt, t, amp, boat, active, speed);
    this.updatePuffs(dt, t, amp, boat, active, speed);
    this.updateSpray(dt, t, amp, boat, active, speed);
  }

  dispose() {
    this.scene.remove(this.ribbon);
    this.ribbonGeo.dispose();
    this.ribbonMat.dispose();
    this.ribbonTex.dispose();

    this.scene.remove(this.puffs);
    this.puffGeo.dispose();
    this.puffMat.dispose();
    this.puffTex.dispose();

    this.scene.remove(this.spray);
    this.sprayGeo.dispose();
    this.sprayMat.dispose();
  }
}
