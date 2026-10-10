/**
 * The Squero & Boat (§12.3).
 *
 *   TopNav tab "The Squero & Boat"
 *     └─ sub-nav:  Boat | Sail Studio | Naval Lab
 *          Boat        → blueprint / repairs / log (local tabs)
 *          Sail Studio → SailEditorScreen   (AppTab.SailEditor)
 *          Naval Lab   → NavalLabScreen     (AppTab.Lab)
 */

import { useState } from 'react'
import { AppTab, ShipPart, useGameStore } from '../../app/store.js'
import { Button, ButtonSize, ButtonVariant, Card, Chip, ChipTone, Icon } from '../components/kit.js'
import { NavalLabScreen } from './NavalLabScreen.js'
import { SailEditorScreen } from './SailEditorScreen.js'
import { SqueroBlueprint } from './squero/SqueroBlueprint.js'
import { SqueroDiagnostics } from './squero/SqueroDiagnostics.js'
import { SqueroWorkshopLog } from './squero/SqueroWorkshopLog.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

export enum SqueroTab {
  Blueprint = 'blueprint',
  Repairs = 'repairs',
  Log = 'log',
}

const SQUERO_CALAFATO_IMAGE_SRC = '/assets/illustrations/squero_bellaria_calafato_1952.webp'

const BOAT_TABS: { id: SqueroTab; label: string; icon: string }[] = [
  { id: SqueroTab.Blueprint, label: 'Piano Costruttivo', icon: 'architecture' },
  { id: SqueroTab.Repairs, label: 'Diagnostica & Riparazioni', icon: 'build' },
  { id: SqueroTab.Log, label: 'Registro Storico', icon: 'history_edu' },
]

const SUB_VIEWS: { tab: AppTab; label: string }[] = [
  { tab: AppTab.Squero, label: 'Barca' },
  { tab: AppTab.SailEditor, label: 'Araldica Vele' },
  { tab: AppTab.Lab, label: 'Laboratorio Navale' },
]

const PART_TO_SHIP: Record<'hull' | 'sails' | 'rigging' | 'gear', ShipPart> = {
  hull: ShipPart.Hull,
  sails: ShipPart.Sails,
  rigging: ShipPart.Rigging,
  gear: ShipPart.Gear,
}

const DEFAULT_HULL = 92
const DEFAULT_SAILS = 90
const DEFAULT_RIGGING = 85
const DEFAULT_GEAR = 88

export interface SqueroScreenProps {
  readonly initialTab?: SqueroTab
}

export function SqueroScreen({ initialTab = SqueroTab.Blueprint }: SqueroScreenProps): JSX.Element {
  const game = useGameStore((s) => s.game)
  const activeTab = useGameStore((s) => s.activeTab)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const repairPart = useGameStore((s) => s.repairPart)
  const applySqueroWork = useGameStore((s) => s.applySqueroWork)
  const installBoatEngine = useGameStore((s) => s.installBoatEngine)

  const [currentTab, setCurrentTab] = useState<SqueroTab>(initialTab)
  const [activePin, setActivePin] = useState<number | null>(null)
  const [selectedIntervention, setSelectedIntervention] = useState<string | null>(null)

  const hullCond = game.boat.condition.hull ?? DEFAULT_HULL
  const sailCond = game.boat.condition.sails ?? DEFAULT_SAILS
  const riggingCond = game.boat.condition.rigging ?? DEFAULT_RIGGING
  const gearCond = game.boat.condition.gear ?? DEFAULT_GEAR

  const handleRepair = (part: keyof typeof PART_TO_SHIP, costCoins: number): void => {
    const success = repairPart(PART_TO_SHIP[part], costCoins)
    if (!success) {
      setSelectedIntervention('Fondi insufficienti nel forziere per questa lavorazione.')
      return
    }

    setSelectedIntervention(`Riparazione completata per ${part.toUpperCase()}`)
  }

  const handleSqueroWork = (input: {
    component: Parameters<typeof applySqueroWork>[0]['component']
    mode: Parameters<typeof applySqueroWork>[0]['mode']
    payment: Parameters<typeof applySqueroWork>[0]['payment']
    points?: number
  }): void => {
    const res = applySqueroWork(input)
    setSelectedIntervention(res.message)
  }

  const handleInstallEngine = (mode: Parameters<typeof installBoatEngine>[0]): void => {
    const res = installBoatEngine(mode)
    setSelectedIntervention(res.message)
  }

  const handleSelectPin = (pin: number): void => {
    setActivePin(pin)
    setCurrentTab(SqueroTab.Repairs)
  }

  const openSailEditor = (): void => {
    setActiveTab(AppTab.SailEditor)
  }

  const openLab = (): void => {
    setActiveTab(AppTab.Lab)
  }

  const returnHarbor = (): void => {
    setActiveTab(AppTab.Harbor)
  }

  const subNav = (
    <nav className="topnav-tabs w-fit" aria-label="Squero">
      {SUB_VIEWS.map((v) => (
        <button
          key={v.tab}
          type="button"
          className="topnav-tab"
          aria-current={activeTab === v.tab ? 'page' : undefined}
          onClick={() => {
            setActiveTab(v.tab)
          }}
        >
          {v.label}
        </button>
      ))}
    </nav>
  )

  const header = (
    <div className="row flex-wrap">
      <div>
        <p className="kicker">Mastro Gigi • Maestro d&apos;Ascia (Squero di Bellaria)</p>
        <h1 className="heading-1">Bragozzo &quot;Teresina&quot;</h1>
        <p className="muted">14 Tonnellate • 9.80 m f.t. • Murano 1948</p>
      </div>
      {subNav}
    </div>
  )

  if (activeTab === AppTab.SailEditor) {
    return (
      <div className="stack">
        {header}
        <SailEditorScreen />
      </div>
    )
  }

  if (activeTab === AppTab.Lab) {
    return (
      <div className="stack">
        {header}
        <NavalLabScreen />
      </div>
    )
  }

  return (
    <div className="stack">
      {header}

      <Card className="row flex-wrap">
        <div className="flex items-center gap-space-sm">
          <Icon name="carpenter" className="text-[28px] text-primary" />
          <p className="quote">
            &quot;Il rovere di Murano tiene bene, Bepi. Ma quelle costole dopo il fortunale di
            Cervia chiedono pece fresca prima che il gelo spacchi i comenti.&quot;
          </p>
        </div>
        <Chip tone={ChipTone.Info} icon="ac_unit">
          Stagione fredda: 3 turni
        </Chip>
      </Card>

      <div className="flex flex-wrap gap-space-sm">
        {BOAT_TABS.map((t) => (
          <Button
            key={t.id}
            size={ButtonSize.Small}
            variant={currentTab === t.id ? ButtonVariant.Primary : ButtonVariant.Secondary}
            icon={t.icon}
            onClick={() => {
              setCurrentTab(t.id)
            }}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {currentTab === SqueroTab.Blueprint && (
        <SqueroBlueprint
          activePin={activePin}
          onSelectPin={handleSelectPin}
          hullCond={hullCond}
          sailCond={sailCond}
          riggingCond={riggingCond}
          gearCond={gearCond}
        />
      )}

      {currentTab === SqueroTab.Repairs && (
        <div className="stack">
          <div className="canvas-viewport">
            <img
              src={SQUERO_CALAFATO_IMAGE_SRC}
              alt="Il bragozzo Teresina al calafato nel piccolo squero di Bellaria"
              className="plate-img"
              {...PLATE_IMG_PROPS}
            />
          </div>

          <div className="page-grid">
            <SqueroDiagnostics
              activePin={activePin}
              hullCond={hullCond}
              sailCond={sailCond}
              riggingCond={riggingCond}
              gearCond={gearCond}
              era={game.era}
              squeroRep={game.reputation.squero ?? 50}
              onRepair={handleRepair}
              onSqueroWork={handleSqueroWork}
              onInstallEngine={handleInstallEngine}
              onOpenSailEditor={openSailEditor}
            />
            <SqueroWorkshopLog
              selectedIntervention={selectedIntervention}
              onOpenSailEditor={openSailEditor}
              onOpenNavalLab={openLab}
              onReturnHarbor={returnHarbor}
            />
          </div>
        </div>
      )}

      {currentTab === SqueroTab.Log && (
        <div className="mx-auto w-full max-w-3xl">
          <SqueroWorkshopLog
            selectedIntervention={selectedIntervention}
            onOpenSailEditor={openSailEditor}
            onOpenNavalLab={openLab}
            onReturnHarbor={returnHarbor}
          />
        </div>
      )}
    </div>
  )
}
