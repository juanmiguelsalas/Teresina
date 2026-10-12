import { describe, expect, it } from 'vitest'
import knowledgeData from '../../content/rules/knowledge.json' with { type: 'json' }
import passengersData from '../../content/rules/passengers.json' with { type: 'json' }
import logbookData from '../../content/rules/logbook.json' with { type: 'json' }
import { eventsFileForEra } from '../../src/core/events/engine.js'

describe('Content Catalogs', () => {
  it('loads 24 knowledge cards per §9.3', () => {
    const cards = knowledgeData.cards
    expect(Object.keys(cards)).toHaveLength(24)

    expect(cards.chioggia_blood.name).toBe('Chioggia Blood')
    expect(cards.dove_and_angel.name).toBe('The Dove and the Angel')
    expect(cards.read_the_bora.name).toBe('Read the Bora')
    expect(cards.storm_sense.name).toBe('Storm Sense')
    expect(cards.doubt.type).toBe('burden')
    expect(cards.grief.type).toBe('burden')
  })

  it('loads 10 passenger cards per §9.5', () => {
    const passengers = passengersData.passengers
    expect(Object.keys(passengers)).toHaveLength(10)

    expect(passengers.seasick_child.goodChoice).toBeDefined()
    expect(passengers.photographer.goodChoice).toBeDefined()
    expect(passengers.honeymooners.goodChoice).toBeDefined()
    expect(passengers.german_family.goodChoice).toBeDefined()
  })

  it('loads logbook templates per §8.3 and §9.7', () => {
    const templates = logbookData.templates
    expect(Object.keys(templates).length).toBeGreaterThanOrEqual(20)

    expect(templates['log.bepi.sortie.good']).toContain('{date}')
    expect(templates['log.nina.sortie.good']).toContain('{income}')
    expect(templates['log.ivo.sortie.dredge']).toContain('{sacks}')
    expect(templates['log.marta.epilogue.restoration']).toContain('{date}')
  })

  it('routes multi-era event files correctly', () => {
    const e1 = eventsFileForEra('e1')
    const e2 = eventsFileForEra('e2')
    const e3 = eventsFileForEra('e3')
    const e4 = eventsFileForEra('e4')
    const epilogue = eventsFileForEra('epilogue')

    expect(e1.story.some((s) => s.id === 'e1_arrival_week')).toBe(true)
    expect(e2.story.some((s) => s.id === 'e2_engine')).toBe(true)
    expect(e3.story.some((s) => s.id === 'e3_radio_offer')).toBe(true)
    expect(e4.story.some((s) => s.id === 'e4_conversion')).toBe(true)
    expect(epilogue.story.some((s) => s.id === 'epilogue_museum_arrival')).toBe(true)
  })
})
