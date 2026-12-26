import * as THREE from 'three';
import { getOceanHeightJS } from './OceanShader.js';

const TRAIL_COUNT = 110;
const TRAIL_LIFE = 6;
const SPAWN_RATE = 14;
const STERN_OFFSET = 4.8;
const MIN_SPEED = 1;
const MAX_SPEED_FOR_RATE = 12;
const FOAM_PEAK = 0.7;
const SPREAD = 0.9;

/**
 * Estela de espuma persistente tras la popa: motas que se quedan en el
 * agua, se ensanchan y se apagan (mezcla aditiva sobre el mar).
 */
export class WakeTrail {
  constructor(scene) {
    this.scene = scene;
    this.acc = 0;
    this.cursor = 0;
    this.age = new Float32Array(TRAIL_COUNT).fill(TRAIL_LIFE);
    this.pos = new Float32Array(TRAIL_COUNT * 3);
    this.col = new Float32Array(TRAIL_COUNT * 3);

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.mat = new THREE.PointsMaterial({
      size: 1.7, vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  spawn(boat) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % TRAIL_COUNT;
    const side = (Math.random() - 0.5) * SPREAD;
    const sx = Math.sin(boat.heading);
    const sz = Math.cos(boat.heading);

    // Popa = +z local; side = eje transversal
    this.pos[i * 3] = boat.x + sx * STERN_OFFSET + sz * side;
    this.pos[i * 3 + 2] = boat.z + sz * STERN_OFFSET - sx * side;
    this.age[i] = 0;
  }

  update(dt, t, amp, boat, active) {
    const speed = Math.abs(boat.speed);
    if (active && speed > MIN_SPEED) {
      this.acc += dt * SPAWN_RATE * Math.min(1, speed / MAX_SPEED_FOR_RATE);
    }
    while (this.acc >= 1) {
      this.acc -= 1;
      this.spawn(boat);
    }

    for (let i = 0; i < TRAIL_COUNT; i++) {
      this.age[i] += dt;
      const u = Math.min(1, this.age[i] / TRAIL_LIFE);
      const v = (1 - u) * FOAM_PEAK * (u < 0.05 ? u / 0.05 : 1);
      this.col[i * 3] = this.col[i * 3 + 1] = this.col[i * 3 + 2] = this.age[i] >= TRAIL_LIFE ? 0 : v;
      this.pos[i * 3 + 1] = getOceanHeightJS(this.pos[i * 3], this.pos[i * 3 + 2], t, amp) + 0.1;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.points);
    this.geo.dispose();
    this.mat.dispose();
  }
}
