import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { World3D, SEA_LOCK } from '../src/scene3d/WorldScene.js';
import { WorldPicker } from '../src/scene3d/WorldPicker.js';

const SPOT_X = 40;
const SPOT_Z = -120;
const SPOT_HEADING = 0.4;
const PORT_Z = 26;
const SIM_FRAMES = 10;

// Construye un World3D con stubs minimos para ejercitar animate() sin WebGL.
function createStubWorld(state) {
  const noop = () => {};
  const world = new World3D({}, () => state);

  world.clock = { getDelta: () => 0.016, elapsedTime: 1 };
  world.dayCycle = { update: noop, lamps: 0 };
  world.weatherFx = { update: noop, waveAmp: 0.2, cur: { dx: 0, dz: 0 } };
  world.ocean = {
    uniforms: {
      uTime: { value: 0 },
      uFogDensity: { value: 0.001 },
      uBoatPos: { value: { set: noop } },
      uBoatHeading: { value: 0 },
      uBoatSpeed: { value: 0 }
    }
  };
  world.sky = {
    uniforms: { uTime: { value: 0 }, uSkyHorizon: { value: {} } },
    mesh: { position: { copy: noop } }
  };
  world.eraGrade = { update: noop };
  world.teresina3D = {
    lanternLight: { intensity: 0 },
    exhaustGroup: { visible: false },
    dredgeGroup: { visible: false },
    rudderGroup: { rotation: { y: 0 } },
    group: { position: { set: noop }, rotation: { set: noop } },
    sails: []
  };
  world.teresinaGlow = { material: { opacity: 0 } };
  world.lighthouseBeacon = { intensity: 0, target: { position: { set: noop } } };
  world.beaconGlow = { material: { opacity: 0 } };
  world.harborLights = { update: noop };
  world.eraKit = { hotel: { group: { visible: false } } };
  world.wake = { update: noop };
  world.smoke = { update: noop };
  world.seaLife = { update: noop };
  world.deckProps = { update: noop };
  world.assunta3D = { group: { visible: false, position: { set: noop }, rotation: { copy: noop } } };
  world.camera = { position: { lerp: noop }, lookAt: noop, setViewOffset: noop, clearViewOffset: noop, view: null };
  world.scene = { fog: null };
  world.renderer = { render: noop };

  return world;
}

// Ejecuta N frames de animate() con requestAnimationFrame stubbeado.
function stepFrames(world, count) {
  const prevRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;

  try {
    for (let i = 0; i < count; i++) {
      world.animate();
    }
  } finally {
    globalThis.requestAnimationFrame = prevRaf;
  }
}

test('seaLocked en fase mar mantiene la barca en el caladero sin devolverla a puerto', () => {
  const state = {
    phase: 'mar',
    ship: { hasMotor: false, hasDredge: false, velas: 100, motor: 0 },
    dayState: { activeWeather: null, paranza: false, fuelBought: 0 }
  };
  const world = createStubWorld(state);

  world.boatPhys = {
    x: SPOT_X,
    z: SPOT_Z,
    heading: SPOT_HEADING,
    speed: 6,
    autopilot: false,
    targetX: 0,
    targetZ: 0
  };
  world.setSeaLocked(SEA_LOCK.LOCKED);

  stepFrames(world, SIM_FRAMES);

  assert.equal(world.boatPhys.x, SPOT_X);
  assert.equal(world.boatPhys.z, SPOT_Z);
  assert.equal(world.boatPhys.heading, SPOT_HEADING);
});

test('fases fuera de mar y tierra devuelven la barca hacia el puerto', () => {
  const state = {
    phase: 'alba',
    ship: { hasMotor: false, hasDredge: false, velas: 100, motor: 0 },
    dayState: { activeWeather: null, paranza: false, fuelBought: 0 }
  };
  const world = createStubWorld(state);

  world.boatPhys = {
    x: SPOT_X,
    z: SPOT_Z,
    heading: SPOT_HEADING,
    speed: 0,
    autopilot: false,
    targetX: 0,
    targetZ: 0
  };

  stepFrames(world, SIM_FRAMES);

  assert.ok(Math.abs(world.boatPhys.x) < Math.abs(SPOT_X), 'x debe acercarse al puerto');
  assert.ok(Math.abs(world.boatPhys.z - PORT_Z) < Math.abs(SPOT_Z - PORT_Z), 'z debe acercarse al puerto');
});

test('setAutopilot, sailToPoint y resetBoatToPort limpian autopilotPortId, waypointFx y wake', () => {
  const state = { phase: 'mar', ship: {}, dayState: {} };
  const world = createStubWorld(state);
  let wpCleared = 0;
  let wakeReset = 0;
  world.waypointFx = { setTarget: () => {}, clear: () => { wpCleared++; } };
  world.wake = { update: () => {}, reset: () => { wakeReset++; } };

  world.sailToPort('cesenatico');
  assert.equal(world.autopilotPortId, 'cesenatico');

  world.setAutopilot({ x: 38, z: -95 });
  assert.equal(world.autopilotPortId, null);

  world.sailToPort('rimini');
  world.sailToPoint(10, -100);
  assert.equal(world.autopilotPortId, null);

  world.sailToPort('cesenatico');
  world.resetBoatToPort();
  assert.equal(world.autopilotPortId, null);
  assert.equal(world.autopilotDockId, null);
  assert.ok(wpCleared >= 1);
  assert.equal(wakeReset, 1);
  assert.equal(world.boatPhys.sailPoint, 'calm');
});

test('WorldPicker ignora mallas hijas ocultas por ancestro invisible', () => {
  const root = new THREE.Group();
  root.userData.pick = { kind: 'boat', id: 'teresina', label: 'Teresina' };
  const hiddenSub = new THREE.Group();
  hiddenSub.visible = false;
  const hiddenMesh = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), new THREE.MeshBasicMaterial());
  hiddenMesh.position.set(0, 0, -5);
  hiddenSub.add(hiddenMesh);
  root.add(hiddenSub);
  root.updateMatrixWorld(true);

  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  cam.position.set(0, 0, 5);
  cam.lookAt(0, 0, -5);
  cam.updateMatrixWorld(true);

  const fakeCanvas = {
    style: {},
    addEventListener: () => {},
    removeEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 })
  };
  const prevWin = globalThis.window;
  globalThis.window = { addEventListener: () => {}, removeEventListener: () => {} };
  try {
    const picker = new WorldPicker(fakeCanvas, cam, () => [root], {});
    const hit = picker._pickObject(50, 50);
    assert.equal(hit, null, 'No debe detectar mallas con ancestro visible=false');
    picker.dispose();
  } finally {
    globalThis.window = prevWin;
  }
});
