import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { SettingsToggles } from '../ThemeToggle.js'
import type { EraId } from '../../core/types.js'
import type { SaveSlotId } from '../../app/save/types.js'
import { useTranslation } from '../../i18n/index.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from '../components/BrassButton.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'

export function TitleScreen(): JSX.Element {
  const initGame = useGameStore((s) => s.initGame)
  const loadGame = useGameStore((s) => s.loadGame)
  const getSlotMetas = useGameStore((s) => s.getSlotMetas)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

  const [seedInput, setSeedInput] = useState<string>('teresina-1948')
  const [selectedEra, setSelectedEra] = useState<EraId>('e1')
  const [showNewGame, setShowNewGame] = useState<boolean>(false)

  const metas = getSlotMetas()
  const latestSave = metas[0]

  const handleContinue = (): void => {
    if (latestSave) {
      loadGame(latestSave.slotId)
      return
    }

    initGame('teresina-1948', 'e1')
  }

  const handleStartNew = (): void => {
    initGame(seedInput.trim() || 'teresina-1948', selectedEra)
  }

  const handleLoadSlot = (slotId: SaveSlotId): void => {
    loadGame(slotId)
  }

  return (
    <div className="desk-viewport flex-col flex-between padding-md">
      {/* Top Header Controls */}
      <header className="flex flex-between flex-center w-full z-10 padding-bottom-sm border-bottom-line">
        <div className="flex flex-center gap-sm">
          <img
            src="/assets/illustrations/logo_emblem.svg"
            alt="Teresina Crest"
            className="w-10 h-10 object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
          <div>
            <span className="header-title text-xl">TERESINA</span>
            <span className="hint block text-xs font-serif">1948 – 2003 • Chioggia & Bellaria</span>
          </div>
        </div>

        <SettingsToggles />
      </header>

      {/* Main Hero Card Container */}
      <main className="w-full max-w-5xl mx-auto padding-md-y flex flex-col gap-md flex-center">
        {/* Visual Hero Panel */}
        <ParchmentCard
          variant={ParchmentVariant.Standard}
          className="w-full flex flex-col lg:flex-row flex-center gap-md"
        >
          {/* Historical Engraving Viewport */}
          <div className="canvas-viewport w-full lg:w-1/2 rounded-md overflow-hidden relative border-line">
            <img
              src="/assets/illustrations/bragozzo_teresina_chioggia_1952.webp"
              alt="Bragozzo Teresina Chioggia 1952"
              className="w-full h-full object-cover block"
              onError={(e) => {
                e.currentTarget.src =
                  'https://lh3.googleusercontent.com/aida/AEtjO1WUsDhYdCwFIXQIyG2PxIdpj1atRIG7to7DiYgP8noebulIG1iGENQpNRAa6RYoAgf44fQXcphJ7tOeQCQAZPEGBB7XwVk5z_QJTM4kM1yzATSEMPy88Y17NdtB7f4SzjkCmGwggP3MRuvGCr-SEdDrEV3iR8sYHxTaeFb2BslCK3toVD5rbUgk8CY8h5N9iiKvZJP8ldVKAz95v7xz-o2aFVEfl4u9ULNwdkC2oTBw9U7KjRCDOXSqOrfG'
              }}
            />
            <div className="absolute bottom-2 left-2 chip-pouch font-serif text-xs">
              Bragozzo Tradizionale Chioggiotto • 1948
            </div>
          </div>

          {/* Hero Actions & Title */}
          <div className="w-full lg:w-1/2 flex flex-col gap-sm text-center lg:text-left">
            <div>
              <WaxSealBadge label="ADRIATICO" color={WaxSealColor.Gold} size={WaxSealSize.Small} />
              <h1 className="font-title text-2xl margin-top-xs margin-bottom-none text-ink">
                Teresina
              </h1>
              <p className="font-serif text-xs text-soft margin-top-xs line-height-relaxed">
                Cinque proprietari. Cinquantacinque anni di mare. Una sola barca di rovere che
                ricorda ogni onda, ogni tempesta e ogni mano al timone.
              </p>
            </div>

            {/* Main Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-xs margin-top-xs">
              <BrassButton
                variant={BrassButtonVariant.Primary}
                size={BrassButtonSize.Large}
                onClick={handleContinue}
                className="flex-1"
              >
                {latestSave
                  ? `${strings.title.continueGame} (${latestSave.era.toUpperCase()} ${latestSave.year})`
                  : 'INIZIA LA CAMPAGNA'}
              </BrassButton>

              <BrassButton
                variant={BrassButtonVariant.Secondary}
                size={BrassButtonSize.Large}
                onClick={() => setShowNewGame(!showNewGame)}
              >
                {strings.title.newLineage}
              </BrassButton>
            </div>

            {/* Quick Explore Links */}
            <div className="grid grid-cols-3 gap-xs margin-top-xs padding-top-xs border-top-line">
              <BrassButton
                variant={BrassButtonVariant.Wood}
                size={BrassButtonSize.Small}
                onClick={() => setActiveTab(AppTab.Prologue)}
              >
                Prólogo 1948
              </BrassButton>

              <BrassButton
                variant={BrassButtonVariant.Wood}
                size={BrassButtonSize.Small}
                onClick={() => setActiveTab(AppTab.Squero)}
              >
                Lo Squero
              </BrassButton>

              <BrassButton
                variant={BrassButtonVariant.Wood}
                size={BrassButtonSize.Small}
                onClick={() => setActiveTab(AppTab.SailEditor)}
              >
                Editor Vele
              </BrassButton>
            </div>
          </div>
        </ParchmentCard>

        {/* New Lineage Configuration Drawer */}
        {showNewGame && (
          <ParchmentCard variant={ParchmentVariant.Aged} className="w-full">
            <h3 className="font-serif text-sm margin-none margin-bottom-xs uppercase">
              {strings.title.configureVoyage}
            </h3>
            <div className="card-grid-2col gap-sm font-serif text-xs">
              <div>
                <label className="font-serif font-bold text-soft block margin-bottom-xs">
                  {strings.title.worldSeed}
                </label>
                <input
                  type="text"
                  className="w-full padding-xs rounded-sm font-tabular text-xs"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                />
              </div>

              <div>
                <label className="font-serif font-bold text-soft block margin-bottom-xs">
                  {strings.title.openingEra}
                </label>
                <select
                  className="w-full padding-xs rounded-sm font-serif text-xs"
                  value={selectedEra}
                  onChange={(e) => setSelectedEra(e.target.value as EraId)}
                >
                  <option value="e1">{strings.title.eras.e1}</option>
                  <option value="e2">{strings.title.eras.e2}</option>
                  <option value="e3">{strings.title.eras.e3}</option>
                  <option value="e4">{strings.title.eras.e4}</option>
                </select>
              </div>
            </div>

            <BrassButton
              variant={BrassButtonVariant.Primary}
              size={BrassButtonSize.Medium}
              onClick={handleStartNew}
              fullWidth
              className="margin-top-sm"
            >
              {strings.title.launchLineage}
            </BrassButton>
          </ParchmentCard>
        )}

        {/* Saved Lineages Dossiers */}
        {metas.length > 0 && (
          <ParchmentCard variant={ParchmentVariant.Aged} className="w-full">
            <div className="flex flex-between flex-center border-bottom-line padding-bottom-xs margin-bottom-sm">
              <h3 className="font-serif text-sm margin-none uppercase">
                {strings.title.savedLineages}
              </h3>
              <span className="chip-pouch font-tabular text-xs">{metas.length} Salvataggi</span>
            </div>

            <div className="card-grid-2col gap-xs">
              {metas.map((meta) => {
                const seasonName = strings.common.seasons[meta.season] ?? meta.season
                return (
                  <ParchmentCard key={meta.slotId} variant={ParchmentVariant.Dispatch}>
                    <div className="flex flex-between flex-center">
                      <div>
                        <strong className="font-serif block">{meta.name}</strong>
                        <span className="hint text-xs font-serif block">
                          {meta.era.toUpperCase()} · {strings.common.year} {meta.year} ·{' '}
                          {seasonName} {strings.common.day} {meta.day}
                        </span>
                        <span className="chip-pouch font-tabular text-xs margin-top-xs">
                          🪙 {meta.cash} {strings.common.coins} • {meta.boatHealth}% Barca
                        </span>
                      </div>

                      <BrassButton
                        variant={BrassButtonVariant.Secondary}
                        size={BrassButtonSize.Small}
                        onClick={() => handleLoadSlot(meta.slotId)}
                      >
                        {strings.common.load}
                      </BrassButton>
                    </div>
                  </ParchmentCard>
                )
              })}
            </div>
          </ParchmentCard>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full padding-sm-y text-center font-serif text-xs text-soft border-top-line">
        Teresina © 1948 – 2003 • Bellaria-Igea Marina & Chioggia • Adriatic Life-Sim
      </footer>
    </div>
  )
}
