/**
 * Internationalization (i18n) types and contracts.
 *
 * Defines supported language codes and translation dictionary schema.
 */

export enum Language {
  EN = 'en',
  IT = 'it',
  ES = 'es',
}

export interface TranslationDictionary {
  common: {
    coins: string
    cambiali: string
    boat: string
    stamina: string
    hold: string
    crates: string
    day: string
    season: string
    year: string
    phase: string
    unit: string
    units: string
    block: string
    blocks: string
    close: string
    back: string
    confirm: string
    load: string
    save: string
    delete: string
    export: string
    import: string
    none: string
    calm: string
    seasons: {
      spring: string
      summer: string
      autumn: string
      winter: string
    }
    phases: {
      dawn: string
      forecast: string
      decide: string
      prep: string
      sea: string
      market: string
      land: string
      settlement: string
      night: string
    }
  }
  nav: {
    title: string
    openLogbook: string
    openSave: string
    switchLab: string
    cashTooltip: string
    notesTooltip: string
    boatTooltip: string
    themeAuto: string
    themeNight: string
    themeDay: string
    dyslexiaOn: string
    dyslexiaOff: string
    densityCompact: string
    densityComfortable: string
    languageName: string
    langTooltip: string
    labButton: string
    returnTitle: string
  }
  title: {
    tagline: string
    continueGame: string
    startGame: string
    newLineage: string
    configureVoyage: string
    worldSeed: string
    openingEra: string
    launchLineage: string
    savedLineages: string
    m1Lab: string
    eras: {
      e1: string
      e2: string
      e3: string
      e4: string
    }
  }
  save: {
    modalTitle: string
    exportAll: string
    importJson: string
    emptySlot: string
    saveBtn: string
    loadBtn: string
    deleteBtn: string
    exportBtn: string
    importBtn: string
    returnTitle: string
    confirmDelete: string
    slotLabel: string
    saveNameSuffix: string
    invalidJson: string
  }
  dawn: {
    title: string
    subtitle: string
    seasonBadge: string
    weatherForecast: string
    forecastHint: string
    unrevealed: string
    str: string
    tension: string
    fleetSignal: string
    todaysOrder: string
    orderHint: string
    goToSea: string
    stayAshore: string
    fleetSignals: {
      canalSails: string
      mostOut: string
      boldOnly: string
      oldMenOsteria: string
    }
  }
  prep: {
    title: string
    subtitle: string
    backToDawn: string
    step1Title: string
    travelCost: string
    step2Title: string
    timelineTitle: string
    dayLength: string
    travelUses: string
    leavingFishing: string
    largoWarning: string
    pairFishingTitle: string
    provisionsTitle: string
    provisionsStandard: string
    provisionsShort: string
    castOff: string
    zones: {
      sotto_costa: {
        name: string
        desc: string
        richness: string
      }
      mezzo: {
        name: string
        desc: string
        richness: string
      }
      largo: {
        name: string
        desc: string
        richness: string
      }
      bed_uso?: {
        name: string
        desc: string
        richness: string
      }
      bed_cagnona?: {
        name: string
        desc: string
        richness: string
      }
      bed_torre?: {
        name: string
        desc: string
        richness: string
      }
      bed_fondo?: {
        name: string
        desc: string
        richness: string
      }
    }
  }
  sea: {
    noActiveSortie: string
    sortieTitle: string
    distanceToPort: string
    staminaLabel: string
    holdLabel: string
    windAndWeather: string
    seaTension: string
    stormWarning: string
    tensionHint: string
    triageTitle: string
    triageHint: string
    stowSelected: string
    specialCardDebris: string
    specialLabel: string
    keepLabel: string
    releaseLabel: string
    groundLabel: string
    sizeLabel: string
    strengthLabel: string
    staminaTooltip: string
    holdTooltip: string
    vesselActions: string
    vesselActionsHint: string
    haulNets: string
    returnToPort: string
    lightenHold: string
    logbookTicker: string
    strandedTitle: string
    strandedHint: string
    sunkTitle: string
    sunkHint: string
    concludeSortie: string
  }
  market: {
    title: string
    subtitle: string
    sidebarTitle: string
    unsoldHold: string
    cratesAwaiting: string
    emptyHold: string
    valueFactor: string
    sellCatch: string
    saleCompleted: string
    grossProceeds: string
    breakdownTitle: string
    buyerLabel: string
    crateLabel: string
    proceedNight: string
    buyers: {
      pescheria: string
      quay: string
      trattoria: string
      hotel: string
      wholesaler: string
    }
  }
  land: {
    title: string
    subtitle: string
    dayLabel: string
    homeTitle: string
    homeDesc: string
    homeBtn: string
    quayTitle: string
    quayDesc: string
    quayBtn: string
    squeroTitle: string
    squeroDesc: string
    hullLabel: string
    gearLabel: string
    actionsLogTitle: string
    noActivities: string
    restLog: string
    mendLog: string
    endDayBtn: string
  }
  settlement: {
    title: string
    subtitle: string
    treasury: string
    netBalance: string
    livingPaid: string
    notesSettled: string
    outstandingNotes: string
    ledgerSteps: string
    reconciliationProgress: string
    nextSeasonBtn: string
  }
  night: {
    title: string
    subtitle: string
    treasuryNightfall: string
    householdMorale: string
    currentDate: string
    sleepBtn: string
  }
  logbook: {
    title: string
    tabs: {
      today: string
      accounts: string
      boat: string
      family: string
      reputation: string
    }
    today: {
      journeyTitle: string
      catchInStore: string
      sortieTo: string
    }
    accounts: {
      title: string
      cashOnHand: string
      notesTitle: string
      noDebts: string
      strikes: string
      due: string
      dueSoon: string
    }
    boat: {
      conditionTitle: string
      hull: string
      rigging: string
      sails: string
      gear: string
      paint: string
      engine: string
      engineNone: string
      hiTitle: string
      hiHint: string
    }
    family: {
      title: string
      morale: string
      roster: string
      heir: string
      seaCall: string
      shoreCall: string
      knowledgeTitle: string
      noKnowledge: string
    }
    creditors: {
      squero: string
      pescheria: string
      village: string
      family: string
    }
    reputation: {
      title: string
      fleet: string
      squero: string
      pescheria: string
      village: string
      capitaneria: string
      hoteliers: string
    }
  }
  weather: Record<string, string>
  species: Record<string, { name: string; desc?: string }>
  knowledge: Record<string, { name: string; desc: string; effect: string }>
  passengers: Record<
    string,
    { title: string; prompt: string; goodChoice: string; badChoice: string }
  >
}
