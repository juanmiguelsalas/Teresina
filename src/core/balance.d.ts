/**
 * Type declaration for balance.json to ensure complete TypeScript inference.
 * This supplements the JSON import which may not infer all properties for large files.
 */

export interface BalanceEra1Notes {
  count: number
  amount: number
  creditor: string
  firstDue: string
}

export interface BalanceEra1Tonino {
  repayChance: number
}

export interface BalanceEra1 {
  cash: number
  hold: number
  partnership: number
  recognition: number
  boatCondition: Record<string, number>
  hi: Record<string, number>
  banks: Record<string, number>
  reputation: Record<string, number>
  notes: BalanceEra1Notes
  tonino: BalanceEra1Tonino
}

export interface BalanceErasOrder {
  order: string[]
  e1: { label: string; startYear: number; chapterYears: number[]; years: number; next: string }
  e2: { label: string; startYear: number; chapterYears: number[]; years: number; next: string }
  e3: { label: string; startYear: number; chapterYears: number[]; years: number; next: string }
  e4: { label: string; startYear: number; chapterYears: number[]; years: number; next: string }
  epilogue: { label: string; startYear: number; years: number }
}

export interface BalanceEra2 {
  startYear: number
  carryOver: string
  prejudice: { fleetRepCap: number; seasonsAtCapToLift: number; liftEvent: string; promise: string }
  handover: {
    knowledgeLimit: number
    knowledgePassBase: number
    knowledgePassMax: number
    recognitionMultiplier: number
  }
}

export interface BalanceEra3 {
  startYear: number
  carryOver: string
  sameOwnerHandover: boolean
}

export interface BalanceSeason {
  daysPerSeason: number
  winterDays: number
  seasons: string[]
  epochYear: number
}

export interface BalanceDay {
  blocksPerDay: number
  dayDeckSize: number
  forecastTop: number
  forecastRevealed: number
  tensionFloor: number
  nightAtSeaTensionFirst: number
  nightAtSeaTensionPerBlock: number
  blockStartHour: number
  blockHours: number
}

export interface BalanceStorm {
  triggerTension: number
  squallTension: number
  postStormTension: number
  damageBase: number
  damagePerStrength: number
  stamina: number
  scarThreshold: number
  profiles: Record<string, Record<string, number>>
}

export interface BalanceTravel {
  returnReserveBlocks: number
  worstBlocksPerUnit: number
  calmProgress: number
  out: Record<string, number>
  back: Record<string, number>
  strength3Penalty: number
  sailsPenalty: Array<{ minCondition: number; perUnits: number }>
  canSailMinCondition: number
}

export interface BalanceCatch {
  seasonWeight: Record<string, number>
  seasonPrice: Record<string, number>
  healthFloor: number
  drawPerHaulBonusPair: number
  gearDrawPenalty: Array<{ minCondition: number; delta: number }>
  gearWearPerHaul: number
  sizeTables: Array<{ minHealth: number; S: number; M: number; L: number }>
  sizeValueMultiplier: Record<string, number>
  specialCards: Record<string, { chance: number; effect: string; [key: string]: unknown }>
  lowHealthBonus: number
  lowHealthThreshold: number
  smallFishHealth: { release: number; keep: number }
}

export interface BalanceZones {
  pair: {
    sharedHold: number
    valueShare: number
    stormDamageMultiplier: number
    farthest: number
    daysPerWeek: number
    partnershipToOffer: number
  }
  weightByDistance: Record<string, number>
  holdCapacity: Record<string, { fish: number; dredge: number }>
  hullHoldPenalty: Array<{ minCondition: number; hold: number; leakChance: number }>
  leakStamina: number
  minFishingBlocks: number
  travelOutPerUnit: number
}

export interface BalanceStamina {
  poolBase: number
  poolPerCrew: number
  haul: number
  storm: number
  nightAtSea: number
  shortProvisions: number
}

export interface BalanceProvisions {
  standard: number
  short: number
}

export interface BalanceFleet {
  size: Record<string, number>
  thresholdMin: number
  thresholdMax: number
  weatherQuality: { divisor: number; clampMin: number; clampMax: number }
  supplyBase: number
  supplyPerCatch: number
  supplyClamp: { min: number; max: number }
  noise: { min: number; max: number }
  escort: { repDivisor: number; recognitionDivisor: number; base: number }
}

export interface BalanceRecognition {
  farSortie: number
  nearSortie: number
  seasonDecay: number
}

export interface BalanceReputation {
  escortGain: number
  escortGainMax: number
  practiceGain: number
  nightAtSeaLoss: number
  nightAtSeaLossMax: number
  strandingLoss: number
  sinkingLoss: number
  gainMultiplier: { base: number; recognitionDivisor: number; assuntaPenelo: number; min: number }
  bounds: { min: number; max: number }
  respectedFloor: number
  distrustedFloor: number
  lossMax: number
  squeroPayGain: number
  squeroPayGainMax: number
  squeroStrikeLoss: number
  squeroSeizureLoss: number
  pescheriaFreshGain: number
  pescheriaPayGain: number
  pescheriaGainMax: number
  pescheriaSpoilLoss: number
  pescheriaStrikeLoss: number
  villagePaintLoss: number
  villageStrikeLoss: number
  capitaneriaInspectionDayLoss: number
  capitaneriaNoticeLead: number
  hoteliersMissedDeliveryLoss: number
  capitaneriaMissedNoticeLoss: number
}

export interface BalanceMarket {
  roundTo: number
  demand: Record<string, Record<string, number>>
  freshness: { noIce: Record<string, number>; iceBox: Record<string, number> }
  freshnessSpoiledAt: number
  spoiledMorale: number
  pescheriaDistrustedPrice: number
  buyers: Record<string, { modifier: number; limitPerDay: number; minVillageRep: number }>
  villageQuayDistrusted: number
}

export interface BalanceTourism {
  fareCoins: Record<string, number>
  ridesPerDay: number
  slateStride: number
  ridesToLearnTales: number
}

export interface BalanceEngine {
  installCost: number
  loanCreditor: string
  loanSeasons: number
  iceBoxCost: number
  iceBoxHold: number
  carefulInstallDays: number
  quickInstallDays: number
  carefulRiggingHiCost: number
  quickRiggingHiCost: number
  fuelPerBlock: number
  failureBase: number
  blocksPerUnit: number
}

export interface BalanceEconomy {
  lireRate: Record<string, number>
  livingPerSeason: Record<string, number>
  hiredSailorPerSortie: Record<string, number>
  fuelPerBlock: Record<string, number>
  overdueInterestPerSeason: number
  strikesBeforeSeizure: number
  seizureMoraleCost: number
  seizureCreditorRep: number
  credit: {
    pescheria: { limit: number; respectedLimit: number; interest: number }
    squero: { limitBase: number; limitPerRep: number; interest: number }
    partner: { limit: number; interest: number }
    bank: { limitMin: number; limitMax: number; interest: number }
  }
  advance: { pescheria: number; squero: number; partner: number; bank: number }
  bots: { minCashToTakeAdvance: number }
  capitaneria: { inspectionRiskPerSeason: number; minSortiePressure: number }
}

export interface BalanceBank {
  naturalPerSeason: number
  naturalWinter: number
  collapseThreshold: number
  collapseMultiplier: number
  fleetPressure: Record<string, number>
  practiceFleetRep: number
  practiceMoleRep: number
  practiceReleaseShare: number
  practicePressureBonus: number
}

export interface BalanceClamBeds {
  beds: Record<string, { biomass: number; species: string }>
  capacityMultiplier: number
  growthRate: number
  fleetTakePerDredge: number
  collapseFraction: number
  collapseYieldMultiplier: number
  collapseRecoveryMultiplier: number
  fleetDredges: Record<string, number>
  haul: {
    yieldPerBiomass: number
    gearWearPerHaul: number
    strictSackPenalty: number
    looseTakeMultiplier: number
  }
  price: { supplyBase: number; supplyPerDredge: number; supplyFloor: number }
  closedBed: { yieldBonus: number; capitaneriaRep: number; fineChance: number; fineCoins: number }
  conversion: { cost: number; carefulCost: number; loanAmount: number; days: number }
}

export interface BalanceBoat {
  hiWeights: { hull: number; rigging: number; sails: number; paint: number }
  wearPerSeasonIdle: Record<string, number>
  stormDamageMultiplier: Record<string, Record<string, number>>
  engineFailureBand: number
  engineFailureBase: number
  holdBand2: number
  holdBand3: number
  sinkingRefloatDebt: number
  sinkingRefloatHiloss: number
  wearPerSortie: Record<string, number>
  wearPerStrength3Card: Record<string, number>
  paintWearThreshold: number
  paintWearMultiplier: number
  winterHaulOutCountersIdleHull: boolean
}

export interface BalanceLimits {
  maxSeaBlocks: number
  maxCampaignSteps: number
  maxDayActions: number
}

export interface BalanceTargets {
  sortieLength: {
    blocksMin: number
    blocksMax: number
    haulsMin: number
    haulsMax: number
    minRate: number
    scope: string[]
  }
  era1: {
    cautiousPaysAllNotes: { min: number; max: number }
    greedySinksAtLeastOnce: { min: number; max: number }
    greedyEarnsMore: { min: number }
    cautiousRetainsMore: { min: number }
    hiRetentionCautious: { min: number }
    hiRetentionGreedy: { max: number }
    cashGapCautiousVsGreedy: { max: number }
    traditionalistHiVsGreedyHi: { min: number }
  }
  era2: {
    cautiousRepaysEngineLoan: { min: number; max: number }
  }
  era3: {
    offshoreBankDefaultFleet: { min: number; max: number }
    offshoreBankWithPractice: { min: number }
  }
  era4: {
    greedyCollapsesBed: { min: number }
    cautiousStrictSieveCollapsesBed: { max: number }
    cautiousIncomeVsGreedy: { min: number; max: number }
  }
}

export interface BalanceSquero {
  traditionalPerPoint: number
  quickPerPoint: number
  daysPerPoints: number
  hiLossPerPoints: number
  hiLossPerReplace: number
  newNet: number
  replaceThreshold: number
  replaceTo: number
  repairToThreshold: number
  typicalRepairPoints: number
  creditBase: number
  creditPerRep: number
  e4MaxPointsPerSeason: number
  eraMultiplier: Record<string, number>
  replaceCost: Record<string, number>
}

export interface BalanceRng {
  weather: unknown
  catch: unknown
  events: unknown
  market: unknown
  fleet: unknown
  interlude: unknown
  npcSails: unknown
}

export interface BalanceRoot {
  $comment: string
  version: number
  era1: BalanceEra1
  eras: BalanceErasOrder
  era2: BalanceEra2
  era3: BalanceEra3
  season: BalanceSeason
  day: BalanceDay
  storm: BalanceStorm
  travel: BalanceTravel
  catch: BalanceCatch
  zones: BalanceZones
  stamina: BalanceStamina
  provisions: BalanceProvisions
  fleet: BalanceFleet
  recognition: BalanceRecognition
  reputation: BalanceReputation
  market: BalanceMarket
  tourism: BalanceTourism
  engine: BalanceEngine
  economy: BalanceEconomy
  bank: BalanceBank
  clamBeds: BalanceClamBeds
  boat: BalanceBoat
  limits: BalanceLimits
  targets: BalanceTargets
  squero: BalanceSquero
  rng: BalanceRng
}

declare module '../../balance.json' {
  const balance: BalanceRoot
  export default balance
}
