export const SABERES = {
  chioggia_blood: {
    id: 'chioggia_blood',
    name: 'Sangre de Chioggia',
    era: 1,
    desc: 'Lectura instintiva de la ola corta. –10% daño de temporales.'
  },
  dove_and_angel: {
    id: 'dove_and_angel',
    name: 'Paloma y Ángel',
    era: 1,
    desc: 'Maniobra fina en pareja (paranza) y –15% desgaste en jarcia.'
  },
  bricole_memory: {
    id: 'bricole_memory',
    name: 'Memoria de las Bricole',
    era: 1,
    desc: 'Orientación en niebla y noche sin perder frescura.'
  },
  ansaldo_ear: {
    id: 'ansaldo_ear',
    name: 'Oído de Mecánico',
    era: 2,
    desc: 'Mantenimiento del diésel Ansaldo: –20% desgaste de motor.'
  },
  hotel_etiquette: {
    id: 'hotel_etiquette',
    name: 'Trato de Bellaria',
    era: 3,
    desc: 'Contratos directos con hoteles: +10% valor de venta.'
  },
  lagoon_steward: {
    id: 'lagoon_steward',
    name: 'Guarda de los Fondos',
    era: 4,
    desc: 'Uso responsable de la criba: +15% recuperación de chirlas.'
  }
};

export const HISTORICAL_EVENTS = [
  {
    id: 'ev_marejada_54',
    eraIdx: 0,
    minYear: 1952,
    title: 'La Gran Marejada de Otoño',
    text: 'El agua alta rompe sobre los diques de Murano. La Flotilla pide manos para amarrar las barcas ajenas antes de pensar en la propia.',
    optA: { label: 'Asegurar primero la barca del vecino (+Flotilla, +Llamada al Mar)', seaCall: 15, landCall: 0, flotilla: 8, moral: 4, saber: 'dove_and_angel' },
    optB: { label: 'Doblar cabos solo en la Teresina (+Casco seguro, +Llamada a Tierra)', seaCall: 0, landCall: 12, flotilla: -4, moral: -2, casco: 8 }
  },
  {
    id: 'ev_boom_64',
    eraIdx: 1,
    minYear: 1963,
    title: 'El Boom de la Riviera (1963)',
    text: 'Los hoteles de Bellaria buscan jóvenes para trabajar en tierra firme con sueldo fijo. Tu heredero observa los carteles en la plaza.',
    optA: { label: 'Llevarlo a la sala de máquinas del Ansaldo (+Llamada al Mar)', seaCall: 18, landCall: 0, flotilla: 3, moral: 2, saber: 'ansaldo_ear' },
    optB: { label: 'Permitirle aprender cuentas y turismo (+Llamada a Tierra, +15 mon.)', seaCall: 0, landCall: 18, money: 15, moral: 4 }
  },
  {
    id: 'ev_petroleo_73',
    eraIdx: 2,
    minYear: 1976,
    title: 'Crisis del Gasóleo y Turismo',
    text: 'El diésel encarece cada milla hasta el largo. Los hoteleros ofrecen pagar el doble por rodaballo vivo entregado antes de las 16:00.',
    optA: { label: 'Aceptar el reto de la calidad (+Hoteleros, Saber Trato de Bellaria)', seaCall: 10, landCall: 10, hoteleros: 8, saber: 'hotel_etiquette' },
    optB: { label: 'Volver a racionar millas con vela mixta (+HI, +Llamada al Mar)', seaCall: 15, landCall: 0, moral: 3, hi: 4 }
  },
  {
    id: 'ev_draga_86',
    eraIdx: 3,
    minYear: 1986,
    title: 'Asamblea de las Vongolare',
    text: 'La mitad de la flota quiere abrir la criba para pagar las letras del turbosoplante. Marta pregunta si quedará algo del fondo para mañana.',
    optA: { label: 'Defender la criba estricta (+Flotilla, Saber Guarda de los Fondos)', seaCall: 12, landCall: 8, flotilla: 7, saber: 'lagoon_steward' },
    optB: { label: 'Callar y mirar las cuentas (+18 mon., –Flotilla)', seaCall: 0, landCall: 15, money: 18, flotilla: -6 }
  }
];

/**
 * Dilemas de faena. Se sortean al alba (≈30 %, nunca en días seguidos).
 * `fx` admite: money, moral, factions{}, aparejos, casco, pintura, bill,
 * fishWorst, clamWorst, clamClose, seaCall, landCall, unity,
 * loseHeirloom, recognition, hotelDays, saber.
 */
export const DILEMMAS = [
  {
    id: 'net_loan', eras: [0, 1],
    title: 'La red del vecino',
    text: 'Una barca vecina rompió la red en el fondo. Su patrón pide la tuya prestada hasta la tarde.',
    optA: { label: 'Prestarla (–10 aparejos, +Flotilla, +Moral)', fx: { aparejos: -10, factions: { Flotilla: 8 }, moral: 3 } },
    optB: { label: 'Negarte (–Flotilla)', fx: { factions: { Flotilla: -5 } } }
  },
  {
    id: 'squero_credit', eras: [0, 1, 2],
    title: 'Crédito del squero',
    text: 'Mastro Anzolo ofrece reparar el casco ahora y cobrar en la próxima liquidación.',
    optA: { label: 'Aceptar (+20 casco, nueva letra de 14 mon.)', fx: { casco: 20, bill: 14, factions: { Squero: 4 } } },
    optB: { label: 'Rechazar con cortesía', fx: { factions: { Squero: -1 } } }
  },
  {
    id: 'relic_sale', eras: [1, 2, 3],
    when: (G) => G.heirlooms.length > 0,
    title: 'El coleccionista',
    text: 'Un anticuario de Rímini ha oído hablar de tus reliquias y ofrece buen dinero por una.',
    optA: { label: 'Vender una reliquia (+40 mon., –Moral)', fx: { money: 40, moral: -6, loseHeirloom: true } },
    optB: { label: 'Donarla al museo del pueblo (+Pueblo, +Fama)', fx: { factions: { Pueblo: 10 }, recognition: 6, moral: 3, loseHeirloom: true } }
  },
  {
    id: 'hotel_contract', eras: [2, 3],
    title: 'Contrato de Bellaria',
    text: 'El Gran Hotel quiere pescado fresco cada mañana a precio cerrado durante cuatro días.',
    optA: { label: 'Firmar (+35 % en hoteles 4 días, –Pescheria)', fx: { hotelDays: 4, factions: { Hoteleros: 8, Pescheria: -8, Pueblo: -3 } } },
    optB: { label: 'Seguir con la lonja (+Pescheria)', fx: { factions: { Pescheria: 6, Hoteleros: -3 } } }
  },
  {
    id: 'tourist_charter', eras: [2, 3],
    title: 'Paseo de turistas',
    text: 'Una familia alemana paga por pasar el día a bordo. Dejarán la cubierta hecha un asco.',
    optA: { label: 'Aceptar (+20 mon., –8 pintura)', fx: { money: 20, pintura: -8, moral: 2, factions: { Hoteleros: 3 } } },
    optB: { label: 'Declinar', fx: { moral: 1 } }
  },
  {
    id: 'fish_veda', eras: [0, 1, 2],
    when: (G) => Math.min(...Object.values(G.fishBankHealth)) < 50,
    title: 'El mar se vacía',
    text: 'Los viejos dicen que el banco más castigado no aguanta otra temporada igual.',
    optA: { label: 'Veda voluntaria (+20 al banco, –4 mon.)', fx: { fishWorst: 20, money: -4, factions: { Flotilla: 5 }, moral: -2 } },
    optB: { label: 'Seguir faenando (–Flotilla)', fx: { factions: { Flotilla: -3 } } }
  },
  {
    id: 'redline_inspector', eras: [3],
    when: (G) => G.clamBanks.some((b) => !b.closed && b.biomass < b.redline * 1.6),
    title: 'Línea roja de biomasa',
    text: 'Un inspector mide el banco más flaco. Su informe lo cerraría; un sobre lo dejaría pasar.',
    optA: { label: 'Dejar cerrar el banco (+Capitanería, +Flotilla)', fx: { clamClose: true, factions: { Capitaneria: 10, Flotilla: 4 }, moral: 2 } },
    optB: { label: 'Pagar 15 mon. y callar (–Capitanería)', fx: { money: -15, factions: { Capitaneria: -8 } } }
  },
  {
    id: 'night_dredge', eras: [3],
    title: 'Draga de noche',
    text: 'Unos colegas proponen dragar sin luces en el banco más rico. Nadie lo verá… hasta la veda.',
    optA: { label: 'Unirte (+25 mon., –15 biomasa, –Capitanería)', fx: { money: 25, clamWorst: -15, factions: { Capitaneria: -10, Flotilla: 3 } } },
    optB: { label: 'Negarte (+Flotilla, +Moral)', fx: { factions: { Flotilla: 6 }, moral: 3 } }
  },
  {
    id: 'heir_asks', eras: [0, 1, 2, 3],
    title: 'Marta quiere salir',
    text: 'Tu heredera te espera en el muelle con las botas puestas.',
    optA: { label: 'Llevarla a bordo (+Llamada al Mar)', fx: { seaCall: 6, moral: 2, unity: 2 } },
    optB: { label: 'Que ayude en la lonja (+Llamada a Tierra)', fx: { landCall: 6, factions: { Pescheria: 3 } } }
  }
];
