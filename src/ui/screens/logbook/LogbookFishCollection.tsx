/**
 * LogbookFishCollection: Treatise on Adriatic marine fauna and catch registry.
 * Displays all 14 fish and shellfish species with biological, culinary and commercial data.
 */

import type { GameState, SpeciesId } from '../../../core/types.js'
import type { TranslationDictionary } from '../../../i18n/types.js'
import { SPECIES } from '../../../core/sea/catch.js'
import { FishArtSvg, FishSvgSize } from '../../components/svg/FishArtSvg.js'
import { Card, CardTone, Chip, ChipTone, Icon } from '../../components/kit.js'
import { getSpeciesName, type Language } from '../../../i18n/index.js'

export interface LogbookFishCollectionProps {
  readonly game: GameState
  readonly strings: TranslationDictionary
  readonly language: Language
}

const TRIVIA_MAP: Record<SpeciesId, string> = {
  mixed_fish:
    'Pesce minuto di paranza: saraghina, paganelli e menole per il tradizionale fritto o brodetto.',
  anchovy:
    'I pregiati sardoni dell’Adriatico, pescati a notte con le reti volanti o al largo a mezz’acqua.',
  sardine:
    'Le celebri sarde romagnole, unte d’olio e arrostite sulle gratelle all’aperto lungo il porto-canale.',
  cuttlefish:
    'Seppie di primavera che accostano nei bassifondi per deporre; ottime in umido coi piselli.',
  mantis_shrimp:
    'Le canocchie di fango: carapace tenero e polpa dolcissima, anima dei brodetti marinari.',
  red_mullet:
    'Triglie di scoglio e di fango con caratteristici barbigli; pesce nobile della cucina adriatica.',
  hake: 'Naselli d’alto mare pescati nei fondali freddi al largo; carni bianche e digeribili.',
  musky_octopus:
    'Moscardini dei fondali costieri; cotti a fuoco lento nel tegame di coccio coi pomodorini.',
  squid: 'Calamari pelagici cacciatori; carni sode e pregiate sui banchi del mercato di Bellaria.',
  prawn:
    'Mazzancolle dell’Adriatico striate; crostaceo d’alto rango ricercato dai grandi alberghi.',
  sole: 'Sogliole finissime dei banchi sabbiosi; regina delle tavole romagnole alla griglia con pangrattato.',
  turbot:
    'Il rombo chiodato: re indiscusso dei fondali aperti, preda più preziosa di tutta la flotta.',
  striped_venus:
    'Poverazze e lupini: le almejas tradizionali pescate sui banchi di sabbia sottocosta.',
  smooth_clam: 'Fasolari dei banchi profondi; valve lisce e pesanti, sapore intenso e salmastro.',
}

export function LogbookFishCollection({
  game,
  strings,
  language,
}: LogbookFishCollectionProps): JSX.Element {
  const t = strings.logbook.speciesCollection

  // Set of species currently caught or held
  const caughtSpeciesSet = new Set<SpeciesId>()

  for (const crate of game.catchStore) {
    caughtSpeciesSet.add(crate.species)
  }

  if (game.sortie) {
    for (const crate of game.sortie.hold) {
      caughtSpeciesSet.add(crate.species)
    }
  }

  const allSpeciesList = Object.values(SPECIES)
  const caughtCount = allSpeciesList.filter((s) => caughtSpeciesSet.has(s.id)).length

  return (
    <div className="stack" data-testid="fish-collection">
      {/* Overview Banner */}
      <Card tone={CardTone.Raised} className="p-space-md">
        <div className="flex flex-wrap items-center justify-between gap-space-md">
          <div className="stack gap-space-xs">
            <h2 className="heading-3 flex items-center gap-space-sm text-primary">
              <Icon name="water" className="text-[28px]" />
              {t.title}
            </h2>
            <p className="muted text-sm max-w-xl">{t.subtitle}</p>
          </div>

          <div className="flex items-center gap-space-md rounded-lg border border-outline-variant/50 bg-surface-container p-space-sm font-mono text-sm">
            <span className="text-secondary">{t.totalDiscovered}</span>
            <span className="text-lg font-bold text-primary">
              {caughtCount} / {allSpeciesList.length}
            </span>
          </div>
        </div>
      </Card>

      {/* Species Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
        {allSpeciesList.map((species) => {
          const isCaught = caughtSpeciesSet.has(species.id)
          const trivia = TRIVIA_MAP[species.id]

          return (
            <Card
              key={species.id}
              tone={isCaught ? CardTone.Raised : CardTone.Plain}
              className="flex flex-col justify-between p-space-md transition-colors hover:border-primary/50"
            >
              <div className="stack gap-space-sm">
                {/* Header row: Species names and Status */}
                <div className="flex items-start justify-between gap-space-xs">
                  <div>
                    <h3 className="heading-4 font-bold text-on-surface capitalize">
                      {getSpeciesName(language, species.id)}
                    </h3>
                    <p className="text-xs text-outline italic">{species.nameEn}</p>
                  </div>

                  <Chip
                    tone={isCaught ? ChipTone.Teal : ChipTone.Neutral}
                    className="text-xs font-semibold"
                  >
                    {isCaught ? t.statusCaught : t.statusUnseen}
                  </Chip>
                </div>

                {/* SVG Visual Presentation */}
                <div className="my-space-xs flex items-center justify-center rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-space-sm text-primary">
                  <FishArtSvg
                    speciesId={species.id}
                    size={FishSvgSize.Large}
                    className={isCaught ? 'opacity-100' : 'opacity-40 grayscale'}
                  />
                </div>

                {/* Trophy Specimen Record */}
                {game.speciesRecords?.[species.id] && (
                  <div className="flex items-center justify-between rounded bg-surface-container px-space-sm py-space-xs text-xs font-mono text-tertiary">
                    <span className="flex items-center gap-space-xs font-semibold">
                      <Icon name="military_tech" className="text-[16px]" />
                      Record
                    </span>
                    <span>
                      {game.speciesRecords[species.id]?.maxWeightKg} kg (
                      {game.speciesRecords[species.id]?.year})
                    </span>
                  </div>
                )}

                {/* Historical Marine Note */}
                <p className="text-xs leading-relaxed text-secondary italic">«{trivia}»</p>
              </div>

              {/* Bottom metadata tags */}
              <div className="mt-space-md flex flex-wrap items-center justify-between border-t border-outline-variant/30 pt-space-xs text-xs font-mono">
                <div className="flex items-center gap-space-xs text-outline">
                  <span>{t.zoneLabel}</span>
                  <span className="font-bold text-on-surface uppercase">
                    {species.zones.join(', ')}
                  </span>
                </div>

                <div className="flex items-center gap-space-xs">
                  <span className="text-secondary">{t.valueLabel}</span>
                  <span className="font-bold text-primary">
                    {species.baseValue} {strings.common.coins}
                  </span>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
