export const SEASONS = [
  { name: 'Primavera', days: 6, fishMult: 1.0 },
  { name: 'Verano',    days: 6, fishMult: 1.2 },
  { name: 'Otoño',     days: 6, fishMult: 1.05 },
  { name: 'Invierno',  days: 4, fishMult: 0.75 }
];

export const ERAS = [
  { id: 1, name: 'Era I — Vela', years: [1948, 1952, 1956], start: 1948, end: 1958, patron: 'Bepi Scarpa', role: 'Fundador · Timonel' },
  { id: 2, name: 'Era II — Motovelero', years: [1959, 1963, 1966], start: 1959, end: 1971, patron: 'Nina Scarpa', role: 'Velante · Motor Ansaldo' },
  { id: 3, name: 'Era III — Hotel / Moderno', years: [1972, 1976, 1980], start: 1972, end: 1982, patron: 'Nina Scarpa', role: 'Contratos Bellaria' },
  { id: 4, name: 'Era IV — Draga Vongolara', years: [1983, 1986, 1989], start: 1983, end: 1989, patron: 'Ivo Scarpa', role: 'Turbosoplante · Chirlas' }
];

export const WEATHER_DECK = [
  { id:'maestral_2', name:'Maestral F2', wind:'Maestral', force:2, fog:0, bonus:1, desc:'Brisa clara del NW. Navegación franca.' },
  { id:'maestral_1', name:'Maestral F1', wind:'Maestral', force:1, fog:0, bonus:0, desc:'Brisa suave ideal para sotto costa.' },
  { id:'bora_3', name:'Bora F3', wind:'Bora', force:3, fog:0, bonus:2, desc:'Ráfagas frías del NE. Castiga jarcia y velas.' },
  { id:'bora_2', name:'Bora F2', wind:'Bora', force:2, fog:0, bonus:1, desc:'Viento vivo de tierra adentro.' },
  { id:'scirocco_3', name:'Scirocco F3', wind:'Scirocco', force:3, fog:0.0016, bonus:2, desc:'Mar tendida del SE. Golpea el casco.' },
  { id:'scirocco_2', name:'Scirocco F2', wind:'Scirocco', force:2, fog:0.001, bonus:1, desc:'Humedad cálida y ola larga.' },
  { id:'garbino_3', name:'Garbino F3', wind:'Garbino', force:3, fog:0, bonus:2, desc:'Libeccio brusco. Tensión alta en aparejo.' },
  { id:'calma', name:'Calma Chicha', wind:'Calma', force:0, fog:0.0012, bonus:0, desc:'Mar espejo. Sin motor apenas se avanza.' },
  { id:'niebla', name:'Niebla en Laguna', wind:'Maestral', force:1, fog:0.0075, bonus:1, desc:'Visibilidad reducida; riesgo de bajos.' },
  { id:'banco_peces', name:'Paso de Cardumen', wind:'Maestral', force:2, fog:0, bonus:0, special:'bank', desc:'Gaviotas bajas: +1 carta de captura.' },
  { id:'alga', name:'Marea de Algas', wind:'Scirocco', force:1, fog:0, bonus:1, special:'alga', desc:'Mucílago denso ensucia la red.' },
  { id:'residuo', name:'Pecio / Residuo', wind:'Garbino', force:2, fog:0, bonus:1, special:'debris', desc:'Restos en el fondo; peligro de rotura.' },
  { id:'reliquia', name:'Reliquia de Guerra', wind:'Maestral', force:1, fog:0, bonus:1, special:'relic', desc:'Chatarra bélica del 44; valor de rescate.' },
  { id:'gaviota', name:'Vuelo de Gaviotas', wind:'Bora', force:1, fog:0, bonus:0, special:'gull', desc:'Buena señal para la flota.' }
];

export const ZONES = {
  sotto: { id:'sotto', name:'Sotto Costa (1m)', x:38, z:-95, blocks:1, mult:0.9, tension:1 },
  mezzo: { id:'mezzo', name:'Mezzo (2m)', x:-65, z:-185, blocks:2, mult:1.25, tension:2 },
  largo: { id:'largo', name:'Largo (3m)', x:75, z:-280, blocks:3, mult:1.7, tension:3 }
};

export const CLAM_BANKS_INIT = [
  { id:'uso', name:'Banco Uso (Desembocadura)', x:-75, z:-95, blocks:1, biomass:100, cap:100, redline:25, closed:false },
  { id:'cagnona', name:'Banco Cagnona (Playa)', x:55, z:-115, blocks:1, biomass:100, cap:100, redline:25, closed:false },
  { id:'torre', name:'Banco Torre (Torre Sarracena)', x:-45, z:-195, blocks:2, biomass:100, cap:100, redline:25, closed:false },
  { id:'fondo', name:'Banco Fondo (Fangoso)', x:75, z:-255, blocks:2, biomass:110, cap:110, redline:30, closed:false }
];

export const FISH_SPECIES = [
  { name:'Sardina / Boquerón', base:4, sizes:{S:0.6, M:1, L:1.4} },
  { name:'Lenguado (Sfogio)', base:8, sizes:{S:0.7, M:1.2, L:1.8} },
  { name:'Salmonete (Triglia)', base:9, sizes:{S:0.7, M:1.2, L:1.7} },
  { name:'Sepia / Calamar', base:7, sizes:{S:0.8, M:1.1, L:1.5} },
  { name:'Rodaballo (Rombo)', base:13, sizes:{S:0.8, M:1.3, L:2.0} }
];

export const HERALDRY_COLORS = [
  { id:'ocre', name:'Ocre Veneciano', hex:'#c8892b' },
  { id:'terracota', name:'Terracota', hex:'#a8472e' },
  { id:'negro', name:'Negro Brea', hex:'#26221e' },
  { id:'blanco', name:'Blanco Cal', hex:'#e8e0cf' },
  { id:'azul', name:'Azul Adriático', hex:'#24577a' }
];

export const HERALDRY_GEOM = ['Franja doble', 'Diagonal', 'Cuartelado', 'Partido vertical', 'Bordura'];
export const HERALDRY_EMBLEMS = ['Rueda solar Scarpa', 'Estrella 7 mares', 'Cruz / Ancla', 'Ojo apotropaico', 'Caballa', 'Media luna'];

export const PORTS = Object.freeze({
  bellaria: {
    id: 'bellaria',
    name: 'Bellaria – Igea Marina',
    shortName: 'Bellaria',
    x: 0,
    z: 26,
    entryX: 0,
    entryZ: -78,
    radius: 20,
    isHome: true,
    fishMult: 1.0,
    fineMult: 1.0,
    repairCost: 18,
    desc: 'Puerto base en la desembocadura del río Uso.'
  },
  cesenatico: {
    id: 'cesenatico',
    name: 'Cesenatico (Porto Canale)',
    shortName: 'Cesenatico',
    x: -420,
    z: -24,
    entryX: -420,
    entryZ: -64,
    radius: 15,
    isHome: false,
    fishMult: 1.22,
    fineMult: 0.95,
    repairCost: 11,
    faction: 'Flotilla',
    desc: 'Puerto canal leonardesco al NO. Buen precio para pesca azul y calafateo barato.'
  },
  rimini: {
    id: 'rimini',
    name: 'Rimini (Porto & Grand Hotel)',
    shortName: 'Rimini',
    x: 420,
    z: -24,
    entryX: 420,
    entryZ: -64,
    radius: 15,
    isHome: false,
    fishMult: 0.96,
    fineMult: 1.28,
    repairCost: 16,
    faction: 'Hoteleros',
    desc: 'Gran puerto turístico al SE. Paga primas por especies nobles y contratos hoteleros.'
  }
});

export const HARBOR_DOCKS = Object.freeze({
  muelle: { id: 'muelle', name: 'Muelle Principal', x: -7.5, z: 26, radius: 11, modal: 'tierra' },
  squero: { id: 'squero', name: 'Squero (Astillero)', x: -7.5, z: 54, radius: 11, modal: 'squero' },
  veleria: { id: 'veleria', name: 'Veleria (Taller de Velas)', x: 7.5, z: 36, radius: 11, modal: 'veleria' }
});

// Segmentos de escolleras paralelas a las playas con pasos navegables (fuente única para 3D, colisión y espuma).
export const BREAKWATER_Z = -46;
export const BREAKWATER_HALF_THICK = 3;
export const BREAKWATER_SEGMENTS = Object.freeze([
  { id: 'scogliera_w1', minX: -82, maxX: -48 },
  { id: 'scogliera_w2', minX: -138, maxX: -104 },
  { id: 'scogliera_w3', minX: -194, maxX: -160 },
  { id: 'scogliera_w4', minX: -250, maxX: -216 },
  { id: 'scogliera_w5', minX: -306, maxX: -272 },
  { id: 'scogliera_w6', minX: -362, maxX: -328 },
  { id: 'scogliera_e1', minX: 48, maxX: 82 },
  { id: 'scogliera_e2', minX: 104, maxX: 138 },
  { id: 'scogliera_e3', minX: 160, maxX: 194 },
  { id: 'scogliera_e4', minX: 216, maxX: 250 },
  { id: 'scogliera_e5', minX: 272, maxX: 306 },
  { id: 'scogliera_e6', minX: 328, maxX: 362 }
]);

export const HARBOR_OBSTACLES = Object.freeze([
  // Dos moli foranei de piedra en la desembocadura del río Uso (x = -15..15 libre)
  { id: 'molo_bellaria', minX: -22, maxX: -15, minZ: -72, maxZ: 12 },
  { id: 'molo_igea', minX: 15, maxX: 22, minZ: -72, maxZ: 12 },
  // Orillas banchinadas y playas entre Cesenatico (-420), Bellaria (0) y Rimini (+420)
  // minZ = -7 alinea la colisión con el frente real de arena 3D (RivieraBuilder/TownBuilder).
  { id: 'bellaria_coast', minX: -404, maxX: -15, minZ: -7, maxZ: 90 },
  { id: 'igea_coast', minX: 15, maxX: 404, minZ: -7, maxZ: 90 },
  // Costas exteriores más allá de Cesenatico y Rimini
  { id: 'cesenatico_outer_coast', minX: -560, maxX: -436, minZ: -7, maxZ: 90 },
  { id: 'rimini_outer_coast', minX: 436, maxX: 560, minZ: -7, maxZ: 90 },
  // Espigones de bocana de Cesenatico (canal libre x = -434..-406) y fondo de dársena
  { id: 'molo_cesenatico_w', minX: -442, maxX: -435, minZ: -58, maxZ: 10 },
  { id: 'molo_cesenatico_e', minX: -405, maxX: -398, minZ: -58, maxZ: 10 },
  { id: 'cesenatico_back', minX: -436, maxX: -404, minZ: 2, maxZ: 20 },
  // Espigones de bocana de Rimini (canal libre x = 406..434) y fondo de dársena
  { id: 'molo_rimini_w', minX: 398, maxX: 405, minZ: -58, maxZ: 10 },
  { id: 'molo_rimini_e', minX: 435, maxX: 442, minZ: -58, maxZ: 10 },
  { id: 'rimini_back', minX: 404, maxX: 436, minZ: 2, maxZ: 20 },
  // Grada sumergida del Squero y pantalán de la Veleria sobre el canal
  { id: 'squero_ramp', minX: -15, maxX: -11.5, minZ: 49, maxZ: 59 },
  { id: 'veleria_jetty', minX: 12.2, maxX: 15, minZ: 32, maxZ: 40 },
  // Puente sobre el río Uso al fondo del puerto canal
  { id: 'uso_bridge', minX: -16, maxX: 16, minZ: 84, maxZ: 98 },
  // Escolleras paralelas segmentadas con pasos navegables
  ...BREAKWATER_SEGMENTS.map((seg) => ({
    id: seg.id,
    minX: seg.minX,
    maxX: seg.maxX,
    minZ: BREAKWATER_Z - BREAKWATER_HALF_THICK,
    maxZ: BREAKWATER_Z + BREAKWATER_HALF_THICK
  }))
]);
