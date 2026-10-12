/**
 * Faction contracts and reputation standing tier system.
 * Manages contracts for Pescheria, Squero, Capitaneria, Hoteliers, Fleet, and Village.
 */

import type { Faction } from '../types.js'

export enum ContractType {
  FishQuota = 'fish_quota',
  Salvage = 'salvage',
  Inspection = 'inspection',
  ClamSupply = 'clam_supply',
}

export enum ContractStatus {
  Available = 'available',
  Active = 'active',
  Completed = 'completed',
  Failed = 'failed',
}

export enum ReputationTier {
  Distrusted = 'distrusted',
  Neutral = 'neutral',
  Respected = 'respected',
  Honored = 'honored',
}

export interface FactionContract {
  readonly id: string
  readonly faction: Faction
  readonly type: ContractType
  readonly titleKey: string
  readonly targetCount: number
  readonly currentProgress: number
  readonly depositCoins: number
  readonly rewardCoins: number
  readonly repReward: number
  readonly repPenalty: number
  readonly deadlineDays: number
  readonly daysRemaining: number
  readonly status: ContractStatus
}

export interface ContractResolution {
  readonly status: ContractStatus
  readonly cashDelta: number
  readonly repDelta: number
}

const TIER_DISTRUSTED_MAX = 29
const TIER_NEUTRAL_MAX = 69
const TIER_RESPECTED_MAX = 84

/**
 * Maps numerical reputation into discrete standing tiers.
 */
export function getRepTier(reputation: number): ReputationTier {
  if (reputation <= TIER_DISTRUSTED_MAX) {
    return ReputationTier.Distrusted
  }

  if (reputation <= TIER_NEUTRAL_MAX) {
    return ReputationTier.Neutral
  }

  if (reputation <= TIER_RESPECTED_MAX) {
    return ReputationTier.Respected
  }

  return ReputationTier.Honored
}

/**
 * Creates a new faction contract specification.
 */
export function createContract(
  id: string,
  faction: Faction,
  type: ContractType,
  targetCount: number,
  depositCoins: number,
  rewardCoins: number,
  deadlineDays: number,
): FactionContract {
  return {
    id,
    faction,
    type,
    titleKey: `contract_${id}`,
    targetCount,
    currentProgress: 0,
    depositCoins,
    rewardCoins,
    repReward: 6,
    repPenalty: 8,
    deadlineDays,
    daysRemaining: deadlineDays,
    status: ContractStatus.Available,
  }
}

/**
 * Accepts an available contract and locks in the security deposit.
 */
export function acceptContract(
  contract: FactionContract,
  availableCash: number,
): { contract: FactionContract; cashDelta: number } {
  if (contract.status !== ContractStatus.Available) {
    throw new Error('Contract is not available for acceptance')
  }

  if (availableCash < contract.depositCoins) {
    throw new Error('Insufficient cash for contract deposit')
  }

  const updated: FactionContract = {
    ...contract,
    status: ContractStatus.Active,
  }

  return {
    contract: updated,
    cashDelta: -contract.depositCoins,
  }
}

/**
 * Increments contract progress (e.g. landed fish or recovered gear).
 */
export function recordProgress(
  contract: FactionContract,
  addedCount: number,
): FactionContract {
  if (contract.status !== ContractStatus.Active) {
    return contract
  }

  const nextProgress = Math.min(contract.targetCount, contract.currentProgress + addedCount)
  const isFinished = nextProgress >= contract.targetCount

  return {
    ...contract,
    currentProgress: nextProgress,
    status: isFinished ? ContractStatus.Completed : ContractStatus.Active,
  }
}

/**
 * Advances contract time by one day, failing overdue active tasks.
 */
export function tickContractDay(contract: FactionContract): FactionContract {
  if (contract.status !== ContractStatus.Active) {
    return contract
  }

  const nextRemaining = contract.daysRemaining - 1
  if (nextRemaining <= 0 && contract.currentProgress < contract.targetCount) {
    return {
      ...contract,
      daysRemaining: 0,
      status: ContractStatus.Failed,
    }
  }

  return {
    ...contract,
    daysRemaining: nextRemaining,
  }
}

/**
 * Settles contract on finish or failure:
 * - On success: returns deposit + reward + rep gain.
 * - On failure: forfeits deposit (0 returned) + applies direct rep penalty.
 */
export function settleContract(contract: FactionContract): ContractResolution {
  if (contract.status === ContractStatus.Completed) {
    return {
      status: ContractStatus.Completed,
      cashDelta: contract.rewardCoins + contract.depositCoins,
      repDelta: contract.repReward,
    }
  }

  if (contract.status === ContractStatus.Failed) {
    return {
      status: ContractStatus.Failed,
      cashDelta: 0,
      repDelta: -contract.repPenalty,
    }
  }

  return {
    status: contract.status,
    cashDelta: 0,
    repDelta: 0,
  }
}
