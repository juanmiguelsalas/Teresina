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
    dyslexiaOn: string
    dyslexiaOff: string
    densityCompact: string
    densityComfortable: string
    languageName: string
    langTooltip: string
    labButton: string
    returnTitle: string
    seaTable: string
    harbor: string
    squero: string
    sailEditor: string
    prologue: string
    logbook: string
    settings: string
    treasury: string
    morale: string
    fleet: string
    noDebts: string
    lab: string
    eras: {
      prologue: string
      e1: string
      e2: string
      e3: string
      e4: string
      epilogue: string
    }
    region: string
  }
  footer: {
    colophon: string
    registry: string
  }
  art: {
    alts: {
      titleHero: string
      prepSailing: string
      prepPaired: string
      night: string
      blessing: string
    }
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
    eyebrow: string
    caption: string
    erasHeading: string
    eraSelected: string
    eraAvailable: string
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
    holdStorm: string
    sieveTitle: string
    sieveStrict: string
    sieveLoose: string
    logbookTicker: string
    events: {
      travelOut: string
      travelBack: string
      cardRevealed: string
      haulDrawn: string
      tensionChanged: string
      storm: string
      componentDamaged: string
      gearWorn: string
      leak: string
      scarCreated: string
      arrived: string
      holdFull: string
      nightAtSea: string
      forcedReturn: string
      boatSunk: string
      bankShift: string
      sieveChosen: string
      haulAborted: string
      cardDiscarded: string
      cardKept: string
      cardReleased: string
      engineFailed: string
      fuelSpent: string
      escortSailing: string
      eventFired: string
    }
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
  lab: {
    title: string
    tagline: string
    subTagline: string
    configTitle: string
    seed: string
    era: string
    season: string
    zone: string
    crew: string
    pair: string
    engine: string
    fuel: string
    oneBlock: string
    playSortie: string
    settleSeason: string
    whichWriters: string
    matrixEras: string
    matrixZones: string
    matrixHint: string
    reset: string
    unit: string
    units: string
    perHaul: string
    zoneFactHint: string
  }
  panels: {
    dayTitle: string
    dayHint: string
    nightSeaPastB7: string
    deckTitle: string
    deckHint: string
    deckWrapped: string
    faceUpForecast: string
    faceDownForecast: string
    keepsWind: string
    tensionPoints: string
    boatTitle: string
    ashore: string
    distFromPort: string
    emptyHold: string
    ashoreNoSky: string
    banks: string
    boatHint: string
    saleTitle: string
    saleLanded: string
    saleSpoiled: string
    saleUnsold: string
    opinionsTitle: string
    standing: string
    opinionsHint: string
    matrixTitle: string
    matrixHeader: string
    matrixHint: string
    logTitle: string
    ariaDayLog: string
    stopped: string
    dawnAction: string
    nightMark: string
    nightTooltip: string
    dayTooltip: string
    events: {
      revealed: string
      travel: string
      haulDrawn: string
      haulAborted: string
      kept: string
      released: string
      discarded: string
      storm: string
      escortPaired: string
      escortFleet: string
      escortNone: string
      tensionChanged: string
      componentDamaged: string
      gearWorn: string
      scarCreated: string
      leak: string
      holdFull: string
      nightAtSea: string
      arrived: string
      arrivedClosed: string
      fuelSpent: string
      boatSunk: string
      forcedReturn: string
      bankShift: string
      eventFired: string
      phaseChanged: string
      memoryUnlocked: string
      handoverComplete: string
    }
  }
  instruments: {
    windTitle: string
    tensionTitle: string
    banksTitle: string
    bankGroups: {
      coastal: string
      pelagic: string
      offshore: string
    }
  }
}
