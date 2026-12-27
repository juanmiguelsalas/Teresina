import test from 'node:test';
import assert from 'node:assert/strict';
import { HARBOR_DOCKS, PORTS } from '../src/data/gameData.js';
import { clampHarborPos, getNearestDock, getNearestPort, getDepthAt, getDockDistances } from '../src/engine/harborNav.js';

test('todos los puntos de atraque quedan en agua libre sin colisión', () => {
  for (const dock of Object.values(HARBOR_DOCKS)) {
    const pos = clampHarborPos(dock.x, dock.z);
    assert.equal(pos.x, dock.x, `x alterada en ${dock.id}`);
    assert.equal(pos.z, dock.z, `z alterada en ${dock.id}`);
  }
});

test('el eje central del canal del Uso queda libre desde el puerto hasta mar abierto', () => {
  for (let z = 60; z >= -100; z -= 10) {
    const pos = clampHarborPos(0, z);
    assert.equal(pos.x, 0, `canal bloqueado en z=${z}`);
    assert.equal(pos.z, z, `avance bloqueado en z=${z}`);
  }
});

test('clampHarborPos impide atravesar los moli, las orillas, la rampa y el pantalán', () => {
  const intoWestMolo = clampHarborPos(-17, -40);
  assert.ok(intoWestMolo.x >= -12.4 || intoWestMolo.x <= -24.6, `debe repeler del molo Bellaria: x=${intoWestMolo.x}`);

  const intoEastMolo = clampHarborPos(17, -40);
  assert.ok(intoEastMolo.x <= 12.4 || intoEastMolo.x >= 24.6, `debe repeler del molo Igea: x=${intoEastMolo.x}`);

  const intoRamp = clampHarborPos(-12.5, 54);
  assert.ok(intoRamp.x >= -8.9, `debe frenar frente a la rampa del Squero, x=${intoRamp.x}`);

  const intoVelJetty = clampHarborPos(13.0, 36);
  assert.ok(intoVelJetty.x <= 9.6, `debe frenar frente al pantalán de la Veleria, x=${intoVelJetty.x}`);

  const intoBeach = clampHarborPos(-60, 12);
  assert.ok(intoBeach.z <= 1.5, `debe frenar frente a la playa de Bellaria, z=${intoBeach.z}`);

  const pastBridge = clampHarborPos(0, 88);
  assert.ok(pastBridge.z <= 78, `debe frenar antes del puente del Uso, z=${pastBridge.z}`);
});

test('getNearestDock detecta Squero, Veleria, Muelle y devuelve null en mar abierto', () => {
  assert.equal(getNearestDock(-7.5, 54)?.id, 'squero');
  assert.equal(getNearestDock(7.5, 36)?.id, 'veleria');
  assert.equal(getNearestDock(-7.5, 26)?.id, 'muelle');
  assert.equal(getNearestDock(0, -80), null);
});

test('getDockDistances devuelve los tres muelles con distancia numérica', () => {
  const list = getDockDistances(0, 26);
  assert.equal(list.length, 3);
  list.forEach((d) => assert.ok(Number.isFinite(d.dist) && d.dist >= 0));
});

test('puertos secundarios (Cesenatico y Rimini) tienen bocana libre y detección por radio', () => {
  for (const id of ['cesenatico', 'rimini']) {
    const port = PORTS[id];
    const pos = clampHarborPos(port.x, port.z);
    assert.equal(pos.x, port.x, `x bloqueada en ${id}`);
    assert.equal(pos.z, port.z, `z bloqueada en ${id}`);
    assert.equal(getNearestPort(port.x, port.z)?.id, id);
  }
  assert.equal(getNearestPort(0, 26), null, 'el puerto base no es secundario');
});

test('getDepthAt devuelve profundidad creciente mar adentro y bajos junto a escolleras', () => {
  const shallow = getDepthAt(-120, -46);
  const deep = getDepthAt(0, -280);
  assert.ok(shallow <= 2.5, `debe marcar bajos cerca de escollera: ${shallow}`);
  assert.ok(deep > 12, `mar abierto debe ser profundo: ${deep}`);
});

test('getDepthAt mantiene calado navegable en dársena interior de Cesenatico y Rimini', () => {
  assert.ok(getDepthAt(-420, -3) >= 4.0, `Cesenatico interior: ${getDepthAt(-420, -3)}`);
  assert.ok(getDepthAt(420, -3) >= 4.0, `Rimini interior: ${getDepthAt(420, -3)}`);
});

test('getNearestPort no detecta puerto secundario desde fuera de los espigones', () => {
  assert.equal(getNearestPort(-396, -24), null);
  assert.equal(getNearestPort(396, -24), null);
});

test('escolleras dejan pasos navegables reales entre segmentos hasta |x| ≈ 362', () => {
  // Paso navegable entre [-82,-48] y [-138,-104] -> x = -93, z = -46
  const passW = clampHarborPos(-93, -46);
  assert.equal(passW.x, -93);
  assert.equal(passW.z, -46);

  // Segmento extendido de escollera en x = -340, z = -46 bloquea paso
  const rockW = clampHarborPos(-340, -46);
  assert.notEqual(rockW.z, -46);
});
