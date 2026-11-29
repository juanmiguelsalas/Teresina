/**
 * Save manager operations (§3.4, §13.8).
 *
 * Coordinates slot serialization, dawn autosaves, JSON import/export,
 * and slot metadata extraction.
 */

import { migrateSaveEnvelope } from './migrations.js'
import { validateGameState } from './validation.js'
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

// Debounce configuration: batch rapid saves within this window.
const SAVE_DEBOUNCE_MS = 50

interface PendingSave {
  driver: StorageDriver
  slotId: SaveSlotId
  name: string
  state: GameState
  actionsSinceDawn: Action[]
  resolve: (envelope: SaveEnvelope) => void
  reject: (err: Error) => void
}

const pendingSaves = new Map<SaveSlotId, PendingSave>()
let debounceTimer: ReturnType<typeof setTimeout> | null = null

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

function flushPendingSaves(): void {
  debounceTimer = null
  for (const pending of pendingSaves.values()) {
    const { driver, slotId, name, state, actionsSinceDawn, resolve, reject } = pending
    try {
      const envelope = doSaveToSlot(driver, slotId, name, state, actionsSinceDawn)
      resolve(envelope)
    } catch (err) {
      reject(err instanceof Error ? err : new Error(String(err)))
    }
  }
  pendingSaves.clear()
}

/**
 * Persists a game snapshot to a designated slot.
 * Uses a short debounce to batch rapid autosaves (e.g. end-of-day transitions).
 */
export function saveToSlot(
  driver: StorageDriver,
  slotId: SaveSlotId,
  name: string,
  state: GameState,
  actionsSinceDawn: Action[] = [],
): Promise<SaveEnvelope> {
  return new Promise((resolve, reject) => {
    pendingSaves.set(slotId, { driver, slotId, name, state, actionsSinceDawn, resolve, reject })
    if (debounceTimer === null) {
      debounceTimer = setTimeout(flushPendingSaves, SAVE_DEBOUNCE_MS)
    }
  })
}

/**
 * Synchronous version of saveToSlot for cases where debouncing is not desired
 * (e.g. explicit user save, export).
 */
export function saveToSlotSync(
  driver: StorageDriver,
  slotId: SaveSlotId,
  name: string,
  state: GameState,
  actionsSinceDawn: Action[] = [],
): SaveEnvelope {
  // Cancel any pending debounced save for this slot to avoid double-writing.
  pendingSaves.delete(slotId)
  if (pendingSaves.size === 0 && debounceTimer !== null) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  return doSaveToSlot(driver, slotId, name, state, actionsSinceDawn)
}

function doSaveToSlot(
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
 * Result of loading a save slot.
 */
export interface LoadSlotResult {
  /** The loaded envelope, if successful. */
  envelope: SaveEnvelope | null
  /** Error code if loading failed. */
  error: 'corrupt' | 'validation_failed' | null
}

/**
 * Loads and migrates a save envelope from the specified slot.
 * Distinguishes between empty slot, corrupt data, and validation failure.
 */
export function loadFromSlot(driver: StorageDriver, slotId: SaveSlotId): LoadSlotResult {
  const key = slotStorageKey(slotId)
  const raw = driver.getItem(key)

  if (!raw) {
    return { envelope: null, error: null }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (err) {
    console.error(`loadFromSlot: slot "${slotId}" contains invalid JSON`, err)
    return { envelope: null, error: 'corrupt' }
  }

  try {
    const envelope = migrateSaveEnvelope(parsed)
    // Validate the migrated state
    validateGameState(envelope.state)
    return { envelope, error: null }
  } catch (err) {
    console.error(`loadFromSlot: slot "${slotId}" failed validation`, err)
    return { envelope: null, error: 'validation_failed' }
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
  const result = loadFromSlot(driver, slotId)
  if (!result.envelope) {
    return null
  }

  return JSON.stringify(result.envelope, null, 2)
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
