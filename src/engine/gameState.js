import { CLAM_BANKS_INIT } from '../data/gameData.js';

const SAVE_KEY = 'teresina_vite_save_v1';
const LEGACY_KEY = 'teresina_vite_legacy_v1';

const FISH_DEBT_MAX = 40;
const CLAM_DEBT_MAX = 45;
const DEBT_CARRY = 0.5;
const CLAM_FLOOR_MARGIN = 25;
const FISH_HEALTH_FLOOR = 40;

const FISH_ZONE_IDS = ['sotto', 'mezzo', 'largo'];

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function emptyLegacy() {
  return { runs: 0, bestScore: 0, fishDebt: {}, clamDebt: {} };
}

export function loadLegacy() {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) { return emptyLegacy(); }
    const parsed = JSON.parse(raw);
    if (!isPlainObject(parsed)) { return emptyLegacy(); }
    return {
      ...emptyLegacy(),
      ...parsed,
      fishDebt: isPlainObject(parsed.fishDebt) ? parsed.fishDebt : {},
      clamDebt: isPlainObject(parsed.clamDebt) ? parsed.clamDebt : {}
    };
  } catch (e) { return emptyLegacy(); }
}

export function saveLegacy(legacy) {
  try { localStorage.setItem(LEGACY_KEY, JSON.stringify(legacy)); } catch (e) {}
}

/**
 * La sobrepesca de una dinastía hereda a la siguiente: cada banco
 * arranca con un tope más bajo (menos margen sobre la línea roja).
 * La deuda se hereda a medias y se repara con una campaña sana.
 */
export function mergeLegacy(prev, G, score) {
  const carry = (old = 0, deficit = 0, max) =>
    Math.min(max, Math.round(old * DEBT_CARRY + deficit * DEBT_CARRY));

  const next = { ...prev, runs: prev.runs + 1, bestScore: Math.max(prev.bestScore, score), fishDebt: {}, clamDebt: {} };
  FISH_ZONE_IDS.forEach((id) => {
    const cap = 100 - (G.bankCapPenalty?.[id] || 0);
    const deficit = Math.max(0, cap - (G.fishBankHealth[id] ?? cap));
    next.fishDebt[id] = carry(prev.fishDebt[id], deficit, FISH_DEBT_MAX);
  });
  G.clamBanks.forEach((b) => {
    const deficit = Math.max(0, b.cap - b.biomass) + (b.closed ? CLAM_DEBT_MAX : 0);
    next.clamDebt[b.id] = carry(prev.clamDebt[b.id], deficit, CLAM_DEBT_MAX);
  });
  return next;
}

export function hasLegacyDebt(legacy) {
  return [...Object.values(legacy.fishDebt), ...Object.values(legacy.clamDebt)].some((d) => d > 0);
}

function applyLegacy(state, legacy) {
  FISH_ZONE_IDS.forEach((id) => {
    const debt = legacy.fishDebt[id] || 0;
    state.bankCapPenalty[id] = debt;
    state.fishBankHealth[id] = Math.max(FISH_HEALTH_FLOOR, state.fishBankHealth[id] - debt);
  });
  state.clamBanks.forEach((b) => {
    const debt = legacy.clamDebt[b.id] || 0;
    b.cap = Math.max(b.redline + CLAM_FLOOR_MARGIN, b.cap - debt);
    b.biomass = b.cap;
  });
}

export function createInitialState() {
  const state = buildInitialState();
  applyLegacy(state, loadLegacy());
  return state;
}

function buildInitialState() {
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
    fishBankHealth: { sotto: 100, mezzo: 100, largo: 100 },
    bankCapPenalty: { sotto: 0, mezzo: 0, largo: 0 },
    resolvedEvents: [],
    dilemmaState: { sinceLast: 99, seen: {}, pending: null },
    pendingModal: null,
    legacyRecorded: false,
    chartMarks: [],
    clamBanks: JSON.parse(JSON.stringify(CLAM_BANKS_INIT)),
    dayState: {
      forecast: [], activeWeather: null, flotillaRatio: 0.7, zoneId: 'sotto',
      paranza: false, paranzaDaysUsed: 0, rations: 'standard', fuelBought: 0,
      hotelContract: false, hotelDays: 0, tension: 0, stormCount: 0, hold: [],
      tierraActionsLeft: 3, cribaMode: 'strict', lastCastId: 0, navChargedZoneId: null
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

// Valida que el save parseado contenga la estructura mínima de partida.
function isValidSave(state) {
  if (!isPlainObject(state)) { return false; }
  const requiredObjects = ['ship', 'dayState', 'factions', 'stats', 'heir', 'fishBankHealth'];
  if (!requiredObjects.every((k) => isPlainObject(state[k]))) { return false; }
  return Array.isArray(state.clamBanks);
}

// Completa campos nuevos en partidas guardadas con versiones anteriores.
function migrate(state) {
  const base = buildInitialState();
  ['bankCapPenalty', 'resolvedEvents', 'dilemmaState', 'pendingModal', 'legacyRecorded', 'chartMarks'].forEach((k) => {
    if (state[k] === undefined) { state[k] = base[k]; }
  });
  if (!isPlainObject(state.dilemmaState.seen)) { state.dilemmaState.seen = {}; }
  if (state.heir.familyUnity === undefined) { state.heir.familyUnity = base.heir.familyUnity; }
  if (Array.isArray(state.knowledge)) {
    state.knowledge = [...new Set(state.knowledge)];
  }
  if (state.dayState.lastCastId === undefined) {
    state.dayState.lastCastId = 0;
  }
  if (state.dayState.navChargedZoneId === undefined) {
    state.dayState.navChargedZoneId = null;
  }
  if (state.dayState.hotelDays === undefined) {
    state.dayState.hotelDays = 0;
  }
  return state;
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) { return null; }
    const parsed = JSON.parse(raw);
    if (!isValidSave(parsed)) { return null; }
    return migrate(parsed);
  } catch (e) { return null; }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
}

export function getHI(state) {
  const s = state.ship;
  return Math.round((s.casco + s.jarcia + s.velas + s.pintura) / 4);
}

const SCORE_MAX = 1000;
const SCORE_SUNK_PENALTY = 150;
const SCORE_BANKRUPT_PENALTY = 100;
const SABERES_TOTAL = 6;
const BILL_PENALTY = 12;
const PROMISES_TOTAL = 4;

const RANKS = [
  [800, 'Leyenda de la Laguna'],
  [650, 'Patrón Venerado'],
  [500, 'Familia Respetada'],
  [350, 'Superviviente'],
  [0, 'Casco Vacío']
];

const avg = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

/** Puntuación de legado de la dinastía (0–1000) con desglose. */
export function computeLegacyScore(G) {
  const seaHealth = avg([
    ...Object.values(G.fishBankHealth),
    ...G.clamBanks.map((b) => (b.closed ? 0 : (b.biomass / b.cap) * 100))
  ]);

  const parts = [
    ['Integridad del casco', getHI(G)],
    ['Unidad familiar', G.heir.familyUnity ?? 50],
    ['Salud del mar', seaHealth],
    ['Comunidad', avg(Object.values(G.factions))],
    ['Saberes', (G.knowledge.length / SABERES_TOTAL) * 100],
    ['Cuentas', Math.max(0, 100 - G.bills.length * BILL_PENALTY)],
    ['Promesas', (Object.values(G.promises).filter(Boolean).length / PROMISES_TOTAL) * 100]
  ].map(([label, v]) => ({ label, value: Math.round(Math.min(100, Math.max(0, v))) }));

  let total = (avg(parts.map((p) => p.value)) / 100) * SCORE_MAX;
  if (G.stats.sunk) { total -= SCORE_SUNK_PENALTY; }
  if (G.stats.bankrupt) { total -= SCORE_BANKRUPT_PENALTY; }
  total = Math.round(Math.min(SCORE_MAX, Math.max(0, total)));

  const rank = RANKS.find(([min]) => total >= min)[1];
  return { total, parts, rank };
}
