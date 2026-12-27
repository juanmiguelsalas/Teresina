import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSailState, SAIL_POINT, TRIM_MODE } from '../src/engine/sailPhysics.js';

test('navegar proa al viento sin motor entra en IN_IRONS con penalización suave', () => {
  // Barco rumbo -Z (heading=0), viento soplando hacia +Z (de frente).
  const res = computeSailState({ heading: 0, windX: 0, windZ: 1, windForce: 2, sailCond: 100, motorActive: false });
  assert.equal(res.point, SAIL_POINT.IN_IRONS);
  assert.equal(res.luffing, true);
  assert.ok(res.efficiency >= 0.25 && res.efficiency <= 0.32);
  assert.ok(res.maxSpeed > 3, 'no debe bloquear por completo el avance');
});

test('navegar de través (BEAM_REACH) rinde más velocidad que proa al viento y empopada', () => {
  const beam = computeSailState({ heading: 0, windX: 1, windZ: 0, windForce: 2, sailCond: 100, motorActive: false });
  const run = computeSailState({ heading: 0, windX: 0, windZ: -1, windForce: 2, sailCond: 100, motorActive: false });
  const head = computeSailState({ heading: 0, windX: 0, windZ: 1, windForce: 2, sailCond: 100, motorActive: false });

  assert.equal(beam.point, SAIL_POINT.BEAM_REACH);
  assert.equal(run.point, SAIL_POINT.RUNNING);
  assert.ok(beam.maxSpeed > run.maxSpeed);
  assert.ok(run.maxSpeed > head.maxSpeed);
  assert.ok(Math.abs(beam.heelAngle) > 0.02, 'debe generar escora lateral');
});

test('motor Ansaldo activo supera la penalización de proa al viento y calma chicha', () => {
  const headSail = computeSailState({ heading: 0, windX: 0, windZ: 1, windForce: 2, sailCond: 100, motorActive: false });
  const headMotor = computeSailState({ heading: 0, windX: 0, windZ: 1, windForce: 2, sailCond: 100, motorActive: true });
  const calmMotor = computeSailState({ heading: 0, windX: 0, windZ: 0, windForce: 0, sailCond: 100, motorActive: true });

  assert.equal(headMotor.luffing, false);
  assert.ok(headMotor.maxSpeed > headSail.maxSpeed * 2);
  assert.equal(calmMotor.point, SAIL_POINT.CALM);
  assert.ok(calmMotor.maxSpeed >= 12);
});

test('trim manual mal orientado penaliza frente al óptimo', () => {
  const auto = computeSailState({ heading: 0, windX: 1, windZ: 0, windForce: 2, trimMode: TRIM_MODE.AUTO });
  const bad = computeSailState({ heading: 0, windX: 1, windZ: 0, windForce: 2, trimMode: TRIM_MODE.MANUAL, manualTrim: -auto.sailYaw });

  assert.ok(bad.maxSpeed < auto.maxSpeed);
});
