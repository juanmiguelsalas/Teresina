/**
 * Save system types and contracts (§13.8).
 *
 * Defines versioned save envelope, slot metadata, and storage driver interface.
 */

import type { Action, EraId, GameState, Season } from '../../core/types.js'

export const CURRENT_SAVE_VERSION = 1
export const CURRENT_GAME_VERSION = '0.1.0'

export type SaveSlotId = 'auto' | 'slot_1' | 'slot_2' | 'slot_3'

export enum SlotOperation {
  Save = 'save',
  Load = 'load',
  Delete = 'delete',
}

/**
 * Top-level JSON save envelope persisted to storage.
 */
export interface SaveEnvelope {
  saveVersion: number
  gameVersion: string
  slotId: SaveSlotId
  name: string
  createdAt: string
  updatedAt: string
  seed: string
  state: GameState
  actionsSinceDawn: Action[]
}

/**
 * Lightweight slot metadata for title screen cards without parsing full game state.
 */
export interface SaveMetadata {
  slotId: SaveSlotId
  name: string
  updatedAt: string
  era: EraId
  year: number
  season: Season
  day: number
  cash: number
  boatHealth: number
  notesCount: number
}

/**
 * Storage driver abstraction: decouples file/localStorage/cloud storage.
 */
export interface StorageDriver {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
  listKeys: (prefix: string) => string[]
}
