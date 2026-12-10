import { CLAM_BANKS_INIT } from '../data/gameData.js';

const SAVE_KEY = 'teresina_vite_save_v1';

export function createInitialState() {
  return {
    phase: 'prologue',
    eraIdx: 0,
    year: 1948,
    seasonIdx: 0,
    day: 1,
    block: 0,
    money: 25,
    moral: 80,
    bills: [
      { amount:24, due:'Verano 1948', orig:true },
      { amount:24, due:'Otoño 1948', orig:true },
      { amount:24, due:'Invierno 1948', orig:true },
      { amount:24, due:'Primavera 1949', orig:true },
      { amount:24, due:'Verano 1949', orig:true },
      { amount:24, due:'Otoño 1949', orig:true }
    ],
    embargoWarnings: 0,
    heirlooms: ['Penelo (Veleta)', 'Navaja de Bepi', 'Moneda 10 Liras 1947'],
    knowledge: ['chioggia_blood'],
    promises: { p1_debt_free:false, p1_tradition:true, p2_respect:false, p3_clams:true },
    heir: {
      name: 'Marta Scarpa',
      seaCall: 40,
      landCall: 40,
      taughtThisSeason: false,
      familyUnity: 60
    },
    ship: {
      casco: 100, jarcia: 100, velas: 100, pintura: 100, aparejos: 100, motor: 0,
      hasMotor: false, hasDredge: false, scars: [],
      heraldry: { base:'ocre', accent:'terracota', geom:'Franja doble', emblem:'Rueda solar Scarpa' },
      recognition: 18
    },
    factions: { Flotilla: 52, Squero: 55, Pescheria: 50, Pueblo: 55, Capitaneria: 60, Hoteleros: 30 },
    fishBankHealth: { sotto: 95, mezzo: 100, largo: 100 },
    clamBanks: JSON.parse(JSON.stringify(CLAM_BANKS_INIT)),
    dayState: {
      forecast: [], activeWeather: null, flotillaRatio: 0.7, zoneId: 'sotto',
      paranza: false, paranzaDaysUsed: 0, rations: 'standard', fuelBought: 0,
      hotelContract: false, tension: 0, stormCount: 0, hold: [],
      tierraActionsLeft: 3, cribaMode: 'strict'
    },
    stats: {
      totalSailedDays: 0, totalEarned: 0, billsPaid: 0, stormsSurvived: 0,
      juvenilesTotal: 0, sunk: false, bankrupt: false
    }
  };
}

export function saveGame(state) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
}

export function getHI(state) {
  const s = state.ship;
  return Math.round((s.casco + s.jarcia + s.velas + s.pintura) / 4);
}