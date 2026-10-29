/**
 * Which scene belongs on stage.
 *
 * The tab decides the place; the phase decides the moment. A screen that has
 * no animated counterpart — the logbook, the charter, the settings — asks for
 * nothing and the stage goes dark.
 */

import { AppTab } from '../../app/store.js'
import type { Phase } from '../../core/types.js'
import type { SceneId } from '../runtime/Scene.js'

export function sceneForState(activeTab: AppTab, phase: Phase): SceneId | null {
  switch (activeTab) {
    case AppTab.Title:
      return 'title'
    case AppTab.Harbor:
      return 'harbor'
    case AppTab.Squero:
    case AppTab.SailEditor:
    case AppTab.Lab:
      return 'squero'
    case AppTab.Settlement:
      return 'settlement'
    case AppTab.Epilogue:
      return 'epilogue'
    case AppTab.Prologue:
      return 'squero'
    case AppTab.Handover:
      return 'epilogue'
    case AppTab.Charter:
    case AppTab.Logbook:
      return null
    case AppTab.Game:
    case AppTab.SeaTable:
    default:
      break
  }

  switch (phase) {
    case 'dawn':
    case 'forecast':
    case 'decide':
      return 'dawn'
    case 'prep':
      return 'prep'
    case 'sea':
      return 'sea'
    case 'market':
      return 'market'
    case 'land':
      return 'land'
    case 'evening':
    case 'night':
      return 'night'
    case 'settlement':
      return 'settlement'
    case 'handover':
      return null
    case 'epilogue':
      return 'epilogue'
    default:
      return null
  }
}
