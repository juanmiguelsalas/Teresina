import { describe, expect, it } from 'vitest'
import {
  acceptContract,
  ContractStatus,
  ContractType,
  createContract,
  getRepTier,
  recordProgress,
  ReputationTier,
  settleContract,
  tickContractDay,
} from '../../src/core/contracts/factionContracts.js'

describe('faction contracts and reputation tiers', () => {
  it('maps reputation scores to discrete standing tiers', () => {
    expect(getRepTier(20)).toBe(ReputationTier.Distrusted)
    expect(getRepTier(29)).toBe(ReputationTier.Distrusted)
    expect(getRepTier(30)).toBe(ReputationTier.Neutral)
    expect(getRepTier(50)).toBe(ReputationTier.Neutral)
    expect(getRepTier(70)).toBe(ReputationTier.Respected)
    expect(getRepTier(84)).toBe(ReputationTier.Respected)
    expect(getRepTier(85)).toBe(ReputationTier.Honored)
    expect(getRepTier(100)).toBe(ReputationTier.Honored)
  })

  it('handles complete contract lifecycle from acceptance to settlement', () => {
    const contract = createContract(
      'sole_quota',
      'pescheria',
      ContractType.FishQuota,
      5,
      10, // deposit
      35, // reward
      3,  // days
    )

    const accepted = acceptContract(contract, 50)
    expect(accepted.cashDelta).toBe(-10)
    expect(accepted.contract.status).toBe(ContractStatus.Active)

    const inProgress = recordProgress(accepted.contract, 3)
    expect(inProgress.status).toBe(ContractStatus.Active)
    expect(inProgress.currentProgress).toBe(3)

    const completed = recordProgress(inProgress, 2)
    expect(completed.status).toBe(ContractStatus.Completed)
    expect(completed.currentProgress).toBe(5)

    const settlement = settleContract(completed)
    expect(settlement.status).toBe(ContractStatus.Completed)
    expect(settlement.cashDelta).toBe(45) // 35 reward + 10 returned deposit
    expect(settlement.repDelta).toBe(6)
  })

  it('applies dual penalty (forfeited deposit + rep loss) when contract expires', () => {
    const contract = createContract(
      'squero_salvage',
      'squero',
      ContractType.Salvage,
      2,
      15, // deposit
      50, // reward
      2,  // days
    )

    const accepted = acceptContract(contract, 20)
    expect(accepted.cashDelta).toBe(-15)

    let current = tickContractDay(accepted.contract)
    expect(current.status).toBe(ContractStatus.Active)
    expect(current.daysRemaining).toBe(1)

    current = tickContractDay(current)
    expect(current.status).toBe(ContractStatus.Failed)
    expect(current.daysRemaining).toBe(0)

    const settlement = settleContract(current)
    expect(settlement.status).toBe(ContractStatus.Failed)
    expect(settlement.cashDelta).toBe(0) // Deposit is NOT refunded
    expect(settlement.repDelta).toBe(-8) // Reputation drops
  })
})
