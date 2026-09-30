/**
 * Unit tests for save system, driver, migrations, and loop orchestration (§3.4, §13.8).
 */

import { describe, expect, it } from 'vitest'
import { LocalStorageDriver } from '../../src/app/save/driver.js'
import {
  deleteSlot,
  exportSaveJson,
  importSaveJson,
  listAllSlots,
  loadFromSlot,
  saveToSlot,
} from '../../src/app/save/manager.js'
import { migrateSaveEnvelope } from '../../src/app/save/migrations.js'
import { CURRENT_SAVE_VERSION } from '../../src/app/save/types.js'
import { AppTab, DayChoice, DrawerVisibility, useGameStore } from '../../src/app/store.js'
import { createCampaignState } from '../../src/core/campaign/campaign.js'

describe('Storage driver and migration pipeline', () => {
  it('stores and retrieves data with key filtering', () => {
    const driver = new LocalStorageDriver()

    driver.setItem('teresina_save_slot_1', '{"test": 1}')
    driver.setItem('teresina_save_slot_2', '{"test": 2}')
    driver.setItem('other_key', 'irrelevant')

    expect(driver.getItem('teresina_save_slot_1')).toBe('{"test": 1}')
    expect(driver.listKeys('teresina_save_').length).toBe(2)

    driver.removeItem('teresina_save_slot_1')
    expect(driver.getItem('teresina_save_slot_1')).toBeNull()
  })

  it('migrates legacy and minimal saves to current envelope version', () => {
    const rawState = createCampaignState({
      seed: 'mig-test',
      eras: ['e1'],
      bot: 'cautious',
      years: 3,
    })

    const migrated = migrateSaveEnvelope({
      state: rawState,
    })

    expect(migrated.saveVersion).toBe(CURRENT_SAVE_VERSION)
    expect(migrated.slotId).toBe('auto')
    expect(migrated.actionsSinceDawn).toEqual([])
    expect(migrated.state.date.year).toBe(1948)
  })

  it('rejects corrupt save structures', () => {
    expect(() => migrateSaveEnvelope(null)).toThrow()
    expect(() => migrateSaveEnvelope({ noStateHere: true })).toThrow()
  })
})

describe('Save Manager operations', () => {
  it('saves and loads slot with accurate metadata', () => {
    const driver = new LocalStorageDriver()
    const state = createCampaignState({
      seed: 'manager-test',
      eras: ['e1'],
      bot: 'cautious',
      years: 3,
    })

    state.cash = 142
    saveToSlot(driver, 'slot_1', 'Family Voyage', state, [{ type: 'HAUL' }])

    const loaded = loadFromSlot(driver, 'slot_1')
    expect(loaded).not.toBeNull()
    expect(loaded?.name).toBe('Family Voyage')
    expect(loaded?.state.cash).toBe(142)
    expect(loaded?.actionsSinceDawn.length).toBe(1)

    const metas = listAllSlots(driver)
    expect(metas.length).toBe(1)
    expect(metas[0]?.name).toBe('Family Voyage')
    expect(metas[0]?.cash).toBe(142)
    expect(metas[0]?.slotId).toBe('slot_1')
  })

  it('exports and imports JSON save envelopes', () => {
    const driver = new LocalStorageDriver()
    const state = createCampaignState({
      seed: 'export-test',
      eras: ['e1'],
      bot: 'cautious',
      years: 3,
    })

    saveToSlot(driver, 'slot_2', 'Exportable', state)
    const jsonStr = exportSaveJson(driver, 'slot_2')
    expect(jsonStr).not.toBeNull()

    const imported = importSaveJson(driver, jsonStr!, 'slot_3')
    expect(imported.slotId).toBe('slot_3')

    const reloaded = loadFromSlot(driver, 'slot_3')
    expect(reloaded?.slotId).toBe('slot_3')
  })

  it('deletes slots cleanly', () => {
    const driver = new LocalStorageDriver()
    const state = createCampaignState({
      seed: 'del-test',
      eras: ['e1'],
      bot: 'cautious',
      years: 3,
    })

    saveToSlot(driver, 'slot_1', 'To Delete', state)
    expect(loadFromSlot(driver, 'slot_1')).not.toBeNull()

    deleteSlot(driver, 'slot_1')
    expect(loadFromSlot(driver, 'slot_1')).toBeNull()
  })
})

describe('GameStore autosave and mid-sortie resume', () => {
  it('creates dawn autosave and tracks actionsSinceDawn', () => {
    useGameStore.getState().initGame('resume-test', 'e1')

    const metas = useGameStore.getState().getSlotMetas()
    const autoMeta = metas.find((m) => m.slotId === 'auto')
    expect(autoMeta).toBeDefined()

    // Dispatch decisions
    useGameStore.getState().decideDay(DayChoice.Sea)
    useGameStore.getState().prepSortie({
      zone: 'sotto_costa',
      crew: ['bepi', 'nina'],
      paired: false,
      provisions: 'standard',
      fuel: 0,
    })

    const inFlightState = useGameStore.getState()
    expect(inFlightState.actionsSinceDawn.length).toBe(2)

    // Save manually to slot 1
    useGameStore.getState().saveGame('slot_1', 'Mid-Sortie Save')

    // Simulate reloading the slot
    const loaded = useGameStore.getState().loadGame('slot_1')
    expect(loaded).toBe(true)

    const resumedState = useGameStore.getState()
    expect(resumedState.game.phase).toBe('sea')
    expect(resumedState.actionsSinceDawn.length).toBe(2)
  })

  it('manages save modal visibility and title navigation', () => {
    useGameStore.getState().initGame('modal-test', 'e1')
    expect(useGameStore.getState().saveModalOpen).toBe(false)

    useGameStore.getState().setSaveModal(DrawerVisibility.Open)
    expect(useGameStore.getState().saveModalOpen).toBe(true)

    useGameStore.getState().returnToTitle()
    expect(useGameStore.getState().activeTab).toBe(AppTab.Title)
    expect(useGameStore.getState().saveModalOpen).toBe(false)
  })
})
