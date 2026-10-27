/**
 * Title screen (Stitch: "Title Screen — TERESINA 1952").
 *
 * Hero engraving, campaign actions, era dossiers, saved registers.
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import type { EraId } from '../../core/types.js'
import type { SaveSlotId } from '../../app/save/types.js'
import { useTranslation } from '../../i18n/index.js'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  Select,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'
import { PixiCanvas } from '../pixi/PixiCanvas.js'
import { PixiGameSync } from '../pixi/sync/GameStateSync.js'

const DEFAULT_SEED = 'teresina-1948'
const TITLE_HERO_IMAGE_SRC = '/assets/illustrations/bragozzo_teresina_alba_1952.webp'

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
        <div className="canvas-viewport relative">
          <PixiCanvas className="absolute inset-0" priority />
          <figure className="plate m-0 max-w-2xl aspect-plate w-full mx-auto relative z-10">
            <img
              src={TITLE_HERO_IMAGE_SRC}
              alt={strings.art.alts.titleHero}
              className="plate-img"
              {...PLATE_IMG_PROPS}
            />
            <figcaption className="plate-caption">{strings.title.caption}</figcaption>
          </figure>
        </div>

        <PixiGameSync />

        <div className="stack gap-space-lg">
          <p className="kicker flex items-center gap-space-xs">
            <Icon name="sailing" className="text-[16px]" />
            {strings.title.eyebrow}
          </p>
          <h1 className="display">TERESINA</h1>
          <blockquote className="quote m-0 text-xl">“{strings.title.tagline}”</blockquote>

          <div className="flex flex-wrap gap-space-md">
            <Button size={ButtonSize.Large} icon="play_arrow" onClick={handleContinue}>
              {latestSave
                ? `${strings.title.continueGame} (${latestSave.era.toUpperCase()} ${latestSave.year})`
                : strings.title.startGame}
            </Button>

            <Button
              variant={ButtonVariant.Secondary}
              size={ButtonSize.Large}
              icon="add"
              aria-expanded={showNewGame}
              onClick={() => setShowNewGame(!showNewGame)}
            >
              {strings.title.newLineage}
            </Button>

            <Button
              variant={ButtonVariant.Ghost}
              size={ButtonSize.Large}
              icon="history_edu"
              onClick={() => setActiveTab(AppTab.Prologue)}
            >
              {strings.nav.prologue}
            </Button>
          </div>
        </div>
      </section>

      {/* New lineage */}
      {showNewGame && (
        <Card tone={CardTone.Raised}>
          <h2 className="section-label mb-space-md">{strings.title.configureVoyage}</h2>
          <div className="grid-cards-2">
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

          <Button className="mt-space-md" onClick={handleStartNew}>
            {strings.title.launchLineage}
          </Button>
        </Card>
      )}

      {/* Era dossiers */}
      <section className="stack">
        <h2 className="section-heading">
          <Icon name="history_edu" className="text-primary" />
          {strings.title.erasHeading}
        </h2>

        <div className="grid-cards-3">
          {ERA_IDS.map((id) => {
            const isSelected = selectedEra === id

            return (
              <button
                key={id}
                type="button"
                className="card-interactive"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedEra(id)
                  setShowNewGame(true)
                }}
              >
                <span className="row mb-space-sm">
                  <span className="kicker">{id.toUpperCase()}</span>
                  <Chip tone={isSelected ? ChipTone.Solid : ChipTone.Neutral}>
                    {isSelected ? strings.title.eraSelected : strings.title.eraAvailable}
                  </Chip>
                </span>
                <span className="block font-grotesk text-lg font-bold">
                  {strings.title.eras[id]}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Saved registers */}
      {metas.length > 0 && (
        <section className="stack">
          <div className="row border-b border-outline-variant/60 pb-space-sm">
            <h2 className="heading-3 flex items-center gap-space-sm">
              <Icon name="menu_book" className="text-primary" />
              {strings.title.savedLineages}
            </h2>
            <span className="section-label">{metas.length}</span>
          </div>

          {metas.map((meta) => {
            const seasonName = strings.common.seasons[meta.season] ?? meta.season

            return (
              <div key={meta.slotId} className="card row">
                <div className="flex items-center gap-space-md">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-lowest text-primary">
                    <Icon name="anchor" />
                  </div>
                  <div>
                    <p className="font-grotesk font-bold">{meta.name}</p>
                    <p className="muted">
                      {meta.era.toUpperCase()} · {strings.common.year} {meta.year} · {seasonName}{' '}
                      {strings.common.day} {meta.day}
                    </p>
                    <p className="muted num">
                      {meta.cash} {strings.common.coins} • {meta.boatHealth}%
                    </p>
                  </div>
                </div>

                <Button
                  size={ButtonSize.Small}
                  icon="arrow_forward"
                  onClick={() => handleLoadSlot(meta.slotId)}
                >
                  {strings.common.load}
                </Button>
              </div>
            )
          })}
        </section>
      )}
    </div>
  )
}
