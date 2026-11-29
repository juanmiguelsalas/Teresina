/**
 * Save schema migration pipeline (§13.8).
 *
 * Sequentially upgrades legacy save envelopes to CURRENT_SAVE_VERSION.
 */

import { CURRENT_GAME_VERSION, CURRENT_SAVE_VERSION, type SaveEnvelope } from './types.js'
import { validateGameState } from './validation.js'
import type { GameState, WorkshopEntry } from '../../core/types.js'

/**
 * v1 → v2: enriches a legacy game state with the fields GameState added for
 * the durable workshop and ashore-action logs, so old saves load without
 * reading `undefined`. Every upgrade step here must be defensive: it runs on
 * JSON of unknown age, possibly hand-edited or imported.
 */
function migrateV1ToV2(envelope: SaveEnvelope): SaveEnvelope {
  const state = envelope.state as Partial<GameState>
  const legacy = { ...envelope.state } as GameState

  // Empty register: the workshop history accrues from live yard work, and the
  // ashore log is pure session chrome, so `[]` is the honest default for both.
  legacy.workshopLog = Array.isArray(state.workshopLog) ? state.workshopLog : []
  legacy.landLog = Array.isArray(state.landLog) ? state.landLog : []

  return { ...envelope, state: legacy }
}

/**
 * v2 → v3: the register stopped storing prose and started storing catalog keys.
 *
 * A v2 entry's `date`/`place`/`text` were rendered Italian lines with no key
 * behind them, so there is nothing to translate them *from*: they move to
 * `legacy` verbatim and keep reading as the day they were written. An entry that
 * already carries a key or a legacy block is passed through untouched, so this
 * step is safe to run on a half-migrated or hand-edited log.
 */
function migrateV2ToV3(envelope: SaveEnvelope): SaveEnvelope {
  const state = envelope.state as Partial<GameState>
  const log: unknown[] = Array.isArray(state.workshopLog) ? state.workshopLog : []

  const upgraded = log.map((raw): WorkshopEntry => {
    const entry = (raw ?? {}) as WorkshopEntry & { date?: string; place?: string; text?: string }

    if (entry.textKey || entry.legacy) {
      return entry
    }

    const { date, place, text, ...rest } = entry
    return {
      ...rest,
      legacy: { date: date ?? '', place: place ?? '', text: text ?? '' },
    }
  })

  return { ...envelope, state: { ...envelope.state, workshopLog: upgraded } as GameState }
}

/**
 * Validates and upgrades any parsed save data to the current envelope standard.
 * Always validates the final state, even for current-version saves.
 */
export function migrateSaveEnvelope(data: unknown): SaveEnvelope {
  if (!data || typeof data !== 'object') {
    throw new Error('Save migration error: raw data is not a valid object')
  }

  const candidate = data as Partial<SaveEnvelope>

  if (!candidate.state || typeof candidate.state !== 'object') {
    throw new Error('Save migration error: candidate missing game state')
  }

  let envelope: SaveEnvelope = {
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

  // Migrations chain here. Each step upgrades one version explicitly, so a
  // v1 save passes through every missing step in order.
  if (envelope.saveVersion < 2) {
    envelope = migrateV1ToV2(envelope)
    envelope.saveVersion = 2
  }

  if (envelope.saveVersion < 3) {
    envelope = migrateV2ToV3(envelope)
    envelope.saveVersion = 3
  }

  envelope.saveVersion = CURRENT_SAVE_VERSION

  // Always validate the final state, even for current-version saves.
  // This catches corrupted or malicious saves that happen to have the right version number.
  validateGameState(envelope.state)

  return envelope
}
