export const SEASONS = [
  { name: 'Primavera', days: 6, fishMult: 1.0 },
  { name: 'Verano',    days: 6, fishMult: 1.2 },
  { name: 'Otoño',     days: 6, fishMult: 1.05 },
  { name: 'Invierno',  days: 4, fishMult: 0.75 }
];

export const ERAS = [
  { id: 1, name: 'Era I — Vela', years: [1948, 1952, 1956], patron: 'Bepi Scarpa', role: 'Fundador · Timonel' },
  { id: 2, name: 'Era II — Motovelero', years: [1959, 1963, 1966], patron: 'Nina Scarpa', role: 'Velante · Motor Ansaldo' },
  { id: 3, name: 'Era III — Hotel / Moderno', years: [1972, 1976, 1980], patron: 'Nina Scarpa', role: 'Contratos Bellaria' },
  { id: 4, name: 'Era IV — Draga Vongolara', years: [1983, 1986, 1989], patron: 'Ivo Scarpa', role: 'Turbosoplante · Chirlas' }
];

export const WEATHER_DECK = [
  { id:'maestral_2', name:'Maestral F2', wind:'Maestral', force:2, fog:0, bonus:1, desc:'Brisa clara del NW. Navegación franca.' },
  { id:'maestral_1', name:'Maestral F1', wind:'Maestral', force:1, fog:0, bonus:0, desc:'Brisa suave ideal per sotto costa.' },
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

export const SABERES = {
  chioggia_blood: { id:'chioggia_blood', name:'Sangre de Chioggia', era:1, desc:'Lectura de ola corta (–10% daño de temporales).' },
  dove_and_angel: { id:'dove_and_angel', name:'Paloma y Ángel', era:1, desc:'Maniobra en paranza y –15% desgaste de jarcia.' },
  bricole_memory: { id:'bricole_memory', name:'Memoria de las Bricole', era:1, desc:'Orientación segura en niebla y noche.' },
  ansaldo_ear:    { id:'ansaldo_ear',    name:'Oído de Mecánico', era:2, desc:'–20% desgaste del motor Ansaldo.' },
  hotel_etiquette:{ id:'hotel_etiquette',name:'Trato de Bellaria', era:3, desc:'+10% precio en contratos hoteleros.' },
  lagoon_steward: { id:'lagoon_steward', name:'Guarda de los Fondos', era:4, desc:'+15% regeneración de bancos de chirlas.' }
};

export const HISTORICAL_EVENTS = [
  {
    id:'ev_marejada_52', eraIdx:0, minYear:1952, title:'La Gran Marejada de Otoño',
    text:'El agua alta rompe sobre los diques de Murano. La Flotilla pide manos para amarrar las barcas vecinas antes de asegurar la propia.',
    optA:{ label:'Amarrar primero al vecino (+Flotilla, +Mar, Saber Paloma y Ángel)', seaCall:15, flotilla:8, moral:4, saber:'dove_and_angel' },
    optB:{ label:'Doblar cabos solo en la Teresina (+Tierra)', landCall:12, flotilla:-4, moral:-2 }
  },
  {
    id:'ev_boom_63', eraIdx:1, minYear:1963, title:'El Boom de la Riviera (1963)',
    text:'Los hoteles de Bellaria buscan jóvenes con sueldo fijo en tierra firme. Tu heredero observa los carteles en la plaza.',
    optA:{ label:'Llevarlo a la sala de máquinas del Ansaldo (+Mar, Saber Mecánico)', seaCall:18, flotilla:3, moral:2, saber:'ansaldo_ear' },
    optB:{ label:'Permitirle aprender cuentas y turismo (+Tierra, +15 mon.)', landCall:18, money:15, moral:4 }
  },
  {
    id:'ev_petroleo_76', eraIdx:2, minYear:1976, title:'Crisis del Gasóleo y Turismo',
    text:'El diésel encarece cada milla hasta el largo. Los hoteleros ofrecen pagar el doble por rodaballo fresco antes de las 16:00.',
    optA:{ label:'Correr al largo con motor (+Mar, +50 mon., –Moral)', seaCall:10, money:50, moral:-8 },
    optB:{ label:'Pescar cerca, cobrar tarde (+Tierra, +Hoteleros)', landCall:12, hoteleros:8, moral:5 }
  },
  {
    id:'ev_rebelion_86', eraIdx:3, minYear:1986, title:'Revuelta de los Paranzelli (1986)',
    text:'Los dragas modernos escarban los fondos. Los viejos paranzelli bloquean el canal exigiendo cupos.',
    optA:{ label:'Mediar con la Cofradía (+Flotilla, Saber Guarda)', flotilla:15, moral:6, saber:'lagoon_steward' },
    optB:{ label:'Unirse al bloqueo duro (+Tierra, +Hoteleros, –Mar)', landCall:15, hoteleros:10, seaCall:-10, moral:-4 }
  }
];