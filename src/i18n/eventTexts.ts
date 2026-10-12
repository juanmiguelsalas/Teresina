/**
 * Narrative event texts in Italian, English, and Spanish.
 * Grounded in 1948-1988 Romagna maritime history (§5.15, §9.4).
 */

import { Language } from './types.js'

export interface EventNarrative {
  title: string
  text: string
  choices: Record<string, string>
}

const EVENT_TEXTS: Record<string, Record<Language, EventNarrative>> = {
  e1_arrival_week: {
    [Language.IT]: {
      title: "L'Arrivo a Bellaria",
      text: "Il nuovo scafo in larice tocca finalmente l'acqua del portocanale di Bellaria. Gli anziani del molo osservano in silenzio la linea del bragozzo ormeggiato alla banchina.",
      choices: {
        arrive: 'Ormeggia e assicura le cime alla banchina del canale',
      },
    },
    [Language.ES]: {
      title: 'La Llegada a Bellaria',
      text: 'El nuevo casco de alerce entra por fin en las aguas del puerto-canal de Bellaria. Los viejos marineros observan en silencio la estampa del bragozzo amarrado al muelle.',
      choices: {
        arrive: 'Amarrar y hacer firmes los cabos en el muelle del canal',
      },
    },
    [Language.EN]: {
      title: 'Arrival in Bellaria',
      text: 'The new larch hull finally enters the waters of the Bellaria port canal. Elders on the quay silently watch the bragozzo tie up along the stone wharf.',
      choices: {
        arrive: 'Tie up and make fast to the canal quay',
      },
    },
  },
  e1_sant_apollonia: {
    [Language.IT]: {
      title: "Fiera di Sant'Apollonia",
      text: "Le campane suonano per la patrona invernale. Il paese si riempie di bancarelle di torrone e fisarmoniche, mentre l'aria punge di freddo e caldarroste.",
      choices: {
        go_to_the_fair: 'Porta la famiglia alle giostre e compra dolciumi',
        work: "Resta a bordo a rammagliare le reti per l'uscita all'alba",
        family_day: 'Porta la famiglia alle giostre e compra dolciumi',
        mend_nets: "Resta a bordo a rammagliare le reti per l'uscita all'alba",
      },
    },
    [Language.ES]: {
      title: 'Feria de Santa Apolonia',
      text: 'Doblan las campanas por la patrona de invierno. La plaza se llena de puestos de turrón y acordeones, entre el frío vivo y el humo de las castañas.',
      choices: {
        go_to_the_fair: 'Lleva a la familia a la feria y compra dulces',
        work: 'Quédate a bordo remendando redes para la marea del alba',
        family_day: 'Lleva a la familia a la feria y compra dulces',
        mend_nets: 'Quédate a bordo remendando redes para la marea del alba',
      },
    },
    [Language.EN]: {
      title: 'Saint Apollonia Fair',
      text: 'Bells ring out across town for the winter patron saint. Stalls with torrone and accordion tunes line the alleys, amid brisk cold and roasted chestnuts.',
      choices: {
        go_to_the_fair: 'Take the family to the fairground and buy festive sweets',
        work: 'Stay aboard mending tears in the nets before dawn sortie',
        family_day: 'Take the family to the fairground and buy festive sweets',
        mend_nets: 'Stay aboard mending tears in the nets before dawn sortie',
      },
    },
  },
  e1_blessing_of_boats: {
    [Language.IT]: {
      title: 'La Benedizione delle Barche',
      text: "Nel giorno della Madonna della Marina, don Giovanni cammina lungo il portocanale con l'aspersorio. L'incenso si mescola all'odore di catrame e salmastro tra le vele al terzo.",
      choices: {
        decorate_the_boat: "Addobba l'albero e le sartie con festoni e fiori",
        attend_only: 'Assisti alla messa dal ponte senza spendere per i festoni',
        donate_to_church: "Addobba l'albero e le sartie con festoni e fiori",
        respectful_prayer: 'Assisti alla messa dal ponte senza spendere per i festoni',
      },
    },
    [Language.ES]: {
      title: 'La Bendición de las Barcas',
      text: 'En la festividad de la Virgen del Carmen marinera, don Giovanni recorre el canal con el hisopo. El incienso se funde con la brea y el salitre bajo las velas al tercio.',
      choices: {
        decorate_the_boat: 'Engalana el mástil y las jarcias con flores y banderines',
        attend_only: 'Escucha la misa desde cubierta sin gastar en adornos',
        donate_to_church: 'Engalana el mástil y las jarcias con flores y banderines',
        respectful_prayer: 'Escucha la misa desde cubierta sin gastar en adornos',
      },
    },
    [Language.EN]: {
      title: 'Blessing of the Fleet',
      text: 'On the feast of Our Lady of the Sea, the parish priest walks along the port canal with the aspergillum. Incense mingles with pine pitch and sea spray.',
      choices: {
        decorate_the_boat: 'Dress the mast and stays with pennants and wild flowers',
        attend_only: 'Attend the service from deck without buying decorations',
        donate_to_church: 'Dress the mast and stays with pennants and wild flowers',
        respectful_prayer: 'Attend the service from deck without buying decorations',
      },
    },
  },
  e1_signori: {
    [Language.IT]: {
      title: 'I Villeggianti sul Molo',
      text: 'I primi bagnanti arrivati da Bologna passeggiano sulla banchina con parasole e scarpe lucide. Chiedono di alloggiare o comprare pesce appena sbarcato.',
      choices: {
        rent_the_house: "Affitta due stanze della casa ai signori per l'estate",
        refuse: 'Mantieni la casa per la famiglia e rifiuta i forestieri',
        sell_direct: "Affitta due stanze della casa ai signori per l'estate",
        honor_auction: 'Mantieni la casa per la famiglia e rifiuta i forestieri',
      },
    },
    [Language.ES]: {
      title: 'Los Veraneantes en el Muelle',
      text: 'Los primeros turistas llegados de Bolonia pasean por el muelle con sombrillas y calzado pulcro. Preguntan si pueden alquilar habitaciones o comprar pescado fresco.',
      choices: {
        rent_the_house: 'Alquila dos habitaciones a los señoritos este verano',
        refuse: 'Conserva la casa para la familia y rechaza a los forasteros',
        sell_direct: 'Alquila dos habitaciones a los señoritos este verano',
        honor_auction: 'Conserva la casa para la familia y rechaza a los forasteros',
      },
    },
    [Language.EN]: {
      title: 'Summer Visitors on the Pier',
      text: 'The first holidaymakers from Bologna stroll along the stone pier with parasols and clean shoes. They ask about rooms to let or fish fresh off the boat.',
      choices: {
        rent_the_house: 'Rent two bedrooms of the cottage to summer visitors',
        refuse: 'Keep the home private for family and turn them away',
        sell_direct: 'Rent two bedrooms of the cottage to summer visitors',
        honor_auction: 'Keep the home private for family and turn them away',
      },
    },
  },
  e1_first_good_catch: {
    [Language.IT]: {
      title: 'La Prima Grande Pescata',
      text: "Le cassette di triglie e canocchie sbarcate all'alba riempiono la banchina di pietra. Gli acquirenti della pescheria si accalcano e la cooperativa applaude.",
      choices: {
        celebrate_at_the_osteria: "Offri un quarto di Sangiovese alla ciurma all'osteria",
        save_it: 'Conserva ogni moneta per la prossima rata della cambiale',
      },
    },
    [Language.ES]: {
      title: 'La Primera Gran Captura',
      text: 'Las cajas de salmonetes y galeras descargadas al alba colman el muelle. Los compradores de la lonja se agolpan y la cooperativa celebra la buena marea.',
      choices: {
        celebrate_at_the_osteria: 'Invita a un jarro de vino a la marinería en la taberna',
        save_it: 'Guarda cada moneda para el próximo vencimiento de la letra',
      },
    },
    [Language.EN]: {
      title: 'The First Great Catch',
      text: 'Crates of red mullet and mantis shrimp landed at dawn pack the stone quay. Buyers crowd the cooperative auction and cheer the fortunate run.',
      choices: {
        celebrate_at_the_osteria: 'Stand a round of wine for the crew at the tavern',
        save_it: 'Save every single coin toward the next promissory note',
      },
    },
  },
  e1_haul_out_reminder: {
    [Language.IT]: {
      title: "L'Avviso di Mastro Gigi",
      text: "Mastro Gigi incrocia Bepi all'osteria e scuote il capo: la teredine non dorme mai d'inverno. Lo scafo ha bisogno di essere tirato a secco prima del gelo.",
      choices: {
        reminder: "Prendi nota dell'avviso e programma l'alaggio allo squero",
      },
    },
    [Language.ES]: {
      title: 'El Aviso de Maestro Gigi',
      text: 'El maestro Gigi se cruza con Bepi en la taberna: la broma marina no duerme en invierno. Hay que varar el casco antes de que aprieten las heladas.',
      choices: {
        reminder: 'Tomar nota del aviso y planear la varada en el astillero',
      },
    },
    [Language.EN]: {
      title: "Master Gigi's Warning",
      text: 'Shipwright Gigi meets Bepi at the tavern: shipworm never sleeps in winter. The wooden hull needs hauling out before hard frosts bite.',
      choices: {
        reminder: 'Heed the advice and plan the winter haul-out at the squero',
      },
    },
  },
  e1_mistaken_sail: {
    [Language.IT]: {
      title: 'La Vela Scambiata',
      text: 'Un capobarca di Cesenatico sostiene che il disegno ocra sulla maestra somigli troppo al simbolo della sua famiglia. Qualche voce si alza sulla banchina.',
      choices: {
        repaint: 'Ridisegna il simbolo della vela per evitare rancori',
        clear_it_up_at_the_osteria: 'Chiarisci la faccenda davanti a un bicchiere di grappa',
      },
    },
    [Language.ES]: {
      title: 'La Vela Confundida',
      text: 'Un patrón de Cesenatico afirma que el blasón ocre de la vela mayor se parece demasiado al de su familia. Crecen las murmuraciones en la ribera.',
      choices: {
        repaint: 'Repintar el símbolo de la vela para evitar rencillas',
        clear_it_up_at_the_osteria: 'Aclarar el malentendido con un trago de orujo en la taberna',
      },
    },
    [Language.EN]: {
      title: 'The Disputed Sail Mark',
      text: 'A skipper from Cesenatico claims the ochre lugsails look too much like his own family crest. Whispers and arguments spread along the wharf.',
      choices: {
        repaint: 'Repaint the sail insignia to avoid harbor feuds',
        clear_it_up_at_the_osteria: 'Settle the grievance over a glass of grappa at the tavern',
      },
    },
  },
  e1_tonino_leaves: {
    [Language.IT]: {
      title: 'La Separazione di Tonino',
      text: "Tonino scioglie gli ormeggi dell'Assunta e sposta la barca al molo nord. Le divergenze sui tratti di pesca a coppia hanno rotto la storica paranza.",
      choices: {
        leaves: 'Accetta la separazione e riorganizza le uscite da solo',
      },
    },
    [Language.ES]: {
      title: 'La Partida de Tonino',
      text: 'Tonino desamarra la barca Assunta y se traslada al muelle norte. Los desacuerdos pescando en pareja han roto la compañía tradicional.',
      choices: {
        leaves: 'Aceptar la separación y planear las mareas en solitario',
      },
    },
    [Language.EN]: {
      title: 'Tonino Departs',
      text: 'Tonino casts off the lines of the Assunta and shifts to the north pier. Disagreements over pair-trawling grounds have broken the partnership.',
      choices: {
        leaves: 'Accept the split and reorganize solo fishing sorties',
      },
    },
  },
  e1_tonino_reconcile: {
    [Language.IT]: {
      title: 'La Riconciliazione',
      text: 'Dopo mesi di sguardi freddi, Tonino offre una grappa sul pontile. Il mare è duro per chi naviga da solo e le reti a coppia rendono il doppio.',
      choices: {
        reconcile: 'Stringi la mano a Tonino e torna a pescare in coppia',
      },
    },
    [Language.ES]: {
      title: 'La Reconciliación',
      text: 'Tras meses de desdenes, Tonino ofrece un trago en el muelle. La mar es dura para quien faena solo y la pesca en pareja dobla las capturas.',
      choices: {
        reconcile: 'Estrechar la mano a Tonino y volver a faenar en pareja',
      },
    },
    [Language.EN]: {
      title: 'Reconciliation',
      text: 'After months of silence, Tonino offers a shared flask on the pier. The sea is unforgiving alone, and pair-trawling yields twice as much.',
      choices: {
        reconcile: "Shake Tonino's hand and fish in partnership once again",
      },
    },
  },
  e1_lost_gear_owner: {
    [Language.IT]: {
      title: 'Le Reti Perdute del Vecchio Berto',
      text: "Salpando a fondo, i tuoi marinai tirano a bordo una sciabica abbandonata. Sul sughero c'è il marchio del vecchio Berto, che l'aveva data per persa.",
      choices: {
        return_it_to_old_berto: "Restituisci l'attrezzatura al vecchio Berto a riva",
        sell_it: 'Tieni le reti per te o vendile al mercato dei ferrivecchi',
      },
    },
    [Language.ES]: {
      title: 'Las Redes Perdidas del Viejo Berto',
      text: 'Cobrando el fondo, la marinería sube a bordo un arte de red extraviado. El corcho lleva la marca del viejo Berto, que lo creía hundido para siempre.',
      choices: {
        return_it_to_old_berto: 'Devolver el aparejo al viejo Berto en el muelle',
        sell_it: 'Quedarte con las redes o venderlas a precio de ocasión',
      },
    },
    [Language.EN]: {
      title: "Old Berto's Lost Tackle",
      text: "Hauling up deep, the crew recovers tangled trawling nets. The cork buoys bear old Berto's carved mark; he thought them lost to the depths.",
      choices: {
        return_it_to_old_berto: 'Return the recovered gear to old Berto on the quay',
        sell_it: 'Keep the nets for spare rigging or sell them off',
      },
    },
  },
  e2_engine: {
    [Language.IT]: {
      title: 'Il Primo Motore Diesel',
      text: "Un motore Lister monocilindrico è arrivato su un carretto. È il momento di forare la chiglia di Teresina per installare l'asse dell'elica.",
      choices: {
        careful_install: 'Paga Mastro Dario per un montaggio meticoloso con rinforzi',
        quick_install: 'Installa il motore in fretta per non perdere le uscite',
      },
    },
    [Language.ES]: {
      title: 'El Primer Motor Diésel',
      text: 'Ha llegado un motor diésel monocilíndrico en un carretón. Ha llegado la hora de taladrar la quilla de la Teresina para instalar el eje de la hélice.',
      choices: {
        careful_install: 'Pagar al maestro Dario un montaje minucioso con refuerzos',
        quick_install: 'Montar el motor rápido para no perder días de marea',
      },
    },
    [Language.EN]: {
      title: 'The First Diesel Engine',
      text: "A single-cylinder Lister diesel arrives on a flatbed cart. It is time to bore through Teresina's keel to seat the bronze propeller shaft.",
      choices: {
        careful_install: 'Pay Master Dario for painstaking alignment and framing',
        quick_install: 'Install the engine rapidly to avoid losing sea sorties',
      },
    },
  },
  e2_first_tourists: {
    [Language.IT]: {
      title: "L'Arrivo dei Primi Tedeschi",
      text: 'I primi pullman turistici dalla Germania scaricano villeggianti sul lungomare. Guardano incuriositi le barche da pesca ormeggiate e chiedono gite in mare.',
      choices: {
        welcome_them: 'Accogli i turisti e offri brevi escursioni a bordo',
      },
    },
    [Language.ES]: {
      title: 'Los Primeros Turistas del Norte',
      text: 'Llegan los primeros autocares de turistas alemanes al paseo marítimo. Miran con asombro las barcas de pesca y preguntan por paseos por la bahía.',
      choices: {
        welcome_them: 'Acoger a los turistas y ofrecer paseos costeros en la barca',
      },
    },
    [Language.EN]: {
      title: 'The First Northern Tourists',
      text: 'Tour buses from Munich unload beachgoers along the promenade. They gaze curiously at traditional wooden fishing boats and ask about excursions.',
      choices: {
        welcome_them: 'Welcome the travelers and offer coastal rides on board',
      },
    },
  },
  e2_ice_box: {
    [Language.IT]: {
      title: 'La Ghiacciaia di Bordo',
      text: "Con l'estate che brucia, il pescato si deteriora prima di toccare terra. Una ghiacciaia isolata permetterebbe di spuntare prezzi migliori dagli alberghi.",
      choices: {
        buy_ice_box: 'Acquista la ghiacciaia e caricala di blocchi di ghiaccio',
        later: 'Rimanda la spesa e affidati al sale come sempre',
      },
    },
    [Language.ES]: {
      title: 'La Nevera de A Bordo',
      text: 'Con los calores del estío, el pescado sufre antes de tocar tierra. Un arcón isotérmico permitiría abastecer a los hoteles con máxima frescura.',
      choices: {
        buy_ice_box: 'Comprar la nevera y cargarla de barras de hielo',
        later: 'Aplazar el gasto y confiar en la salmuera tradicional',
      },
    },
    [Language.EN]: {
      title: 'The Shipboard Ice Box',
      text: 'Under summer heat, fish spoils rapidly before reaching port. An insulated ice hold would guarantee top prices from seaside hotel kitchens.',
      choices: {
        buy_ice_box: 'Purchase the insulated ice box and stock it with ice blocks',
        later: 'Postpone the expense and rely on quick morning runs',
      },
    },
  },
  e2_bank_visit: {
    [Language.IT]: {
      title: 'La Visita alla Cassa di Risparmio',
      text: 'Il direttore della banca a Rimini convoca gli armatori per discutere i crediti per la modernizzazione della flotta peschereccia.',
      choices: {
        pay_early: 'Salda subito la rata con gli utili della stagione',
        standard: 'Mantieni il piano ordinario a rate minime',
      },
    },
    [Language.ES]: {
      title: 'La Visita a la Caja de Ahorros',
      text: 'El director bancario en Rímini cita a los armadores para revisar las líneas de crédito destinadas a la modernización de la flota.',
      choices: {
        pay_early: 'Amortizar la cuota con los beneficios de la temporada',
        standard: 'Mantener el calendario habitual en plazos mínimos',
      },
    },
    [Language.EN]: {
      title: 'Visit to the Savings Bank',
      text: 'The branch manager in Rimini calls boat owners in to review repayment plans for coastal modernization loans.',
      choices: {
        pay_early: 'Pay down the loan early using summer season earnings',
        standard: 'Keep to standard minimum installment schedules',
      },
    },
  },
  e2_hotel_assunta: {
    [Language.IT]: {
      title: "La Fornitura all'Hotel Assunta",
      text: "Lo chef dell'Hotel Assunta propone una fornitura fissa giornaliera di pesce pregiato per i ricchi villeggianti milanesi.",
      choices: {
        take_penelo: "Firma l'accordo esclusivo per rifornire la cucina dell'albergo",
        let_it_go: "Rifiuta e continua a vendere all'asta cooperativa",
      },
    },
    [Language.ES]: {
      title: 'El Contrato del Hotel Assunta',
      text: 'El jefe de cocina del Hotel Assunta ofrece un contrato fijo diario de pescado selecto para los turistas llegados de Milán.',
      choices: {
        take_penelo: 'Firmar el acuerdo exclusivo de suministro con el hotel',
        let_it_go: 'Rechazarlo y seguir vendiendo en la lonja cooperativa',
      },
    },
    [Language.EN]: {
      title: 'The Hotel Assunta Supply Contract',
      text: 'The head chef at Hotel Assunta offers a standing daily order of prime catch for wealthy guests dining on the waterfront.',
      choices: {
        take_penelo: 'Sign the exclusive supply contract with the hotel kitchen',
        let_it_go: 'Decline and keep delivering all crates to the auction',
      },
    },
  },
  e2_summer_rush: {
    [Language.IT]: {
      title: 'La Piena Stagione Estiva',
      text: 'Agosto è un vortice di richieste: ristoranti pieni, pensioni affollate e richieste continue di pesce fresco dal mattino alla notte.',
      choices: {
        work_hard: 'Lavora a ritmo serrato raddoppiando le calate in mare',
      },
    },
    [Language.ES]: {
      title: 'Plena Temporada de Verano',
      text: 'Agosto es un hervidero sin descanso: comedores llenos, pensiones a rebosar y demanda incesante de pescado fresco día y noche.',
      choices: {
        work_hard: 'Trabajar a destajo doblando las lances de pesca',
      },
    },
    [Language.EN]: {
      title: 'The Summer Rush',
      text: 'August brings a relentless frenzy: packed dining rooms, crowded pensions, and nonstop demand for fresh seafood day and night.',
      choices: {
        work_hard: 'Work flat out doubling daily trawl hauls at sea',
      },
    },
  },
  e2_lucia_tired: {
    [Language.IT]: {
      title: 'La Fatica di Mamma Lucia',
      text: "Lucia siede sulla panca con le mani gonfie dopo aver pulito pesce e preparato le camere per gli ospiti sin dalle prime luci dell'alba.",
      choices: {
        rest_mother: 'Insisti perché si riposi e assumi un aiuto per la casa',
      },
    },
    [Language.ES]: {
      title: 'El Cansancio de Madre Lucía',
      text: 'Lucía descansa en el banco con las manos doloridas tras limpiar pescado y hacer camas para los huéspedes desde el amanecer.',
      choices: {
        rest_mother: 'Obligarla a descansar y contratar una ayuda doméstica',
      },
    },
    [Language.EN]: {
      title: "Mother Lucia's Exhaustion",
      text: 'Lucia sits on the stone bench with swollen hands after gutting fish and preparing guest rooms since before dawn.',
      choices: {
        rest_mother: 'Insist she rests and hire help for the boarding house',
      },
    },
  },
  e2_photo_postcard: {
    [Language.IT]: {
      title: 'La Foto per la Cartolina',
      text: 'Un fotografo della casa editrice milanese chiede di scattare una foto di Teresina con le vele al terzo spiegate davanti alla spiaggia.',
      choices: {
        smile_for_camera: 'Issa le vele decorate e posa al timone per la cartolina',
      },
    },
    [Language.ES]: {
      title: 'La Postal Turística',
      text: 'Un fotógrafo de Milán quiere retratar a la Teresina con las velas desplegadas frente a las sombrillas de la playa.',
      choices: {
        smile_for_camera: 'Izar las velas y posar al timón para la postal',
      },
    },
    [Language.EN]: {
      title: 'The Postcard Photograph',
      text: "A publisher's photographer from Milan asks to shoot Teresina under full lugsail right off the umbrella-lined beach.",
      choices: {
        smile_for_camera: 'Hoist painted sails and stand at the tiller for the postcard',
      },
    },
  },
  e2_mareggiata_1966: {
    [Language.IT]: {
      title: 'La Grande Mareggiata del 1966',
      text: "Il 4 novembre 1966 l'Adriatico monta in una burrasca tremenda. L'acqua marina invade le strade del borgo e scuote gli ormeggi del canale.",
      choices: {
        stay_aboard: 'Resta a bordo di notte a governare gli ormeggi nella furia',
        secure_house: 'Rientra a terra per mettere in salvo la famiglia e la casa',
      },
    },
    [Language.ES]: {
      title: 'La Gran Temporal de 1966',
      text: 'El 4 de noviembre de 1966 el Adriático ruge con una marejada descomunal. El agua salada inunda las calles y sacude los amarres del canal.',
      choices: {
        stay_aboard: 'Permanecer a bordo vigilando cabos en plena tempestad',
        secure_house: 'Bajar a tierra para proteger a la familia y la casa',
      },
    },
    [Language.EN]: {
      title: 'The Great Adriatic Surge of 1966',
      text: 'On November 4, 1966, a ferocious tempest drives the Adriatic inland. Seawater drowns village streets and strains canal mooring bitts.',
      choices: {
        stay_aboard: 'Stay aboard through the black night tending the mooring lines',
        secure_house: 'Go ashore to safeguard the family and secure the house',
      },
    },
  },
  e2_after_the_sea: {
    [Language.IT]: {
      title: "All'Indomani della Bufera",
      text: "La tempesta cala lasciando fango, banchine divelte e barche incagliate lungo il canale. L'intera comunità comincia a spalare.",
      choices: {
        help_others_first: 'Aiuta i vicini a disincagliare le loro barche prima',
        fix_teresina_first: 'Controlla subito le ordinate e lo scafo di Teresina',
      },
    },
    [Language.ES]: {
      title: 'Tras la Tempestad',
      text: 'El temporal amaina dejando cieno, tablas rotas y cascos varados a lo largo del canal. Los vecinos comienzan a limpiar las ruinas.',
      choices: {
        help_others_first: 'Ayudar primero a los vecinos a desencallar sus barcas',
        fix_teresina_first: 'Revisar de inmediato las cuadernas y el casco de Teresina',
      },
    },
    [Language.EN]: {
      title: 'After the Storm',
      text: 'The storm relents, revealing muddy docks, smashed timbers, and grounded skiffs along the canal. The community rallies to clear debris.',
      choices: {
        help_others_first: 'Lend a hand to neighbors refloating damaged boats first',
        fix_teresina_first: "Inspect Teresina's ribs and planking without delay",
      },
    },
  },
  e2_engine_failure_scene: {
    [Language.IT]: {
      title: 'Avaria al Motore al Largo',
      text: 'A tre miglia dal molo il diesel tossisce ed emette fumo nero prima di spegnersi. Senza vento apparente, la corrente spinge verso le secche.',
      choices: {
        learned_lesson: 'Issa la maestra al terzo e sfrutta la minima bava di vento',
      },
    },
    [Language.ES]: {
      title: 'Avería del Motor en Alta Mar',
      text: 'A tres millas del muelle el diésel tose y despide humo negro antes de apagarse. Sin apenas viento, la corriente tira hacia los bajos.',
      choices: {
        learned_lesson: 'Izar la vela mayor al tercio y buscar cualquier brisa',
      },
    },
    [Language.EN]: {
      title: 'Engine Failure Offshore',
      text: 'Three miles off the pier, the diesel coughs and belches black smoke before dying. The offshore current gently drifts toward sand shoals.',
      choices: {
        learned_lesson: 'Hoist the lug mainsail and catch the faint thermal breath',
      },
    },
  },
  e2_hotel_default: {
    [Language.IT]: {
      title: "Il Pagamento Sospeso dell'Hotel",
      text: "L'albergatore dichiara una flessione improvvisa di ospiti e rinvia il saldo delle ultime consegne di pesce a fine autunno.",
      choices: {
        accept: "Accetta la dilazione per non perdere il cliente per l'anno prossimo",
        confront: 'Pretendi il pagamento immediato bloccando le consegne future',
      },
    },
    [Language.ES]: {
      title: 'El Impago del Hotel',
      text: 'El hostelero alega cancelaciones imprevistas y aplaza el pago de las últimas cajas de pescado hasta el final del otoño.',
      choices: {
        accept: 'Aceptar el aplazamiento para mantener el cliente el año que viene',
        confront: 'Exigir el pago inmediato y cortar los suministros de pescado',
      },
    },
    [Language.EN]: {
      title: 'The Hotel Payment Delay',
      text: 'The resort hotelier cites room cancellations and stalls on paying the invoices for recent seafood deliveries until late autumn.',
      choices: {
        accept: "Accept the payment delay to protect next summer's patronage",
        confront: 'Demand immediate settlement and freeze future deliveries',
      },
    },
  },
  e2_they_call_her_captain: {
    [Language.IT]: {
      title: 'La Chiamano Comandante',
      text: 'Sul molo di Bellaria i vecchi pescatori cominciano a rivolgersi a Nina togliendosi il berretto. Nessuna donna aveva mai condotto un bragozzo così.',
      choices: {
        raise_a_glass: "Brinda con la marineria all'osteria del portocanale",
      },
    },
    [Language.ES]: {
      title: 'La Llaman Capitana',
      text: 'En el muelle los viejos patrones saludan a Nina tocándose la gorra. Ninguna mujer había mandado antes un bragozzo con semejante maestría.',
      choices: {
        raise_a_glass: 'Brindar con los pescadores en la taberna del puerto',
      },
    },
    [Language.EN]: {
      title: 'They Call Her Captain',
      text: 'Along the Bellaria canal, veteran skippers touch their caps to Nina. No woman had ever commanded a working bragozzo with such authority.',
      choices: {
        raise_a_glass: 'Raise a proud toast with the fishermen at the harbor osteria',
      },
    },
  },
  e3_radio_offer: {
    [Language.IT]: {
      title: 'Il Baracchino VHF',
      text: "Un rappresentante navale propone l'installazione di una radio VHF sul ponte per comunicare con la capitaneria e i motopescherecci moderni.",
      choices: {
        buy_radio: "Acquista l'apparato radio per garantire maggiore sicurezza",
        not_yet: 'Rinuncia alla spesa e continua a orientarti col faro e la vista',
      },
    },
    [Language.ES]: {
      title: 'La Radioemisora VHF',
      text: 'Un viajante naval ofrece instalar un equipo de radio VHF a bordo para conectar con capitanía y con los arrastreros modernos.',
      choices: {
        buy_radio: 'Comprar la emisora de radio para ganar en seguridad',
        not_yet: 'Ahorrar el dinero y seguir navegando al faro y a la vista',
      },
    },
    [Language.EN]: {
      title: 'The Marine VHF Radio',
      text: 'A marine agent offers to install a VHF radio set on deck, allowing direct communication with harbor control and modern steel trawlers.',
      choices: {
        buy_radio: 'Purchase the VHF radio for increased safety at sea',
        not_yet: 'Decline the radio expense and navigate by coast and lighthouse',
      },
    },
  },
  e3_fiberglass_offer: {
    [Language.IT]: {
      title: 'La Resina di Vetroresina',
      text: "Un cantiere moderno propone di resinare l'opera viva in legno di Teresina per fermare per sempre le infiltrazioni e la teredine.",
      choices: {
        accept_resin: 'Rivesti lo scafo con strati di resina e fibra di vetro',
        refuse_resin: 'Rifiuta la plastica e mantieni il legno vivo calafatato a pece',
      },
    },
    [Language.ES]: {
      title: 'La Resina de Fibra de Vidrio',
      text: 'Un taller moderno propone enfibrar la obra viva de madera de Teresina para frenar para siempre las vías de agua y la carcoma marina.',
      choices: {
        accept_resin: 'Forrar el casco de madera con fibra y resina sintética',
        refuse_resin: 'Rechazar el plástico y conservar la madera calafateada con brea',
      },
    },
    [Language.EN]: {
      title: 'The Fiberglass Offer',
      text: "A modern boatyard suggests sheathing Teresina's wooden hull with fiberglass resin to eliminate leaks and shipworm once and for all.",
      choices: {
        accept_resin: 'Sheathe the wooden hull with fiberglass composite layers',
        refuse_resin: 'Refuse synthetic resin and keep traditional caulked larch',
      },
    },
  },
  e3_squero_closed_season: {
    [Language.IT]: {
      title: 'I Cancelli Chiusi dello Squero',
      text: 'Lo storico cantiere di Mastro Dario fatica a trovare clienti: tutti ordinano scafi in acciaio o vetroresina. I pontili di legno sono deserti.',
      choices: {
        endure: 'Stringi i denti e arrangiati con le riparazioni fai-da-te',
      },
    },
    [Language.ES]: {
      title: 'Las Puertas Cerradas del Astillero',
      text: 'El taller tradicional del maestro Dario apenas tiene encargos: la flota compra cascos de acero y fibra. Los viejos bancos de carpintero callan.',
      choices: {
        endure: 'Apretar los dientes y hacer las reparaciones por cuenta propia',
      },
    },
    [Language.EN]: {
      title: 'The Squero Gates Closed',
      text: "Master Dario's heritage squero struggles to find work as trawlers turn to steel and molded fiberglass. The wooden slipways lie silent.",
      choices: {
        endure: 'Endure the decline and handle maintenance repairs yourself',
      },
    },
  },
  e3_synthetic_sails: {
    [Language.IT]: {
      title: 'Le Vele in Dacron',
      text: "Un velaio di Ravenna propone di sostituire le pesanti tele in cotone tinte con l'ocra con vele leggere e resistenti in fibra sintetica Dacron.",
      choices: {
        adopt_dacron: 'Adotta le vele sintetiche bianche per maggiore efficienza',
        keep_cotton: 'Conserva le storiche tele in cotone tinte secondo tradizione',
      },
    },
    [Language.ES]: {
      title: 'Las Velas de Dacrón',
      text: 'Un velero de Rávena ofrece sustituir las viejas lonas de algodón teñidas al ocre por paños ligeros de fibra sintética Dacrón.',
      choices: {
        adopt_dacron: 'Adoptar velas sintéticas blancas para mayor rendimiento',
        keep_cotton: 'Mantener el algodón tradicional teñido con tierras ocres',
      },
    },
    [Language.EN]: {
      title: 'Synthetic Dacron Sails',
      text: 'A sailmaker in Ravenna proposes replacing heavy ochre-dyed cotton canvas with lightweight, waterproof Dacron synthetic sailcloth.',
      choices: {
        adopt_dacron: 'Adopt synthetic white sails for speed and lighter handling',
        keep_cotton: 'Keep traditional hand-dyed cotton lug canvas intact',
      },
    },
  },
  e3_tonino_sells_hotel: {
    [Language.IT]: {
      title: 'Tonino Vende la Pensione',
      text: "L'ex compagno Tonino ha venduto la sua pensione sul lungomare a una società immobiliare di Milano. Al suo posto sorgerà un condominio di sette piani.",
      choices: {
        witness_change: "Guarda la costa trasformarsi mentre salpi verso l'orizzonte",
      },
    },
    [Language.ES]: {
      title: 'Tonino Vende la Pensión',
      text: 'El viejo compañero Tonino ha vendido su pensión familiar a una promotora de Milán. En su lugar construirán un bloque de siete alturas.',
      choices: {
        witness_change: 'Observar la transformación de la costa al zarpar hacia mar abierto',
      },
    },
    [Language.EN]: {
      title: 'Tonino Sells the Pension',
      text: 'Former partner Tonino has sold his seaside boarding house to a Milanese developer. A seven-story concrete apartment block will replace it.',
      choices: {
        witness_change: 'Watch the changing coastline slip past as you head out to sea',
      },
    },
  },
  e3_ivo_turns_18: {
    [Language.IT]: {
      title: 'La Leva Militare di Ivo',
      text: 'Ivo ha compiuto diciotto anni ed è arrivata la cartolina precetto per la Marina Militare a Taranto. La famiglia si raccoglie per salutarlo alla stazione.',
      choices: {
        farewell_conscription: 'Abbraccia Ivo e auguragli buona rotta con la divisa',
      },
    },
    [Language.ES]: {
      title: 'El Servicio Militar de Ivo',
      text: 'Ivo cumple dieciocho años y llega la carta de reclutamiento para la Marina en Tarento. La familia acude a despedirlo al andén del tren.',
      choices: {
        farewell_conscription: 'Abrazar a Ivo y desearle buena suerte en su servicio naval',
      },
    },
    [Language.EN]: {
      title: "Ivo's Military Conscription",
      text: 'Ivo turns eighteen and the call-up notice for the Navy in Taranto arrives in the mailbox. The family gathers on the platform to see him off.',
      choices: {
        farewell_conscription: 'Embrace Ivo and wish him fair seas in naval service',
      },
    },
  },
  e3_ivos_choice: {
    [Language.IT]: {
      title: 'La Scelta di Ivo',
      text: 'Tornato dal servizio militare, Ivo fissa le barche dal pontile. I suoi coetanei lavorano nei bar o negli uffici turistici; il mare gli appare duro e antico.',
      choices: {
        listen_to_ivo: 'Ascolta i suoi dubbi e sostieni qualunque strada decida',
      },
    },
    [Language.ES]: {
      title: 'La Encrucijada de Ivo',
      text: 'De vuelta de filas, Ivo contempla las barcas desde el espigón. Sus amigos trabajan en hoteles y oficinas de turismo; la pesca le parece dura y solitaria.',
      choices: {
        listen_to_ivo: 'Escuchar sus inquietudes y apoyar el camino que elija',
      },
    },
    [Language.EN]: {
      title: "Ivo's Crossroads",
      text: 'Back from military service, Ivo stares at the fishing boats from the jetty. His friends earn easy pay in hotels; working the sea feels harsh and old-fashioned.',
      choices: {
        listen_to_ivo: 'Hear his doubts and support whichever path he chooses',
      },
    },
  },
  e3_hotel_job_ivo: {
    [Language.IT]: {
      title: "L'Offerta dello Stabilimento Balneare",
      text: 'Il gestore dei bagni offre a Ivo un posto sicuro come bagnino e noleggiatore di pedalò per la stagione estiva.',
      choices: {
        hotel_work: 'Incoraggia Ivo ad accettare il lavoro sicuro a terra',
        sails_with_family: 'Chiedigli di restare a bordo per portare avanti Teresina',
      },
    },
    [Language.ES]: {
      title: 'La Oferta del Balneario',
      text: 'El concesionario de la playa ofrece a Ivo un puesto estable de socorrista y encargado de patines de pedales para la temporada.',
      choices: {
        hotel_work: 'Animar a Ivo a tomar el empleo seguro en tierra firme',
        sails_with_family: 'Pedirle que siga a bordo defendiendo el legado de Teresina',
      },
    },
    [Language.EN]: {
      title: 'The Beach Resort Job Offer',
      text: 'A concessionaire offers Ivo a steady job supervising lifeguards and renting pedal-boats along the sunbed beaches.',
      choices: {
        hotel_work: 'Encourage Ivo to take the comfortable onshore position',
        sails_with_family: 'Ask him to stay aboard to keep Teresina working the sea',
      },
    },
  },
  e3_old_master_lesson: {
    [Language.IT]: {
      title: "L'Ultima Lezione di Mastro Dario",
      text: "Seduto sul ceppo dello squero, il vecchio maestro d'ascia mostra come piegare a vapore le tavole di quercia prima che l'arte vada perduta.",
      choices: {
        learn_from_dario: "Ascolta in silenzio e impara i segreti dei maestri d'ascia",
      },
    },
    [Language.ES]: {
      title: 'La Última Lección del Maestro Dario',
      text: 'Sentado en el tajo del astillero, el viejo carpintero enseña a curvar tablones de roble al vapor antes de que el oficio desaparezca.',
      choices: {
        learn_from_dario: 'Escuchar con devoción y aprender los secretos de la madera',
      },
    },
    [Language.EN]: {
      title: "Master Dario's Final Lesson",
      text: 'Resting on a shipyard workbench, the aging shipwright demonstrates how to steam-bend oak ribs before the craft is forgotten.',
      choices: {
        learn_from_dario: 'Listen intently and preserve the old shipbuilding craft',
      },
    },
  },
  e3_hotel_default: {
    [Language.IT]: {
      title: 'Il Conto Insoluto della Stagione',
      text: "L'amministrazione di una catena alberghiera contesta le fatture del pesce estivo e blocca i pagamenti concordati.",
      choices: {
        accept: 'Accetta una conciliazione al ribasso pur di incassare subito',
        confront: 'Ricorri a un legale per esigere ogni lira pattuita',
      },
    },
    [Language.ES]: {
      title: 'La Cuenta Impagada de Temporada',
      text: 'La gerencia de una cadena hotelera rebate las facturas del pescado y congela los pagos pactados durante el verano.',
      choices: {
        accept: 'Aceptar una quita a la baja con tal de cobrar algo al contado',
        confront: 'Acudir a un abogado para exigir hasta la última lira firmada',
      },
    },
    [Language.EN]: {
      title: 'The Unpaid Resort Balance',
      text: 'Corporate hotel accountants dispute summer seafood invoices and withhold the negotiated payment balances.',
      choices: {
        accept: 'Accept a discounted settlement to recover cash immediately',
        confront: 'Engage legal help to demand every promised lira in full',
      },
    },
  },
  e4_conversion: {
    [Language.IT]: {
      title: 'La Conversione a Vongolara',
      text: 'I tempi impongono la pesca delle vongole coi dragaggi idraulici. Per montare la turbosoffiante occorre sventrare la coperta del bragozzo.',
      choices: {
        careful_conversion: 'Adatta la barca con rinforzi strutturali per proteggere lo scafo',
        standard_conversion: 'Monta il dragone rapidamente per iniziare subito a dragare',
      },
    },
    [Language.ES]: {
      title: 'La Conversión a Draga de Almejas',
      text: 'Los nuevos tiempos exigen pescar almejas con dragas hidráulicas. Montar la turbosoplante obliga a abrir la cubierta histórica de la Teresina.',
      choices: {
        careful_conversion: 'Reforzar la estructura con esmero para proteger el casco',
        standard_conversion: 'Instalar el rastrillo rápido para comenzar a dragar cuanto antes',
      },
    },
    [Language.EN]: {
      title: 'The Hydraulic Dredge Conversion',
      text: "Industrial clam harvesting demands hydraulic turboblowers. Installing the heavy gear requires opening Teresina's historic deck timbers.",
      choices: {
        careful_conversion: 'Install structural reinforcements to protect the heritage frame',
        standard_conversion: 'Fit the dredge apparatus quickly to start clamming at once',
      },
    },
  },
  e4_first_dredge_day: {
    [Language.IT]: {
      title: 'La Prima Calata del Ferro',
      text: "La gabbia d'acciaio affonda nella sabbia e l'acqua ad alta pressione scava il fondale. Le ceste salgono cariche di lupini e vongole lucide.",
      choices: {
        learn_the_iron: 'Impara a dosare i getti per non spaccare i gusci sul vaglio',
      },
    },
    [Language.ES]: {
      title: 'El Primer Lance del Rastrillo',
      text: 'La jaula de acero se clava en el fondo arenoso y el agua a presión remueve el lecho. Suben los cestos rebosantes de almejas brillantes.',
      choices: {
        learn_the_iron: 'Aprender a calibrar la presión para no machacar las conchas',
      },
    },
    [Language.EN]: {
      title: 'The First Dredge Haul',
      text: 'The steel dredge bites into the seabed as pressurized jets scour the sand. Baskets rise brimming with dripping, glistening clams.',
      choices: {
        learn_the_iron: 'Master the water pressure to avoid crushing delicate shells',
      },
    },
  },
  e4_adelmo_sieve: {
    [Language.IT]: {
      title: 'Il Crivello di Adelmo',
      text: 'Il vecchio Adelmo controlla le maglie del vaglio: le vongole sottomisura devono essere rigettate vive in mare per non impoverire i banchi.',
      choices: {
        listen_to_adelmo: 'Rispetta le maglie strette e getta il novellame a mare',
      },
    },
    [Language.ES]: {
      title: 'La Criba de Adelmo',
      text: 'El veterano Adelmo vigila la luz de la criba: las almejas pequeñas deben devolverse vivas al agua para que el caladero no muera.',
      choices: {
        listen_to_adelmo: 'Respetar la criba estricta y devolver la cría al mar',
      },
    },
    [Language.EN]: {
      title: "Adelmo's Sieve",
      text: "Old Adelmo inspects the grading sieve mesh: undersized clams must be returned alive to sea so the grounds don't collapse.",
      choices: {
        listen_to_adelmo: 'Honor the strict sieve gauge and toss the seed clams back',
      },
    },
  },
  e4_bed_closed: {
    [Language.IT]: {
      title: 'La Chiusura Biologica del Banco',
      text: 'La Capitaneria di Porto dichiara il fermo su due miglia di fondale per consentire la riproduzione naturale dei molluschi.',
      choices: {
        respect_closure: "Rispetta l'ordinanza e sposta la pesca verso fondali aperti",
      },
    },
    [Language.ES]: {
      title: 'El Cierre Biológico del Caladero',
      text: 'Capitanía decreta la veda en dos millas de fondo marino para permitir la reproducción y regeneración de los moluscos.',
      choices: {
        respect_closure: 'Acatar la orden y trasladar las faenas a zonas autorizadas',
      },
    },
    [Language.EN]: {
      title: 'The Nursery Bed Closure',
      text: 'The Coast Guard issues an exclusion zone across coastal clam beds to allow natural replenishment of exhausted shellfish stocks.',
      choices: {
        respect_closure: 'Respect the exclusion perimeter and work legal offshore grounds',
      },
    },
  },
  e4_fermo_pesca: {
    [Language.IT]: {
      title: 'Il Fermo Biologico Estivo',
      text: 'Le banchine si riempiono di scafi ormeggiati spalla a spalla. Per quaranta giorni i motori tacciono per decreto ministeriale.',
      choices: {
        tie_up_at_the_quay: 'Ormeggia e approfitta del fermo per ridipingere la coperta',
      },
    },
    [Language.ES]: {
      title: 'La Veda Biológica Obligatoria',
      text: 'Los muelles se llenan de barcas abarloadas. Por decreto ministerial, los motores deben permanecer apagados durante cuarenta días.',
      choices: {
        tie_up_at_the_quay: 'Amarrar en puerto y aprovechar la veda para repintar la cubierta',
      },
    },
    [Language.EN]: {
      title: 'The Mandatory Fishing Ban',
      text: 'Hulls line the canal three deep. Under ministerial conservation decrees, engines must fall silent for forty consecutive days.',
      choices: {
        tie_up_at_the_quay: 'Tie up securely and take the downtime to repaint deck timber',
      },
    },
  },
  e4_mussel_coop_offer: {
    [Language.IT]: {
      title: 'La Cooperativa di Mitilicoltura',
      text: 'I pescatori del consorzio propongono di riconvertire le barche per la manutenzione delle coltivazioni di cozze al largo.',
      choices: {
        join_coop: 'Aderisci alla cooperativa per avere un reddito stabile',
        decline: 'Rifiuta e continua la pesca autonoma con la draga',
      },
    },
    [Language.ES]: {
      title: 'La Cooperativa Mejillonera',
      text: 'Los pescadores del consorcio proponen adaptar las embarcaciones para el mantenimiento de las bateas de mejillón en alta mar.',
      choices: {
        join_coop: 'Asociarse a la cooperativa para garantizar ingresos regulares',
        decline: 'Rechazarlo y mantener la pesca independiente con la draga',
      },
    },
    [Language.EN]: {
      title: 'The Mussel Farming Cooperative',
      text: 'Consortium fishers invite local boat owners to transition toward offshore mussel raft maintenance and harvesting.',
      choices: {
        join_coop: 'Join the cooperative to secure steady, regulated revenue',
        decline: 'Decline and keep working the dredge as an independent vessel',
      },
    },
  },
  e4_franco_retires: {
    [Language.IT]: {
      title: 'Il Pensionamento di Franco',
      text: "Franco sbarca la sua sacca da marinaio per l'ultima volta. Trent'anni di mare sulle spalle, le ginocchia consunte dalla salsedine.",
      choices: {
        thank_franco: 'Ringrazia Franco con un regalo e un caloroso abbraccio fraterno',
      },
    },
    [Language.ES]: {
      title: 'La Jubilación de Franco',
      text: 'Franco baja su hatillo al muelle por última vez. Treinta años de mar a sus espaldas, con las rodillas castigadas por la humedad.',
      choices: {
        thank_franco: 'Agradecer a Franco su lealtad con un obsequio y un abrazo fraterno',
      },
    },
    [Language.EN]: {
      title: 'Franco Retires',
      text: 'Franco carries his sea bag down the gangway for the last time. Thirty years on the pitching deck have worn his knees to bone.',
      choices: {
        thank_franco: 'Thank Franco with a parting gift and a warm, fraternal embrace',
      },
    },
  },
  e4_mucilage: {
    [Language.IT]: {
      title: 'La Piaga della Mucillagine',
      text: "Una coltre melmosa e bruna soffoca le acque dell'Adriatico. Le reti escono dal mare unte di melma putrescente; i fondali sono deserti.",
      choices: {
        gaze_at_the_sea: 'Osserva la desolazione del mare e attendi che la corrente pulisca',
      },
    },
    [Language.ES]: {
      title: 'La Plaga del Mucílago',
      text: 'Un manto marrón y viscoso asfixia las aguas del Adriático. Las redes salen cubiertas de baba putrefacta; los fondos quedan desiertos.',
      choices: {
        gaze_at_the_sea: 'Observar la desolación marina y aguardar a que limpien las corrientes',
      },
    },
    [Language.EN]: {
      title: 'The Adriatic Mucilage Plague',
      text: 'A foul, brownish slime blankets the Adriatic waters. Ropes and dredge cages emerge coated in choking rot; the sea floor lies barren.',
      choices: {
        gaze_at_the_sea: 'Contemplate the wounded sea and wait for winter currents to clear it',
      },
    },
  },
  e4_die_off: {
    [Language.IT]: {
      title: 'La Moria dei Banchi',
      text: "L'anossia ha distrutto i letti di molluschi: la draga tira a bordo soltanto gusci vuoti e fango maleodorante. La stagione sembra perduta.",
      choices: {
        haul_empty_mud: 'Salpa i ferri a bordo e torna mestamente al porto',
      },
    },
    [Language.ES]: {
      title: 'La Mortandad de los Bancos',
      text: 'La falta de oxígeno arrasa los lechos de moluscos: la draga solo extrae conchas vacías y lodo pestilente. La temporada está arruinada.',
      choices: {
        haul_empty_mud: 'Cobrar el aparejo a bordo y regresar con tristeza a puerto',
      },
    },
    [Language.EN]: {
      title: 'The Shellfish Bed Die-Off',
      text: 'Bottom anoxia has wiped out the shellfish beds: the dredge hauls up only empty valves and black mud. The season is devastated.',
      choices: {
        haul_empty_mud: 'Stow the iron cages on deck and steam slowly back to harbor',
      },
    },
  },
  e4_last_sortie: {
    [Language.IT]: {
      title: "L'Ultima Calata di Teresina",
      text: 'Il motore ronza stanco nella nebbia di novembre. Le normative europee impongono la demolizione dei vecchi scafi in legno o il disarmo.',
      choices: {
        turn_back_to_port: "Inverti la rotta e ormeggia Teresina per l'ultima volta",
      },
    },
    [Language.ES]: {
      title: 'El Último Lance de Teresina',
      text: 'El motor zumba fatigado bajo la niebla de noviembre. La normativa europea impone el desguace o desarme definitivo de los cascos de madera.',
      choices: {
        turn_back_to_port: 'Virar a puerto y amarrar la Teresina por última vez',
      },
    },
    [Language.EN]: {
      title: "Teresina's Final Sortie",
      text: 'The engine throbs wearily through November fog. New European fleet decommissioning directives require wooden hulls to be scrapped.',
      choices: {
        turn_back_to_port: 'Turn the helm toward harbor and tie up Teresina for the last time',
      },
    },
  },
  e4_price_crash: {
    [Language.IT]: {
      title: "Il Crollo del Prezzo all'Ingrosso",
      text: 'I mercati sono inondati di vongole importate e la cooperativa svaluta il pescato. Vendere le ceste copre appena il costo del gasolio.',
      choices: {
        endure_glut: 'Accetta la svendita per non buttare il pescato della giornata',
      },
    },
    [Language.ES]: {
      title: 'El Hundimiento de los Precios',
      text: 'Los mercados se saturan con moluscos foráneos y la cooperativa desploma el precio. Lo cobrado apenas paga el gasóleo consumido.',
      choices: {
        endure_glut: 'Aceptar la venta a la baja antes que tirar el trabajo del día',
      },
    },
    [Language.EN]: {
      title: 'The Wholesale Price Collapse',
      text: "Markets are flooded with foreign shellfish imports and cooperative auction prices crater. A day's catch barely covers diesel oil.",
      choices: {
        endure_glut: "Accept the bottom price rather than dump the day's hard labor",
      },
    },
  },
  e4_hotel_default: {
    [Language.IT]: {
      title: 'Il Fallimento del Cliente',
      text: 'Uno dei grandi complessi alberghieri chiude i battenti a fine stagione lasciando migliaia di lire di forniture ittiche insolute.',
      choices: {
        accept: 'Registra la perdita nel bilancio e volta pagina',
        confront: 'Unisciti agli altri fornitori per insinuarti nel fallimento',
      },
    },
    [Language.ES]: {
      title: 'La Quiebra del Cliente',
      text: 'Uno de los grandes complejos hoteleros echa el cierre al terminar la temporada dejando miles de liras en facturas impagadas.',
      choices: {
        accept: 'Asumir la pérdida en las cuentas y pasar página',
        confront: 'Unirse al resto de proveedores para reclamar en el concurso',
      },
    },
    [Language.EN]: {
      title: 'The Resort Hotel Bankruptcy',
      text: "A major beachfront hotel complex goes into liquidation at season's end, leaving thousands of lire in unpaid fish deliveries.",
      choices: {
        accept: 'Write off the bad debt on the balance sheet and carry on',
        confront: 'Join fellow local creditors in filing claims with receivers',
      },
    },
  },
  epilogue_museum_arrival: {
    [Language.IT]: {
      title: "L'Arrivo al Museo della Marineria",
      text: 'Teresina risale lenta il porto canale leonardesco di Cesenatico per entrare nella sezione galleggiante del Museo della Marineria.',
      choices: {
        touch_the_keel: 'Posa la mano sul legno levigato dello scafo salvato',
      },
    },
    [Language.ES]: {
      title: 'Llegada al Museo de la Marinería',
      text: 'La Teresina remonta pausada el puerto-canal leonardesco de Cesenatico para ingresar en la sección a flote del Museo de la Marinería.',
      choices: {
        touch_the_keel: 'Posar la mano sobre la madera pulida del casco salvado',
      },
    },
    [Language.EN]: {
      title: 'Arrival at the Maritime Museum',
      text: "Teresina glides into Cesenatico's Da Vinci port canal to take her honored place in the floating section of the Maritime Museum.",
      choices: {
        touch_the_keel: 'Place a hand upon the weathered wood of the preserved hull',
      },
    },
  },
  epilogue_sail_hoisted: {
    [Language.IT]: {
      title: 'La Vela Ritrovata al Vento',
      text: "Sotto il sole di giugno la storica vela al terzo dipinta con l'ocra e la terra d'ombra si gonfia ancora una volta nella brezza di mare.",
      choices: {
        raise_to_the_wind: "Issa la vela al cielo e lascia che l'Adriatico la guidi",
      },
    },
    [Language.ES]: {
      title: 'La Vela Desplegada al Viento',
      text: 'Bajo el sol de junio, la histórica vela al tercio decorada con ocre y tierra de sombra se llena de nuevo con la brisa marinera.',
      choices: {
        raise_to_the_wind: 'Izar la vela al cielo y dejar que el Adriático la guíe',
      },
    },
    [Language.EN]: {
      title: 'The Heritage Sail Raised',
      text: 'Under the June sun, the historic lugsail painted with ochre and raw umber catches the Adriatic sea breeze once more.',
      choices: {
        raise_to_the_wind: 'Hoist the sail to the sky and let the Adriatic breeze guide her',
      },
    },
  },
  e1_capitaneria_papers: {
    [Language.IT]: {
      title: 'Carte della Capitaneria',
      text: "Il delegato di spiaggia della Capitaneria di Porto richiede il rinnovo delle matricole e il bollino sul ruolo dell'equipaggio prima dell'estate.",
      choices: {
        pay_the_registration: 'Paga la tassa di registro e regolarizza il ruolo (8 monete)',
        delay: 'Chiedi una proroga e rimanda il pagamento',
      },
    },
    [Language.ES]: {
      title: 'Papeles de la Capitanía',
      text: 'El delegado de playa de la Capitanía de Puerto exige renovar las matrículas y sellar el rol de tripulación antes del verano.',
      choices: {
        pay_the_registration: 'Pagar la tasa de registro y regularizar el rol (8 monedas)',
        delay: 'Pedir una prórroga y aplazar el trámite',
      },
    },
    [Language.EN]: {
      title: "Harbour Master's Papers",
      text: "The harbour master's beach delegate demands crew registration renewals and the official stamp before summer sorties begin.",
      choices: {
        pay_the_registration: "Pay registration fee and validate ship's muster (8 Coins)",
        delay: 'Request an extension and postpone payment',
      },
    },
  },
  e1_remo_asks_work: {
    [Language.IT]: {
      title: 'Remo Cerca Imbarco',
      text: "Il giovane Remo, forte e svelto di braccia, si presenta sulla banchina chiedendo di andare a bordo per la stagione come marinaio d'aiuto.",
      choices: {
        hire_remo: 'Ingaggia Remo come mozzo a salario (+1 equipaggio, 4 monete/uscita)',
        not_now: "Rifiuta per ora: l'equipaggio di famiglia è sufficiente",
      },
    },
    [Language.ES]: {
      title: 'Remo Busca Embarque',
      text: 'El joven Remo, robusto y diligente, se acerca al muelle pidiendo enrolarse en el bragozzo para la temporada como marinero de refuerzo.',
      choices: {
        hire_remo: 'Contratar a Remo a salario (+1 tripulante, 4 monedas/salida)',
        not_now: 'Ahora no: la tripulación familiar es suficiente',
      },
    },
    [Language.EN]: {
      title: 'Remo Seeks a Berth',
      text: 'Young Remo, strong and quick-handed, approaches along the quay asking to join the crew as an extra hand for the coming season.',
      choices: {
        hire_remo: 'Hire Remo on wages (+1 crew, 4 Coins/sortie)',
        not_now: 'Not right now: the family crew is enough',
      },
    },
  },
  e1_tonino_loan: {
    [Language.IT]: {
      title: 'Prestito a Tonino',
      text: "Il compagno di paranza Tonino ha rotto l'albero maestro e chiede un anticipo di 20 monete per saldare il mastro calafato prima del fermo pesca.",
      choices: {
        lend: "Presta 20 monete all'amico di paranza (20 monete)",
        refuse: 'Rifiuta: la cassa di famiglia serve per il bragozzo',
      },
    },
    [Language.ES]: {
      title: 'Préstamo a Tonino',
      text: 'Tonino, el patrón de la paranza compañera, ha roto el palo mayor y pide 20 monedas de préstamo para pagar al calafate antes del cierre estacional.',
      choices: {
        lend: 'Prestar 20 monedas al compañero de paranza (20 monedas)',
        refuse: 'Rechazar: la caja familiar es sagrada para el bragozzo',
      },
    },
    [Language.EN]: {
      title: "Tonino's Loan Request",
      text: 'Tonino, your pair-trawl partner, snapped his mainmast and asks for a 20-coin loan to pay the shipwright before the season closes.',
      choices: {
        lend: 'Lend 20 coins to your paranza partner (20 Coins)',
        refuse: 'Refuse: family treasury must protect our own vessel',
      },
    },
  },
  e1_remo_leaves: {
    [Language.IT]: {
      title: 'La Partenza di Remo',
      text: 'Una lettera da Milano e la promessa di una tuta da operaio in fabbrica spingono Remo a lasciare il mare e la Romagna per sempre.',
      choices: {
        he_goes: 'Augura buona fortuna a Remo e saluta la sua partenza (-1 equipaggio)',
      },
    },
    [Language.ES]: {
      title: 'La Partida de Remo',
      text: 'Una carta desde Milán con la promesa de un jornal fijo en la industria empuja a Remo a abandonar la mar y la Romagna para siempre.',
      choices: {
        he_goes: 'Desear suerte a Remo y despedirlo en el andén (-1 tripulante)',
      },
    },
    [Language.EN]: {
      title: 'Remo Leaves for the North',
      text: 'A letter from Milan promising steady factory wages tempts young Remo to leave the sea and the Romagna coast for good.',
      choices: {
        he_goes: 'Wish Remo well and see him off to the train (-1 crew)',
      },
    },
  },
  e2_prejudice: {
    [Language.IT]: {
      title: 'Orgoglio di Banchina',
      text: "I nuovi equipaggi dei pescherecci a motore guardano con sufficienza le vele al terzo della Teresina, deridendo l'armo tradizionale.",
      choices: {
        answer_with_joke: "Rispondi con un motto romagnolo e offri un bicchiere all'osteria",
        ignore: 'Ignora i motteggi e continua a sistemare le scotte in silenzio',
        go_out_first: "Sfida la flotta uscendo per primi con la brezza dell'alba",
      },
    },
    [Language.ES]: {
      title: 'Orgullo de Muelle',
      text: 'Las tripulaciones de los modernos pesqueros a motor miran con sorna las velas al tercio de la Teresina, burlándose del aparejo tradicional.',
      choices: {
        answer_with_joke: 'Responder con un dicho romañol e invitar a un chato en la taberna',
        ignore: 'Ignorar las burlas y aparejar las escotas en silencio',
        go_out_first: 'Desafiar a la flota saliendo los primeros con la brisa del alba',
      },
    },
    [Language.EN]: {
      title: 'Quayside Pride',
      text: "Crews of modern diesel trawlers scoff at the Teresina's painted lug sails, mocking traditional canvas as a relic of the past.",
      choices: {
        answer_with_joke: 'Reply with a Romagnol proverb and pour a carafe at the tavern',
        ignore: 'Ignore their taunts and haul on the halyards in dignified silence',
        go_out_first: 'Challenge the fleet by clearing the harbor first on the morning breeze',
      },
    },
  },
  e2_hotel_contract_offer: {
    [Language.IT]: {
      title: 'Offerta dagli Alberghi',
      text: 'Un consorzio di albergatori della riviera propone una fornitura fissa di pesce bianco e triglie per i buffet estivi dei villeggianti.',
      choices: {
        accept: 'Accetta la convenzione alberghiera e garantisci consegne regolari',
        decline: "Rifiuta: vendere all'asta garantisce prezzi migliori",
      },
    },
    [Language.ES]: {
      title: 'Oferta de la Hostelería',
      text: 'Un consorcio hotelero de la ribera propone un suministro fijo de salmonetes y pescado blanco para los bufés de los veraneantes.',
      choices: {
        accept: 'Aceptar el contrato hotelero y garantizar entregas directas',
        decline: 'Rechazar: la subasta del muelle ofrece mejores márgenes',
      },
    },
    [Language.EN]: {
      title: 'Hotel Supply Contract',
      text: "A Riviera hoteliers' guild offers an exclusive supply agreement for prime fresh catch to feed summer tourists in beachfront pensions.",
      choices: {
        accept: 'Accept the hotel contract and guarantee direct deliveries',
        decline: 'Decline: quayside auction bidding offers higher peak prices',
      },
    },
  },
  e2_tourist_ride_request: {
    [Language.IT]: {
      title: 'Gita Turistica in Barca',
      text: "Una comitiva di turisti affascinata dai colori della vela al terzo chiede di salire a bordo per un'uscita al tramonto lungo la costa.",
      choices: {
        book_ride: 'Accetta la comitiva a bordo per un breve giro turistico',
        decline: 'Rifiuta: la Teresina è una barca da lavoro, non un battello di piacere',
      },
    },
    [Language.ES]: {
      title: 'Paseo Turístico en Barca',
      text: 'Un grupo de turistas cautivado por los ocres y símbolos de la vela al tercio pide subir a bordo para una travesía al atardecer.',
      choices: {
        book_ride: 'Aceptar a los turistas a bordo para una corta excursión marina',
        decline: 'Rechazar: la Teresina es barco de pesca y faena, no atracción de recreo',
      },
    },
    [Language.EN]: {
      title: 'Tourist Excursion Request',
      text: 'A group of holidaymakers enchanted by the ochre patterns on the sail asks for an evening cruise along the coastline.',
      choices: {
        book_ride: 'Welcome the visitors aboard for an evening coastal excursion',
        decline: 'Decline: the Teresina is a working fishing craft, not a tour launch',
      },
    },
  },
  e3_tourist_family_returns: {
    [Language.IT]: {
      title: 'I Villeggianti Affezionati',
      text: "Una famiglia di villeggianti che da anni frequenta Bellaria riconosce la Teresina e viene a salutare l'equipaggio al molo con regali e calorosi abbracci.",
      choices: {
        greet_old_friends: 'Accogli i vecchi amici e brinda con un bicchiere di Sangiovese',
      },
    },
    [Language.ES]: {
      title: 'Viejos Veraneantes',
      text: 'Una familia de veraneantes asiduos a Bellaria reconoce la silueta de la Teresina y acude al muelle a saludar con afecto y regalos.',
      choices: {
        greet_old_friends: 'Acoger a los viejos amigos y brindar con un vino de la tierra',
      },
    },
    [Language.EN]: {
      title: 'Returning Summer Guests',
      text: 'A holidaying family who has visited Bellaria for decades spots the Teresina and rushes to the quay with warm greetings and gifts.',
      choices: {
        greet_old_friends: 'Greet old friends warmly and toast with a cup of Sangiovese',
      },
    },
  },
  e3_disco_nights: {
    [Language.IT]: {
      title: 'Notti in Riviera',
      text: "La musica delle discoteche risuona lungo la passeggiata fino all'alba. Il giovane Ivo scalpita per unirsi ai ragazzi della notte invece di dormire prima della pesca.",
      choices: {
        let_him_go: 'Lascia che Ivo viva la giovinezza della riviera (+3 terra)',
        forbid_it: "Imponi il riposo per l'uscita in mare (+1 mare, -5 morale)",
      },
    },
    [Language.ES]: {
      title: 'Noches de Discoteca',
      text: 'La música de las discotecas vibra junto a la playa hasta el amanecer. El joven Ivo arde en deseos de sumarse a la fiesta en lugar de descansar para la marea.',
      choices: {
        let_him_go: 'Permitir que Ivo disfrute la juventud de la ribera (+3 costa)',
        forbid_it: 'Imponer el descanso estricto para faenar al alba (+1 mar, -5 moral)',
      },
    },
    [Language.EN]: {
      title: 'Riviera Nightlife',
      text: 'Disco rhythms echo along the promenade until dawn. Young Ivo longs to join the festive night crowd instead of resting for the morning trawl.',
      choices: {
        let_him_go: 'Let Ivo enjoy the youthful Riviera scene (+3 shore)',
        forbid_it: 'Order him to sleep early for sea duty (+1 sea, -5 morale)',
      },
    },
  },
  e3_banks_thin: {
    [Language.IT]: {
      title: 'I Banchi Si Svuotano',
      text: "All'osteria del porto i vecchi pescatori scuotono il capo: le grandi paranze a motore e i turbosoffianti stanno impoverendo i banchi di vongole e canocchie.",
      choices: {
        listen_at_osteria: 'Ascolta le preoccupazioni degli anziani con rispetto',
      },
    },
    [Language.ES]: {
      title: 'Bancos Mermados',
      text: 'En la taberna del puerto los viejos marineros niegan con la cabeza: las dragas industriales a motor están agotando los caladeros de almejas y galeras.',
      choices: {
        listen_at_osteria: 'Escuchar con respeto las inquietudes de los viejos patrones',
      },
    },
    [Language.EN]: {
      title: 'Dwindling Fishing Grounds',
      text: 'At the quayside osteria, elderly skippers shake their heads: industrial motor dredgers are depleting the clam beds and mantis shrimp shoals.',
      choices: {
        listen_at_osteria: "Listen thoughtfully to the elder captains' warnings",
      },
    },
  },
  e3_nina_tired: {
    [Language.IT]: {
      title: 'La Fatica di Nina',
      text: 'Dopo decenni passati a gestire la cassa, preparare le provviste per le uscite e rammagliare le reti sul canale, Nina ammette una stanchezza profonda.',
      choices: {
        take_a_breath: 'Accarezza le sue mani stanche e promettile sollievo nelle fatiche',
      },
    },
    [Language.ES]: {
      title: 'El Cansancio de Nina',
      text: 'Tras décadas cuadrando cuentas familiares, cosiendo redes en el muelle y preparando provisiones de madrugada, Nina admite un hondo cansancio.',
      choices: {
        take_a_breath: 'Acariciar sus manos gastadas y prometerle alivio en las faenas',
      },
    },
    [Language.EN]: {
      title: "Nina's Weariness",
      text: 'After decades keeping the ledger, packing provisions for dawn outings, and mending twine along the canal, Nina confesses her deep exhaustion.',
      choices: {
        take_a_breath: 'Hold her calloused hands and promise greater rest from daily toil',
      },
    },
  },
  e4_mirko_push: {
    [Language.IT]: {
      title: 'La Grinta di Mirko',
      text: "Il nipote Mirko, affascinato dai motori moderni, insiste per un'ulteriore battuta di pesca a strascico serale nonostante il mare formato.",
      choices: {
        agree_one_more: "Asseconda l'ambizione del ragazzo e salpa per un'altra calata",
        refuse_and_rest: 'Frena gli ardori giovanili e resta agli ormeggi per prudenza',
      },
    },
    [Language.ES]: {
      title: 'El Ímpetu de Mirko',
      text: 'El nieto Mirko, fascinado por la potencia motriz moderna, insiste en hacer un último lance nocturno pese al oleaje creciente.',
      choices: {
        agree_one_more: 'Secundar el empuje del muchacho y salir a una última calada',
        refuse_and_rest: 'Templar los ánimos juveniles y quedarse en puerto por precaución',
      },
    },
    [Language.EN]: {
      title: "Mirko's Push",
      text: 'Grandson Mirko, eager to prove his skill with modern engines, urges the crew out for one more evening haul despite choppy seas.',
      choices: {
        agree_one_more: "Indulge the boy's ambition and cast off for another trawl",
        refuse_and_rest: 'Temper his youthful impatience and stay safely moored',
      },
    },
  },
  e4_mirko_leaves: {
    [Language.IT]: {
      title: "L'Addio di Mirko",
      text: 'Con la crisi della pesca e il richiamo delle marine turistiche di Rimini, Mirko decide di lasciare la barca di famiglia per lavorare negli stabilimenti balneari.',
      choices: {
        he_walks_away:
          'Accetta la sua decisione e guarda il nipote allontanarsi dal molo (-1 equipaggio)',
      },
    },
    [Language.ES]: {
      title: 'La Despedida de Mirko',
      text: 'Ante la crisis del sector pesquero y los atractivos del turismo en Rímini, Mirko decide dejar el barco familiar para trabajar en los balnearios de la costa.',
      choices: {
        he_walks_away: 'Aceptar su marcha y despedir al nieto con nostalgia (-1 tripulante)',
      },
    },
    [Language.EN]: {
      title: 'Mirko Moves On',
      text: "Amid declining coastal catches and the lure of Rimini's bustling tourism, Mirko decides to leave the family craft to work on the resort beaches.",
      choices: {
        he_walks_away: 'Accept his choice with a heavy heart as he walks off the quay (-1 crew)',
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
