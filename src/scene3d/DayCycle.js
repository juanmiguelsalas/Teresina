import * as THREE from 'three';

const BLOCKS_PER_DAY = 8;
const SUN_START = 0.01;  // el sol asoma al empezar la jornada
const SUN_END = 1.05;    // tras el ocaso: hora azul
const TIME_RATE = 1.2;
const COLOR_RATE = 0.05;
const MOON_HEIGHT = 0.55;

// Altura máxima del sol (seno de la elevación) por estación.
const SEASON_SUN_MAX = [0.85, 0.97, 0.72, 0.45];
const SEASON_SUN_POWER = [2.2, 2.4, 1.9, 1.5];

// Paleta por estación: amanecer, hora dorada, mediodía.
const SEASON_SKY = [
  { dawn: 0xf2a77a, gold: 0xf0cfa0, dayH: 0xbfdcef, dayZ: 0x2a6fb0 }, // Primavera: alba dorada-rosa
  { dawn: 0xffb27a, gold: 0xf6d9a8, dayH: 0xb2d9f0, dayZ: 0x1a62a8 }, // Verano: azul intenso
  { dawn: 0xe88a5a, gold: 0xe6b583, dayH: 0xc2d3dd, dayZ: 0x3c6a95 }, // Otoño: cobrizo
  { dawn: 0xa9a7b5, gold: 0xc4c0c0, dayH: 0xc9d3da, dayZ: 0x5a7f9f }  // Invierno: gris lila
];

const NIGHT_ZENITH = 0x070d1a;
const NIGHT_HORIZON = 0x101a2c;
const TWILIGHT_ZENITH = 0x2d3a5e;
const MOON_COLOR = 0x8fa6d8;
const DUSK_SUN_COLOR = 0xffb877;
const NOON_SUN_COLOR = 0xfff1cc;

const tmpA = new THREE.Color();
const tmpB = new THREE.Color();

// Interpola un color entre paradas [elevación, hex] según e.
function ramp(out, e, stops) {
  if (e <= stops[0][0]) { return out.setHex(stops[0][1]); }

  for (let i = 1; i < stops.length; i++) {
    if (e > stops[i][0]) { continue; }
    const [e0, c0] = stops[i - 1];
    const [e1, c1] = stops[i];
    tmpA.setHex(c0);
    tmpB.setHex(c1);
    return out.copy(tmpA).lerp(tmpB, (e - e0) / (e1 - e0));
  }
  return out.setHex(stops[stops.length - 1][1]);
}

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Ciclo día/noche continuo: el bloque horario mueve el sol por un arco
 * cuya altura y colores dependen de la estación.
 *
 *   alba         mediodía         ocaso
 *    s=0     ╭── s=0.5 ──╮        s=1
 *   ──╱──────╯           ╰──────╲──   horizonte
 *   Invierno: arco bajo · Verano: arco alto
 */
const SUN_COLOR_STOPS = [[0, DUSK_SUN_COLOR], [0.35, NOON_SUN_COLOR]];
const SEASON_ZENITH_STOPS = SEASON_SKY.map((pal) => [
  [-0.2, NIGHT_ZENITH], [0, TWILIGHT_ZENITH], [0.14, pal.dayZ], [0.9, pal.dayZ]
]);
const SEASON_HORIZON_STOPS = SEASON_SKY.map((pal) => [
  [-0.2, NIGHT_HORIZON], [0, pal.dawn], [0.12, pal.gold], [0.4, pal.dayH], [0.9, pal.dayH]
]);

export class DayCycle {
  constructor(sky, sunLight, hemiLight) {
    this.sky = sky;
    this.sunLight = sunLight;
    this.hemiLight = hemiLight;
    this.s = SUN_START;

    this.zenith = new THREE.Color();
    this.horizon = new THREE.Color();
    this.sunColor = new THREE.Color();
    this.sunDir = new THREE.Vector3();
    this.zenithTarget = new THREE.Color();
    this.horizonTarget = new THREE.Color();
    this.moonDir = new THREE.Vector3();
    this.night = 0;
    this.lamps = 0;
    this.elevation = 0;
  }

  update(dt, G, anchor) {
    const season = Math.min(3, Math.max(0, G.seasonIdx));
    const target = SUN_START + (SUN_END - SUN_START) * (G.block / BLOCKS_PER_DAY);

    // Nuevo día: el reloj retrocede de golpe; los colores suavizan el salto.
    if (target < this.s - 0.3) {
      this.s = target;
    }
    this.s += (target - this.s) * (1 - Math.exp(-dt * TIME_RATE));

    const sinMax = SEASON_SUN_MAX[season];
    const e = Math.sin(Math.PI * this.s) * sinMax;
    this.elevation = e;

    this.sunDir.set(Math.cos(Math.PI * this.s) * 0.8, e, -0.35).normalize();
    this.moonDir.set(-Math.cos(Math.PI * this.s) * 0.7, MOON_HEIGHT, 0.3).normalize();

    this.night = 1 - smoothstep(-0.12, 0.08, e);
    this.lamps = 1 - smoothstep(0.1, 0.35, e);

    this.updateSky(season, e, dt);
    this.updateLights(season, e, anchor);
  }

  updateSky(season, e, dt) {
    const zenithTarget = this.zenithTarget;
    const horizonTarget = this.horizonTarget;

    ramp(zenithTarget, e, SEASON_ZENITH_STOPS[season]);
    ramp(horizonTarget, e, SEASON_HORIZON_STOPS[season]);

    const k = 1 - Math.pow(1 - COLOR_RATE, dt * 60);
    this.sky.uniforms.uSkyZenith.value.lerp(zenithTarget, k);
    this.sky.uniforms.uSkyHorizon.value.lerp(horizonTarget, k);

    ramp(this.sunColor, e, SUN_COLOR_STOPS);
    this.sky.uniforms.uSunColor.value.copy(this.sunColor);
    this.sky.uniforms.uSunDir.value.copy(this.sunDir);
    this.sky.uniforms.uMoonDir.value.copy(this.moonDir);
    this.sky.uniforms.uNightFactor.value += (this.night - this.sky.uniforms.uNightFactor.value) * k;
  }

  updateLights(season, e, anchor) {
    const dayAmt = smoothstep(-0.05, 0.18, e);
    const moonAmt = smoothstep(-0.05, -0.18, e);
    const isDay = e >= -0.05;

    // Ancla el frustum de sombras a la posición del barco (snapped a rejilla de 4 m para evitar shimmer).
    let ax = 0;
    let az = 0;
    if (anchor && this.sunLight.target) {
      ax = Math.round(anchor.x / 4) * 4;
      az = Math.round(anchor.z / 4) * 4;
      this.sunLight.target.position.set(ax, 0, az);
      this.sunLight.target.updateMatrixWorld();
    }

    // El sol se atenúa hasta 0 en e = -0.05 antes de conmutar a la luna para evitar parpadeo de sombras.
    if (isDay) {
      this.sunLight.position.copy(this.sunDir).multiplyScalar(120).add(this.sunLight.target ? this.sunLight.target.position : tmpA.set(0, 0, 0));
      this.sunLight.color.copy(this.sunColor);
      this.sunLight.intensity = SEASON_SUN_POWER[season] * dayAmt;
    } else {
      this.sunLight.position.copy(this.moonDir).multiplyScalar(120).add(this.sunLight.target ? this.sunLight.target.position : tmpA.set(0, 0, 0));
      this.sunLight.color.setHex(MOON_COLOR);
      this.sunLight.intensity = 0.9 * moonAmt;
    }

    this.hemiLight.intensity = 0.5 + 0.4 * dayAmt;
    this.hemiLight.color.setHex(0xd9ecff).lerp(tmpA.setHex(0x5a70a8), this.night);
  }
}
