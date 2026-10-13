/**
 * Unit tests for the i18n localization system.
 */

import { describe, expect, it } from 'vitest'
import eventsE1 from '../../content/rules/events-e1.json' with { type: 'json' }
import eventsE2 from '../../content/rules/events-e2.json' with { type: 'json' }
import eventsE3 from '../../content/rules/events-e3.json' with { type: 'json' }
import eventsE4 from '../../content/rules/events-e4.json' with { type: 'json' }
import eventsEpilogue from '../../content/rules/events-epilogue.json' with { type: 'json' }
import { getEventNarrative } from '../../src/i18n/eventTexts.js'
import { getCatalog, Language, translate } from '../../src/i18n/index.js'
import { en } from '../../src/i18n/translations/en.js'
import { it as itCatalog } from '../../src/i18n/translations/it.js'
import { es } from '../../src/i18n/translations/es.js'

describe('i18n catalogs and translation engine', () => {
  it('loads dictionaries for all supported languages', () => {
    expect(getCatalog(Language.EN)).toBe(en)
    expect(getCatalog(Language.IT)).toBe(itCatalog)
    expect(getCatalog(Language.ES)).toBe(es)
  })

  it('translates nested paths across languages', () => {
    expect(translate(Language.EN, 'common.seasons.spring')).toBe('Spring')
    expect(translate(Language.IT, 'common.seasons.spring')).toBe('Primavera')
    expect(translate(Language.ES, 'common.seasons.spring')).toBe('Primavera')

    expect(translate(Language.EN, 'dawn.title')).toContain('Alba')
    expect(translate(Language.IT, 'dawn.title')).toContain('Risveglio al Portocanale')
    expect(translate(Language.ES, 'dawn.title')).toContain('Amanecer en el Portocanale')
  })

  it('interpolates parameters correctly', () => {
    const textEn = translate(Language.EN, 'prep.travelCost')
    expect(textEn).toBe('Travel cost:')

    const custom = translate(Language.EN, 'osteria.title', { foo: 'bar' })
    expect(custom).toBe('Osteria dei Pescatori')
  })

  it('interpolates %{key} placeholders from the catalogs and leaves unknown ones intact', () => {
    // Catalog placeholder, migrated to the %{key} scheme.
    expect(translate(Language.EN, 'logbook.today.hotelContractsDesc', { count: 3 })).toBe(
      '3 active supply contracts in Bellaria.',
    )

    // A key no param fills must survive verbatim so a missing value is visible,
    // not silently blank.
    expect(translate(Language.EN, 'logbook.today.hotelContractsDesc')).toContain('%{count}')
  })

  it('falls back to English when a key is absent', () => {
    const fallback = translate(Language.ES, 'nonexistent.key.test')
    expect(fallback).toBe('nonexistent.key.test')
  })

  it('contains matching keys in Italian and Spanish catalogs for all common phases', () => {
    const phases = [
      'dawn',
      'forecast',
      'prep',
      'sea',
      'market',
      'land',
      'settlement',
      'night',
    ] as const

    for (const phase of phases) {
      expect(en.common.phases[phase]).toBeDefined()
      expect(itCatalog.common.phases[phase]).toBeDefined()
      expect(es.common.phases[phase]).toBeDefined()
    }
  })

  it('contains matching weather card descriptions for all weather.json cards', () => {
    const weatherKeys = [
      'maestrale_1',
      'maestrale_2',
      'bonaccia',
      'scirocco_1',
      'scirocco_2',
      'scirocco_3',
      'bora_1',
      'bora_2',
      'bora_3',
      'garbino_1',
      'garbino_2',
      'garbino_3',
      'fog',
      'squall',
      'clearing',
    ]

    for (const key of weatherKeys) {
      expect(en.weather[key]).toBeDefined()
      expect(itCatalog.weather[key]).toBeDefined()
      expect(es.weather[key]).toBeDefined()
    }
  })

  it('matches all 14 species from species.json across catalogs', () => {
    const speciesKeys = [
      'mixed_fish',
      'anchovy',
      'sardine',
      'cuttlefish',
      'mantis_shrimp',
      'red_mullet',
      'hake',
      'musky_octopus',
      'squid',
      'prawn',
      'sole',
      'turbot',
      'striped_venus',
      'smooth_clam',
    ]

    for (const key of speciesKeys) {
      expect(en.species[key]).toBeDefined()
      expect(itCatalog.species[key]).toBeDefined()
      expect(es.species[key]).toBeDefined()
      expect(en.species[key]?.name.length).toBeGreaterThan(0)
      expect(itCatalog.species[key]?.name.length).toBeGreaterThan(0)
      expect(es.species[key]?.name.length).toBeGreaterThan(0)
    }
  })

  it('corrects Italian groundLabel away from fondotinta', () => {
    // The label lives in the lab the screen draws; the old `sea.groundLabel`
    // it was written against had no reader and was removed.
    expect(itCatalog.navalLab.groundLabel).not.toContain('Fondotinta')
    expect(itCatalog.navalLab.groundLabel).toBe('Fondale')
  })

  it('corrects Spanish bepis_bank away from robo', () => {
    expect(es.knowledge.bepis_bank).toBeDefined()
    expect(es.knowledge.bepis_bank?.effect).not.toContain('robo')
  })

  it('matches all 24 knowledge cards across catalogs', () => {
    const cardKeys = Object.keys(en.knowledge)
    expect(cardKeys.length).toBe(24)

    for (const key of cardKeys) {
      const enCard = en.knowledge[key]
      const itCard = itCatalog.knowledge[key]
      const esCard = es.knowledge[key]

      expect(enCard).toBeDefined()
      expect(itCard).toBeDefined()
      expect(esCard).toBeDefined()
      expect(enCard?.name.length).toBeGreaterThan(0)
      expect(itCard?.name.length).toBeGreaterThan(0)
      expect(esCard?.name.length).toBeGreaterThan(0)
      expect(enCard?.desc.length).toBeGreaterThan(0)
      expect(itCard?.desc.length).toBeGreaterThan(0)
      expect(esCard?.desc.length).toBeGreaterThan(0)
      expect(enCard?.effect.length).toBeGreaterThan(0)
      expect(itCard?.effect.length).toBeGreaterThan(0)
      expect(esCard?.effect.length).toBeGreaterThan(0)
    }
  })

  it('matches all 10 passenger cards across catalogs', () => {
    const passengerKeys = Object.keys(en.passengers)
    expect(passengerKeys.length).toBe(10)

    for (const key of passengerKeys) {
      const enPass = en.passengers[key]
      const itPass = itCatalog.passengers[key]
      const esPass = es.passengers[key]

      expect(enPass).toBeDefined()
      expect(itPass).toBeDefined()
      expect(esPass).toBeDefined()
      expect(enPass?.title.length).toBeGreaterThan(0)
      expect(itPass?.title.length).toBeGreaterThan(0)
      expect(esPass?.title.length).toBeGreaterThan(0)
      expect(enPass?.prompt.length).toBeGreaterThan(0)
      expect(itPass?.prompt.length).toBeGreaterThan(0)
      expect(esPass?.prompt.length).toBeGreaterThan(0)
      expect(enPass?.goodChoice.length).toBeGreaterThan(0)
      expect(itPass?.goodChoice.length).toBeGreaterThan(0)
      expect(esPass?.goodChoice.length).toBeGreaterThan(0)
      expect(enPass?.badChoice.length).toBeGreaterThan(0)
      expect(itPass?.badChoice.length).toBeGreaterThan(0)
      expect(esPass?.badChoice.length).toBeGreaterThan(0)
    }
  })

  it('contains fleet signals and buyers across all catalogs', () => {
    const signalKeys = ['canalSails', 'mostOut', 'boldOnly', 'oldMenOsteria'] as const
    for (const key of signalKeys) {
      expect(en.dawn.fleetSignals[key]).toBeDefined()
      expect(itCatalog.dawn.fleetSignals[key]).toBeDefined()
      expect(es.dawn.fleetSignals[key]).toBeDefined()
    }

    const buyerKeys = ['pescheria', 'quay', 'trattoria', 'hotel', 'wholesaler'] as const
    for (const key of buyerKeys) {
      expect(en.market.buyers[key]).toBeDefined()
      expect(itCatalog.market.buyers[key]).toBeDefined()
      expect(es.market.buyers[key]).toBeDefined()
    }
  })
})

describe('shared chrome strings (audit #11)', () => {
  const CHROME_PATHS = [
    'nav.eras.prologue',
    'nav.eras.e1',
    'nav.eras.e2',
    'nav.eras.e3',
    'nav.eras.e4',
    'nav.eras.epilogue',
    'nav.region',
    'footer.colophon',
    'footer.registry',
    'title.eyebrow',
    'title.caption',
    'title.erasHeading',
    'title.eraSelected',
    'title.eraAvailable',
    'art.alts.titleHero',
    'art.alts.prepSailing',
    'art.alts.prepPaired',
    'art.alts.night',
    'art.alts.blessing',
    'art.alts.harbor',
    'art.alts.seaSailing',
    'art.alts.seaStorm',
    'art.alts.seaPaired',
  ]

  it.each(CHROME_PATHS)('%s exists in every language', (path) => {
    for (const lang of [Language.EN, Language.IT, Language.ES]) {
      const text = translate(lang, path)

      expect(text, `${lang}:${path}`).not.toBe(path)
      expect(text.length).toBeGreaterThan(0)
    }
  })

  it('translates the region instead of reusing the Italian text', () => {
    const it_ = translate(Language.IT, 'nav.region')

    expect(translate(Language.EN, 'nav.region')).not.toBe(it_)
    expect(translate(Language.ES, 'nav.region')).not.toBe(it_)
  })
})

describe('extended screens localization', () => {
  it('contains complete prologue, harbor, squero, sailEditor, navalLab, handover, epilogue in all catalogs', () => {
    for (const catalog of [en, itCatalog, es]) {
      // Validate prologue
      expect(catalog.prologue.title.length).toBeGreaterThan(0)
      expect(catalog.prologue.takeCommand.length).toBeGreaterThan(0)
      expect(catalog.prologue.specs.keel.length).toBeGreaterThan(0)

      // Validate harbor
      expect(catalog.harbor.title.length).toBeGreaterThan(0)
      expect(catalog.harbor.landmarks.market.name.length).toBeGreaterThan(0)
      expect(catalog.harbor.landmarks.squero.name.length).toBeGreaterThan(0)
      expect(catalog.harbor.landmarks.home.name.length).toBeGreaterThan(0)
      expect(catalog.harbor.landmarks.tavern.name.length).toBeGreaterThan(0)

      // Validate squero
      expect(catalog.squero.boatTitle.length).toBeGreaterThan(0)
      expect(catalog.squero.tabs.blueprint.length).toBeGreaterThan(0)
      expect(catalog.squero.tabs.repairs.length).toBeGreaterThan(0)
      expect(catalog.squero.tabs.log.length).toBeGreaterThan(0)

      // Validate sail editor
      expect(catalog.sailEditor.title.length).toBeGreaterThan(0)
      expect(catalog.sailEditor.step1Title.length).toBeGreaterThan(0)
      expect(catalog.sailEditor.applyBtn.length).toBeGreaterThan(0)

      // Validate naval lab
      expect(catalog.navalLab.simulatorTitle.length).toBeGreaterThan(0)
      expect(catalog.navalLab.eras.e1.title.length).toBeGreaterThan(0)
      expect(catalog.navalLab.eras.e4.title.length).toBeGreaterThan(0)

      // Validate handover
      expect(catalog.handover.kicker.length).toBeGreaterThan(0)
      expect(catalog.handover.sailNewEra.length).toBeGreaterThan(0)

      // Validate epilogue
      expect(catalog.epilogue.title.length).toBeGreaterThan(0)
      expect(catalog.epilogue.returnTitleBtn.length).toBeGreaterThan(0)

      // Validate event modal
      expect(catalog.eventModal.passChoice.length).toBeGreaterThan(0)
      expect(catalog.eventModal.storyKind.length).toBeGreaterThan(0)
    }
  })
})

interface EventDef {
  id: string
  choices?: { id: string }[]
}

// Collect all events from a parsed rules file
function parseEvents(fileData: Record<string, unknown>): EventDef[] {
  const list: EventDef[] = []

  if (Array.isArray(fileData.story)) {
    list.push(...(fileData.story as EventDef[]))
  }

  if (Array.isArray(fileData.calendar)) {
    list.push(...(fileData.calendar as EventDef[]))
  }

  const randomObj = fileData.random as { table?: EventDef[] } | undefined
  if (Array.isArray(randomObj?.table)) {
    list.push(...randomObj.table)
  }

  const condObj = fileData.conditional as { table?: EventDef[] } | undefined
  if (Array.isArray(condObj?.table)) {
    list.push(...condObj.table)
  }

  return list
}

describe('narrative events localization', () => {
  const allEvents: EventDef[] = [
    ...parseEvents(eventsE1),
    ...parseEvents(eventsE2),
    ...parseEvents(eventsE3),
    ...parseEvents(eventsE4),
    ...parseEvents(eventsEpilogue),
  ]

  it('contains all 60 historical events across all eras', () => {
    expect(allEvents.length).toBe(60)
  })

  it('provides complete narrative and choices in IT, ES, and EN for every event', () => {
    const langs = [Language.IT, Language.ES, Language.EN]

    for (const event of allEvents) {
      for (const lang of langs) {
        const narrative = getEventNarrative(event.id, lang)

        expect(narrative, `Missing narrative for ${event.id} in ${lang}`).not.toBeNull()
        expect(narrative?.title.length).toBeGreaterThan(0)
        expect(narrative?.text.length).toBeGreaterThan(0)

        if (event.choices) {
          for (const choice of event.choices) {
            const choiceText = narrative?.choices[choice.id]
            expect(
              choiceText,
              `Missing choice ${choice.id} for ${event.id} in ${lang}`,
            ).toBeDefined()
            expect(choiceText?.length).toBeGreaterThan(0)
          }
        }
      }
    }
  })
})
