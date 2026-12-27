import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// Mock mínimo de localStorage para ejecutar GameEngine en Node.
const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: (k) => { storage.delete(k); },
  clear: () => { storage.clear(); }
};

const { GameEngine } = await import('../src/engine/simulation.js');
const { loadGame, loadLegacy, mergeLegacy } = await import('../src/engine/gameState.js');

function freshEngine() {
  localStorage.clear();
  return new GameEngine();
}

describe('GameEngine — regresión de auditoría', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('teachHeir actualiza heir.familyUnity y no duplica chioggia_blood', () => {
    const engine = freshEngine();
    const G = engine.state;
    const beforeUnity = G.heir.familyUnity;

    engine.teachHeir('sea');

    assert.equal(G.heir.familyUnity, beforeUnity + 5);
    assert.equal(G.familyUnity, undefined);
    assert.equal(G.knowledge.filter((k) => k === 'chioggia_blood').length, 1);
  });

  it('teachHeir("sea") desbloquea bricole_memory cuando seaCall >= 50', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.heir.seaCall = 45;

    engine.teachHeir('sea');

    assert.equal(G.heir.seaCall, 55);
    assert.ok(G.knowledge.includes('bricole_memory'));
  });

  it('resolveHistoricalEvent actualiza heir.familyUnity y aplica casco / HI prometidos', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.ship.casco = 70;
    G.dilemmaState.pending = { kind: 'event', id: 'ev_marejada_54' };

    engine.resolveHistoricalEvent('B');
    assert.equal(G.ship.casco, 78);

    const beforeUnity = G.heir.familyUnity;
    G.ship.velas = 70;
    G.dilemmaState.pending = { kind: 'event', id: 'ev_petroleo_73' };
    engine.resolveHistoricalEvent('B');

    assert.equal(G.heir.familyUnity, beforeUnity + 2);
    assert.equal(G.familyUnity, undefined);
    assert.equal(G.ship.velas, 74);
  });

  it('SABERES aplican sus efectos mecánicos', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.dayState.activeWeather = { id: 'bora_3', name: 'Bora F3', wind: 'Bora', force: 3, fog: 0, bonus: 2 };

    // chioggia_blood: -10% daño de temporales (forzando sin escolta)
    G.factions.Flotilla = 0;
    G.ship.recognition = 0;
    const withBlood = engine.prepareStorm().baseDmg;
    G.knowledge = [];
    G.dayState.stormCount = 0;
    const withoutBlood = engine.prepareStorm().baseDmg;
    assert.ok(withBlood < withoutBlood);

    // bricole_memory: no pierde frescura en bloque >= 6
    G.knowledge = ['bricole_memory'];
    G.block = 7;
    G.dayState.hold = [{ name: 'Sepia', size: 'M', qty: 1, unitValue: 10, freshness: 100 }];
    engine.finishSeaDay();
    assert.equal(G.dayState.hold[0].freshness, 100);

    // ansaldo_ear: -20% desgaste de motor
    G.knowledge = ['ansaldo_ear'];
    G.ship.hasMotor = true;
    G.ship.motor = 100;
    G.dayState.hold = [];
    engine.finishSeaDay();
    assert.equal(G.ship.motor, 98.8);

    // hotel_etiquette: +10% valor de venta en lonja
    G.knowledge = ['hotel_etiquette'];
    G.eraIdx = 2;
    G.factions.Pescheria = 50;
    G.factions.Pueblo = 50;
    G.dayState.paranza = false;
    G.dayState.hold = [{ name: 'Rombo', size: 'L', qty: 1, unitValue: 100, freshness: 100 }];
    const withEtiq = engine.getLonjaPrices();
    G.knowledge = [];
    const withoutEtiq = engine.getLonjaPrices();
    assert.ok(withEtiq.vH > withoutEtiq.vH);

    // lagoon_steward: +15% recuperación de chirlas en liquidación
    G.knowledge = ['lagoon_steward'];
    G.clamBanks[0].biomass = 50;
    engine.runSeasonalSettlement();
    assert.ok(G.clamBanks[0].biomass > 62);
  });

  it('promises: p2_respect se desbloquea en Era II y p1_debt_free en advanceYear', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.eraIdx = 1;
    G.factions.Flotilla = 65;
    G.ship.recognition = 22;
    G.dayState.hold = [];

    engine.finishSeaDay();
    assert.equal(G.promises.p2_respect, true);
    assert.equal(G.factions.Flotilla, 65);

    // p1_debt_free cuando advanceYear liquida la última letra original
    G.eraIdx = 0;
    G.year = 1948;
    G.money = 100;
    G.bills = [{ amount: 24, due: 'Verano 1948', orig: true }];
    G.promises.p1_debt_free = false;
    engine.advanceYear([]);
    assert.equal(G.promises.p1_debt_free, true);
  });

  it('advanceYear resetea taughtThisSeason y sincroniza visuales al pasar a Era IV', () => {
    const engine = freshEngine();
    const G = engine.state;
    let synced = 0;
    engine.bind({ onVisualSync: () => { synced++; } });

    G.eraIdx = 2;
    G.year = 1980;
    G.heir.taughtThisSeason = true;

    engine.advanceYear([]);

    assert.equal(G.eraIdx, 3);
    assert.equal(G.heir.taughtThisSeason, false);
    assert.ok(synced >= 1);
  });

  it('persiste derrota fatal, settlement e interlude correctamente', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.dayState.activeWeather = { id: 'bora_3', name: 'Bora F3', wind: 'Bora', force: 3, fog: 0, bonus: 2 };
    G.dayState.stormCount = 1;
    G.ship.casco = 20;

    const info = engine.prepareStorm();
    assert.equal(info.fatal, true);
    assert.equal(G.phase, 'defeat');
    assert.equal(loadGame().phase, 'defeat');

    const eng2 = freshEngine();
    eng2.runSeasonalSettlement();
    assert.equal(eng2.state.phase, 'settlement');
    assert.ok(loadGame().pendingModal);
  });

  it('patrulla multa siempre en banco cerrado aunque Capitaneria >= 42', () => {
    const engine = freshEngine();
    engine.state.factions.Capitaneria = 80;
    engine.state.money = 50;

    const res = engine.resolvePatrolInspection(true);
    assert.equal(res.fine, 20);
    assert.equal(engine.state.money, 30);
  });

  it('resolveCriba solo descarta menudos de la calada actual y respeta bankCapPenalty', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.bankCapPenalty.sotto = 20;
    G.fishBankHealth.sotto = 79;
    G.dayState.hold = [
      { name: 'Sardina', size: 'S', qty: 1, unitValue: 4, freshness: 100, castId: 1 },
      { name: 'Sardina', size: 'S', qty: 1, unitValue: 4, freshness: 100, castId: 2 }
    ];
    G.dayState.lastCastId = 2;

    engine.resolveCriba(true, 1, 'sotto');

    assert.equal(G.dayState.hold.length, 1);
    assert.equal(G.dayState.hold[0].castId, 1);
    assert.equal(G.fishBankHealth.sotto, 80);
  });

  it('performCast en Era IV rechaza bancos cerrados', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.eraIdx = 3;
    G.dayState.zoneId = 'uso';
    G.dayState.activeWeather = { id: 'maestral_1', name: 'Maestral F1', wind: 'Maestral', force: 1, fog: 0, bonus: 0 };
    G.clamBanks[0].closed = true;

    const res = engine.performCast();
    assert.equal(res.status, 'closed');
    assert.equal(G.dayState.hold.length, 0);
  });

  it('squeroAction y paintHeraldry consumen acciones y cierran el día al llegar a 0', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.money = 100;
    G.ship.pintura = 50;
    G.dayState.tierraActionsLeft = 1;
    let ended = false;
    engine.bind({
      onPhaseChange: (p) => {
        if (p === 'alba' || p === 'event' || p === 'dilemma' || p === 'settlement') {
          ended = true;
        }
      }
    });

    engine.paintHeraldry({ base: 'azul', accent: 'blanco', geom: 'Diagonal', emblem: 'Media luna' });
    assert.equal(G.ship.pintura, 75);
    assert.equal(G.money, 92);
    assert.equal(ended, true);
  });

  it('C1: paintHeraldry y finishSeaDay suben recognition para desbloquear p2_respect', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.eraIdx = 1;
    G.money = 50;
    G.ship.recognition = 10;
    G.ship.pintura = 60;
    G.factions.Flotilla = 65;

    engine.paintHeraldry({ base: 'azul', accent: 'blanco', geom: 'Diagonal', emblem: 'Media luna' });
    assert.equal(G.ship.recognition, 18);

    G.dayState.hold = [{ name: 'Sepia', size: 'M', qty: 1, unitValue: 10, freshness: 100 }];
    engine.finishSeaDay();
    assert.equal(G.ship.recognition, 20);
    assert.equal(G.promises.p2_respect, true);
  });

  it('C2: bancarrota en Invierno transiciona a defeat en lugar de interlude', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.seasonIdx = 3;
    G.money = 0;
    G.heirlooms = [];
    G.embargoWarnings = 2;
    G.bills = [{ amount: 24, due: 'Invierno 1948', orig: true }];

    let lastPhase = null;
    engine.bind({ onPhaseChange: (p) => { lastPhase = p; } });

    engine.runSeasonalSettlement();
    assert.equal(G.stats.bankrupt, true);
    assert.equal(G.phase, 'defeat');
    assert.equal(lastPhase, 'defeat');
    assert.equal(loadGame().phase, 'defeat');
  });

  it('H1: performCast, resolveCriba y advanceBlocks persisten en localStorage', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.phase = 'mar';
    G.dayState.zoneId = 'sotto';
    G.dayState.activeWeather = { id: 'maestral_1', name: 'Maestral F1', wind: 'Maestral', force: 1, fog: 0, bonus: 0 };

    engine.advanceBlocks(2);
    assert.equal(loadGame().block, 2);

    engine.performCast();
    assert.equal(loadGame().block, 3);
    assert.ok(loadGame().dayState.hold.length > 0);

    G.dayState.hold.push({ name: 'Sardina', size: 'S', qty: 1, unitValue: 4, freshness: 100, castId: G.dayState.lastCastId });
    engine.resolveCriba(true, 1, 'sotto');
    assert.equal(loadGame().stats.juvenilesTotal, 1);
  });

  it('H3 y H4: selectSeaTarget valida era/cierre y chargeNavLeg cobra solo una vez', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.phase = 'mar';
    G.eraIdx = 0;
    G.block = 0;
    G.ship.hasMotor = true;
    G.ship.motor = 100;
    G.dayState.fuelBought = 3;

    // En Era I no permite seleccionar banco de chirlas
    assert.equal(engine.selectSeaTarget('uso'), null);
    const largo = engine.selectSeaTarget('largo');
    assert.equal(largo.id, 'largo');
    assert.equal(G.dayState.zoneId, 'largo');

    // Primera carga descuenta 1 bloque y 1 combustible; la segunda es no-op
    assert.equal(engine.chargeNavLeg(largo), true);
    assert.equal(G.block, 1);
    assert.equal(G.dayState.fuelBought, 2);
    assert.equal(engine.chargeNavLeg(largo), false);
    assert.equal(G.block, 1);
    assert.equal(G.dayState.fuelBought, 2);

    // En bloque 8 (noche) no cobra combustible
    G.block = 8;
    const sotto = engine.selectSeaTarget('sotto');
    assert.equal(engine.chargeNavLeg(sotto), false);
    assert.equal(G.dayState.fuelBought, 2);

    // En Era IV rechaza zonas de pesca y bancos cerrados
    G.eraIdx = 3;
    G.clamBanks[0].closed = true;
    assert.equal(engine.selectSeaTarget('sotto'), null);
    assert.equal(engine.selectSeaTarget('uso'), null);
    assert.equal(engine.selectSeaTarget('cagnona').id, 'cagnona');
  });

  it('M2: hotel_etiquette solo bonifica vH y no vL ni vT', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.eraIdx = 2;
    G.factions.Pescheria = 50;
    G.factions.Pueblo = 50;
    G.dayState.paranza = false;
    G.dayState.hold = [{ name: 'Rombo', size: 'L', qty: 1, unitValue: 100, freshness: 100 }];

    G.knowledge = [];
    const base = engine.getLonjaPrices();
    G.knowledge = ['hotel_etiquette'];
    const withSaber = engine.getLonjaPrices();

    assert.equal(withSaber.vL, base.vL);
    assert.equal(withSaber.vT, base.vT);
    assert.ok(withSaber.vH > base.vH);
  });

  it('M3: applyEffects soporta fx.saber', () => {
    const engine = freshEngine();
    engine.applyEffects({ saber: 'ansaldo_ear' });
    assert.ok(engine.state.knowledge.includes('ansaldo_ear'));
  });

  it('M5: inspeccion resetea raciones, motor consume accion y Era IV sincroniza zoneId', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.money = 200;
    G.dayState.tierraActionsLeft = 2;
    engine.performSqueroAction('motor');
    assert.equal(G.ship.hasMotor, true);
    assert.equal(G.dayState.tierraActionsLeft, 1);

    G.eraIdx = 2;
    G.year = 1980;
    G.dayState.zoneId = 'largo';
    engine.advanceYear([]);
    assert.equal(G.eraIdx, 3);
    assert.equal(G.dayState.zoneId, 'uso');
  });

  it('puertos secundarios permiten vender con multiplicador, calafatear y refugiarse', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.money = 30;
    G.ship.casco = 60;
    G.dayState.tension = 6;
    G.dayState.hold = [{ name: 'Rodaballo', size: 'L', qty: 2, unitValue: 10 }];

    const sale = engine.sellAtPort('rimini');
    assert.equal(sale.ok, true);
    assert.ok(sale.earned > 20, 'Rimini debe bonificar especies nobles');
    assert.equal(G.dayState.hold.length, 0);

    const rep = engine.repairAtPort('cesenatico');
    assert.equal(rep.ok, true);
    assert.ok(G.ship.casco > 60);

    const sh = engine.shelterAtPort('cesenatico');
    assert.equal(sh.ok, true);
    assert.equal(G.dayState.tension, 3);
  });

  it('F1-1: Squero tradicional repara motor Ansaldo y chargeNavLeg no usa motor <= 10', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.money = 100;
    G.ship.hasMotor = true;
    G.ship.motor = 8;
    G.dayState.tierraActionsLeft = 2;

    // Motor inoperativo (<= 10) no debe consumir combustible ni reducir bloques
    G.dayState.fuelBought = 2;
    G.block = 0;
    const largo = engine.selectSeaTarget('largo');
    engine.chargeNavLeg(largo);
    assert.equal(G.dayState.fuelBought, 2);
    assert.equal(G.block, 3);

    // Squero trad debe reparar el motor
    engine.performSqueroAction('trad');
    assert.ok(G.ship.motor > 10, `motor debería repararse, actual: ${G.ship.motor}`);

    // En Era IV advanceYear no degrada un motor ya mantenido a 100
    G.eraIdx = 3;
    G.year = 1983;
    G.ship.motor = 100;
    engine.advanceYear([]);
    assert.equal(G.ship.motor, 100);
  });

  it('F1-2: mergeLegacy reduce fishDebt tras una campaña sana', () => {
    const engine = freshEngine();
    const G = engine.state;
    const prev = { runs: 1, bestScore: 500, fishDebt: { sotto: 30, mezzo: 0, largo: 0 }, clamDebt: {} };
    G.bankCapPenalty.sotto = 30;
    G.fishBankHealth.sotto = 70; // Tope sano completo (100 - 30)

    const next = mergeLegacy(prev, G, 600);
    assert.ok(next.fishDebt.sotto < 30, `fishDebt debe bajar en campaña sana, fue ${next.fishDebt.sotto}`);
  });

  it('F1-3 y F1-4: bonus 0 no suma tensión y moral/facciones 0 no se resetean en eventos', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.dayState.zoneId = 'sotto';
    G.dayState.tension = 0;
    G.dayState.activeWeather = { id: 'calma', name: 'Calma Chicha', wind: 'Calma', force: 0, fog: 0, bonus: 0 };

    engine.performCast();
    // target.tension de sotto es 1 + bonus 0 = 1 (no 2)
    assert.equal(G.dayState.tension, 1);

    G.moral = 0;
    G.factions.Flotilla = 0;
    G.factions.Pescheria = 0;
    G.factions.Hoteleros = 0;
    G.dilemmaState.pending = { kind: 'event', id: 'ev_marejada_54' };
    engine.resolveHistoricalEvent('A');
    assert.ok(G.moral <= 15, `moral no debe saltar a 50, fue ${G.moral}`);
    assert.ok(G.factions.Pescheria <= 15, `Pescheria no debe saltar a 50, fue ${G.factions.Pescheria}`);
  });

  it('F1-5: sellAtPort aplica reparto paranza (0.5) y frescura', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.dayState.paranza = true;
    G.dayState.hold = [{ name: 'Sardina', size: 'M', qty: 10, unitValue: 4, freshness: 50 }];
    // Base 40 * freshness 0.5 = 20 * cesenatico fishMult 1.22 = 24.4 * paranza 0.5 = 12.2 -> 12
    const res = engine.sellAtPort('cesenatico');
    assert.equal(res.earned, 12);
  });

  it('F1-6: bancarrota en Primavera se levanta si se paga deuda antes de Invierno', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.seasonIdx = 0;
    G.money = 0;
    G.heirlooms = [];
    G.embargoWarnings = 2;
    G.bills = [{ amount: 20, due: 'Primavera 1948', orig: true }];

    engine.runSeasonalSettlement();
    assert.equal(G.stats.bankrupt, true);

    // El jugador consigue dinero y paga la letra en Verano
    G.money = 100;
    engine.runSeasonalSettlement();
    assert.equal(G.stats.bankrupt, false);
  });

  it('F1-7: desgaste diario e invernal de casco se detiene en 1 y no hunde en puerto', () => {
    const engine = freshEngine();
    const G = engine.state;
    G.ship.casco = 1.5;
    G.dayState.hold = [];
    engine.finishSeaDay();
    assert.equal(G.ship.casco, 1);

    G.seasonIdx = 3;
    G.ship.casco = 2;
    engine.runSeasonalSettlement();
    assert.equal(G.ship.casco, 1);
  });

  it('F1-8: loadGame y loadLegacy toleran JSON válido malformado sin crashear', () => {
    localStorage.setItem('teresina_vite_save_v1', '{}');
    assert.equal(loadGame(), null);

    localStorage.setItem('teresina_vite_save_v1', '"texto"');
    assert.equal(loadGame(), null);

    localStorage.setItem('teresina_vite_legacy_v1', '{"fishDebt":null,"clamDebt":null}');
    const leg = loadLegacy();
    assert.deepEqual(leg.fishDebt, {});
    assert.deepEqual(leg.clamDebt, {});
  });

  it('F1-M: Flotilla no se recorta en Era II, dilemas validan fondos, puertos usan advanceBlocks y aparejos=0 bloquea calada', () => {
    const engine = freshEngine();
    const G = engine.state;

    // Flotilla > 60 en Era II con recognition < 20 no se recorta
    G.eraIdx = 1;
    G.factions.Flotilla = 78;
    G.ship.recognition = 10;
    G.dayState.hold = [];
    engine.finishSeaDay();
    assert.equal(G.factions.Flotilla, 78);

    // Dilema de pago bloqueado sin dinero suficiente
    G.money = 0;
    G.dilemmaState.pending = { kind: 'dilemma', id: 'redline_inspector' };
    assert.equal(engine.resolveDilemma('B'), false);
    assert.notEqual(G.dilemmaState.pending, null);

    // repairAtPort / shelterAtPort bloqueados en bloque 8 y actualizan clima al avanzar bloque
    G.block = 8;
    G.money = 50;
    assert.equal(engine.shelterAtPort('cesenatico').ok, false);
    assert.equal(engine.repairAtPort('cesenatico').ok, false);

    G.block = 2;
    G.dayState.forecast = [
      { id: 'w0', wind: 'Maestral', force: 1, bonus: 0 },
      { id: 'w1', wind: 'Bora', force: 3, bonus: 2 },
      { id: 'w2', wind: 'Calma', force: 0, bonus: 0 }
    ];
    G.dayState.activeWeather = G.dayState.forecast[0];
    assert.equal(engine.shelterAtPort('cesenatico').ok, true);
    assert.equal(G.dayState.activeWeather.id, 'w1');

    // performCast rechaza aparejos <= 0
    G.block = 1;
    G.ship.aparejos = 0;
    assert.equal(engine.performCast().status, 'no_gear');

    // bricole_memory se desbloquea cuando seaCall >= 50 vía applyEffects
    G.heir.seaCall = 46;
    G.knowledge = [];
    engine.applyEffects({ seaCall: 6 });
    assert.ok(G.knowledge.includes('bricole_memory'));
  });
});
