/**
 * Unit tests for logbook store actions: early note repayment, knowledge transmission, and skipper reflections.
 */

import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from '../../src/app/store.js'

describe('Logbook Store Actions', () => {
  beforeEach(() => {
    useGameStore.getState().initGame('test-logbook', 'e1')
  })

  it('pays promissory note early when funds are sufficient', () => {
    const store = useGameStore.getState()
    const initialNotesCount = store.game.notes.length
    expect(initialNotesCount).toBeGreaterThan(0)

    const targetNote = store.game.notes[0]!
    // Grant enough cash to cover the note
    useGameStore.setState({
      game: {
        ...store.game,
        cash: targetNote.amount + 50,
      },
    })

    const initialCash = useGameStore.getState().game.cash
    const res = useGameStore.getState().payNoteEarly(targetNote.id)

    expect(res.success).toBe(true)
    const after = useGameStore.getState().game
    expect(after.cash).toBe(initialCash - targetNote.amount)
    expect(after.notes.length).toBe(initialNotesCount - 1)
    expect(after.notes.some((n) => n.id === targetNote.id)).toBe(false)

    // Confirms a log entry was appended
    expect(after.log.some((l) => l.templateKey === 'log.bepi.cambiale.paid')).toBe(true)
  })

  it('rejects early repayment when funds are insufficient', () => {
    const store = useGameStore.getState()
    const targetNote = store.game.notes[0]!

    useGameStore.setState({
      game: {
        ...store.game,
        cash: targetNote.amount - 1,
      },
    })

    const res = useGameStore.getState().payNoteEarly(targetNote.id)
    expect(res.success).toBe(false)
    expect(useGameStore.getState().game.notes.some((n) => n.id === targetNote.id)).toBe(true)
  })

  it('toggles transmission of knowledge card to heir', () => {
    const cardId = 'traditional_calafato'
    const initialTaught = useGameStore.getState().game.knowledge?.taughtToHeir ?? []
    expect(initialTaught.includes(cardId)).toBe(false)

    // First toggle: adds to heir
    useGameStore.getState().teachKnowledge(cardId)
    let currentTaught = useGameStore.getState().game.knowledge.taughtToHeir
    expect(currentTaught.includes(cardId)).toBe(true)

    // Second toggle: removes from heir
    useGameStore.getState().teachKnowledge(cardId)
    currentTaught = useGameStore.getState().game.knowledge.taughtToHeir
    expect(currentTaught.includes(cardId)).toBe(false)
  })

  it('appends skipper reflection note to ship logbook', () => {
    const noteText = 'Bora scura all’orizzonte. Abbiamo rinforzato le sartie a mano.'
    const initialLogLength = useGameStore.getState().game.log.length

    useGameStore.getState().addLogReflection(noteText)

    const afterLog = useGameStore.getState().game.log
    expect(afterLog.length).toBe(initialLogLength + 1)
    const lastEntry = afterLog[afterLog.length - 1]!
    expect(lastEntry.vars?.text).toBe(noteText)
    expect(lastEntry.owner).toBe('bepi')
    expect(lastEntry.importance).toBe(2)
  })
})
