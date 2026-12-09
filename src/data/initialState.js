import { ERAS, SEASONS, CLAM_BANKS_INIT, HERALDRY_COLORS, HERALDRY_GEOM, HERALDRY_EMBLEMS } from './constants.js';

export function createInitialState() {
  return {
    // Meta
    version: 2,
    eraIdx: 0,
    year: 1948,
    seasonIdx: 0,
    dayState: { day: 1, timeBlock: 0, paranzaDaysUsed: 0 },

    // Economía
    money: 25,
    bills: Array.from({ length: 6 }, (_, i) => ({ amount: 24, dueYear: 1948 + i + 1, paid: false })),
    moral: 80,

    // Barco
    ship: {
      hi: 100, maxHI: 100,
      sails: 100,
      rigging: 100,
      engine: 0,
      maxEngine: 0,
      engineWear: 0,
      recognition: 18,
      hasMotor: false,
      motor: 0,
      hasDredge: false,
      heraldry: { color: HERALDRY_COLORS[0].hex, geom: HERALDRY_GEOM[0], emblem: HERALDRY_EMBLEMS[0] }
    },

    // Bodega / captura
    hold: { fish: [], maxWeight: 200 },
    catchLog: [],

    // Flota y facciones
    factions: { Flotilla: 40, Pescheria: 35, Hoteleros: 25, Institucion: 30 },
    triggeredEvents: [],
    knowledge: [],

    // Heredero
    heir: { name: 'Nina', seaCall: 40, landCall: 40, familyUnity: 50 },

    // Clam banks
    clamBanks: CLAM_BANKS_INIT.map(b => ({ ...b })),

    // Stats
    stats: { totalCatchValue: 0, totalDaysAtSea: 0, billsPaid: 0, stormsSurvived: 0, bankrupt: false, gameOver: false },

    // Audio
    audioEnabled: false,

    // Camera
    cameraMode: 'orbit', // 'orbit' | 'chase'

    // UI
    showSeaControls: false,
    lastLog: [],

    // Weather
    currentWeather: null,
    weatherRevealed: false,

    // Fishing
    currentZone: null,
    fishingState: 'idle', // 'idle' | 'traveling' | 'fishing' | 'returning'
    travelProgress: 0,
    fishingProgress: 0,
    autopilot: false,
    selectedZoneId: 'sotto',

    // Flotilla manager
    flotillaBoats: [],
    patrolBoats: []
  };
}