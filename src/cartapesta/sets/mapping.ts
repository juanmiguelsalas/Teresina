/**
 * Which set is on the table.
 *
 * A "set" is one physical diorama arrangement: the title table, the dawn
 * window, the sea, the market stall. The mapping is a pure function of the
 * store's active tab and the current day phase, so it is unit-testable without
 * a renderer.
 */

export type SetId =
  | 'title'
  | 'prologue'
  | 'dawn'
  | 'prep'
  | 'sea'
  | 'harbor'
  | 'market'
  | 'squero'
  | 'charter'
  | 'settlement'
  | 'logbook'
  | 'handover'
  | 'epilogue'
  | 'tavern'
  | 'event'
  | 'drawer'
  | 'settings'

/** AppTab string values (kept as literals to avoid importing the store). */
export type TabId =
  | 'title'
  | 'game'
  | 'prologue'
  | 'squero'
  | 'harbor'
  | 'charter'
  | 'seatable'
  | 'saileditor'
  | 'settlement'
  | 'logbook'
  | 'lab'
  | 'handover'
  | 'epilogue'

export function setFor(tab: TabId, phase: string): SetId {
  switch (tab) {
    case 'title':
      return 'title'
    case 'prologue':
      return 'prologue'
    case 'squero':
    case 'saileditor':
    case 'lab':
      return 'squero'
    case 'harbor':
      return 'harbor'
    case 'charter':
      return 'charter'
    case 'settlement':
      return 'settlement'
    case 'logbook':
      return 'logbook'
    case 'handover':
      return 'handover'
    case 'epilogue':
      return 'epilogue'
    case 'seatable':
    case 'game':
    default:
      return setForPhase(phase)
  }
}

function setForPhase(phase: string): SetId {
  switch (phase) {
    case 'prep':
      return 'prep'
    case 'sea':
      return 'sea'
    case 'market':
      return 'market'
    case 'land':
      return 'harbor'
    case 'night':
    case 'settlement':
      return 'settlement'
    case 'dawn':
    case 'forecast':
    case 'decide':
    default:
      return 'dawn'
  }
}
