import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WAVES, getOceanHeightJS, setWaveRotation, createOceanSystem } from '../src/scene3d/OceanShader.js';

function makeMockSkyUniforms() {
  return {
    uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5) },
    uSunColor: { value: new THREE.Color(0xffffff) },
    uSkyZenith: { value: new THREE.Color(0x224488) },
    uSkyHorizon: { value: new THREE.Color(0x88aacc) },
    uNightFactor: { value: 0 }
  };
}

test('WAVES mantiene espectro rico y pendiente total segura', () => {
  assert.ok(WAVES.length >= 8);

  const totalSteep = WAVES.reduce((acc, w) => acc + w.steep, 0);
  assert.ok(totalSteep > 0.5 && totalSteep <= 0.72, `steep total fuera de rango: ${totalSteep}`);

  const lens = new Set(WAVES.map((w) => w.len));
  assert.equal(lens.size, WAVES.length);
  for (const w of WAVES) {
    assert.ok(w.len >= 11.5, `ola demasiado corta para la malla: ${w.len}`);
    assert.ok(Number.isFinite(w.phase));
    assert.ok(w.speed > 0.8 && w.speed < 1.2);
  }
});

test('getOceanHeightJS produce oleaje orgánico, escalable y sensible al viento', () => {
  setWaveRotation(0);

  const hCalm = getOceanHeightJS(12, -45, 3.5, 0.35);
  const hRough = getOceanHeightJS(12, -45, 3.5, 1.4);
  assert.ok(Number.isFinite(hCalm) && Number.isFinite(hRough));
  assert.ok(Math.abs(hRough) > Math.abs(hCalm) * 3.5);

  const hLater = getOceanHeightJS(12, -45, 5.2, 1.0);
  const hNow = getOceanHeightJS(12, -45, 3.5, 1.0);
  assert.notEqual(hNow, hLater);

  setWaveRotation(0.7);
  const hRotated = getOceanHeightJS(12, -45, 3.5, 1.0);
  assert.notEqual(hNow, hRotated);

  setWaveRotation(0);
});

test('createOceanSystem inyecta todas las olas en el shader y usa ruido rotado', () => {
  const { mesh, uniforms } = createOceanSystem(makeMockSkyUniforms());
  const vs = mesh.material.vertexShader;
  const fs = mesh.material.fragmentShader;

  assert.ok(uniforms.uTime && uniforms.uAmp && uniforms.uWaveRot);

  const gerstnerCalls = vs.match(/disp \+= gerstner\(.+\);/g) || [];
  assert.equal(gerstnerCalls.length, WAVES.length);
  for (const call of gerstnerCalls) {
    assert.doesNotMatch(call, /,\s*-?\d+(?=[,)])/, `literal entero en GLSL: ${call}`);
  }
  assert.match(vs, /waveMod\(/);
  assert.match(fs, /OCT_ROT/);
  assert.doesNotMatch(fs, /step\(38\.0, abs\(vWorldPos\.x\)\)/, 'espuma de escolleras debe respetar pasos navegables');
});
