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

test('clampHarborPos impide atravesar el muelle principal, la Veleria y los pantalanes', () => {
  const intoPier = clampHarborPos(0, 16);
  assert.ok(intoPier.z <= 11, `debe frenar frente al muelle, z=${intoPier.z}`);

  const intoVeleria = clampHarborPos(42, -2);
  assert.ok(intoVeleria.x <= 34 || intoVeleria.z <= -14, `debe repeler fuera de la Veleria: (${intoVeleria.x}, ${intoVeleria.z})`);

  // Rampa del Squero (x=-20.8, z=10.2..16) y pantalan de la Veleria (x=34.6..37, z=-4.4..0.4)
  const intoRamp = clampHarborPos(-20.8, 11.5);
  assert.ok(intoRamp.z <= 7.7, `debe frenar frente a la rampa del Squero, z=${intoRamp.z}`);

  const intoVelJetty = clampHarborPos(35.0, -2.0);
  assert.ok(intoVelJetty.x <= 32.1, `debe frenar frente al pantalan de la Veleria, x=${intoVelJetty.x}`);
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
