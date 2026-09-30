import { describe, expect, it } from 'vitest'
import knowledgeData from '../../content/rules/knowledge.json' with { type: 'json' }
import passengersData from '../../content/rules/passengers.json' with { type: 'json' }
import logbookData from '../../content/rules/logbook.json' with { type: 'json' }
import { eventsFileForEra } from '../../src/core/events/engine.js'
import { PALETTE, getPaletteColor, getPaletteHex } from '../../src/render/pixi/palette.js'
import { SailRenderer } from '../../src/render/pixi/SailRenderer.js'
import { BoatRenderer } from '../../src/render/pixi/BoatRenderer.js'
import type { BoatState, SailDesign } from '../../src/core/types.js'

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

describe('Pixi Visual Renderers', () => {
  it('contains the closed 12-color palette per §10.2', () => {
    expect(Object.keys(PALETTE)).toHaveLength(12)
    expect(getPaletteHex('ochre')).toBe('#c8902e')
    expect(getPaletteHex('brick_red')).toBe('#9e3b26')
    expect(getPaletteColor('pitch_black')).toBe(0x1e1b18)
  })

  it('renders a procedural sail container', () => {
    const design: SailDesign = {
      baseColor: 'ochre',
      pattern: 'bands_2',
      patternColor: 'brick_red',
      symbol: 'sun_wheel',
      symbolColor: 'pitch_black',
      symbolPosition: 'center',
    }

    const sail = SailRenderer.renderSail({
      design,
      corners: [
        { x: 0, y: 0 },
        { x: 50, y: -200 },
        { x: 250, y: -250 },
        { x: 200, y: 0 },
      ],
      billowOffset: 5,
    })

    expect(sail).toBeDefined()
    expect(sail.children.length).toBeGreaterThan(0)
  })

  it('renders the 14-layer boat container', () => {
    const boat: BoatState = {
      condition: { hull: 80, rigging: 75, sails: 80, paint: 70, gear: 80, engine: 100 },
      hi: { hull: 90, rigging: 85, sails: 90, paint: 90 },
      hold: 8,
      hasEngine: true,
      hasIceBox: false,
      hasRadio: false,
      gearType: 'net',
      fiberglass: false,
      syntheticSails: false,
    }
    const sails: SailDesign = {
      baseColor: 'ochre',
      pattern: 'bands_3',
      patternColor: 'brick_red',
      symbol: 'star',
      symbolColor: 'pitch_black',
      symbolPosition: 'center',
    }

    const boatContainer = BoatRenderer.renderBoat({
      boat,
      sails,
      scars: [
        {
          id: 'scar_1',
          era: 'e1',
          date: { year: 1948, season: 'autumn', day: 10 },
          component: 'hull',
          region: 2,
          cause: 'storm',
          severity: 'minor',
          repair: 'traditional',
          logRef: 'log_1',
        },
      ],
      era: 'e2',
      time: 1.5,
      windStrength: 2,
    })

    expect(boatContainer).toBeDefined()
    expect(boatContainer.children.length).toBeGreaterThan(0)
  })
})
