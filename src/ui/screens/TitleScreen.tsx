/**
 * Title screen — redesigned hero.
 *
 * Staggered maritime hero: animated title, era dossiers that pop in,
 * saved registers with lift cards, and the animated sea stage behind.
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import type { EraId } from '../../core/types.js'
import type { SaveSlotId } from '../../app/save/types.js'
import { useTranslation } from '../../i18n/index.js'
import {
  AnimatedButton,
  AnimatedChip,
  AnimatedSectionLabel,
  ButtonSize,
  ButtonVariant,
  Card,
  CardTone,
  ChipTone,
  Icon,
  Reveal,
  Select,
} from '../components/kit.js'
import { GameStageSvg } from '../components/GameStageSvg.js'

const DEFAULT_SEED = 'teresina-1948'

const ERA_IDS: Exclude<EraId, 'prologue' | 'epilogue'>[] = ['e1', 'e2', 'e3', 'e4']

export function TitleScreen(): JSX.Element {
  const initGame = useGameStore((s) => s.initGame)
  const loadGame = useGameStore((s) => s.loadGame)
  const getSlotMetas = useGameStore((s) => s.getSlotMetas)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

  const [seedInput, setSeedInput] = useState<string>(DEFAULT_SEED)
  const [selectedEra, setSelectedEra] = useState<EraId>('e1')
  const [showNewGame, setShowNewGame] = useState<boolean>(false)

  // Read the slots once per mount: parsing every save on every render was
  // pointless work the title screen never depends on.
  const [metas] = useState(() => getSlotMetas())
  const latestSave = metas[0]

  const handleContinue = (): void => {
    if (latestSave) {
      loadGame(latestSave.slotId)
      return
    }
    initGame(DEFAULT_SEED, 'e1')
  }

  const handleStartNew = (): void => {
    initGame(seedInput.trim() || DEFAULT_SEED, selectedEra)
  }

  const handleLoadSlot = (slotId: SaveSlotId): void => {
    loadGame(slotId)
  }

  return (
    <div className="stack gap-space-xl">
      {/* Hero */}
      <section className="grid items-center gap-space-xl lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <figure className="relative m-0 mx-auto w-full max-w-4xl float">
          <GameStageSvg scene="title" caption={strings.title.caption} />
          <figcaption className="plate-caption">{strings.title.caption}</figcaption>
        </figure>

        <Reveal className="stack gap-space-lg">
          <div className="ent-fade-up" style={{ animationDelay: '60ms' }}>
            <p className="kicker flex items-center gap-space-xs">
              <Icon name="sailing" className="text-[16px]" />
              {strings.title.eyebrow}
            </p>
            <h1 className="ent-scale-in display" style={{ animationDelay: '140ms' }}>
              TERESINA
            </h1>
            <blockquote
              className="ent-fade-up quote m-0 text-xl"
              style={{ animationDelay: '220ms' }}
            >
              “{strings.title.tagline}”
            </blockquote>
          </div>

          <div
            className="flex flex-wrap gap-space-md ent-fade-up"
            style={{ animationDelay: '300ms' }}
          >
            <AnimatedButton
              size={ButtonSize.Large}
              icon="play_arrow"
              variant={ButtonVariant.Primary}
              onClick={handleContinue}
            >
              {latestSave
                ? `${strings.title.continueGame} (${latestSave.era.toUpperCase()} ${latestSave.year})`
                : strings.title.startGame}
            </AnimatedButton>

            <AnimatedButton
              variant={ButtonVariant.Secondary}
              size={ButtonSize.Large}
              icon="add"
              aria-expanded={showNewGame}
              onClick={() => setShowNewGame(!showNewGame)}
            >
              {strings.title.newLineage}
            </AnimatedButton>

            <AnimatedButton
              variant={ButtonVariant.Ghost}
              size={ButtonSize.Large}
              icon="history_edu"
              onClick={() => setActiveTab(AppTab.Prologue)}
            >
              {strings.nav.prologue}
            </AnimatedButton>
          </div>
        </Reveal>

        {/* New lineage */}
        {showNewGame && (
          <Card tone={CardTone.Raised} className="ent-scale-in">
            <AnimatedSectionLabel icon="edit" children={strings.title.configureVoyage} delay={60} />
            <div className="grid-cards-2 ent-fade-up" style={{ animationDelay: '140ms' }}>
              <div>
                <label className="field-label" htmlFor="seed">
                  {strings.title.worldSeed}
                </label>
                <input
                  id="seed"
                  type="text"
                  className="field"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="era">
                  {strings.title.openingEra}
                </label>
                <Select
                  id="era"
                  value={selectedEra}
                  onChange={(e) => setSelectedEra(e.target.value as EraId)}
                >
                  {ERA_IDS.map((id) => (
                    <option key={id} value={id}>
                      {strings.title.eras[id]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <AnimatedButton className="mt-space-md" onClick={handleStartNew}>
              {strings.title.launchLineage}
            </AnimatedButton>
          </Card>
        )}

        {/* Era dossiers */}
        <section className="stack ent-fade-up" style={{ animationDelay: '300ms' }}>
          <AnimatedSectionLabel
            icon="history_edu"
            children={strings.title.erasHeading}
            delay={60}
          />

          <Reveal className="grid-cards-3">
            {ERA_IDS.map((id) => {
              const isSelected = selectedEra === id

              return (
                <button
                  key={id}
                  type="button"
                  className="card-interactive lift"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedEra(id)
                    setShowNewGame(true)
                  }}
                >
                  <span className="row mb-space-sm">
                    <span className="kicker">{id.toUpperCase()}</span>
                    <AnimatedChip tone={isSelected ? ChipTone.Solid : ChipTone.Neutral} delay={40}>
                      {isSelected ? strings.title.eraSelected : strings.title.eraAvailable}
                    </AnimatedChip>
                  </span>
                  <span className="block font-grotesk text-lg font-bold">
                    {strings.title.eras[id]}
                  </span>
                </button>
              )
            })}
          </Reveal>
        </section>

        {/* Saved registers */}
        {metas.length > 0 && (
          <section className="stack ent-fade-up" style={{ animationDelay: '420ms' }}>
            <div className="row border-b border-outline-variant/60 pb-space-sm">
              <h2 className="heading-3 flex items-center gap-space-sm">
                <Icon name="menu_book" className="text-primary" />
                {strings.title.savedLineages}
              </h2>
              <span className="section-label">{metas.length}</span>
            </div>

            <Reveal>
              {metas.map((meta) => {
                const seasonName = strings.common.seasons[meta.season] ?? meta.season

                return (
                  <div key={meta.slotId} className="card row lift">
                    <div className="flex items-center gap-space-md">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-lowest text-primary glow-navy">
                        <Icon name="anchor" />
                      </div>
                      <div>
                        <p className="font-grotesk font-bold">{meta.name}</p>
                        <p className="muted">
                          {meta.era.toUpperCase()} · {strings.common.year} {meta.year} ·{' '}
                          {seasonName} {strings.common.day} {meta.day}
                        </p>
                        <p className="muted num">
                          {meta.cash} {strings.common.coins} • {meta.boatHealth}%
                        </p>
                      </div>
                    </div>

                    <AnimatedButton
                      size={ButtonSize.Small}
                      icon="arrow_forward"
                      variant={ButtonVariant.Secondary}
                      onClick={() => handleLoadSlot(meta.slotId)}
                    >
                      {strings.common.load}
                    </AnimatedButton>
                  </div>
                )
              })}
            </Reveal>
          </section>
        )}
      </section>
    </div>
  )
}
