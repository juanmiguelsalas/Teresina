import test from 'node:test';
import assert from 'node:assert/strict';
import { HARBOR_DOCKS } from '../src/data/gameData.js';
import { clampHarborPos, getNearestDock, getDockDistances } from '../src/engine/harborNav.js';

test('todos los puntos de atraque quedan en agua libre sin colisión', () => {
  for (const dock of Object.values(HARBOR_DOCKS)) {
    const pos = clampHarborPos(dock.x, dock.z);
    assert.equal(pos.x, dock.x, `x alterada en ${dock.id}`);
    assert.equal(pos.z, dock.z, `z alterada en ${dock.id}`);
  }
});

test('clampHarborPos impide atravesar el muelle principal y el muelle de la Veleria', () => {
  const intoPier = clampHarborPos(0, 16);
  assert.ok(intoPier.z <= 11, `debe frenar frente al muelle, z=${intoPier.z}`);

  const intoVeleria = clampHarborPos(42, -2);
  assert.ok(intoVeleria.x <= 34 || intoVeleria.z <= -14, `debe repeler fuera de la Veleria: (${intoVeleria.x}, ${intoVeleria.z})`);
});

test('getNearestDock detecta Squero, Veleria, Muelle y devuelve null en mar abierto', () => {
  assert.equal(getNearestDock(-21, 7.5)?.id, 'squero');
  assert.equal(getNearestDock(31.5, -2)?.id, 'veleria');
  assert.equal(getNearestDock(0, 6)?.id, 'muelle');
  assert.equal(getNearestDock(0, -80), null);
});

test('getDockDistances devuelve los tres muelles con distancia numérica', () => {
  const list = getDockDistances(0, 0);
  assert.equal(list.length, 3);
  list.forEach((d) => assert.ok(Number.isFinite(d.dist) && d.dist >= 0));
});
