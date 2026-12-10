import { SEASONS, ERAS, WEATHER_DECK, ZONES, FISH_SPECIES } from '../data/gameData.js';
import { HISTORICAL_EVENTS, SABERES } from '../data/narrativeData.js';
import { createInitialState, loadGame, saveGame, clearSave } from './gameState.js';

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

  resetCampaign() {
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

    const shuffled = [...WEATHER_DECK].sort(() => Math.random() - 0.5);
    G.dayState.forecast = shuffled.slice(0, 3);
    G.dayState.activeWeather = G.dayState.forecast[0];
    G.dayState.flotillaRatio = +(0.35 + Math.random() * 0.55).toFixed(2);

    if (G.factions.Capitaneria < 30 && Math.random() < 0.25) {
      this.log('Inspección de Capitanería en el muelle: pierdes el día de faena.');
      G.phase = 'tierra';
      G.dayState.tierraActionsLeft = 2;
      this.listeners.onPhaseChange('tierra', 'Inspección de Capitanería: hoy no puedes zarpar.');
      return;
    }
    this.save();
    this.listeners.onPhaseChange('alba');
  }

  prepareDeparture(opts) {
    const G = this.state;
    G.dayState.zoneId = opts.zoneId;
    G.dayState.rations = opts.rations;
    if (opts.rations === 'scarce') G.moral = Math.max(0, G.moral - 5);

    G.dayState.paranza = !!opts.paranza;
    if (G.dayState.paranza) G.dayState.paranzaDaysUsed++;
    if (opts.cribaMode) G.dayState.cribaMode = opts.cribaMode;

    G.dayState.fuelBought = 0;
    if (G.ship.hasMotor && opts.fuelReq > 0) {
      const aff = Math.min(opts.fuelReq, Math.floor(G.money));
      G.money -= aff;
      G.dayState.fuelBought = aff;
    }

    G.dayState.activeWeather = G.dayState.forecast[0];
    G.phase = 'mar';
    G.stats.totalSailedDays++;
    this.log(`Zarpamos rumbo a ${this.getActiveTarget().name}.`);
    this.save();
    this.listeners.onPhaseChange('mar');
  }

  advanceBlocks(n) {
    const G = this.state;
    G.block = Math.min(8, G.block + n);
    G.dayState.activeWeather = G.dayState.forecast[Math.min(2, Math.floor(G.block / 3))];
  }

  performCast() {
    const G = this.state;
    if (G.block >= 8) {
      this.log('Cae la noche cerradísima. Regresa a puerto.');
      return { status: 'night' };
    }
    this.advanceBlocks(1);

    const w = G.dayState.activeWeather;
    const target = this.getActiveTarget();
    const seasonMult = SEASONS[G.seasonIdx].fishMult;

    G.ship.aparejos = Math.max(0, G.ship.aparejos - (1.2 + (w.force === 3 ? 1.5 : 0)));
    G.dayState.tension += (w.bonus || 1) + (G.eraIdx === 3 ? 2 : target.tension);

    if (w.special === 'debris' && Math.random() < 0.45) {
      G.ship.aparejos = Math.max(0, G.ship.aparejos - 8);
      this.log('¡Enganche en el fondo! (–8% aparejos).');
    } else if (w.special === 'relic' && Math.random() < 0.4) {
      G.dayState.hold.push({ name:'Reliquia bélica 1944', size:'M', qty:1, unitValue:18, freshness:100 });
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
      G.dayState.hold.push({ name:`Sacos chirlas (${target.id})`, size:'M', qty:sacks, unitValue:8, freshness:100, isClam:true });
      this.log(`Draga: ${sacks} sacos. Biomasa restante: ${Math.round(target.biomass)}/${target.cap}.`);
      return { status: G.dayState.tension >= 10 ? 'storm' : 'ok' };
    }

    const bankHealth = G.fishBankHealth[target.id] / 100;
    const cardCount = Math.max(1, Math.round((2 + (w.special === 'bank' ? 1 : 0)) * bankHealth * seasonMult));
    let juveniles = 0;
    for (let i = 0; i < cardCount; i++) {
      const sp = FISH_SPECIES[Math.floor(Math.random() * FISH_SPECIES.length)];
      const roll = Math.random();
      const sz = roll < 0.3 ? 'S' : roll < 0.78 ? 'M' : 'L';
      if (sz === 'S') juveniles++;
      const qty = (G.dayState.paranza ? 2 : 1) * (1 + Math.floor(Math.random() * 2));
      G.dayState.hold.push({
        name: sp.name, size: sz, qty,
        unitValue: Math.round(sp.base * sp.sizes[sz] * target.mult), freshness: 100
      });
    }
    G.fishBankHealth[target.id] = Math.max(25, G.fishBankHealth[target.id] - cardCount * 1.4);
    this.log(`Calada: ${cardCount} lotes capturados en ${target.name}.`);

    if (juveniles > 0) return { status: 'criba', juveniles, zoneId: target.id };
    return { status: G.dayState.tension >= 10 ? 'storm' : 'ok' };
  }

  resolveCriba(release, juveniles, zoneId) {
    const G = this.state;
    if (release) {
      G.dayState.hold = G.dayState.hold.filter(h => h.size !== 'S');
      G.fishBankHealth[zoneId] = Math.min(100, G.fishBankHealth[zoneId] + 2.5);
      G.factions.Flotilla = Math.min(100, G.factions.Flotilla + 2);
      G.stats.juvenilesTotal += juveniles;
      this.log('Devuelves menudos al mar (+Flotilla, protege el banco).');
    } else {
      G.factions.Flotilla = Math.max(0, G.factions.Flotilla - 1);
    }
    return G.dayState.tension >= 10 ? 'storm' : 'ok';
  }

  prepareStorm() {
    const G = this.state;
    G.dayState.tension = 0;
    G.dayState.stormCount++;
    const w = G.dayState.activeWeather;
    let baseDmg = 10 + 5 * Math.max(1, w.force);
    if (G.dayState.paranza) baseDmg *= 1.5;
    const hasEscort = Math.random() < (G.factions.Flotilla + G.ship.recognition) / 170;
    if (hasEscort) baseDmg *= 0.5;
    const fatal = G.dayState.stormCount >= 2 && G.ship.casco <= 25;
    if (fatal) G.stats.sunk = true;
    return { weather: w, baseDmg, hasEscort, fatal };
  }

  applyStormDamage(dmg, lightenHold, windType) {
    const G = this.state;
    if (lightenHold) {
      G.dayState.hold = [];
      dmg *= 0.5;
    }
    const parts = windType === 'Scirocco' ? ['casco','pintura']
      : (windType === 'Bora' || windType === 'Garbino') ? ['jarcia','velas']
      : ['casco','jarcia','velas'];
    const hitPart = parts[Math.floor(Math.random() * parts.length)];
    G.ship[hitPart] = Math.max(0, G.ship[hitPart] - dmg);

    if (dmg >= 5) {
      G.ship.scars.push({ part: hitPart, type: windType, year: G.year });
      this.log(`¡Cicatriz permanente en ${hitPart} (${windType})!`);
      this.listeners.onVisualSync(G);
    }
    G.stats.stormsSurvived++;
    if (G.ship.casco <= 0) {
      G.stats.sunk = true;
      this.listeners.onPhaseChange('defeat');
      return false;
    }
    this.save();
    return true;
  }

  finishSeaDay() {
    const G = this.state;
    G.ship.casco = Math.max(0, G.ship.casco - 1.2);
    G.ship.pintura = Math.max(0, G.ship.pintura - 1.2);
    G.ship.velas = Math.max(0, G.ship.velas - 1.0);
    if (G.ship.hasMotor) G.ship.motor = Math.max(0, G.ship.motor - 1.5);
    if (G.eraIdx === 1 && !G.promises.p2_respect && G.factions.Flotilla > 60) G.factions.Flotilla = 60;
    if (G.block >= 6) G.dayState.hold.forEach(h => { h.freshness = 75; });

    if (G.dayState.hold.length === 0) {
      G.phase = 'tierra';
      G.dayState.tierraActionsLeft = 3;
      this.listeners.onPhaseChange('tierra', 'Regresas con la bodega vacía.');
    } else {
      G.phase = 'lonja';
      this.listeners.onPhaseChange('lonja');
    }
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
        notes.push(`Pagada letra (${b.amount} mon.). Restan ${G.bills.length}.`);
        if (G.bills.filter(x => x.orig).length === 0) G.promises.p1_debt_free = true;
      } else {
        G.embargoWarnings++;
        b.amount = Math.round(b.amount * 1.1);
        notes.push(`MORA en letra (${G.embargoWarnings}/3 avisos).`);
      }
    } else {
      notes.push('Sin letras pendientes.');
    }

    Object.keys(G.fishBankHealth).forEach(k => { G.fishBankHealth[k] = Math.min(100, G.fishBankHealth[k] + 8); });
    G.clamBanks.forEach(c => { if (!c.closed) c.biomass = Math.min(c.cap, c.biomass + 12); });
    G.ship.recognition = Math.max(0, G.ship.recognition - 2);
    if (G.seasonIdx === 3) {
      G.ship.casco = Math.max(0, G.ship.casco - 3);
      notes.push('Desgaste invernal en casco (–3%).');
    }

    if (G.embargoWarnings >= 3) {
      G.embargoWarnings = 0;
      if (G.heirlooms.length > 0) notes.push(`EMBARGO: Pierdes reliquia "${G.heirlooms.pop()}".`);
      else { G.ship.aparejos = 0; G.stats.bankrupt = true; notes.push('EMBARGO JUDICIAL: Aparejos a 0.'); }
    }

    G.seasonIdx++;
    if (G.seasonIdx >= 4) {
      G.seasonIdx = 0;
      return this.advanceYear(notes);
    }
    if (G.heir) G.heir.taughtThisSeason = false;
    this.save();
    this.listeners.onPhaseChange('settlement', { notes });
  }

  advanceYear(notes) {
    const G = this.state;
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
    G.money = Math.max(5, G.money + net);
    G.year = targetYear;
    G.dayState.paranzaDaysUsed = 0;
    if (G.eraIdx === 3) {
      G.ship.hasMotor = true; G.ship.motor = 90; G.ship.hasDredge = true;
    }

    this.save();
    this.listeners.onPhaseChange('interlude', { notes, skipped, net, eraChanged });
  }

  teachHeir(path) {
    const G = this.state;
    if (!G.heir) return;
    if (G.heir.taughtThisSeason) return;
    G.heir.taughtThisSeason = true;
    if (path === 'sea') {
      G.heir.seaCall = Math.min(100, (G.heir.seaCall || 0) + 10);
      G.knowledge.push('chioggia_blood');
    } else {
      G.heir.landCall = Math.min(100, (G.heir.landCall || 0) + 10);
    }
    G.familyUnity = Math.min(100, (G.familyUnity || 50) + 5);
    this.save();
    this.log(`Enseñas al heredero la llamada del ${path === 'sea' ? 'mar' : 'tierra'}.`);
  }

  resolveHistoricalEvent(opt) {
    const G = this.state;
    const event = HISTORICAL_EVENTS.find(
      (e) => e.eraIdx === G.eraIdx && G.year >= e.minYear && !e.resolved
    );
    if (!event) return;
    event.resolved = true;
    const chosen = opt === 'A' ? event.optA : event.optB;
    G.money = Math.max(0, (G.money || 0) + (chosen.money || 0));
    G.moral = Math.min(100, Math.max(0, (G.moral || 50) + (chosen.moral || 0)));
    G.factions.Flotilla = Math.min(100, Math.max(0, (G.factions.Flotilla || 50) + (chosen.flotilla || 0)));
    G.factions.Pescheria = Math.min(100, Math.max(0, (G.factions.Pescheria || 50) + (chosen.pescheria || 0)));
    G.factions.Hoteleros = Math.min(100, Math.max(0, (G.factions.Hoteleros || 30) + (chosen.hoteleros || 0)));
    if (chosen.saber && SABERES[chosen.saber] && !G.knowledge.includes(chosen.saber)) {
      G.knowledge.push(chosen.saber);
    }
    if (chosen.seaCall) G.heir.seaCall = Math.min(100, (G.heir ? G.heir.seaCall || 0 : 0) + chosen.seaCall);
    if (chosen.landCall) G.heir.landCall = Math.min(100, (G.heir ? G.heir.landCall || 0 : 0) + chosen.landCall);
    if (chosen.seaCall) G.familyUnity = Math.min(100, (G.familyUnity || 50) + 2);
    this.log(`Evento resuelto: ${chosen.label}.`);
    this.save();
    this.listeners.onVisualSync(G);
    this.listeners.onPhaseChange(event.optA ? 'event' : 'event', event);
  }

  resolvePatrolInspection(closedBank) {
    const G = this.state;
    const distrust = G.factions.Capitaneria < 42;
    let fine = 0;
    let reason = 'Documentos en regla. Puedes continuar.';
    if (closedBank && distrust) {
      fine = 20;
      reason = 'Pesca en banco cerrado sin autorización.';
      G.money = Math.max(0, G.money - fine);
      G.factions.Capitaneria = Math.max(0, G.factions.Capitaneria - 5);
    } else if (distrust) {
      fine = 5;
      reason = 'Inspección rutinaria: multa menor por papeleo.';
      G.money = Math.max(0, G.money - fine);
    }
    G.dayState.tension = Math.min(10, G.dayState.tension + (fine > 0 ? 1 : 0));
    this.save();
    return { reason, fine };
  }
}