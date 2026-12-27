import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES, CLAM_BANKS_INIT } from '../src/data/gameData.js';
import { CHART_BOX, projectToChart, getBankHealth, BANK_HEALTH } from '../src/engine/chartGeo.js';

test('projectToChart maps zones and clam banks inside SVG bounds', () => {
  const all = [...Object.values(ZONES), ...CLAM_BANKS_INIT];
  for (const pt of all) {
    const { cx, cy } = projectToChart(pt.x, pt.z);
    assert.ok(cx >= CHART_BOX.PAD_X && cx <= CHART_BOX.WIDTH - CHART_BOX.PAD_X);
    assert.ok(cy >= CHART_BOX.PAD_Y && cy <= CHART_BOX.HEIGHT - CHART_BOX.PAD_Y);
  }
});

test('projectToChart places deeper zones closer to the top than port', () => {
  const port = projectToChart(0, 6);
  const sotto = projectToChart(ZONES.sotto.x, ZONES.sotto.z);
  const largo = projectToChart(ZONES.largo.x, ZONES.largo.z);

  assert.ok(largo.cy < sotto.cy);
  assert.ok(sotto.cy < port.cy);
});

test('getBankHealth classifies ratios and closed banks', () => {
  assert.equal(getBankHealth(0.8, false), BANK_HEALTH.GOOD);
  assert.equal(getBankHealth(0.5, false), BANK_HEALTH.WARN);
  assert.equal(getBankHealth(0.2, false), BANK_HEALTH.LOW);
  assert.equal(getBankHealth(0.9, true), BANK_HEALTH.CLOSED);
});

test('projectToChart y unprojectChart son consistentes para puertos secundarios y marcas', async () => {
  const { unprojectChart } = await import('../src/engine/chartGeo.js');
  const { PORTS } = await import('../src/data/gameData.js');

  for (const port of Object.values(PORTS)) {
    const { cx, cy } = projectToChart(port.x, port.z);
    assert.ok(cx >= CHART_BOX.PAD_X && cx <= CHART_BOX.WIDTH - CHART_BOX.PAD_X);
    assert.ok(cy >= CHART_BOX.PAD_Y && cy <= CHART_BOX.HEIGHT - CHART_BOX.PAD_Y);
    const back = unprojectChart(cx, cy);
    assert.ok(Math.abs(back.x - port.x) <= 6);
    assert.ok(Math.abs(back.z - port.z) <= 6);
  }
});
