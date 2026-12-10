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
    optB: { label: 'Doblar cabos solo en la Teresina (+Casco seguro, +Llamada a Tierra)', seaCall: 0, landCall: 12, flotilla: -4, moral: -2 }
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
    optB: { label: 'Volver a racionar millas con vela mixta (+HI, +Llamada al Mar)', seaCall: 15, landCall: 0, moral: 3 }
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