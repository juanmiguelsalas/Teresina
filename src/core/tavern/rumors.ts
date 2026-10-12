/**
 * Port-side tavern rumor engine for the Osteria dei Pescatori.
 * Offers weather warnings, fish school intelligence, and harbor trade hints.
 */

import type { EraId, Season } from '../types.js'

export enum RumorCategory {
  Weather = 'weather',
  Swarm = 'swarm',
  Market = 'market',
}

export interface TavernRumor {
  id: string
  category: RumorCategory
  text: string
  costLiras: number
}

const WINE_JUG_COST_LIRAS = 35

const RUMORS_BY_CATEGORY: Record<RumorCategory, readonly string[]> = {
  [RumorCategory.Weather]: [
    'I vecchi dicono che quando la Garbina soffia all’alba, il mare monta in furia prima di mezzogiorno.',
    'Se le rondini di mare volano basse sui moli, la Bora sta calando dalla Dalmazia.',
    'La nebbia di levante si alzerà stanotte: navigare a vista lungo i bassifondi sarà un azzardo.',
  ],
  [RumorCategory.Swarm]: [
    'Una paranza di Cesenatico ha trovato banchi fittissimi di canocchie sui fanghi al largo.',
    'Le seppie stanno accostando sui bassifondi sabbiosi: calare le reti verso riva porterà copiosi lotti.',
    'I sardoni nuotano compatti a mezz’acqua verso la fossa d’alto mare.',
  ],
  [RumorCategory.Market]: [
    'I grandi alberghi di Bellaria cercano rombi chiodati e triglie fresche; pagheranno fior di quattrini.',
    'Il mercato all’asta di Rimini ha poco pescato oggi: chi sbarca prima otterrà il prezzo migliore.',
    'Le pescherie del borgo chiedono fritto misto minuto per i turisti della domenica.',
  ],
}

/**
 * Generates available tavern rumors for current port visit.
 */
export function getDailyRumors(season: Season, era: EraId): readonly TavernRumor[] {
  const rumors: TavernRumor[] = []
  const categories = [RumorCategory.Weather, RumorCategory.Swarm, RumorCategory.Market]

  for (let i = 0; i < categories.length; i++) {
    const cat = categories[i]!
    const pool = RUMORS_BY_CATEGORY[cat]
    const idx = (season.length + era.length + i) % pool.length
    const text = pool[idx] ?? pool[0]!

    rumors.push({
      id: `rumor_${cat}_${i}`,
      category: cat,
      text,
      costLiras: WINE_JUG_COST_LIRAS,
    })
  }

  return rumors
}
