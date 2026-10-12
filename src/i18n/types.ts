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

export type Catalog = TranslationDictionary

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
    cancel: string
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
      harbor: string
      seaSailing: string
      seaStorm: string
      seaPaired: string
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
    deleteWarningTitle: string
    deleteWarningBody: string
    deleteConfirmBtn: string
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
    boatElevationAlt: string
    windDirections: Record<string, string>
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
    crewRegisterTitle: string
    crewRegisterCode: string
    crewRoster: {
      bepi: { name: string; role: string; trait: string }
      nina: { name: string; role: string; trait: string }
      tonino: { name: string; role: string; trait: string }
    }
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
      sailTrimmed: string
    }
    strandedTitle: string
    strandedHint: string
    sunkTitle: string
    sunkHint: string
    concludeSortie: string
    routePlanTitle: string
    routePlanCode: string
    tacticTitle: string
    tacticStamp: string
    netDepth: string
    windHeading: string
    sailTrimLabel: string
    trims: {
      reefed: string
      balanced: string
      full: string
    }
    trimSummaries: {
      reefed: string
      balanced: string
      full: string
    }
    depths: {
      surface: string
      midwater: string
      bottom: string
    }
    headings: {
      bow: string
      beam: string
      quarter: string
    }
    depthSummaries: {
      surface: string
      midwater: string
      bottom: string
    }
    headingSummaries: {
      bow: string
      beam: string
      quarter: string
    }
    targetLabel: string
    tensionLabel: string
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
    quotationBoard: string
    officialListStamp: string
    buyers: {
      pescheria: string
      quay: string
      trattoria: string
      hotel: string
      wholesaler: string
    }
    buyerSpecs: {
      chioggia: { name: string; demand: string; quota: string; multiplier: string }
      bellaria: { name: string; demand: string; quota: string; multiplier: string }
      molo: { name: string; demand: string; quota: string; multiplier: string }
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
    adRegKicker: string
    catchRevenue: string
    grossProceeds: string
    marketQuay: string
    deductionsTitle: string
    householdLiving: string
    noDueDebt: string
    creditorLabel: string
    interludeTitle: string
    interludePlateAlt: string
    interludePlateCaption: string
    seasonalInterludes: {
      spring: { text: string; quote: string }
      summer: { text: string; quote: string }
      autumn: { text: string; quote: string }
      winter: { text: string; quote: string }
    }
  }
  night: {
    title: string
    subtitle: string
    treasuryNightfall: string
    householdMorale: string
    currentDate: string
    sleepBtn: string
  }
  prologue: {
    kicker: string
    title: string
    takeCommand: string
    specsTitle: string
    specs: {
      keel: string
      keelVal: string
      planking: string
      plankingVal: string
      draft: string
      draftVal: string
      sailArea: string
      sailAreaVal: string
      hold: string
      holdVal: string
    }
    masterTitle: string
    masterQuote: string
    builderMark: string
    builderDesc: string
    enterCampaign: string
    startPrompt: string
    plateCaption: string
    plateAlt: string
  }
  harbor: {
    lifeKicker: string
    title: string
    plateCaption: string
    plateAlt: string
    canalConditions: string
    tideLabel: string
    tideValue: string
    barAccessLabel: string
    barAccessValue: string
    noLandActions: string
    familyFeedback: string
    priceFeedback: string
    tavernFeedback: string
    tidePhases: {
      high: string
      low: string
      flowing: string
      ebbing: string
    }
    barStatuses: {
      navigable: string
      caution: string
      obstructed: string
    }
    keelClearanceLabel: string
    barDepthLabel: string
    marketModalTitle: string
    marketSpeciesHeader: string
    marketPriceHeader: string
    marketTrendHeader: string
    marketBaseHeader: string
    trends: {
      rising: string
      stable: string
      falling: string
    }
    homeOptions: {
      mealTitle: string
      mealDesc: string
      mealAction: string
      mendingTitle: string
      mendingDesc: string
      mendingAction: string
      walkTitle: string
      walkDesc: string
      walkAction: string
    }
    homeFeedbacks: {
      meal: string
      mending: string
      walk: string
    }
    actionsLeftLabel: string
    closeMarketBtn: string
    closeModal: string
    landmarks: {
      market: { name: string; subtitle: string; desc: string; action: string }
      squero: { name: string; subtitle: string; desc: string; action: string }
      home: { name: string; subtitle: string; desc: string; action: string }
      tavern: { name: string; subtitle: string; desc: string; action: string }
    }
  }
  squero: {
    kicker: string
    boatTitle: string
    boatSpecs: string
    masterQuote: string
    coldSeason: string
    tabs: {
      blueprint: string
      repairs: string
      log: string
    }
    subViews: {
      boat: string
      sailStudio: string
      navalLab: string
    }
    blueprint: {
      pin1Title: string
      pin1Desc: string
      pin2Title: string
      pin2Desc: string
      pin3Title: string
      pin3Desc: string
      pin4Title: string
      pin4Desc: string
      pin1Label: string
      pin2Label: string
      pin3Label: string
      pin4Label: string
      pin1Name: string
      pin1Material: string
      pin1Spec: string
      pin1Note: string
      pin2Name: string
      pin2Material: string
      pin2Spec: string
      pin2Note: string
      pin3Name: string
      pin3Material: string
      pin3Spec: string
      pin3Note: string
      pin4Name: string
      pin4Material: string
      pin4Spec: string
      pin4Note: string
      pointLabel: string
      appraisalKicker: string
      materialsHeading: string
      specsHeading: string
      scaleLabel: string
      yardBarometer: string
      authenticityLabel: string
      riskLabel: string
      riskMinimal: string
      riskCaution: string
      valueLabel: string
      yardLocation: string
      sailSummary: string
      plateAria: string
      plateTitleLine: string
      plateVesselLine: string
      plateLengthLine: string
      plateDraftLine: string
      plateNorth: string
      plateBase: string
      plateAlt: string
    }
    diagnostics: {
      title: string
      paymentLabel: string
      cashLabel: string
      creditLabel: string
      creditActive: string
      creditNote: string
      historicalIntegrity: string
      wearRate: string
      hullTitle: string
      hullSubtitle: string
      sailsTitle: string
      sailsSubtitle: string
      sailsNoteOk: string
      sailsNoteWorn: string
      riggingTitle: string
      riggingSubtitle: string
      riggingNote: string
      gearTitle: string
      gearSubtitle: string
      gearNoteOk: string
      gearNoteBad: string
      daysShort: string
      repairBtn: string
      patchBtn: string
      rethreadBtn: string
      mendingBtn: string
      overhaulBtn: string
      bindBtn: string
      newNetBtn: string
      netLabel: string
      netGood: string
      netWarn: string
      engineTitle: string
      engineDesc: string
      engineInstalled: string
      engineNone: string
      engineCond: string
      enginePartsNote: string
      engineMaintBtn: string
      engineModernizeNote: string
      engineInstallBtn: string
      rudderPin: string
      rudderFirm: string
      fundsError: string
      repairedSuccess: string
    }
    log: {
      title: string
      creditLine: string
      creditNotes: string
      masterRelationship: string
      repPriority: string
      repWarned: string
      repStandard: string
      customizeSails: string
      navalLab: string
      returnHarbor: string
      costBadge: string
      noteBadge: string
    }
    /** Lines the squero register can hold; produced by the store, not the UI. */
    workshop: {
      prologue1952: string
      prologue1948: string
      ordinaryRepair: string
      replaceOnCredit: string
      replace: string
      repairOnCredit: string
      repair: string
      installEngine: string
      repaint: string
    }
    /** The yards that sign the register. */
    yards: {
      bellaria: string
      navalWorkshop: string
      sailLoft: string
      murano: string
    }
  }
  sailEditor: {
    kicker: string
    title: string
    viewSail: string
    viewBoat: string
    viewForesail: string
    savedToast: string
    familyLabel: string
    rootLabel: string
    mineralNote: string
    step1Title: string
    step2Title: string
    patternColorKicker: string
    step3Title: string
    symbolColorKicker: string
    step4Title: string
    presetsTitle: string
    positionTitle: string
    posUpper: string
    posCenter: string
    posLower: string
    initialsLabel: string
    recognitionTitle: string
    recognitionMultiplier: string
    recognitionDecay: string
    workshopCost: string
    freePainting: string
    notEnoughCoins: string
    applyBtn: string
    svgAriaLabel: string
  }
  navalLab: {
    simulatorTitle: string
    simulatorDesc: string
    weatherCondition: string
    windHeading: string
    hydrodynamicsTitle: string
    speedCalculated: string
    driftAngle: string
    safetyIndex: string
    netEfficiency: string
    thrustOptimal: string
    thrustRisk: string
    thrustStall: string
    propulsionLabel: string
    speedLabel: string
    holdLabel: string
    crewLabel: string
    fuelLabel: string
    autonomyLabel: string
    resetWarningTitle: string
    resetWarningBody: string
    resetConfirmBtn: string
    resetCancelBtn: string
    launchEraBtn: string
    weathers: {
      calm: string
      scirocco: string
      bora: string
    }
    eras: {
      e1: {
        title: string
        propulsion: string
        speed: string
        hold: string
        crew: string
        fuel: string
        autonomy: string
        desc: string
      }
      e2: {
        title: string
        propulsion: string
        speed: string
        hold: string
        crew: string
        fuel: string
        autonomy: string
        desc: string
      }
      e3: {
        title: string
        propulsion: string
        speed: string
        hold: string
        crew: string
        fuel: string
        autonomy: string
        desc: string
      }
      e4: {
        title: string
        propulsion: string
        speed: string
        hold: string
        crew: string
        fuel: string
        autonomy: string
        desc: string
      }
    }
  }
  handover: {
    kicker: string
    subtitle: string
    yearBadge: string
    altImage: string
    cashDebts: string
    inheritedDebt: string
    notesCount: string
    vesselState: string
    vesselDesc: string
    familyFleet: string
    fleetRep: string
    sailNewEra: string
  }
  epilogue: {
    kicker: string
    title: string
    subtitle: string
    completedBadge: string
    altImage: string
    legacyEconomic: string
    debtsHonored: string
    debtsRemaining: string
    vesselTitle: string
    vesselDesc: string
    communityTitle: string
    fleetHonor: string
    returnTitleBtn: string
  }
  eventModal: {
    passChoice: string
    calendarKind: string
    storyKind: string
    conditionalKind: string
  }
  osteria: {
    title: string
    subtitle: string
    cashLabel: string
    tabRumors: string
    tabBriscola: string
    rumorsIntro: string
    lockedHint: string
    offerWineBtn: string
    fiascoLabel: string
    trumpLabel: string
    trumpName: string
    scoreLine: string
    chooseCard: string
    trickWin: string
    trickLoss: string
    winTitle: string
    lossTitle: string
    drawTitle: string
    winNote: string
    lossNote: string
    drawNote: string
    playAgainBtn: string
    exitBtn: string
    /** Rumors the tavern deals; the engine picks one per category per visit. */
    rumors: {
      weather_0: string
      weather_1: string
      weather_2: string
      swarm_0: string
      swarm_1: string
      swarm_2: string
      market_0: string
      market_1: string
      market_2: string
    }
  }
  logbook: {
    title: string
    tabs: {
      today: string
      chronicle: string
      accounts: string
      boat: string
      family: string
      reputation: string
      species: string
    }
    today: {
      journeyTitle: string
      catchInStore: string
      sortieTo: string
      hotelContractsTitle: string
      hotelContractsDesc: string
    }
    chronicle: {
      title: string
      subtitle: string
      filterAll: string
      filterMemories: string
      filterOwner: string
      newEntryBtn: string
      writePlaceholder: string
      saveEntryBtn: string
      cancelBtn: string
      noEntries: string
      author: string
      eraLabel: string
      memoryBadge: string
      entryCount: string
      owners: Record<string, string>
      eras: Record<string, string>
    }
    accounts: {
      title: string
      cashOnHand: string
      notesTitle: string
      noDebts: string
      strikes: string
      due: string
      dueSoon: string
      payEarlyBtn: string
      strikeWarning: string
      seizureDanger: string
      totalDebt: string
      lireEquivalent: string
      lire: string
      instalmentsProgress: string
      paidSuccess: string
      insufficientFunds: string
      notFound: string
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
      scarsTitle: string
      scarsHint: string
      noScars: string
      heirloomTitle: string
      heirloomHint: string
      relicBadge: string
      noHeirloom: string
      scarRegion: string
      scarRepaired: string
      heirlooms: Record<string, { name: string; desc: string }>
      causes: Record<string, string>
      severities: Record<string, string>
    }
    family: {
      title: string
      morale: string
      roster: string
      heir: string
      heirVocations: string
      seaCall: string
      shoreCall: string
      knowledgeTitle: string
      noKnowledge: string
      teachBtn: string
      taughtBadge: string
      promisesTitle: string
      noPromises: string
      promises: Record<string, string>
      promiseStatuses: Record<string, string>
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
      partnershipTitle: string
      partnershipDesc: string
      partnershipMeterLabel: string
      recognitionTitle: string
      recognitionDesc: string
    }
    speciesCollection: {
      title: string
      subtitle: string
      zoneLabel: string
      seasonLabel: string
      valueLabel: string
      statusCaught: string
      statusUnseen: string
      totalDiscovered: string
      allSpecies: string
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
