import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import { computeSailState } from '../src/engine/sailPhysics.js';
import { clampHarborPos } from '../src/engine/harborNav.js';
import { PostProcess } from '../src/scene3d/PostProcess.js';
import { WakeTrail } from '../src/scene3d/WakeTrail.js';
import { World3D, SEA_LOCK } from '../src/scene3d/WorldScene.js';
import { SoundEngine } from '../src/audio/SoundEngine.js';

// Mock mínimo de localStorage para GameEngine en Node.
const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: (k) => { storage.delete(k); },
  clear: () => { storage.clear(); }
};

const { GameEngine } = await import('../src/engine/simulation.js');
const { mergeLegacy, loadGame, loadLegacy } = await import('../src/engine/gameState.js');

function freshEngine() {
  localStorage.clear();
  return new GameEngine();
}

test('1.3 sailPhysics: viento hacia estribor (+X) escora el mástil a sotavento (rotation.z < 0)', () => {
  // Proa -Z (heading=0), viento sopla hacia +X (estribor).
  // En Three.js (+X estribor, +Y arriba, -Z proa), inclinar el mástil hacia +X exige rotation.z < 0.
  const res = computeSailState({ heading: 0, windX: 1, windZ: 0, windForce: 2, sailCond: 100, motorActive: false });
  assert.ok(res.heelAngle < 0, `esperaba heelAngle < 0, obtenido ${res.heelAngle}`);
});

test('1.2 harborNav: colisión costera frena el casco antes de la arena 3D (z = -7)', () => {
  const bellariaBeach = clampHarborPos(-60, -6);
  assert.ok(bellariaBeach.z <= -9.5, `Bellaria playa debe repeler antes de z=-7, obtenido z=${bellariaBeach.z}`);

  const riminiBeach = clampHarborPos(480, -6);
  assert.ok(riminiBeach.z <= -9.5, `Rimini playa debe repeler antes de z=-7, obtenido z=${riminiBeach.z}`);
});

test('1.4 simulation: pendingModal persiste criba y temporal en localStorage y se limpia al resolver', () => {
  const engine = freshEngine();
  const G = engine.state;
  G.phase = 'mar';
  G.dayState.activeWeather = { id: 'bora', name: 'Bora', windType: 'Bora', force: 2 };
  G.ship.casco = 80;

  engine.prepareStorm();
  const reloaded = loadGame();
  assert.equal(reloaded.pendingModal?.type, 'storm', 'el temporal debe persistirse en pendingModal');

  engine.applyStormDamage(10, false, 'Bora');
  const afterStorm = loadGame();
  assert.equal(afterStorm.pendingModal, null, 'pendingModal debe limpiarse tras aplicar daño');
});

test('1.6 simulation: Aligerar Bodega con bodega vacía NO reduce el daño del temporal', () => {
  const engine = freshEngine();
  const G = engine.state;
  G.ship.casco = 100;
  G.ship.pintura = 100;
  G.dayState.hold = [];

  engine.applyStormDamage(20, true, 'Scirocco');
  const totalLost = (100 - G.ship.casco) + (100 - G.ship.pintura);
  assert.equal(totalLost, 20, `no debe descontar daño con bodega vacía; daño aplicado=${totalLost}`);
});

test('2.1 simulation: embargoWarnings se resetea al pagar factura o quedar sin facturas', () => {
  const engine = freshEngine();
  const G = engine.state;
  G.embargoWarnings = 2;
  G.money = 100;
  G.bills = [{ id: 'b1', name: 'Tasa', amount: 10 }];

  engine.runSeasonalSettlement();
  assert.equal(G.embargoWarnings, 0, 'embargoWarnings debe volver a 0 tras pagar facturas');
});

test('2.2 simulation: reliquias no se dividen en paranza ni pierden frescura; dove_and_angel reduce daño de paranza', () => {
  const engine = freshEngine();
  const G = engine.state;
  G.dayState.paranza = true;
  G.dayState.block = 7;
  G.dayState.hold = [
    { species: 'Reliquia bélica 1944', size: 'L', qty: 1, unitValue: 18, freshness: 100, isRelic: true }
  ];

  engine.finishSeaDay();
  assert.equal(G.dayState.hold[0].freshness, 100, 'reliquia metálica no debe perder frescura');

  G.factions.Pueblo = 50;
  const prices = engine.getLonjaPrices();
  assert.equal(prices.vT, 18, `reliquia no debe dividirse por paranza (esperado 18, obtenido ${prices.vT})`);

  // Con dove_and_angel el multiplicador de temporal en paranza debe ser menor a 1.5.
  const eNoSaber = freshEngine();
  eNoSaber.state.dayState.paranza = true;
  eNoSaber.state.dayState.activeWeather = { id: 'bora', force: 2, windType: 'Bora' };
  eNoSaber.state.factions.Flotilla = 0;
  eNoSaber.state.ship.recognition = 0;
  const baseStorm = eNoSaber.prepareStorm();

  const eWithSaber = freshEngine();
  eWithSaber.state.dayState.paranza = true;
  eWithSaber.state.dayState.activeWeather = { id: 'bora', force: 2, windType: 'Bora' };
  eWithSaber.state.factions.Flotilla = 0;
  eWithSaber.state.ship.recognition = 0;
  eWithSaber.state.knowledge.push('dove_and_angel');
  const saberStorm = eWithSaber.prepareStorm();

  assert.ok(saberStorm.baseDmg < baseStorm.baseDmg, 'dove_and_angel debe reducir el daño de temporal en paranza');
});

test('2.3 simulation: instalar motor invalida p1_tradition solo en Era I', () => {
  const eEra2 = freshEngine();
  eEra2.state.eraIdx = 1;
  eEra2.state.money = 200;
  eEra2.state.actionsLeft = 2;
  eEra2.performSqueroAction('motor');
  assert.equal(eEra2.state.promises.p1_tradition, true, 'en Era II el motor no debe romper p1_tradition');

  const eEra1 = freshEngine();
  eEra1.state.eraIdx = 0;
  eEra1.state.money = 200;
  eEra1.state.actionsLeft = 2;
  eEra1.performSqueroAction('motor');
  assert.equal(eEra1.state.promises.p1_tradition, false, 'en Era I el motor debe invalidar p1_tradition');
});

test('2.4 simulation: advanceYear limpia hotelContract y hotelDays', () => {
  const engine = freshEngine();
  const G = engine.state;
  G.dayState.hotelContract = true;
  G.dayState.hotelDays = 3;

  engine.advanceYear();
  assert.equal(G.dayState.hotelContract, false);
  assert.equal(G.dayState.hotelDays, 0);
});

test('3.2 simulation: prepareStorm fatal emite onPhaseChange("defeat")', () => {
  const engine = freshEngine();
  let phaseEmitted = null;
  engine.listeners.onPhaseChange = (p) => { phaseEmitted = p; };
  engine.state.dayState.stormCount = 1;
  engine.state.ship.casco = 20;

  const res = engine.prepareStorm();
  assert.equal(res.fatal, true);
  assert.equal(phaseEmitted, 'defeat');
});

test('3.3 gameState: sotto sin pescar no hereda fishDebt en mergeLegacy', () => {
  const engine = freshEngine();
  const nextLegacy = mergeLegacy(loadLegacy(), engine.state, 500);
  assert.equal(nextLegacy.fishDebt.sotto, 0, `sotto intacto no debe generar deuda, obtenido ${nextLegacy.fishDebt.sotto}`);
});

test('2.5 PostProcess: malla etiquetada noGtao (océano) se oculta durante pase GTAO', () => {
  const prevWindow = globalThis.window;
  globalThis.window = { innerWidth: 800, innerHeight: 600 };
  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, 800 / 600, 0.5, 2600);
    const oceanMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.MeshBasicMaterial()
    );
    oceanMesh.userData.noGtao = true;
    scene.add(oceanMesh);

    const mockRenderer = {
      capabilities: { isWebGL2: true },
      getPixelRatio: () => 1,
      getSize: (t) => t.set(800, 600),
      getDrawingBufferSize: (t) => t.set(800, 600)
    };
    const post = new PostProcess(mockRenderer, scene, camera);
    post.gtaoPass.overrideVisibility();
    assert.equal(oceanMesh.visible, false, 'malla con noGtao debe ocultarse en GTAO');
    post.gtaoPass.restoreVisibility();
    assert.equal(oceanMesh.visible, true);
    post.dispose();
  } finally {
    if (prevWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = prevWindow;
    }
  }
});

test('2.8 WakeTrail.reset limpia buffers de puffs y spray', () => {
  const fakeWake = {
    nodes: [1, 2],
    ribbonGeo: { setDrawRange: () => {} },
    puffAcc: 1,
    sprayAcc: 1,
    puffAge: new Float32Array([0.1, 0.2]),
    puffCol: new Float32Array([0.8, 0.8, 0.8]),
    puffGeo: { attributes: { color: { needsUpdate: false } } },
    sprayAge: new Float32Array([0.1, 0.2]),
    sprayCol: new Float32Array([0.9, 0.9, 0.9]),
    sprayGeo: { attributes: { color: { needsUpdate: false } } }
  };

  WakeTrail.prototype.reset.call(fakeWake);

  assert.equal(fakeWake.puffCol[0], 0);
  assert.equal(fakeWake.sprayCol[0], 0);
  assert.equal(fakeWake.puffAcc, 0);
  assert.equal(fakeWake.sprayAcc, 0);
  assert.ok(fakeWake.sprayAge[0] >= 0.94);
  assert.equal(fakeWake.puffGeo.attributes.color.needsUpdate, true);
  assert.equal(fakeWake.sprayGeo.attributes.color.needsUpdate, true);
});

test('1.1 y 3.10 WorldScene: sailToPort encola bocana de entrada y respeta SEA_LOCK.LOCKED', () => {
  const state = {
    phase: 'mar',
    ship: { hasMotor: false, hasDredge: false, velas: 100, motor: 0 },
    dayState: { activeWeather: null, paranza: false, fuelBought: 0 }
  };
  const world = new World3D({}, () => state);
  world.boatPhys = { x: -120, z: -180, heading: 0, speed: 0, autopilot: false, targetX: 0, targetZ: 0 };

  // Bajo SEA_LOCK.LOCKED no debe armar autopilot.
  world.setSeaLocked(SEA_LOCK.LOCKED);
  world.sailToPort('cesenatico');
  assert.equal(world.boatPhys.autopilot, false, 'no debe activar autopilot cuando está bloqueado');

  // Desbloqueado debe apuntar primero a la bocana (-420, -64) antes que a la dársena (-420, -24).
  world.setSeaLocked(SEA_LOCK.OPEN);
  world.sailToPort('cesenatico');
  assert.equal(world.boatPhys.autopilot, true);
  assert.equal(world.boatPhys.targetX, -420);
  assert.ok(world.boatPhys.targetZ <= -64, `primer waypoint debe pasar por bocana z<=-64, obtenido z=${world.boatPhys.targetZ}`);
});

test('3.4 SoundEngine: dispose limpia referencias de nodos de audio', () => {
  const s = new SoundEngine();
  s.ctx = { close: () => {}, state: 'running' };
  s.master = {};
  s.seaGain = {};
  s.windGain = {};
  s.engineGain = {};

  s.dispose();

  assert.equal(s.ctx, null);
  assert.equal(s.master, null);
  assert.equal(s.seaGain, null);
  assert.equal(s.windGain, null);
  assert.equal(s.engineGain, null);
});
