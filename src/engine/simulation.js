import { SEASONS, ERAS, WEATHER_DECK, ZONES, FISH_SPECIES, PORTS } from '../data/gameData.js';
import { HISTORICAL_EVENTS, SABERES, DILEMMAS } from '../data/narrativeData.js';
import {
  createInitialState, loadGame, saveGame, clearSave,
  loadLegacy, saveLegacy, mergeLegacy, computeLegacyScore
} from './gameState.js';

const DILEMMA_CHANCE = 0.35;
const DILEMMA_MIN_GAP = 2;
const DILEMMA_MAX_REPEAT = 2;
const STAT_MAX = 100;

// Modificadores de Saberes, clima y acciones en tierra.
const SABER_STORM_MULT = 0.9;
const SABER_JARCIA_MULT = 0.85;
const PARANZA_STORM_MULT = 1.5;
const SABER_PARANZA_STORM_MULT = 1.2;
const PARANZA_SHARE = 0.5;
const SABER_MOTOR_MULT = 0.8;
const SABER_HOTEL_MULT = 1.1;
const SABER_CLAM_RECOV_MULT = 1.15;
const BRICOLE_SEACALL_MIN = 50;
const RESPECT_FLOTILLA_MIN = 60;
const RESPECT_RECOG_MIN = 20;
const ALGA_GEAR_WEAR = 2;
const GULL_FLOTILLA_BONUS = 1;
const HERALDRY_COST = 6;
const HERALDRY_PAINT_GAIN = 25;
const HERALDRY_RECOG_GAIN = 8;
const SEA_RECOG_GAIN = 2;
const SEA_RECOG_MIN_PAINT = 70;
const SQUERO_TRAD_COST = 18;
const SQUERO_FAST_COST = 9;
const SQUERO_MOTOR_REPAIR = 30;
const MOTOR_MIN_ACTIVE = 10;
const PASSIVE_HULL_FLOOR = 1;
const MOTOR_CASH_COST = 180;
const MOTOR_BILL_COUNT = 8;
const MOTOR_BILL_AMOUNT = 26;
const TRATTORIA_COST = 8;
const PATROL_CLOSED_FINE = 20;
const PATROL_ROUTINE_FINE = 5;
const PATROL_DISTRUST_LIMIT = 42;
const HI_PARTS = ['casco', 'jarcia', 'velas', 'pintura'];

const clamp = (v, lo = 0, hi = STAT_MAX) => Math.min(hi, Math.max(lo, v));

// Mezcla Fisher-Yates sin sesgo para el mazo de clima.
function shuffleDeck(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class GameEngine {
  constructor() {
    this.state = loadGame() || createInitialState();
    this.listeners = { onLog: () => {}, onPhaseChange: () => {}, onVisualSync: () => {} };
  }

  bind(callbacks) {
    this.listeners = { ...this.listeners, ...callbacks };
  }

  log(msg) {
    this.listeners.onLog(msg, this.state);
  }

  save() {
    saveGame(this.state);
  }

  // Guarda en el legado la huella de esta dinastía sobre el mar (una vez).
  recordLegacy() {
    const G = this.state;
    if (G.legacyRecorded || G.stats.totalSailedDays === 0) return;
    G.legacyRecorded = true;
    const { total } = computeLegacyScore(G);
    saveLegacy(mergeLegacy(loadLegacy(), G, total));
  }

  resetCampaign() {
    this.recordLegacy();
    clearSave();
    this.state = createInitialState();
    this.listeners.onVisualSync(this.state);
    this.listeners.onPhaseChange('prologue');
  }

  getActiveTarget() {
    const G = this.state;
    if (G.eraIdx === 3) return G.clamBanks.find(b => b.id === G.dayState.zoneId) || G.clamBanks[0];
    return ZONES[G.dayState.zoneId] || ZONES.sotto;
  }

  startAlba() {
    const G = this.state;
    G.phase = 'alba';
    G.block = 0;
    G.dayState.tension = 0;
    G.dayState.hold = [];
    G.dayState.stormCount = 0;
    G.dayState.navChargedZoneId = null;

    const shuffled = shuffleDeck(WEATHER_DECK);
    G.dayState.forecast = shuffled.slice(0, 3);
    G.dayState.activeWeather = G.dayState.forecast[0];
    G.dayState.flotillaRatio = +(0.35 + Math.random() * 0.55).toFixed(2);

    if (G.factions.Capitaneria < 30 && Math.random() < 0.25) {
      this.log('Inspección de Capitanería en el muelle: pierdes el día de faena.');
      G.phase = 'tierra';
      G.pendingModal = null;
      G.dayState.rations = 'standard';
      G.dayState.tierraActionsLeft = 2;
      this.save();
      this.listeners.onPhaseChange('tierra', 'Inspección de Capitanería: hoy no puedes zarpar.');
      return;
    }
    G.pendingModal = null;
    const pending = this.pickPending();
    this.save();
    this.listeners.onPhaseChange(pending ? pending.kind : 'alba', pending ? pending.data : null);
  }

  // Crónica histórica pendiente o dilema aleatorio de faena.
  pickPending() {
    const G = this.state;
    const ds = G.dilemmaState;
    ds.pending = null;

    const ev = HISTORICAL_EVENTS.find(
      (e) => e.eraIdx === G.eraIdx && G.year >= e.minYear && !G.resolvedEvents.includes(e.id)
    );
    if (ev) {
      ds.pending = { kind: 'event', id: ev.id };
      return { kind: 'event', data: ev };
    }

    ds.sinceLast++;
    if (ds.sinceLast < DILEMMA_MIN_GAP || Math.random() > DILEMMA_CHANCE) return null;

    const pool = DILEMMAS.filter((d) =>
      d.eras.includes(G.eraIdx) && (!d.when || d.when(G)) && (ds.seen[d.id] || 0) < DILEMMA_MAX_REPEAT
    );
    if (pool.length === 0) return null;

    const d = pool[Math.floor(Math.random() * pool.length)];
    ds.sinceLast = 0;
    ds.seen[d.id] = (ds.seen[d.id] || 0) + 1;
    ds.pending = { kind: 'dilemma', id: d.id };
    return { kind: 'dilemma', data: d };
  }

  getPending() {
    const p = this.state.dilemmaState.pending;
    if (!p) return null;
    const list = p.kind === 'event' ? HISTORICAL_EVENTS : DILEMMAS;
    const data = list.find((x) => x.id === p.id);
    return data ? { kind: p.kind, data } : null;
  }

  resolveDilemma(opt) {
    const G = this.state;
    const pending = this.getPending();
    if (!pending || pending.kind !== 'dilemma') { return false; }

    const chosen = opt === 'A' ? pending.data.optA : pending.data.optB;
    if (chosen.fx?.money < 0 && G.money < Math.abs(chosen.fx.money)) {
      return false;
    }
    this.applyEffects(chosen.fx);
    G.dilemmaState.pending = null;
    this.log(`${pending.data.title}: ${chosen.label.split(' (')[0]}.`);
    this.save();
    this.listeners.onVisualSync(G);
    this.listeners.onPhaseChange('alba');
    return true;
  }

  checkBricoleUnlock() {
    const G = this.state;
    if (G.heir.seaCall >= BRICOLE_SEACALL_MIN && !G.knowledge.includes('bricole_memory')) {
      G.knowledge.push('bricole_memory');
      this.log('Saber desbloqueado: Memoria de las Bricole.');
    }
  }

  addChartMark(mark) {
    const G = this.state;
    const list = G.chartMarks || [];
    G.chartMarks = [...list.slice(-11), mark];
    this.save();
  }

  removeChartMark(id) {
    const G = this.state;
    G.chartMarks = (G.chartMarks || []).filter((m) => m.id !== id);
    this.save();
  }

  applyEffects(fx) {
    const G = this.state;
    if (fx.money) G.money = Math.max(0, G.money + fx.money);
    if (fx.moral) G.moral = clamp(G.moral + fx.moral);
    Object.entries(fx.factions || {}).forEach(([k, v]) => { G.factions[k] = clamp((G.factions[k] || 0) + v); });
    ['aparejos', 'casco', 'pintura'].forEach((k) => { if (fx[k]) G.ship[k] = clamp(G.ship[k] + fx[k]); });
    if (fx.recognition) G.ship.recognition = clamp(G.ship.recognition + fx.recognition);
    if (fx.bill) G.bills.push({ amount: fx.bill, due: 'Crédito del squero', orig: false });
    if (fx.hotelDays) { G.dayState.hotelContract = true; G.dayState.hotelDays = fx.hotelDays; }
    if (fx.loseHeirloom && G.heirlooms.length > 0) G.heirlooms.pop();
    if (fx.seaCall) {
      G.heir.seaCall = clamp(G.heir.seaCall + fx.seaCall);
      this.checkBricoleUnlock();
    }
    if (fx.landCall) G.heir.landCall = clamp(G.heir.landCall + fx.landCall);
    if (fx.unity) G.heir.familyUnity = clamp(G.heir.familyUnity + fx.unity);
    if (fx.saber && SABERES[fx.saber] && !G.knowledge.includes(fx.saber)) {
      G.knowledge.push(fx.saber);
    }

    if (fx.fishWorst) {
      const worst = Object.keys(G.fishBankHealth).sort((a, b) => G.fishBankHealth[a] - G.fishBankHealth[b])[0];
      G.fishBankHealth[worst] = clamp(G.fishBankHealth[worst] + fx.fishWorst, 0, 100 - (G.bankCapPenalty[worst] || 0));
    }

    const openBanks = G.clamBanks.filter((b) => !b.closed);
    if ((fx.clamWorst || fx.clamClose) && openBanks.length > 0) {
      const sorted = [...openBanks].sort((a, b) => a.biomass / a.cap - b.biomass / b.cap);
      if (fx.clamClose) {
        sorted[0].closed = true;
        G.promises.p3_clams = false;
        this.log(`${sorted[0].name} cerrado por la Capitanería.`);
      }
      if (fx.clamWorst) {
        // El banco más rico es el que se saquea de noche
        const rich = sorted[sorted.length - 1];
        rich.biomass = Math.max(0, rich.biomass + fx.clamWorst);
        if (rich.biomass < rich.redline) { rich.closed = true; G.promises.p3_clams = false; }
      }
    }
  }

  prepareDeparture(opts) {
    const G = this.state;
    let chosenZone = opts.zoneId;
    if (G.eraIdx === 3) {
      const bank = G.clamBanks.find((b) => b.id === chosenZone);
      if (!bank || bank.closed) {
        const openBank = G.clamBanks.find((b) => !b.closed);
        if (!openBank) { return false; }
        chosenZone = openBank.id;
      }
    }
    G.dayState.zoneId = chosenZone;
    G.dayState.rations = opts.rations;
    if (opts.rations === 'scarce') { G.moral = Math.max(0, G.moral - 5); }

    G.dayState.paranza = !!opts.paranza;
    if (G.dayState.paranza) { G.dayState.paranzaDaysUsed++; }
    if (opts.cribaMode) { G.dayState.cribaMode = opts.cribaMode; }

    G.dayState.fuelBought = 0;
    const motorReady = G.ship.hasMotor && G.ship.motor > MOTOR_MIN_ACTIVE;
    if (motorReady && opts.fuelReq > 0) {
      const aff = Math.min(opts.fuelReq, Math.floor(G.money));
      G.money -= aff;
      G.dayState.fuelBought = aff;
    }

    G.dayState.activeWeather = G.dayState.forecast[0];
    G.dayState.navChargedZoneId = null;
    G.phase = 'mar';
    G.stats.totalSailedDays++;
    this.log(`Zarpamos rumbo a ${this.getActiveTarget().name}.`);
    this.save();
    this.listeners.onPhaseChange('mar');
    return true;
  }

  // Valida y cambia el caladero activo en mar segun era y estado del banco.
  selectSeaTarget(zoneId) {
    const G = this.state;
    let target = null;

    if (G.eraIdx === 3) {
      const bank = G.clamBanks.find((b) => b.id === zoneId);
      if (!bank || bank.closed) {
        return null;
      }
      target = bank;
    } else {
      target = ZONES[zoneId] || null;
      if (!target) {
        return null;
      }
    }

    G.dayState.zoneId = target.id;
    this.save();
    return target;
  }

  // Cobra los bloques y combustible del tramo de navegacion una sola vez por destino.
  chargeNavLeg(target) {
    const G = this.state;
    if (!target || G.block >= 8 || G.dayState.navChargedZoneId === target.id) {
      return false;
    }

    const useMotor = G.ship.hasMotor && G.ship.motor > MOTOR_MIN_ACTIVE && G.dayState.fuelBought > 0;
    const blocks = useMotor ? 1 : target.blocks;
    if (useMotor) {
      G.dayState.fuelBought--;
    }

    G.dayState.navChargedZoneId = target.id;
    this.advanceBlocks(blocks);
    return true;
  }

  advanceBlocks(n) {
    const G = this.state;
    G.block = Math.min(8, G.block + n);
    const nextW = G.dayState.forecast[Math.min(2, Math.floor(G.block / 3))];
    if (nextW) {
      G.dayState.activeWeather = nextW;
    }
    this.save();
  }

  performCast() {
    const G = this.state;
    if (G.block >= 8) {
      this.log('Cae la noche cerradísima. Regresa a puerto.');
      return { status: 'night' };
    }

    if (G.ship.aparejos <= 0) {
      this.log('Aparejos inutilizados. Repara las redes en puerto.');
      return { status: 'no_gear' };
    }

    const target = this.getActiveTarget();
    if (G.eraIdx === 3 && (target.closed || target.biomass <= 0)) {
      this.log(`${target.name} está cerrado o agotado. No puedes dragar aquí.`);
      return { status: 'closed' };
    }

    this.advanceBlocks(1);

    const w = G.dayState.activeWeather || WEATHER_DECK[0];
    const seasonMult = SEASONS[G.seasonIdx].fishMult;
    const castId = (G.dayState.lastCastId || 0) + 1;
    G.dayState.lastCastId = castId;

    G.ship.aparejos = Math.max(0, G.ship.aparejos - (1.2 + (w.force === 3 ? 1.5 : 0)));
    G.dayState.tension += (w.bonus ?? 1) + (G.eraIdx === 3 ? 2 : target.tension);

    if (w.special === 'alga') {
      G.ship.aparejos = Math.max(0, G.ship.aparejos - ALGA_GEAR_WEAR);
      this.log('Marea de algas: el mucílago ensucia y desgasta la red (–2% aparejos).');
    } else if (w.special === 'gull') {
      G.factions.Flotilla = clamp(G.factions.Flotilla + GULL_FLOTILLA_BONUS);
      this.log('Vuelo de gaviotas: buena señal compartida con la flotilla (+1 Flotilla).');
    } else if (w.special === 'debris' && Math.random() < 0.45) {
      G.ship.aparejos = Math.max(0, G.ship.aparejos - 8);
      this.log('¡Enganche en el fondo! (–8% aparejos).');
    } else if (w.special === 'relic' && Math.random() < 0.4) {
      G.dayState.hold.push({ name:'Reliquia bélica 1944', size:'M', qty:1, unitValue:18, freshness:100, isRelic:true, castId });
      this.log('¡Rescatas chatarra histórica de 1944 (18 mon.)!');
    }

    if (G.eraIdx === 3) {
      const cribaMult = G.dayState.cribaMode === 'strict' ? 0.75 : 1.0;
      const drainMult = G.dayState.cribaMode === 'strict' ? 0.8 : 1.5;
      const sacks = Math.max(1, Math.round((target.biomass / 22) * cribaMult * (0.9 + Math.random() * 0.4)));
      target.biomass = Math.max(0, target.biomass - sacks * 3.2 * drainMult);
      if (target.biomass < target.redline) {
        target.closed = true;
        G.promises.p3_clams = false;
        this.log(`¡COLAPSO! ${target.name} cerrado por agotamiento.`);
      }
      G.dayState.hold.push({ name:`Sacos chirlas (${target.id})`, size:'M', qty:sacks, unitValue:8, freshness:100, isClam:true, castId });
      this.log(`Draga: ${sacks} sacos. Biomasa restante: ${Math.round(target.biomass)}/${target.cap}.`);
      this.save();
      return { status: G.dayState.tension >= 10 ? 'storm' : 'ok' };
    }

    const bankHealth = G.fishBankHealth[target.id] / 100;
    // La paranza aporta +1 lote por calada para compensar el reparto al 50% con la pareja.
    const paranzaBonus = G.dayState.paranza ? 1 : 0;
    const cardCount = Math.max(1, Math.round((2 + paranzaBonus + (w.special === 'bank' ? 1 : 0)) * bankHealth * seasonMult));
    let juveniles = 0;
    for (let i = 0; i < cardCount; i++) {
      const sp = FISH_SPECIES[Math.floor(Math.random() * FISH_SPECIES.length)];
      const roll = Math.random();
      const sz = roll < 0.3 ? 'S' : roll < 0.78 ? 'M' : 'L';
      if (sz === 'S') { juveniles++; }
      const qty = (G.dayState.paranza ? 2 : 1) * (1 + Math.floor(Math.random() * 2));
      G.dayState.hold.push({
        name: sp.name, size: sz, qty,
        unitValue: Math.round(sp.base * sp.sizes[sz] * target.mult), freshness: 100, castId
      });
    }
    G.fishBankHealth[target.id] = Math.max(25, G.fishBankHealth[target.id] - cardCount * 1.4);
    this.log(`Calada: ${cardCount} lotes capturados en ${target.name}.`);

    if (juveniles > 0) {
      G.pendingModal = { type: 'criba', payload: { juveniles, zoneId: target.id } };
      this.save();
      return { status: 'criba', juveniles, zoneId: target.id };
    }
    this.save();
    return { status: G.dayState.tension >= 10 ? 'storm' : 'ok' };
  }

  resolveCriba(release, juveniles, zoneId) {
    const G = this.state;
    const activeCastId = G.dayState.lastCastId;
    if (release) {
      // Solo devuelve menudos de la calada actual; conserva los de caladas previas.
      G.dayState.hold = G.dayState.hold.filter((h) => !(h.size === 'S' && (h.castId === undefined || h.castId === activeCastId)));
      const maxHealth = STAT_MAX - (G.bankCapPenalty[zoneId] || 0);
      G.fishBankHealth[zoneId] = Math.min(maxHealth, G.fishBankHealth[zoneId] + 2.5);
      G.factions.Flotilla = Math.min(STAT_MAX, G.factions.Flotilla + 2);
      G.stats.juvenilesTotal += juveniles;
      this.log('Devuelves menudos al mar (+Flotilla, protege el banco).');
    } else {
      G.factions.Flotilla = Math.max(0, G.factions.Flotilla - 1);
    }
    G.pendingModal = null;
    this.save();
    return G.dayState.tension >= 10 ? 'storm' : 'ok';
  }

  prepareStorm() {
    const G = this.state;
    G.dayState.tension = 0;
    G.dayState.stormCount++;
    const w = G.dayState.activeWeather || WEATHER_DECK[0];
    let baseDmg = 10 + 5 * Math.max(1, w.force);
    if (G.dayState.paranza) {
      const paranzaMult = G.knowledge.includes('dove_and_angel') ? SABER_PARANZA_STORM_MULT : PARANZA_STORM_MULT;
      baseDmg *= paranzaMult;
    }
    if (G.knowledge.includes('chioggia_blood')) { baseDmg *= SABER_STORM_MULT; }
    const hasEscort = Math.random() < (G.factions.Flotilla + G.ship.recognition) / 170;
    if (hasEscort) { baseDmg *= 0.5; }
    const fatal = G.dayState.stormCount >= 2 && G.ship.casco <= 25;
    if (fatal) {
      G.stats.sunk = true;
      G.phase = 'defeat';
      G.pendingModal = null;
      this.recordLegacy();
      this.save();
      this.listeners.onPhaseChange('defeat');
      return { weather: w, baseDmg, hasEscort, fatal };
    }
    const payload = { weather: w, baseDmg, hasEscort, fatal };
    G.pendingModal = { type: 'storm', payload };
    this.save();
    return payload;
  }

  applyStormDamage(dmg, lightenHold, windType) {
    const G = this.state;
    // Solo reduce daño si realmente había captura en bodega para aligerar.
    if (lightenHold && G.dayState.hold.length > 0) {
      G.dayState.hold = [];
      dmg *= 0.5;
    }
    const parts = windType === 'Scirocco' ? ['casco','pintura']
      : (windType === 'Bora' || windType === 'Garbino') ? ['jarcia','velas']
      : ['casco','jarcia','velas'];
    const hitPart = parts[Math.floor(Math.random() * parts.length)];
    if (hitPart === 'jarcia' && G.knowledge.includes('dove_and_angel')) {
      dmg *= SABER_JARCIA_MULT;
    }
    G.ship[hitPart] = Math.max(0, G.ship[hitPart] - dmg);

    if (dmg >= 5) {
      G.ship.scars.push({ part: hitPart, type: windType, year: G.year });
      this.log(`¡Cicatriz permanente en ${hitPart} (${windType})!`);
      this.listeners.onVisualSync(G);
    }
    G.stats.stormsSurvived++;
    G.pendingModal = null;
    if (G.ship.casco <= 0) {
      G.stats.sunk = true;
      G.phase = 'defeat';
      this.recordLegacy();
      this.save();
      this.listeners.onPhaseChange('defeat');
      return false;
    }
    this.save();
    return true;
  }

  finishSeaDay() {
    const G = this.state;
    if (G.ship.casco > 0) {
      G.ship.casco = Math.max(PASSIVE_HULL_FLOOR, G.ship.casco - 1.2);
    }
    G.ship.pintura = Math.max(0, G.ship.pintura - 1.2);
    G.ship.velas = Math.max(0, G.ship.velas - 1.0);
    if (G.ship.hasMotor) {
      const motorWear = G.knowledge.includes('ansaldo_ear') ? 1.5 * SABER_MOTOR_MULT : 1.5;
      G.ship.motor = Math.max(0, +(G.ship.motor - motorWear).toFixed(2));
    }

    if (G.ship.pintura >= SEA_RECOG_MIN_PAINT && G.dayState.hold.length > 0) {
      G.ship.recognition = clamp(G.ship.recognition + SEA_RECOG_GAIN);
    }

    if (G.eraIdx === 1 && !G.promises.p2_respect) {
      if (G.factions.Flotilla >= RESPECT_FLOTILLA_MIN && G.ship.recognition >= RESPECT_RECOG_MIN) {
        G.promises.p2_respect = true;
        this.log('La Flotilla reconoce el oficio de Nina: promesa de respeto cumplida.');
      }
    }

    if (G.block >= 6 && !G.knowledge.includes('bricole_memory')) {
      G.dayState.hold.forEach((h) => {
        if (!h.isRelic) { h.freshness = 75; }
      });
    }
    G.pendingModal = null;

    if (G.dayState.hold.length === 0) {
      G.phase = 'tierra';
      G.dayState.tierraActionsLeft = 3;
      this.save();
      this.listeners.onPhaseChange('tierra', 'Regresas con la bodega vacía.');
    } else {
      G.phase = 'lonja';
      this.save();
      this.listeners.onPhaseChange('lonja');
    }
  }

  getLonjaPrices() {
    const G = this.state;
    const raw = G.dayState.hold.reduce((s, h) => {
      const share = (G.dayState.paranza && !h.isRelic) ? PARANZA_SHARE : 1;
      return s + h.qty * h.unitValue * (h.freshness / 100) * share;
    }, 0);
    const etiqMult = G.knowledge.includes('hotel_etiquette') ? SABER_HOTEL_MULT : 1;
    const vL = Math.round(raw * (0.9 + G.factions.Pescheria / 250));
    const vT = Math.round(raw * (G.factions.Pueblo >= 60 ? 1.15 : 1.0));
    const vH = Math.round(raw * (G.eraIdx >= 2 && G.dayState.hotelContract ? 1.35 : 0.95) * etiqMult);
    return { vL, vT, vH };
  }

  stayInPort() {
    const G = this.state;
    G.phase = 'tierra';
    G.dayState.rations = 'standard';
    G.dayState.tierraActionsLeft = 3;
    this.save();
    this.listeners.onPhaseChange('tierra', '');
  }

  performTierraAction(kind) {
    const G = this.state;
    if (G.dayState.tierraActionsLeft <= 0) { return; }
    if (kind === 'casa') { G.moral = clamp(G.moral + 6); }
    if (kind === 'muelle') { G.ship.aparejos = clamp(G.ship.aparejos + 15); }
    if (kind === 'pueblo') { G.factions.Pueblo = clamp(G.factions.Pueblo + 4); }
    if (kind === 'trattoria') {
      if (G.money < TRATTORIA_COST) { return; }
      G.money -= TRATTORIA_COST;
      G.factions.Flotilla = clamp(G.factions.Flotilla + 5);
    }
    this.consumeTierraAction();
  }

  performSqueroAction(kind) {
    const G = this.state;
    if (kind === 'trad') {
      if (G.money < SQUERO_TRAD_COST || G.dayState.tierraActionsLeft <= 0) { return false; }
      G.money -= SQUERO_TRAD_COST;
      HI_PARTS.forEach((k) => { G.ship[k] = clamp(G.ship[k] + 25); });
      if (G.ship.hasMotor) {
        G.ship.motor = clamp(G.ship.motor + SQUERO_MOTOR_REPAIR);
      }
      this.consumeTierraAction();
      return true;
    }
    if (kind === 'fast') {
      if (G.money < SQUERO_FAST_COST || G.dayState.tierraActionsLeft <= 0) { return false; }
      G.money -= SQUERO_FAST_COST;
      G.ship.casco = clamp(G.ship.casco + 20);
      G.ship.pintura = clamp(G.ship.pintura - 4);
      G.promises.p1_tradition = false;
      this.consumeTierraAction();
      return true;
    }
    if (kind === 'motor') {
      if (G.ship.hasMotor || G.dayState.tierraActionsLeft <= 0) { return false; }
      if (G.money >= MOTOR_CASH_COST) {
        G.money -= MOTOR_CASH_COST;
      } else {
        for (let i = 0; i < MOTOR_BILL_COUNT; i++) {
          G.bills.push({ amount: MOTOR_BILL_AMOUNT, due: 'Ansaldo', orig: false });
        }
      }
      G.ship.hasMotor = true;
      G.ship.motor = STAT_MAX;
      // La promesa tradicional solo se rompe al motorizar en Era I.
      if (G.eraIdx === 0) { G.promises.p1_tradition = false; }
      this.listeners.onVisualSync(G);
      this.consumeTierraAction();
      return true;
    }
    return false;
  }

  paintHeraldry(heraldry) {
    const G = this.state;
    if (G.money < HERALDRY_COST || G.dayState.tierraActionsLeft <= 0) { return false; }
    G.money -= HERALDRY_COST;
    G.ship.heraldry = { ...heraldry };
    G.ship.pintura = clamp(G.ship.pintura + HERALDRY_PAINT_GAIN);
    G.ship.recognition = clamp(G.ship.recognition + HERALDRY_RECOG_GAIN);
    this.listeners.onVisualSync(G);
    this.consumeTierraAction();
    return true;
  }

  consumeTierraAction() {
    const G = this.state;
    G.dayState.tierraActionsLeft = Math.max(0, G.dayState.tierraActionsLeft - 1);
    this.save();
    if (G.dayState.tierraActionsLeft <= 0) {
      this.endDay();
      return;
    }
    this.listeners.onPhaseChange('tierra', '');
  }

  sellCatch(amount, faction, label) {
    const G = this.state;
    G.money += amount;
    G.stats.totalEarned += amount;
    G.factions[faction] = Math.min(100, G.factions[faction] + 2);
    G.dayState.hold = [];
    this.log(`${label}: +${amount} mon.`);
    G.phase = 'tierra';
    G.dayState.tierraActionsLeft = 3;
    this.save();
    this.listeners.onPhaseChange('tierra');
  }

  endDay() {
    const G = this.state;
    if (G.dayState.rations === 'standard') {
      if (G.money >= 2) G.money -= 2;
      else G.moral = Math.max(0, G.moral - 6);
    }
    if (G.dayState.hotelDays > 0 && --G.dayState.hotelDays === 0) G.dayState.hotelContract = false;
    G.day++;
    if (G.day > SEASONS[G.seasonIdx].days) {
      G.day = 1;
      return this.runSeasonalSettlement();
    }
    this.startAlba();
  }

  runSeasonalSettlement() {
    const G = this.state;
    const notes = [];
    if (G.bills.length > 0) {
      const b = G.bills[0];
      if (G.money >= b.amount) {
        G.money -= b.amount;
        G.bills.shift();
        G.stats.billsPaid++;
        G.embargoWarnings = 0;
        notes.push(`Pagada letra (${b.amount} mon.). Restan ${G.bills.length}.`);
        if (G.bills.filter((x) => x.orig).length === 0) { G.promises.p1_debt_free = true; }
        if (G.stats.bankrupt) {
          G.stats.bankrupt = false;
          notes.push('Deuda regularizada: se levanta el embargo judicial.');
        }
      } else {
        G.embargoWarnings++;
        b.amount = Math.round(b.amount * 1.1);
        notes.push(`MORA en letra (${G.embargoWarnings}/3 avisos).`);
      }
    } else {
      G.embargoWarnings = 0;
      if (G.stats.bankrupt) {
        G.stats.bankrupt = false;
        notes.push('Sin deudas pendientes: se levanta el embargo judicial.');
      }
      notes.push('Sin letras pendientes.');
    }

    const clamRecov = G.knowledge.includes('lagoon_steward') ? 12 * SABER_CLAM_RECOV_MULT : 12;
    Object.keys(G.fishBankHealth).forEach((k) => { G.fishBankHealth[k] = Math.min(STAT_MAX - (G.bankCapPenalty[k] || 0), G.fishBankHealth[k] + 8); });
    G.clamBanks.forEach((c) => { if (!c.closed) { c.biomass = Math.min(c.cap, c.biomass + clamRecov); } });
    G.ship.recognition = Math.max(0, G.ship.recognition - 2);
    if (G.seasonIdx === 3) {
      if (G.ship.casco > 0) {
        G.ship.casco = Math.max(PASSIVE_HULL_FLOOR, G.ship.casco - 3);
      }
      notes.push('Desgaste invernal en casco (–3%).');
    }

    if (G.embargoWarnings >= 3) {
      G.embargoWarnings = 0;
      if (G.heirlooms.length > 0) { notes.push(`EMBARGO: Pierdes reliquia "${G.heirlooms.pop()}".`); }
      else { G.ship.aparejos = 0; G.stats.bankrupt = true; notes.push('EMBARGO JUDICIAL: Aparejos a 0.'); }
    }

    G.seasonIdx++;
    if (G.seasonIdx >= 4) {
      G.seasonIdx = 0;
      return this.advanceYear(notes);
    }
    if (G.heir) { G.heir.taughtThisSeason = false; }
    G.phase = 'settlement';
    G.pendingModal = { notes };
    this.save();
    this.listeners.onPhaseChange('settlement', { notes });
  }

  advanceYear(notes) {
    const G = this.state;
    if (G.stats.bankrupt) {
      G.phase = 'defeat';
      G.pendingModal = null;
      this.recordLegacy();
      this.save();
      this.listeners.onPhaseChange('defeat');
      return;
    }
    const cur = ERAS[G.eraIdx];
    const nextIdx = cur.years.indexOf(G.year) + 1;
    let targetYear, eraChanged = false;

    if (nextIdx < cur.years.length) {
      targetYear = cur.years[nextIdx];
    } else if (G.eraIdx + 1 < ERAS.length) {
      G.eraIdx++;
      targetYear = ERAS[G.eraIdx].years[0];
      eraChanged = true;
      G.ship.recognition = Math.round(G.ship.recognition * 0.8);
    } else {
      G.year = 1990;
      G.phase = 'epilogue';
      G.pendingModal = null;
      this.recordLegacy();
      this.save();
      this.listeners.onPhaseChange('epilogue');
      return;
    }

    const skipped = targetYear - G.year - 1;
    let net = 0;
    for (let y = 0; y < skipped; y++) {
      net += 28 + Math.round(G.factions.Pescheria * 0.25);
      for (let s = 0; s < 4; s++) {
        if (G.bills.length > 0 && G.money + net >= G.bills[0].amount) {
          net -= G.bills[0].amount;
          G.bills.shift();
          G.stats.billsPaid++;
        }
      }
    }
    if (G.bills.filter((x) => x.orig).length === 0) {
      G.promises.p1_debt_free = true;
    }
    G.money = Math.max(5, G.money + net);
    G.year = targetYear;
    G.dayState.paranzaDaysUsed = 0;
    G.dayState.hotelContract = false;
    G.dayState.hotelDays = 0;
    if (G.heir) { G.heir.taughtThisSeason = false; }
    if (G.eraIdx === 3) {
      if (!G.ship.hasMotor) {
        G.ship.hasMotor = true;
        G.ship.motor = 90;
      }
      G.ship.hasDredge = true;
      const openBank = G.clamBanks.find((b) => !b.closed);
      G.dayState.zoneId = openBank ? openBank.id : G.clamBanks[0].id;
    }

    const payload = { notes, skipped, net, eraChanged };
    G.phase = 'interlude';
    G.pendingModal = payload;
    this.save();
    this.listeners.onVisualSync(G);
    this.listeners.onPhaseChange('interlude', payload);
  }

  teachHeir(path) {
    const G = this.state;
    if (!G.heir || G.heir.taughtThisSeason) { return false; }
    G.heir.taughtThisSeason = true;
    if (path === 'sea') {
      G.heir.seaCall = clamp((G.heir.seaCall || 0) + 10);
      this.checkBricoleUnlock();
    } else {
      G.heir.landCall = clamp((G.heir.landCall || 0) + 10);
    }
    G.heir.familyUnity = clamp((G.heir.familyUnity ?? 60) + 5);
    this.save();
    this.log(`Enseñas al heredero la llamada del ${path === 'sea' ? 'mar' : 'tierra'}.`);
    return true;
  }

  resolveHistoricalEvent(opt) {
    const G = this.state;
    const pending = this.getPending();
    if (!pending || pending.kind !== 'event') { return; }
    const event = pending.data;
    G.resolvedEvents.push(event.id);
    G.dilemmaState.pending = null;
    const chosen = opt === 'A' ? event.optA : event.optB;
    G.money = Math.max(0, (G.money ?? 0) + (chosen.money || 0));
    G.moral = clamp((G.moral ?? 50) + (chosen.moral || 0));
    G.factions.Flotilla = clamp((G.factions.Flotilla ?? 50) + (chosen.flotilla || 0));
    G.factions.Pescheria = clamp((G.factions.Pescheria ?? 50) + (chosen.pescheria || 0));
    G.factions.Hoteleros = clamp((G.factions.Hoteleros ?? 30) + (chosen.hoteleros || 0));
    if (chosen.casco) {
      G.ship.casco = clamp(G.ship.casco + chosen.casco);
    }
    if (chosen.hi) {
      HI_PARTS.forEach((k) => { G.ship[k] = clamp(G.ship[k] + chosen.hi); });
    }
    if (chosen.saber && SABERES[chosen.saber] && !G.knowledge.includes(chosen.saber)) {
      G.knowledge.push(chosen.saber);
    }
    if (chosen.seaCall) {
      G.heir.seaCall = clamp((G.heir.seaCall ?? 0) + chosen.seaCall);
      G.heir.familyUnity = clamp((G.heir.familyUnity ?? 60) + 2);
      this.checkBricoleUnlock();
    }
    if (chosen.landCall) {
      G.heir.landCall = clamp((G.heir.landCall || 0) + chosen.landCall);
    }
    this.log(`Evento resuelto: ${chosen.label}.`);
    this.save();
    this.listeners.onVisualSync(G);
    this.listeners.onPhaseChange('alba');
  }

  resolvePatrolInspection(closedBank) {
    const G = this.state;
    const distrust = G.factions.Capitaneria < PATROL_DISTRUST_LIMIT;
    let fine = 0;
    let reason = 'Documentos en regla. Puedes continuar.';
    if (closedBank) {
      fine = PATROL_CLOSED_FINE;
      reason = 'Pesca en banco cerrado sin autorización.';
      G.money = Math.max(0, G.money - fine);
      G.factions.Capitaneria = Math.max(0, G.factions.Capitaneria - 5);
    } else if (distrust) {
      fine = PATROL_ROUTINE_FINE;
      reason = 'Inspección rutinaria: multa menor por papeleo.';
      G.money = Math.max(0, G.money - fine);
    }
    G.dayState.tension = Math.min(10, G.dayState.tension + (fine > 0 ? 1 : 0));
    this.save();
    return { reason, fine };
  }

  // Vende la bodega actual en un puerto secundario (Cesenatico o Rimini) con su multiplicador.
  sellAtPort(portId) {
    const G = this.state;
    const port = PORTS[portId];
    if (!port || port.isHome || G.dayState.hold.length === 0) {
      return { ok: false, earned: 0 };
    }

    let earned = 0;
    G.dayState.hold.forEach((h) => {
      const isFine = h.unitValue >= 8;
      const mult = isFine ? port.fineMult : port.fishMult;
      const fresh = (h.freshness ?? 100) / 100;
      const share = (G.dayState.paranza && !h.isRelic) ? PARANZA_SHARE : 1;
      earned += h.qty * h.unitValue * fresh * mult * share;
    });
    earned = Math.round(earned);

    G.money += earned;
    G.stats.totalEarned += earned;
    G.dayState.hold = [];
    if (port.faction && G.factions[port.faction] !== undefined) {
      G.factions[port.faction] = clamp(G.factions[port.faction] + 3);
    }
    this.log(`Venta en ${port.shortName}: +${earned} mon.`);
    this.save();
    this.listeners.onVisualSync(G);
    return { ok: true, earned };
  }

  // Reparación de emergencia en puerto secundario (Cesenatico más barato).
  repairAtPort(portId) {
    const G = this.state;
    const port = PORTS[portId];
    if (!port || port.isHome || G.block >= 8 || G.money < port.repairCost) {
      return { ok: false };
    }

    G.money -= port.repairCost;
    G.ship.casco = clamp(G.ship.casco + 18);
    G.ship.jarcia = clamp(G.ship.jarcia + 14);
    G.ship.velas = clamp(G.ship.velas + 12);
    this.advanceBlocks(1);
    this.log(`Calafateo rápido en ${port.shortName} (–${port.repairCost} mon.).`);
    this.listeners.onVisualSync(G);
    return { ok: true };
  }

  // Refugio en puerto secundario ante temporal: reduce tensión y avanza 1 bloque.
  shelterAtPort(portId) {
    const G = this.state;
    const port = PORTS[portId];
    if (!port || port.isHome || G.block >= 8) {
      return { ok: false };
    }

    G.dayState.tension = Math.max(0, G.dayState.tension - 3);
    G.moral = clamp(G.moral + 4);
    this.advanceBlocks(1);
    this.log(`Refugio en ${port.shortName}: baja la tensión y descansa la tripulación.`);
    this.listeners.onVisualSync(G);
    return { ok: true };
  }
}