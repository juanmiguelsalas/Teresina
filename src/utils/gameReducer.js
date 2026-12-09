import { SEASONS, ERAS, ZONES, CLAM_BANKS_INIT, FISH_SPECIES, WEATHER_DECK, SABERES, HISTORICAL_EVENTS, HERALDRY_COLORS, HERALDRY_GEOM, HERALDRY_EMBLEMS } from '../data/constants.js';

// --- Helpers ---

function seededRandom(seed) {
  let s = seed >>> 0;
  return function() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffleArray(array, rand) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function drawWeather(deck, rand) {
  const shuffled = shuffleArray(deck, rand);
  return shuffled[0];
}

function calcTravelBlocks(zone, ship) {
  if (ship.hasMotor && ship.motor > 0) {
    return Math.max(1, zone.blocks - 1);
  }
  return zone.blocks;
}

function calcZoneMultiplier(zone, ship, weather) {
  let mult = zone.mult;
  if (weather?.special === 'bank') mult += 0.3;
  if (weather?.wind === 'Calma' && !ship.hasMotor) mult *= 0.5;
  if (weather?.fog > 0.005 && ship.ship?.rigging < 30) mult *= 0.8;
  return mult;
}

function generateCatch(zone, ship, weather, seasonMult, saberList) {
  const baseValue = 10 + Math.floor(Math.random() * 15) * seasonMult;
  const multiplier = calcZoneMultiplier(zone, ship, weather);
  const value = Math.round(baseValue * multiplier);
  
  const species = FISH_SPECIES[Math.floor(Math.random() * FISH_SPECIES.length)];
  const sizeRoll = Math.random();
  let size = 'M';
  if (sizeRoll < 0.3) size = 'S';
  else if (sizeRoll > 0.7) size = 'L';
  
  return {
    species: species.name,
    size,
    value,
    weight: 10 + Math.floor(Math.random() * 20)
  };
}

function checkHistoricalEvents(state) {
  const currentEra = ERAS[state.eraIdx];
  const currentYear = state.year;
  
  for (const ev of HISTORICAL_EVENTS) {
    if (ev.eraIdx === state.eraIdx && ev.minYear === currentYear && !state.triggeredEvents.includes(ev.id)) {
      return ev;
    }
  }
  return null;
}

// --- Reducer ---

export function gameReducer(state, action) {
  switch (action.type) {
    case 'CLOSE_MODAL': {
      return { ...state, modalContent: null };
    }
    case 'SHOW_FACTIONS_MODAL': {
      return { ...state, modalContent: generateFactionsModal(state) };
    }
    case 'SHOW_HISTORICAL_EVENT_MODAL': {
      return { ...state, modalContent: generateHistoricalEventModal(state, action.payload) };
    }
    case 'HISTORICAL_EVENT_CHOICE': {
      const { eventId, choice } = action.payload;
      const event = HISTORICAL_EVENTS.find(e => e.id === eventId);
      if (!event) return state;
      
      const opt = event[`opt${choice.toUpperCase()}`];
      let newState = {
        ...state,
        triggeredEvents: [...state.triggeredEvents, eventId],
        heir: { ...state.heir },
        factions: { ...state.factions },
        moral: state.moral,
        money: state.money,
        knowledge: [...state.knowledge],
        modalContent: null,
        lastLog: [...state.lastLog, `Decisión: ${opt.label}`]
      };
      
      if (opt.seaCall) newState.heir.seaCall = Math.min(100, newState.heir.seaCall + opt.seaCall);
      if (opt.landCall) newState.heir.landCall = Math.min(100, newState.heir.landCall + opt.landCall);
      if (opt.flotilla) newState.factions.Flotilla = Math.max(0, Math.min(100, newState.factions.Flotilla + opt.flotilla));
      if (opt.hoteleros) newState.factions.Hoteleros = Math.max(0, Math.min(100, newState.factions.Hoteleros + opt.hoteleros));
      if (opt.moral) newState.moral = Math.max(0, Math.min(100, newState.moral + opt.moral));
      if (opt.money) newState.money += opt.money;
      if (opt.saber && !newState.knowledge.includes(opt.saber) && newState.knowledge.length < 6) {
        newState.knowledge.push(opt.saber);
        newState.lastLog = [...newState.lastLog, `¡Nuevo saber adquirido: ${SABERES[opt.saber]?.name}!`];
      }
      
      // Check for next event or continue
      const nextEvent = checkHistoricalEvents(newState);
      if (nextEvent) {
        newState.modalContent = generateHistoricalEventModal(newState, nextEvent);
      }
      
      return newState;
    }
    case 'LOAD_GAME': {
      const loaded = action.payload;
      // Validate required fields
      const required = ['eraIdx', 'year', 'seasonIdx', 'money', 'ship', 'factions', 'heir', 'clamBanks'];
      if (!required.every(k => k in loaded)) {
        console.warn('Invalid save file, starting fresh');
        return createInitialState();
      }
      return { ...loaded, version: 2 };
    }

    case 'RESET_GAME':
      return createInitialState();

    case 'SET_AUDIO': {
      return { ...state, audioEnabled: action.payload };
    }

    case 'TOGGLE_CAMERA': {
      const modes = ['orbit', 'chase', 'first'];
      const currentIdx = modes.indexOf(state.cameraMode);
      return { ...state, cameraMode: modes[(currentIdx + 1) % modes.length] };
    }

    case 'SHOW_FACTIONS': {
      // Handled by modal UI
      return state;
    }

    case 'START_ALBA': {
      // New day/season start
      const weather = drawWeather(WEATHER_DECK, seededRandom(state.year * 1000 + state.seasonIdx * 100 + state.dayState.day));
      const historicalEvent = checkHistoricalEvents(state);
      
      return {
        ...state,
        dayState: { ...state.dayState, day: 1, timeBlock: 0 },
        currentWeather: weather,
        weatherRevealed: false,
        showSeaControls: true,
        fishingState: 'idle',
        currentZone: null,
        travelProgress: 0,
        fishingProgress: 0,
        autopilot: false,
        lastLog: [
          `Amanece en ${SEASONS[state.seasonIdx].name} ${state.year}. Tiempo: ${weather.name}.`,
          ...(historicalEvent ? [`Evento histórico: ${historicalEvent.title}`] : [])
        ]
      };
    }

    case 'REVEAL_WEATHER': {
      return { ...state, weatherRevealed: true };
    }

    case 'SELECT_ZONE': {
      return { ...state, selectedZoneId: action.payload };
    }

    case 'TOGGLE_AUTOPILOT': {
      return { ...state, autopilot: !state.autopilot };
    }

    case 'SET_SAIL': {
      const zone = ZONES[state.selectedZoneId];
      if (!zone) return state;
      
      const blocksNeeded = calcTravelBlocks(zone, state.ship);
      if (state.dayState.timeBlock + blocksNeeded > 8) {
        return { ...state, lastLog: [...state.lastLog, 'No hay bloques suficientes para ir y volver.'] };
      }
      
      return {
        ...state,
        currentZone: zone,
        fishingState: 'traveling',
        travelProgress: 0,
        dayState: { ...state.dayState, timeBlock: state.dayState.timeBlock + blocksNeeded },
        lastLog: [...state.lastLog, `Zarpando hacia ${zone.name}...`]
      };
    }

    case 'ADVANCE_TIME_BLOCK': {
      let newState = { ...state };
      
      if (newState.fishingState === 'traveling') {
        newState.travelProgress += 1;
        const blocksNeeded = calcTravelBlocks(newState.currentZone, newState.ship);
        
        if (newState.travelProgress >= blocksNeeded) {
          newState.fishingState = 'fishing';
          newState.fishingProgress = 0;
          newState.lastLog = [...newState.lastLog, `Llegado a ${newState.currentZone.name}. Echando aparejo...`];
        }
      } else if (newState.fishingState === 'fishing') {
        newState.fishingProgress += 1;
        const catchResult = generateCatch(
          newState.currentZone, 
          newState.ship, 
          newState.currentWeather, 
          SEASONS[newState.seasonIdx].fishMult,
          newState.knowledge
        );
        
        newState.hold.fish.push(catchResult);
        newState.catchLog.push({ ...catchResult, year: newState.year, season: newState.seasonIdx });
        newState.stats.totalCatchValue += catchResult.value;
        newState.stats.totalDaysAtSea += 1;
        
        newState.lastLog = [...newState.lastLog, `¡Captura: ${catchResult.species} (${catchResult.size}) ${catchResult.value} mon.!`];
        
        // Check if hold is full
        const totalWeight = newState.hold.fish.reduce((sum, f) => sum + f.weight, 0);
        if (totalWeight >= newState.hold.maxWeight) {
          newState.lastLog = [...newState.lastLog, 'Bodega llena. Regresando a puerto...'];
          newState.fishingState = 'returning';
        }
      } else if (newState.fishingState === 'returning') {
        const blocksNeeded = calcTravelBlocks(newState.currentZone, newState.ship);
        newState.travelProgress += 1;
        
        if (newState.travelProgress >= blocksNeeded) {
          newState.fishingState = 'idle';
          newState.currentZone = null;
          newState.travelProgress = 0;
          newState.lastLog = [...newState.lastLog, 'Regresado a puerto.'];
        }
      }
      
      // Advance time block
      newState.dayState = { ...newState.dayState, timeBlock: newState.dayState.timeBlock + 1 };
      
      // Check end of day
      if (newState.dayState.timeBlock >= 8) {
        newState = endDay(newState);
      }
      
      return newState;
    }

    case 'RETURN_TO_PORT': {
      if (state.fishingState === 'idle') return state;
      
      let newState = { ...state };
      newState.fishingState = 'returning';
      newState.lastLog = [...newState.lastLog, 'Virando proa a puerto...'];
      return newState;
    }

    case 'SELL_CATCH': {
      let totalValue = state.hold.fish.reduce((sum, f) => sum + f.value, 0);
      
      // Apply hotel contract bonus if in Era III and have saber
      if (state.eraIdx >= 2 && state.knowledge.includes('hotel_etiquette')) {
        totalValue = Math.round(totalValue * 1.1);
      }
      
      let newState = {
        ...state,
        money: state.money + totalValue,
        hold: { fish: [], maxWeight: state.hold.maxWeight },
        lastLog: [...state.lastLog, `Vendido captura por ${totalValue} mon. Caja: ${state.money + totalValue} mon.`],
        stats: { ...state.stats, totalCatchValue: state.stats.totalCatchValue + totalValue }
      };
      
      return newState;
    }

    case 'PAY_BILL': {
      if (state.bills.length === 0) return state;
      const bill = state.bills[0];
      if (state.money < bill.amount) return state;
      
      let newState = {
        ...state,
        money: state.money - bill.amount,
        bills: state.bills.slice(1),
        stats: { ...state.stats, billsPaid: state.stats.billsPaid + 1 },
        lastLog: [...state.lastLog, `Pagada letra de ${bill.amount} mon. Quedan ${state.bills.length - 1}.`]
      };
      
      return newState;
    }

    case 'REPAIR_SHIP': {
      const cost = Math.round((state.ship.maxHI - state.ship.hi) * 0.5) + Math.round((100 - state.ship.sails) * 0.3);
      if (state.money < cost) return state;
      
      return {
        ...state,
        money: state.money - cost,
        ship: { ...state.ship, hi: state.ship.maxHI, sails: 100, rigging: 100 },
        lastLog: [...state.lastLog, `Reparaciones completadas por ${cost} mon.`]
      };
    }

    case 'UPGRADE_SHIP': {
      const { upgrade } = action.payload;
      const costs = {
        motor: 120,
        dredge: 80,
        hold: 60,
        rigging: 40
      };
      
      const cost = costs[upgrade];
      if (!cost || state.money < cost) return state;
      
      let ship = { ...state.ship };
      switch (upgrade) {
        case 'motor':
          ship.hasMotor = true;
          ship.motor = 90;
          ship.maxEngine = 100;
          break;
        case 'dredge':
          ship.hasDredge = true;
          break;
        case 'hold':
          ship.maxHI += 50;
          ship.hi = ship.maxHI;
          break;
        case 'rigging':
          ship.rigging = 100;
          break;
      }
      
      return {
        ...state,
        money: state.money - cost,
        ship,
        lastLog: [...state.lastLog, `Mejora instalada: ${upgrade}. Coste: ${cost} mon.`]
      };
    }

    case 'CHANGE_HERALDRY': {
      const { color, geom, emblem } = action.payload;
      return {
        ...state,
        ship: {
          ...state.ship,
          heraldry: { color, geom, emblem }
        },
        lastLog: [...state.lastLog, `Heráldica actualizada.`]
      };
    }

    case 'HISTORICAL_EVENT_CHOICE': {
      const { eventId, choice } = action.payload;
      const event = HISTORICAL_EVENTS.find(e => e.id === eventId);
      if (!event) return state;
      
      const opt = event[`opt${choice.toUpperCase()}`];
      let newState = {
        ...state,
        triggeredEvents: [...state.triggeredEvents, eventId],
        heir: { ...state.heir },
        factions: { ...state.factions },
        moral: state.moral,
        money: state.money,
        knowledge: [...state.knowledge],
        lastLog: [...state.lastLog, `Decisión: ${opt.label}`]
      };
      
      if (opt.seaCall) newState.heir.seaCall = Math.min(100, newState.heir.seaCall + opt.seaCall);
      if (opt.landCall) newState.heir.landCall = Math.min(100, newState.heir.landCall + opt.landCall);
      if (opt.flotilla) newState.factions.Flotilla = Math.max(0, Math.min(100, newState.factions.Flotilla + opt.flotilla));
      if (opt.hoteleros) newState.factions.Hoteleros = Math.max(0, Math.min(100, newState.factions.Hoteleros + opt.hoteleros));
      if (opt.moral) newState.moral = Math.max(0, Math.min(100, newState.moral + opt.moral));
      if (opt.money) newState.money += opt.money;
      if (opt.saber && !newState.knowledge.includes(opt.saber) && newState.knowledge.length < 6) {
        newState.knowledge.push(opt.saber);
        newState.lastLog = [...newState.lastLog, `¡Nuevo saber adquirido: ${SABERES[opt.saber]?.name}!`];
      }
      
      return newState;
    }

    case 'END_SEASON': {
      return endSeason(state);
    }

    default:
      return state;
  }
}

// --- Season/Year progression ---

function endDay(state) {
  // Apply wear
  let ship = { ...state.ship };
  if (state.fishingState !== 'idle') {
    ship.hi = Math.max(0, ship.hi - 2);
    ship.sails = Math.max(0, ship.sails - 1);
    if (ship.hasMotor) ship.engineWear = Math.min(100, ship.engineWear + 3);
  }
  
  // Clam bank regeneration (Era IV)
  let clamBanks = [...state.clamBanks];
  if (state.eraIdx === 3) {
    const hasSteward = state.knowledge.includes('lagoon_steward');
    clamBanks = clamBanks.map(bank => {
      let newBank = { ...bank };
      const baseRegen = 18 + (hasSteward ? 6 : 0);
      newBank.biomass = Math.min(newBank.cap, newBank.biomass + baseRegen);
      if (newBank.closed && newBank.biomass > newBank.redline * 1.5) {
        newBank.closed = false;
      }
      return newBank;
    });
  }
  
  // Pay auto-bills
  let money = state.money;
  let bills = [...state.bills];
  let billsPaid = state.stats.billsPaid;
  for (let i = 0; i < 4 && bills.length > 0; i++) {
    if (money >= bills[0].amount) {
      money -= bills[0].amount;
      bills.shift();
      billsPaid++;
    }
  }
  
  // Next day
  let dayState = { ...state.dayState, day: state.dayState.day + 1, timeBlock: 0, paranzaDaysUsed: 0 };
  let seasonIdx = state.seasonIdx;
  let year = state.year;
  let eraIdx = state.eraIdx;
  
  if (dayState.day > SEASONS[seasonIdx].days) {
    dayState.day = 1;
    seasonIdx++;
    if (seasonIdx >= 4) {
      seasonIdx = 0;
      // Advance year
      const cur = ERAS[eraIdx];
      const nextIdx = cur.years.indexOf(year) + 1;
      if (nextIdx < cur.years.length) {
        year = cur.years[nextIdx];
      } else if (eraIdx + 1 < ERAS.length) {
        eraIdx++;
        year = ERAS[eraIdx].years[0];
        // Era transition
        ship.recognition = Math.round(ship.recognition * 0.8);
        const keep = Math.max(2, Math.min(5, Math.round(state.heir.familyUnity / 20)));
        // Heir name progression
        const heirNames = ['Nina', 'Ivo', 'Marta', 'Marta'];
        return {
          ...state,
          ship,
          clamBanks,
          money,
          bills,
          stats: { ...state.stats, billsPaid },
          dayState,
          seasonIdx,
          year,
          eraIdx,
          heir: { ...state.heir, name: heirNames[Math.min(3, eraIdx)] },
          knowledge: state.knowledge.slice(0, keep),
          fishingState: 'idle',
          showSeaControls: false,
          lastLog: [...state.lastLog, `--- Traspaso a ${ERAS[eraIdx].name} (${year}) ---`]
        };
      } else {
        // Epilogue
        return { ...state, ship, clamBanks, money, bills, stats: { ...state.stats, billsPaid }, gameOver: true };
      }
    }
  }
  
  // New weather for new day
  const weather = drawWeather(WEATHER_DECK, seededRandom(year * 1000 + seasonIdx * 100 + dayState.day));
  
  return {
    ...state,
    ship,
    clamBanks,
    money,
    bills,
    stats: { ...state.stats, billsPaid },
    dayState,
    seasonIdx,
    year,
    eraIdx,
    currentWeather: weather,
    weatherRevealed: false,
    fishingState: 'idle',
    currentZone: null,
    travelProgress: 0,
    fishingProgress: 0,
    autopilot: false,
    lastLog: [...state.lastLog, `Nuevo día: ${SEASONS[seasonIdx].name} ${year}, Día ${dayState.day}. Tiempo: ${weather.name}`]
  };
}

function endSeason(state) {
  // This is called when season ends naturally
  return endDay({ ...state, dayState: { ...state.dayState, day: SEASONS[state.seasonIdx].days } });
}

// --- Modal Generators ---

function generateFactionsModal(state) {
  const era = ERAS[state.eraIdx];
  const factionBars = Object.entries(state.factions).map(([key, val]) => `
    <div class="bar-row">
      <div class="bar-label"><span>${key}</span><span>${val}%</span></div>
      <div class="bar-bg"><div class="bar-fill ${val >= 60 ? '' : val >= 30 ? 'mid' : 'low'}" style="width:${val}%"></div></div>
    </div>
  `).join('');
  
  const saberesHtml = state.knowledge.length > 0 
    ? state.knowledge.map(k => `<li>${SABERES[k]?.name}: ${SABERES[k]?.desc}</li>`).join('')
    : '<li>Ninguno</li>';
  
  const availableSaberes = Object.values(SABERES).filter(s => s.era <= state.eraIdx + 1 && !state.knowledge.includes(s.id));
  const availableHtml = availableSaberes.length > 0
    ? availableSaberes.map(s => `<li>${s.name} (Era ${s.era}): ${s.desc}</li>`).join('')
    : '<li>Ninguno disponible</li>';

  return `
    <h2>Facciones y Saberes — ${era.name}</h2>
    <div class="subcard">
      <strong>Facciones</strong>
      ${factionBars}
    </div>
    <div class="subcard">
      <strong>Saberes Adquiridos</strong>
      <ul>${saberesHtml}</ul>
    </div>
    <div class="subcard">
      <strong>Saberes Disponibles</strong>
      <ul>${availableHtml}</ul>
    </div>
    <div class="row-actions">
      <button class="primary" onclick="window.dispatchEvent(new CustomEvent('game-action', {detail:{type:'CLOSE_MODAL'}}))">Cerrar</button>
    </div>
  `;
}

function generateHistoricalEventModal(state, event) {
  return `
    <h2>${event.title} (${event.minYear})</h2>
    <p>${event.text}</p>
    <div class="row-actions">
      <button class="primary" onclick="window.dispatchEvent(new CustomEvent('game-action', {detail:{type:'HISTORICAL_EVENT_CHOICE',payload:{eventId:'${event.id}',choice:'A'}}}))">${event.optA.label}</button>
      <button onclick="window.dispatchEvent(new CustomEvent('game-action', {detail:{type:'HISTORICAL_EVENT_CHOICE',payload:{eventId:'${event.id}',choice:'B'}}}))">${event.optB.label}</button>
    </div>
  `;
}