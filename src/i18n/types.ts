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

/**
 * The result of a store action the player is shown.
 *
 * The store answers with a catalog key and its parameters rather than a
 * sentence, so the line that reaches the screen follows the active language
 * (§13.4) and the store stays language-free. `formatOutcome` renders it; no
 * caller should read `messageKey` for anything else.
 */
export interface ActionOutcome {
  success: boolean
  messageKey: string
  params?: Record<string, string | number>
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
    year: string
    phase: string
    unit: string
    units: string
    block: string
    blocks: string
    close: string
    back: string
    cancel: string
    load: string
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
    openSave: string
    cashTooltip: string
    notesTooltip: string
    dyslexiaOn: string
    dyslexiaOff: string
    densityCompact: string
    densityComfortable: string
    languageName: string
    returnTitle: string
    seaTable: string
    harbor: string
    squero: string
    prologue: string
    logbook: string
    settings: string
    treasury: string
    morale: string
    fleet: string
    noDebts: string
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
    weatherForecast: string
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
    holdLabel: string
    windAndWeather: string
    seaTension: string
    stormWarning: string
    triageTitle: string
    triageHint: string
    selectAll: string
    deselectAll: string
    stowSelected: string
    specialLabel: string
    sizeLabel: string
    vesselActions: string
    haulNets: string
    returnToPort: string
    lightenHold: string
    holdStorm: string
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
    visitFamilyTitle: string
    visitFamilyDesc: string
    visitFamilyBtn: string
    visitFamilyLog: string
    squeroTitle: string
    squeroDesc: string
    hullLabel: string
    gearLabel: string
    repaintTitle: string
    repaintDesc: string
    repaintBtn: string
    repaintCost: string
    repaintLog: string
    npcSailTitle: string
    npcSailDesc: string
    npcSailBtn: string
    npcSailLog: string
    trattoriaTitle: string
    trattoriaDesc: string
    trattoriaBtn: string
    hotelContractsTitle: string
    hotelContractsDesc: string
    hotelContractsBtn: string
    hotelContractsLog: string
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
    ledgerSteps: string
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
    barAccessLabel: string
    noLandActions: string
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
      home: { name: string; subtitle: string; desc: string }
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
      pin2Title: string
      pin3Title: string
      pin4Title: string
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
    /**
     * How the two work modes are named, for `%{mode}`.
     *
     * The store carries the token (`traditional`, `quick`) in both a result and
     * a register entry, so the word is looked up here rather than stored: a
     * register entry written in 1948 reads in the language of today.
     */
    workModes: {
      traditional: string
      quick: string
    }
    /** Lines the yard hands back; produced by the store, not the UI. */
    outcomes: {
      noLandActions: string
      replaceNoCredit: string
      replaceOnCredit: string
      replaceNoFunds: string
      replaced: string
      repairNoCredit: string
      repairOnCredit: string
      repairNoFunds: string
      repaired: string
      engineWrongEra: string
      engineAlreadyFitted: string
      engineNoFunds: string
      engineFitted: string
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
    /** The decay figure the telemetry card prints, e.g. "-2 / season". */
    recognitionDecayValue: string
    /** The points abbreviation that follows the recognition score: "pts", "pti". */
    pointsUnit: string
    workshopCost: string
    freePainting: string
    notEnoughCoins: string
    applyBtn: string
    svgAriaLabel: string
    /**
     * The studio's heraldic words, keyed by the ids `heraldic.tsx` exposes.
     *
     * The module was the last place that named pigments and charges in its own
     * Italian, so the blueprint chip and the studio showed Italian in every
     * language. The geometry stays in the module; the words live here and both
     * screens read them by id.
     */
    palette: Record<string, { name: string; desc: string }>
    emblems: Record<string, { name: string; origin: string }>
    patterns: Record<string, { name: string; desc: string }>
    presets: Record<string, { name: string; family: string; desc: string }>
  }
  navalLab: {
    simulatorTitle: string
    simulatorDesc: string
    windLabel: string
    strengthLabel: string
    cardLabel: string
    groundLabel: string
    tensionLabel: string
    engineLabel: string
    engineMissing: string
    pairedLabel: string
    sailsLabel: string
    gearLabel: string
    hullLabel: string
    hydrodynamicsTitle: string
    daySpecLabel: string
    groundsSpecLabel: string
    fleetSpecLabel: string
    pressureSpecLabel: string
    holdLabel: string
    fuelLabel: string
    safetyIndex: string
    blocksPerUnitLabel: string
    crossingLabel: string
    fishingLabel: string
    stalledNote: string
    noFitNote: string
    reserveNote: string
    haulCardsLabel: string
    haulsToFillLabel: string
    haulValueLabel: string
    fogNote: string
    lowHealthNote: string
    stormDamageLabel: string
    scarNote: string
    noScarNote: string
    sinksNote: string
    survivesNote: string
    fleetSignalLabel: string
    weatherQualityLabel: string
    resetWarningTitle: string
    resetWarningBody: string
    resetConfirmBtn: string
    resetCancelBtn: string
    launchEraBtn: string
    eras: {
      e1: { title: string; desc: string }
      e2: { title: string; desc: string }
      e3: { title: string; desc: string }
      e4: { title: string; desc: string }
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
      payEarlyBtn: string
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
      valueLabel: string
      statusCaught: string
      statusUnseen: string
      totalDiscovered: string
    }
    /**
     * The chronicle's own prose, keyed by the `templateKey` a saved `LogEntry`
     * carries. These used to be English-only in `content/rules/logbook.json`,
     * which meant a memory was frozen in the language it was written in; the
     * templates now live in the catalog and `formatLogEntry` resolves them at
     * draw time, so the same entry reads in the active language.
     *
     * A `Record<string, string>` (not a typed map) because the keys are the
     * content file's, and the guard walks that file against every catalog.
     */
    templates: Record<string, string>
  }
  weather: Record<string, string>
  species: Record<string, { name: string; desc?: string }>
  knowledge: Record<string, { name: string; desc: string; effect: string }>
  /**
   * §5.17's charter quay: the screen that draws the passenger deck.
   *
   * The ten cards are `passengers` below — that is their own content file, and
   * this section is the desk around them: what the quay is, what waits on it,
   * and the names of the effects a ride leaves behind. The faction names a
   * reputation chip prints are the logbook's (`logbook.reputation`), because a
   * second copy of "Hoteliers" in a second namespace is the copy that drifts.
   */
  charter: {
    title: string
    subtitle: string
    quayTitle: string
    quayEmpty: string
    closedTitle: string
    closedDesc: string
    deckTitle: string
    deckSubtitle: string
    carriedTimes: string
    neverMet: string
    ridesLabel: string
    ridesToday: string
    satisfactionLabel: string
    earnedLabel: string
    talesChip: string
    landDesc: string
    landBtn: string
    effects: {
      cash: string
      morale: string
      recognition: string
    }
    /**
     * The store's answers to a ride, keyed as `ActionOutcome.messageKey`.
     *
     * `carried` counts rather than sentences: the catalogs carry no plural
     * forms, so a line that read "%{rides} rides so far" would print "1 rides so
     * far" on the first ride of a campaign. A label with the count after it
     * ("Rides told: %{rides}") is the shape that survives one of anything.
     */
    outcomes: {
      carried: string
      noVisitors: string
      notOnQuay: string
      alreadyCarried: string
      noDayLeft: string
    }
  }
  passengers: Record<
    string,
    { title: string; prompt: string; goodChoice: string; badChoice: string }
  >
}
