/**
 * Era I narrative event texts in Italian, English, and Spanish.
 * Grounded in 1948-1956 Romagna/Veneto maritime history (§5.15, §9.4).
 */

import { Language } from './types.js'

export interface EventNarrative {
  title: string
  text: string
  choices: Record<string, string>
}

const EVENT_TEXTS: Record<string, Record<Language, EventNarrative>> = {
  e1_first_good_catch: {
    [Language.IT]: {
      title: 'La Prima Grande Pescata',
      text: 'Le cassette di triglie e canocchie sbarcate all’alba riempiono la banchina di pietra. Gli acquirenti della pescheria si accalcano e la cooperativa applaude il colpo di fortuna del bragozzo.',
      choices: {
        celebrate_at_the_osteria: 'Offri un quarto di Sangiovese alla ciurma all’osteria',
        save_it: 'Conserva ogni moneta per la prossima rata della cambiale',
      },
    },
    [Language.ES]: {
      title: 'La Primera Gran Captura',
      text: 'Las cajas de salmonetes y galeras desembarcadas al amanecer colman el muelle de piedra. Los compradores de la lonja se agolpan y la cooperativa celebra la buena marea del bragozzo.',
      choices: {
        celebrate_at_the_osteria: 'Invita a un jarro de vino a la marinería en la taberna',
        save_it: 'Guarda cada moneda para el próximo vencimiento de la letra',
      },
    },
    [Language.EN]: {
      title: 'The First Great Catch',
      text: 'Crates of red mullet and mantis shrimp landed at dawn pack the stone quay. Buyers throng the auction and the cooperative applauds the bragozzo’s fortunate tide.',
      choices: {
        celebrate_at_the_osteria: 'Stand a round of wine for the fishermen at the tavern',
        save_it: 'Save every coin toward the next promissory note',
      },
    },
  },
  e1_blessing_of_boats: {
    [Language.IT]: {
      title: 'La Benedizione delle Barche',
      text: 'Nel giorno della Madonna della Marina, don Giovanni cammina lungo il portocanale con l’aspersorio. L’incenso si mescola all’odore di catrame e salmastro tra le vele al terzo spiegate.',
      choices: {
        donate_to_church: 'Lascia un’offerta alla parrocchia per la festa',
        respectful_prayer: 'China il capo in preghiera dal ponte di prua',
      },
    },
    [Language.ES]: {
      title: 'La Bendición de las Barcas',
      text: 'El día de la Virgen del Carmen marinera, don Giovanni recorre el canal portuario con el hisopo. El incienso se funde con el aroma a brea y salitre bajo las velas al tercio.',
      choices: {
        donate_to_church: 'Entrega un donativo a la parroquia para la fiesta',
        respectful_prayer: 'Inclina la cabeza en oración desde la proa',
      },
    },
    [Language.EN]: {
      title: 'The Blessing of the Fleet',
      text: 'On the feast of Our Lady of the Sea, the parish priest walks the port canal with the aspergillum. Incense mingles with pine pitch and sea spray under the spread lug sails.',
      choices: {
        donate_to_church: 'Leave an offering for the church feast',
        respectful_prayer: 'Bow your head in quiet prayer from the foredeck',
      },
    },
  },
  e1_remo_asks_work: {
    [Language.IT]: {
      title: 'Remo Cerca Imbarco',
      text: 'Remo, marinaio svelto del borgo marina, si presenta allo squero con la sua cerata: "Bepi, conosco le secche di Cervia come le mie tasche e non chiedo anticipo, solo la paga a uscita."',
      choices: {
        hire_remo: 'Imbarca Remo per rinforzare le braccia alle calate',
        refuse: 'Rifiuta: la barca basta alle braccia di famiglia',
      },
    },
    [Language.ES]: {
      title: 'Remo Busca Embarque',
      text: 'Remo, marinero despierto del barrio de pescadores, se acerca al varadero con su hule: "Bepi, me conozco los bajos de Cervia al dedillo y no pido adelanto, solo mi jornal por marea."',
      choices: {
        hire_remo: 'Embarca a Remo para reforzar las faenas de red',
        refuse: 'Declina: las fuerzas de la familia bastan para faenar',
      },
    },
    [Language.EN]: {
      title: 'Remo Asks for Work',
      text: 'Remo, a quick young deckhand from the fishing quarter, arrives at the yard with his oilskins: "Bepi, I know the shoals of Cervia by heart and ask no advance, only my daily share."',
      choices: {
        hire_remo: 'Take Remo aboard to bolster the crew on heavy hauls',
        refuse: 'Decline politely: the family crew can manage alone',
      },
    },
  },
  e1_remo_leaves: {
    [Language.IT]: {
      title: 'Remo Parte per le Fabbriche',
      text: 'La corriera per Torino attende sul piazzale. Remo ha riposto la cerata: "Il mare è duro, Bepi. Alla Fiat danno la paga fissa ogni mese e la domenica si dorme a letto asciutto."',
      choices: {
        wish_well: 'Stringigli la mano e auguragli buona fortuna al nord',
      },
    },
    [Language.ES]: {
      title: 'Remo Parte hacia las Fábricas',
      text: 'El autobús hacia Turín aguarda en la plaza. Remo ha guardado el hule: "La mar es ingrata, Bepi. En la fábrica de Turín el sueldo es fijo a fin de mes y el domingo se duerme en seco."',
      choices: {
        wish_well: 'Estrecha su mano y deséale ventura en el norte',
      },
    },
    [Language.EN]: {
      title: 'Remo Leaves for the Factories',
      text: 'The coach for Turin idles at the square. Remo has packed his sea chest: "The sea is merciless, Bepi. In Turin the factory pays steady wages every month and Sunday is spent in a warm bed."',
      choices: {
        wish_well: 'Shake his hand and wish him fair winds in the north',
      },
    },
  },
  e1_village_fair: {
    [Language.IT]: {
      title: 'Fiera di Santa Apollonia',
      text: 'Piazza del Popolo si riempie di bancarelle di torrone, saltimbanchi e fisarmonicisti. La ciurma vorrebbe portare i bambini alle giostre prima che torni il maltempo.',
      choices: {
        family_day: 'Spendi due monete per far divertire la famiglia',
        mend_nets: 'Resta a banchina a riparare le maglie della rete',
      },
    },
    [Language.ES]: {
      title: 'Feria de Santa Apolonia',
      text: 'La plaza del pueblo se llena de puestos de turrón, cómicos y acordeones. La familia desea llevar a los críos a los carruseles antes de que arrecie el invierno.',
      choices: {
        family_day: 'Gasta dos monedas en una tarde de feria familiar',
        mend_nets: 'Quédate en el muelle remendando paños de red',
      },
    },
    [Language.EN]: {
      title: 'Saint Apollonia Village Fair',
      text: 'The town square fills with nougat stalls, buskers, and accordion melodies. The family longs to take the children to the rides before the winter weather sets in.',
      choices: {
        family_day: 'Spend two coins on a festive afternoon with family',
        mend_nets: 'Stay at the pier mending ripped mesh on the nets',
      },
    },
  },
  e1_signori: {
    [Language.IT]: {
      title: 'I Villeggianti sul Molo',
      text: 'I primi bagnanti arrivati col treno da Bologna passeggiano sulla banchina con parasole e cappelli di paglia. Chiedono di comprare sogliole fresche appena sbarcate.',
      choices: {
        sell_direct: 'Vendi loro le ceste a prezzo pieno sul molo',
        honor_auction: 'Conferisci tutto all’asta della pescheria cooperativa',
      },
    },
    [Language.ES]: {
      title: 'Los Veraneantes en el Muelle',
      text: 'Los primeros turistas llegados en tren desde Bolonia pasean por el muelle con sombrillas. Preguntan si pueden comprar lenguados recién descargados de la barca.',
      choices: {
        sell_direct: 'Véndeles cestas directamente a precio de turista',
        honor_auction: 'Entrega todo el pescado a la subasta de la lonja',
      },
    },
    [Language.EN]: {
      title: 'The Summer Visitors on the Pier',
      text: 'The first vacationers off the train from Bologna stroll the stone pier with parasols. They ask to buy fresh sole straight from the arriving wooden crates.',
      choices: {
        sell_direct: 'Sell directly to them on the dock at retail prices',
        honor_auction: 'Deliver the entire catch to the cooperative auction',
      },
    },
  },
}

export function getEventNarrative(eventId: string, lang: Language): EventNarrative | null {
  const byEvent = EVENT_TEXTS[eventId]
  if (!byEvent) {
    return null
  }
  return byEvent[lang] ?? byEvent[Language.EN] ?? null
}
