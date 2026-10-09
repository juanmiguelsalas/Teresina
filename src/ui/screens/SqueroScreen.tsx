/**
 * The Squero & Boat - Era I: Vela Technical Blueprint Screen (§12.3).
 *
 * Implements the Stitch Cantiere Navale / Squero interface:
 * interactive naval blueprint of Bragozzo Teresina with diagnostic pins,
 * structural wear gauges, shipyard interventions, and authenticity meter.
 */

import { useState } from 'react'
import { AppTab, ShipPart, useGameStore } from '../../app/store.js'
import { ParchmentCard, ParchmentVariant } from '../components/ParchmentCard.js'
import { BrassButton, BrassButtonVariant, BrassButtonSize } from '../components/BrassButton.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../components/WaxSealBadge.js'
import { SqueroBlueprint } from './squero/SqueroBlueprint.js'
import { SqueroDiagnostics } from './squero/SqueroDiagnostics.js'
import { SqueroWorkshopLog } from './squero/SqueroWorkshopLog.js'

export enum SqueroTab {
  Blueprint = 'blueprint',
  Repairs = 'repairs',
  Log = 'log',
}

export function SqueroScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const repairPart = useGameStore((s) => s.repairPart)

  const [currentTab, setCurrentTab] = useState<SqueroTab>(SqueroTab.Blueprint)
  const [activePin, setActivePin] = useState<number | null>(null)
  const [selectedIntervention, setSelectedIntervention] = useState<string | null>(null)

  const hullCond = game.boat.condition.hull ?? 92
  const sailCond = game.boat.condition.sails ?? 90
  const riggingCond = game.boat.condition.rigging ?? 85
  const gearCond = game.boat.condition.gear ?? 88

  const handleRepair = (part: 'hull' | 'sails' | 'rigging' | 'gear', costCoins: number): void => {
    const shipPart =
      part === 'hull'
        ? ShipPart.Hull
        : part === 'sails'
          ? ShipPart.Sails
          : part === 'rigging'
            ? ShipPart.Rigging
            : ShipPart.Gear

    const success = repairPart(shipPart, costCoins)
    if (!success) {
      setSelectedIntervention('Fondi insufficienti nel forziere per questa lavorazione.')
      return
    }

    setSelectedIntervention(`Riparazione completata per ${part.toUpperCase()}`)
  }

  const handleSelectPin = (pin: number): void => {
    setActivePin(pin)
    setCurrentTab(SqueroTab.Repairs)
  }

  return (
    <div className="w-full flex-1 flex flex-col pt-20 pb-12 max-w-7xl mx-auto px-4 sm:px-6">
      {/* 1. Mastro Gigi Workshop Quote Banner */}
      <ParchmentCard
        variant={ParchmentVariant.Aged}
        className="w-full p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded bg-[var(--parchment)] text-amber-950 border border-[var(--ink-faded)]/30 flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[22px]">carpenter</span>
          </div>
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2 font-serif text-[11px] uppercase tracking-wider text-amber-950 font-bold">
              <span>MASTRO GIGI • MAESTRO D'ASCIA (SQUERO DI BELLARIA)</span>
              <span>•</span>
              <span className="text-[var(--ink-faded)] font-medium">REGISTRO N. 104</span>
            </div>
            <p className="font-serif text-xs text-[var(--ink-dark)] leading-relaxed mt-0.5">
              "Il rovere di Murano tiene bene, Bepi. Ma quelle costole dopo il fortunale di Cervia
              chiedono pece fresca prima che il gelo spacchi i comenti."
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--parchment)] rounded text-[var(--ink-dark)] font-serif text-xs font-bold border border-[var(--ink-faded)]/30">
            <span className="material-symbols-outlined text-[15px] text-cyan-800">ac_unit</span>
            <span>
              Stagione fredda: <strong>3 turni</strong>
            </span>
          </div>

          <BrassButton
            variant={BrassButtonVariant.Primary}
            size={BrassButtonSize.Small}
            icon={<span className="material-symbols-outlined text-[15px]">palette</span>}
            onClick={() => {
              setActiveTab(AppTab.SailEditor)
            }}
          >
            Editor Vele
          </BrassButton>
        </div>
      </ParchmentCard>

      {/* 2. Squero Screen Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-2 border-b border-[var(--ink-faded)]/30">
        <div className="flex items-center gap-3">
          <WaxSealBadge size={WaxSealSize.Small} color={WaxSealColor.Vermilion} />
          <h1 className="font-serif text-lg text-[var(--ink-dark)] font-bold tracking-tight">
            Bragozzo Tradizionale Chioggiotto "Teresina"
          </h1>
          <span className="text-xs font-serif text-[var(--ink-faded)]">
            (14 Tonnellate • 9.80 m f.t. • Murano 1948)
          </span>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-2">
          <BrassButton
            variant={
              currentTab === SqueroTab.Blueprint
                ? BrassButtonVariant.Primary
                : BrassButtonVariant.Secondary
            }
            size={BrassButtonSize.Small}
            icon={<span className="material-symbols-outlined text-[15px]">architecture</span>}
            onClick={() => {
              setCurrentTab(SqueroTab.Blueprint)
            }}
          >
            Piano Costruttivo
          </BrassButton>

          <BrassButton
            variant={
              currentTab === SqueroTab.Repairs
                ? BrassButtonVariant.Primary
                : BrassButtonVariant.Secondary
            }
            size={BrassButtonSize.Small}
            icon={<span className="material-symbols-outlined text-[15px]">build</span>}
            onClick={() => {
              setCurrentTab(SqueroTab.Repairs)
            }}
          >
            Diagnostica & Riparazioni
          </BrassButton>

          <BrassButton
            variant={
              currentTab === SqueroTab.Log
                ? BrassButtonVariant.Primary
                : BrassButtonVariant.Secondary
            }
            size={BrassButtonSize.Small}
            icon={<span className="material-symbols-outlined text-[15px]">history_edu</span>}
            onClick={() => {
              setCurrentTab(SqueroTab.Log)
            }}
          >
            Registro Storico
          </BrassButton>
        </div>
      </div>

      {/* 3. Tab Content View */}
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <SqueroDiagnostics
              activePin={activePin}
              hullCond={hullCond}
              sailCond={sailCond}
              riggingCond={riggingCond}
              onRepair={handleRepair}
              onOpenSailEditor={() => {
                setActiveTab(AppTab.SailEditor)
              }}
            />
          </div>

          <div className="lg:col-span-5">
            <SqueroWorkshopLog
              selectedIntervention={selectedIntervention}
              onOpenSailEditor={() => {
                setActiveTab(AppTab.SailEditor)
              }}
              onOpenNavalLab={() => {
                setActiveTab(AppTab.Lab)
              }}
              onReturnHarbor={() => {
                setActiveTab(AppTab.Harbor)
              }}
            />
          </div>
        </div>
      )}

      {currentTab === SqueroTab.Log && (
        <div className="max-w-3xl mx-auto w-full">
          <SqueroWorkshopLog
            selectedIntervention={selectedIntervention}
            onOpenSailEditor={() => {
              setActiveTab(AppTab.SailEditor)
            }}
            onOpenNavalLab={() => {
              setActiveTab(AppTab.Lab)
            }}
            onReturnHarbor={() => {
              setActiveTab(AppTab.Harbor)
            }}
          />
        </div>
      )}
    </div>
  )
}
