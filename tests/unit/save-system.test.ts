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
  saveToSlotSync,
} from '../../src/app/save/manager.js'
import { migrateSaveEnvelope } from '../../src/app/save/migrations.js'
import { CURRENT_SAVE_VERSION } from '../../src/app/save/types.js'
import { AppTab, DayChoice, DrawerVisibility, ShipPart, useGameStore } from '../../src/app/store.js'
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

  it('migrates a v1 save without workshopLog/landLog to the current version with empty defaults', () => {
    // A pre-v2 campaign state: no durable logs exist as fields yet.
    const legacyState = {
      ...createCampaignState({ seed: 'legacy', eras: ['e1'], bot: 'cautious', years: 3 }),
      workshopLog: undefined,
      landLog: undefined,
    }

    const migrated = migrateSaveEnvelope({
      saveVersion: 1,
      state: legacyState,
    })

    expect(migrated.saveVersion).toBe(CURRENT_SAVE_VERSION)
    expect(migrated.state.workshopLog).toEqual([])
    expect(migrated.state.landLog).toEqual([])
  })

  it('touches nothing in an already-current save', () => {
    const rawState = createCampaignState({
      seed: 'current-version',
      eras: ['e1'],
      bot: 'cautious',
      years: 3,
    })
    rawState.workshopLog = [
      {
        id: 'kept-entry',
        textKey: 'squero.workshop.repairOnCredit',
        params: { mode: 'traditional', points: 10, component: 'HULL' },
        placeKey: 'squero.yards.bellaria',
        season: 'spring',
        year: 1948,
        creditCoins: 15,
      },
    ]

    const migrated = migrateSaveEnvelope({
      saveVersion: CURRENT_SAVE_VERSION,
      state: rawState,
    })

    expect(migrated.state.workshopLog).toEqual(rawState.workshopLog)
    expect(migrated.state.landLog).toEqual([])
  })

  it('keeps a v2 register entry verbatim as legacy prose instead of dropping it', () => {
    // A v2 entry was a rendered Italian line with no key behind it, so there is
    // nothing to translate it from: the migration must preserve it as history.
    const legacyState: Record<string, unknown> = {
      ...createCampaignState({ seed: 'legacy-register', eras: ['e1'], bot: 'cautious', years: 3 }),
      workshopLog: [
        {
          id: 'v2-entry',
          date: 'spring 1948',
          place: 'Squero Bellaria',
          text: 'Riparazione a credito (traditional): +10% a HULL.',
          creditCoins: 15,
        },
      ],
    }

    const migrated = migrateSaveEnvelope({ saveVersion: 2, state: legacyState })

    expect(migrated.saveVersion).toBe(CURRENT_SAVE_VERSION)
    expect(migrated.state.workshopLog).toEqual([
      {
        id: 'v2-entry',
        creditCoins: 15,
        legacy: {
          date: 'spring 1948',
          place: 'Squero Bellaria',
          text: 'Riparazione a credito (traditional): +10% a HULL.',
        },
      },
    ])
  })
})

describe('Save Manager operations', () => {
  it('saves and loads slot with accurate metadata', async () => {
    const driver = new LocalStorageDriver()
    const state = createCampaignState({
      seed: 'manager-test',
      eras: ['e1'],
      bot: 'cautious',
      years: 3,
    })

    state.cash = 142
    await saveToSlot(driver, 'slot_1', 'Family Voyage', state, [{ type: 'HAUL' }])

    const loaded = loadFromSlot(driver, 'slot_1')
    expect(loaded.envelope).not.toBeNull()
    expect(loaded.envelope?.name).toBe('Family Voyage')
    expect(loaded.envelope?.state.cash).toBe(142)
    expect(loaded.envelope?.actionsSinceDawn.length).toBe(1)

    const metas = listAllSlots(driver)
    expect(metas.length).toBe(1)
    expect(metas[0]?.name).toBe('Family Voyage')
    expect(metas[0]?.cash).toBe(142)
    expect(metas[0]?.slotId).toBe('slot_1')
  })

  it('exports and imports JSON save envelopes', async () => {
    const driver = new LocalStorageDriver()
    const state = createCampaignState({
      seed: 'export-test',
      eras: ['e1'],
      bot: 'cautious',
      years: 3,
    })

    await saveToSlot(driver, 'slot_2', 'Exportable', state)
    const jsonStr = exportSaveJson(driver, 'slot_2')
    expect(jsonStr).not.toBeNull()

    const imported = importSaveJson(driver, jsonStr!, 'slot_3')
    expect(imported.slotId).toBe('slot_3')

    const reloaded = loadFromSlot(driver, 'slot_3')
    expect(reloaded.envelope?.slotId).toBe('slot_3')
  })

  it('deletes slots cleanly', () => {
    const driver = new LocalStorageDriver()
    const state = createCampaignState({
      seed: 'del-test',
      eras: ['e1'],
      bot: 'cautious',
      years: 3,
    })

    saveToSlotSync(driver, 'slot_1', 'To Delete', state)
    expect(loadFromSlot(driver, 'slot_1').envelope).not.toBeNull()

    deleteSlot(driver, 'slot_1')
    expect(loadFromSlot(driver, 'slot_1').envelope).toBeNull()
  })
})

describe('GameStore autosave and mid-sortie resume', () => {
  it('creates dawn autosave and tracks actionsSinceDawn', async () => {
    useGameStore.getState().initGame('resume-test', 'e1')

    // Wait for debounced autosave to complete (debounce is 50ms, give it some margin)
    await new Promise((r) => setTimeout(r, 200))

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

  it('persists workshop log entries across saveGame/loadGame', () => {
    useGameStore.getState().initGame('workshop-persist-test', 'e1')

    // The two prologue register entries are seeded because createCampaignState
    // starts the register empty.
    const seeded = useGameStore.getState().game.workshopLog
    expect(seeded.map((e) => e.id)).toEqual(['init-1952', 'init-1948'])

    // One yard action prepends onto the register via the single
    // withWorkshopEntry path — exactly what the prologue seed must preserve.
    const repaired = useGameStore.getState().repairPart(ShipPart.Gear, 12)
    expect(repaired).toBe(true)

    const beforeSave = useGameStore.getState().game.workshopLog
    expect(beforeSave.length).toBe(3)
    expect(beforeSave[0]?.placeKey).toBe('squero.yards.bellaria')
    expect(beforeSave[0]?.costCoins).toBe(12)

    useGameStore.getState().saveGame('slot_1', 'Workshop Register Save')
    useGameStore.getState().loadGame('slot_1')

    const afterLoad = useGameStore.getState().game.workshopLog
    expect(afterLoad.length).toBe(3)
    expect(afterLoad).toEqual(beforeSave)
  })
})
