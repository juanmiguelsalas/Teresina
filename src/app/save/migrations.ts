/**
 * Save schema migration pipeline (§13.8).
 *
 * Sequentially upgrades legacy save envelopes to CURRENT_SAVE_VERSION.
 */

import { CURRENT_GAME_VERSION, CURRENT_SAVE_VERSION, type SaveEnvelope } from './types.js'

/**
 * Validates and upgrades any parsed save data to the current envelope standard.
 */
export function migrateSaveEnvelope(data: unknown): SaveEnvelope {
  if (!data || typeof data !== 'object') {
    throw new Error('Save migration error: raw data is not a valid object')
  }

  const candidate = data as Partial<SaveEnvelope>

  if (!candidate.state || typeof candidate.state !== 'object') {
    throw new Error('Save migration error: candidate missing game state')
  }

  const envelope: SaveEnvelope = {
    saveVersion: candidate.saveVersion ?? 1,
    gameVersion: candidate.gameVersion ?? CURRENT_GAME_VERSION,
    slotId: candidate.slotId ?? 'auto',
    name: candidate.name ?? 'Restored Save',
    createdAt: candidate.createdAt ?? new Date().toISOString(),
    updatedAt: candidate.updatedAt ?? new Date().toISOString(),
    seed: candidate.seed ?? candidate.state.seed ?? 'teresina-seed',
    state: candidate.state,
    actionsSinceDawn: candidate.actionsSinceDawn ?? [],
  }

  // Future migrations chain here:
  // if (envelope.saveVersion === 1) {
  //   envelope = migrateV1ToV2(envelope)
  // }

  envelope.saveVersion = CURRENT_SAVE_VERSION
  return envelope
}
