import * as THREE from 'three';
import { setWaveRotation } from './OceanShader.js';

const SMOOTH_RATE = 0.9;
const RAIN_STREAKS = 1100;
const RAIN_BOX = 90;
const RAIN_TOP = 42;
const RAIN_SPEED = 46;
const FOG_BANKS = 16;
const FOG_AREA = 150;
const FLASH_DECAY = 7;
const STORM_FORCE = 3;
const MAX_FOG_AMOUNT = 0.0075;
const WHITE = new THREE.Color(0xffffff);

// Giro de olas (rad) y empuje del viento (x, z) por tipo de viento.
const WIND_PROFILE = {
  Maestral: { rot: 0,     dir: [0.6, 0.6] },
  Bora:     { rot: 0.55,  dir: [-0.7, 0.7] },
  Scirocco: { rot: -0.5,  dir: [-0.7, -0.7] },
  Garbino:  { rot: -0.95, dir: [0.7, -0.7] },
  Calma:    { rot: 0,     dir: [0, 0] }
};

function makeFogTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Traduce una carta de clima a parámetros visuales objetivo.
function profileOf(w) {
  const f = w.force;
  const wind = WIND_PROFILE[w.wind] || WIND_PROFILE.Maestral;
  const stormy = f >= STORM_FORCE;
  const wet = w.wind === 'Scirocco' || w.wind === 'Garbino';

  return {
    amp: 0.35 + f * 0.38,
    overcast: stormy ? 0.85 : (f === 2 && wet ? 0.5 : w.id === 'niebla' ? 0.55 : f === 0 ? 0.15 : 0.1),
    murk: stormy ? 1 : f === 2 ? 0.35 : 0.05,
    foam: stormy ? 1 : f === 2 ? 0.35 : 0,
    rain: stormy ? 1 : (f === 2 && wet ? 0.35 : 0),
    storm: stormy && wet ? 1 : 0,
    fog: Math.min(1, (w.fog || 0) / MAX_FOG_AMOUNT),
    rot: wind.rot,
    dir: wind.dir
  };
}

/**
 * Efectos dependientes del clima: oleaje, espuma, nubes, lluvia,
 * rayos y bancos de niebla. Todo converge suavemente a la carta activa.
 *
 *   WEATHER_DECK card ──> profileOf() ──> valores suavizados ──> uniforms
 *                                                          └──> lluvia / niebla / rayos
 */
export class WeatherFx {
  constructor(scene, ocean, sky) {
    this.scene = scene;
    this.ocean = ocean;
    this.sky = sky;

    this.cur = { amp: 0.7, overcast: 0, murk: 0, foam: 0, rain: 0, fog: 0, rot: 0, dx: 0, dz: 0 };
    this.flash = 0;
    this.flashQueue = [];
    this.nextStrike = 4;
    this.storm = 0;

    this.buildRain();
    this.buildFogBanks();
  }

  get waveAmp() { return this.cur.amp; }
  get overcast() { return this.cur.overcast; }

  buildRain() {
    this.rainHeads = new Float32Array(RAIN_STREAKS * 3);
    for (let i = 0; i < RAIN_STREAKS; i++) {
      this.rainHeads[i * 3] = (Math.random() - 0.5) * RAIN_BOX;
      this.rainHeads[i * 3 + 1] = Math.random() * RAIN_TOP;
      this.rainHeads[i * 3 + 2] = (Math.random() - 0.5) * RAIN_BOX;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_STREAKS * 6), 3));
    this.rainMat = new THREE.LineBasicMaterial({ color: 0xcfdce6, transparent: true, opacity: 0, depthWrite: false });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);
  }

  buildFogBanks() {
    const tex = makeFogTexture();
    this.fogBanks = [];
    for (let i = 0; i < FOG_BANKS; i++) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, color: 0xdfe6ea });
      const sprite = new THREE.Sprite(mat);
      const size = 50 + Math.random() * 60;
      sprite.scale.set(size, size * 0.38, 1);
      sprite.visible = false;
      this.scene.add(sprite);
      this.fogBanks.push({
        sprite,
        ox: (Math.random() - 0.5) * FOG_AREA,
        oz: (Math.random() - 0.5) * FOG_AREA,
        y: 1.5 + Math.random() * 6
      });
    }
  }

  smooth(key, target, dt) {
    this.cur[key] += (target - this.cur[key]) * (1 - Math.exp(-dt * SMOOTH_RATE));
  }

  updateLightning(dt) {
    this.flash *= Math.exp(-dt * FLASH_DECAY);

    // Pulsos secundarios del mismo rayo: ¡relámpago doble!
    if (this.flashQueue.length > 0) {
      let write = 0;
      for (let i = 0; i < this.flashQueue.length; i++) {
        const p = this.flashQueue[i];
        p.delay -= dt;
        if (p.delay > 0) {
          this.flashQueue[write++] = p;
        } else {
          this.flash = Math.max(this.flash, p.power);
        }
      }
      this.flashQueue.length = write;
    }

    if (this.storm < 0.5) { return; }

    this.nextStrike -= dt;
    if (this.nextStrike > 0) { return; }

    this.flash = 1;
    this.flashQueue.push({ delay: 0.14, power: 0.6 }, { delay: 0.32, power: 0.85 });
    this.nextStrike = 3 + Math.random() * 9;
  }

  updateRain(dt, anchor) {
    const rain = this.cur.rain;
    this.rainLines.visible = rain > 0.02;
    if (!this.rainLines.visible) { return; }

    this.rainMat.opacity = 0.5 * rain;
    this.rainLines.position.set(anchor.x, 0, anchor.z);

    const lean = 0.12;
    const slantX = this.cur.dx * lean * RAIN_SPEED * 0.4;
    const slantZ = this.cur.dz * lean * RAIN_SPEED * 0.4;
    const streak = 1.8;
    const pos = this.rainGeo.attributes.position.array;
    const half = RAIN_BOX / 2;

    for (let i = 0; i < RAIN_STREAKS; i++) {
      const hx = i * 3;
      this.rainHeads[hx + 1] -= RAIN_SPEED * dt;
      this.rainHeads[hx] += slantX * dt;
      this.rainHeads[hx + 2] += slantZ * dt;

      if (this.rainHeads[hx + 1] < 0) { this.rainHeads[hx + 1] = RAIN_TOP; }
      if (this.rainHeads[hx] > half) { this.rainHeads[hx] -= RAIN_BOX; }
      if (this.rainHeads[hx] < -half) { this.rainHeads[hx] += RAIN_BOX; }
      if (this.rainHeads[hx + 2] > half) { this.rainHeads[hx + 2] -= RAIN_BOX; }
      if (this.rainHeads[hx + 2] < -half) { this.rainHeads[hx + 2] += RAIN_BOX; }

      const v = i * 6;
      pos[v] = this.rainHeads[hx];
      pos[v + 1] = this.rainHeads[hx + 1];
      pos[v + 2] = this.rainHeads[hx + 2];
      pos[v + 3] = this.rainHeads[hx] - slantX * 0.02 * streak;
      pos[v + 4] = this.rainHeads[hx + 1] + streak;
      pos[v + 5] = this.rainHeads[hx + 2] - slantZ * 0.02 * streak;
    }
    this.rainGeo.attributes.position.needsUpdate = true;
  }

  updateFog(dt, anchor, horizonColor) {
    const amount = this.cur.fog;
    const half = FOG_AREA / 2;

    this.fogBanks.forEach((b) => {
      b.sprite.visible = amount > 0.03;
      if (!b.sprite.visible) { return; }

      // Los bancos derivan con el viento y se reciclan alrededor del barco
      b.ox += this.cur.dx * 1.6 * dt;
      b.oz += this.cur.dz * 1.6 * dt;
      if (b.ox > half) { b.ox -= FOG_AREA; }
      if (b.ox < -half) { b.ox += FOG_AREA; }
      if (b.oz > half) { b.oz -= FOG_AREA; }
      if (b.oz < -half) { b.oz += FOG_AREA; }

      b.sprite.position.set(anchor.x + b.ox, b.y, anchor.z + b.oz);
      b.sprite.material.opacity = 0.32 * amount;
      b.sprite.material.color.copy(horizonColor).lerp(WHITE, 0.35);
    });
  }

  update(dt, weather, anchor, dayLight) {
    const wKey = weather?.id || 'default';
    if (this._lastWeatherKey !== wKey) {
      this._lastWeatherKey = wKey;
      this._cachedProfile = profileOf(weather);
    }
    const p = this._cachedProfile;
    this.storm = p.storm;

    this.smooth('amp', p.amp, dt);
    this.smooth('overcast', p.overcast, dt);
    this.smooth('murk', p.murk, dt);
    this.smooth('foam', p.foam, dt);
    this.smooth('rain', p.rain, dt);
    this.smooth('fog', p.fog, dt);
    this.smooth('rot', p.rot, dt * 0.35);
    this.smooth('dx', p.dir[0], dt);
    this.smooth('dz', p.dir[1], dt);

    this.updateLightning(dt);
    this.updateRain(dt, anchor);
    this.updateFog(dt, anchor, this.sky.uniforms.uSkyHorizon.value);

    setWaveRotation(this.cur.rot);

    const o = this.ocean.uniforms;
    o.uAmp.value = this.cur.amp;
    o.uWaveRot.value = this.cur.rot;
    o.uMurk.value = this.cur.murk;
    o.uFoam.value = this.cur.foam;
    o.uFlash.value = this.flash;

    const s = this.sky.uniforms;
    s.uOvercast.value = this.cur.overcast;
    s.uFlash.value = this.flash;

    // Cielo cubierto: menos sol directo, más luz difusa; el rayo ilumina todo.
    dayLight.sunLight.intensity *= 1 - this.cur.overcast * 0.6;
    dayLight.hemiLight.intensity += this.flash * 1.6;
  }

  dispose() {
    this.scene.remove(this.rainLines);
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.fogBanks.forEach((b) => {
      this.scene.remove(b.sprite);
      b.sprite.material.dispose();
    });
    if (this.fogBanks[0]) { this.fogBanks[0].sprite.material.map.dispose(); }
  }
}
