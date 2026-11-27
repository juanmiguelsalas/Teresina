/**
 * Save manager operations (§3.4, §13.8).
 *
 * Coordinates slot serialization, dawn autosaves, JSON import/export,
 * and slot metadata extraction.
 */

import { migrateSaveEnvelope } from './migrations.js'
import {
  CURRENT_GAME_VERSION,
  CURRENT_SAVE_VERSION,
  type SaveEnvelope,
  type SaveMetadata,
  type SaveSlotId,
  type StorageDriver,
} from './types.js'
import type { Action, GameState } from '../../core/types.js'

const SAVE_KEY_PREFIX = 'teresina_save_'

function slotStorageKey(slotId: SaveSlotId): string {
  return `${SAVE_KEY_PREFIX}${slotId}`
}

/**
 * Extracts compact slot metadata from full envelope without state overhead.
 */
export function extractMeta(envelope: SaveEnvelope): SaveMetadata {
  const { state } = envelope
  const conditionAverage = Math.round(
    (state.boat.condition.hull +
      state.boat.condition.rigging +
      state.boat.condition.sails +
      state.boat.condition.gear) /
      4,
  )

  return {
    slotId: envelope.slotId,
    name: envelope.name,
    updatedAt: envelope.updatedAt,
    era: state.era,
    year: state.date.year,
    season: state.date.season,
    day: state.date.day,
    cash: state.cash,
    boatHealth: conditionAverage,
    notesCount: state.notes.length,
  }
}

/**
 * Persists a game snapshot to a designated slot.
 */
export function saveToSlot(
  driver: StorageDriver,
  slotId: SaveSlotId,
  name: string,
  state: GameState,
  actionsSinceDawn: Action[] = [],
): SaveEnvelope {
  const key = slotStorageKey(slotId)
  const now = new Date().toISOString()
  const existingRaw = driver.getItem(key)
  let createdAt = now

  if (existingRaw) {
    try {
      const existing = JSON.parse(existingRaw) as Partial<SaveEnvelope>
      if (existing.createdAt) {
        createdAt = existing.createdAt
      }
    } catch {
      // Ignore corrupted metadata.
    }
  }

  const envelope: SaveEnvelope = {
    saveVersion: CURRENT_SAVE_VERSION,
    gameVersion: CURRENT_GAME_VERSION,
    slotId,
    name,
    createdAt,
    updatedAt: now,
    seed: state.seed,
    state,
    actionsSinceDawn,
  }

  driver.setItem(key, JSON.stringify(envelope))
  return envelope
}

/**
 * Loads and migrates a save envelope from the specified slot.
 */
export function loadFromSlot(driver: StorageDriver, slotId: SaveSlotId): SaveEnvelope | null {
  const key = slotStorageKey(slotId)
  const raw = driver.getItem(key)

  if (!raw) {
    return null
  }

  try {
    const parsed = JSON.parse(raw) as unknown
    return migrateSaveEnvelope(parsed)
  } catch (err) {
    // A corrupt save must not look like an empty slot: surface it so the
    // player can be told, while still returning null to keep callers safe.
    console.error(`loadFromSlot: slot "${slotId}" is corrupt and could not be loaded`, err)
    return null
  }
}

/**
 * Deletes a save slot from the driver.
 */
export function deleteSlot(driver: StorageDriver, slotId: SaveSlotId): void {
  const key = slotStorageKey(slotId)
  driver.removeItem(key)
}

/**
 * Lists all existing save slots with their metadata.
 */
export function listAllSlots(driver: StorageDriver): SaveMetadata[] {
  const keys = driver.listKeys(SAVE_KEY_PREFIX)
  const results: SaveMetadata[] = []

  for (const key of keys) {
    const raw = driver.getItem(key)
    if (!raw) {
      continue
    }

    try {
      const parsed = JSON.parse(raw) as unknown
      const envelope = migrateSaveEnvelope(parsed)
      results.push(extractMeta(envelope))
    } catch {
      continue
    }
  }

  return results.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/**
 * Exports a save envelope as a formatted JSON string.
 */
export function exportSaveJson(driver: StorageDriver, slotId: SaveSlotId): string | null {
  const envelope = loadFromSlot(driver, slotId)
  if (!envelope) {
    return null
  }

  return JSON.stringify(envelope, null, 2)
}

/**
 * Imports a JSON string and saves it into a target slot.
 */
export function importSaveJson(
  driver: StorageDriver,
  jsonString: string,
  targetSlot: SaveSlotId,
): SaveEnvelope {
  const parsed = JSON.parse(jsonString) as unknown
  const migrated = migrateSaveEnvelope(parsed)

  migrated.slotId = targetSlot
  migrated.updatedAt = new Date().toISOString()

  driver.setItem(slotStorageKey(targetSlot), JSON.stringify(migrated))
  return migrated
}
