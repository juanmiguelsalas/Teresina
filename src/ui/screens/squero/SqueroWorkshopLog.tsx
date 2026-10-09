/**
 * Squero Workshop Log subcomponent.
 * Displays historical registry of repairs and navigation links.
 */

import React from 'react'
import { ParchmentCard, ParchmentVariant } from '../../components/ParchmentCard.js'
import { BrassButton, BrassButtonVariant, BrassButtonSize } from '../../components/BrassButton.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from '../../components/WaxSealBadge.js'

export interface SqueroWorkshopLogProps {
  selectedIntervention: string | null
  onOpenSailEditor: () => void
  onOpenNavalLab: () => void
  onReturnHarbor: () => void
}

export function SqueroWorkshopLog({
  selectedIntervention,
  onOpenSailEditor,
  onOpenNavalLab,
  onReturnHarbor,
}: SqueroWorkshopLogProps): JSX.Element {
  return (
    <ParchmentCard variant={ParchmentVariant.Aged} className="p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-[var(--ink-faded)]/30 pb-3">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-[var(--brass-edge)]">
            history_edu
          </span>
          <h3 className="font-serif text-sm font-bold text-[var(--ink-dark)] uppercase tracking-wider">
            Registro Lavori Squero
          </h3>
        </div>
        <span className="font-serif text-xs text-[var(--ink-faded)]">1948 - 1952</span>
      </div>

      {selectedIntervention && (
        <div className="p-3 bg-[var(--parchment)] border border-amber-800/40 rounded text-amber-900 font-serif text-xs font-semibold flex items-center gap-2">
          <WaxSealBadge size={WaxSealSize.Small} color={WaxSealColor.Emerald} />
          <span>{selectedIntervention}</span>
        </div>
      )}

      <div className="space-y-3 font-serif text-xs">
        <ParchmentCard variant={ParchmentVariant.Dispatch} className="p-3 space-y-1">
          <div className="flex justify-between font-bold text-amber-900 text-[11px]">
            <span>OTTOBRE 1952</span>
            <span>SQUERO BELLARIA</span>
          </div>
          <p className="text-[var(--ink-dark)]">
            Ispezione periodica: calafatura a caldo della linea di galleggiamento. Pece d'Istria e
            stoppa.
          </p>
        </ParchmentCard>

        <ParchmentCard variant={ParchmentVariant.Dispatch} className="p-3 space-y-1">
          <div className="flex justify-between font-bold text-amber-950 text-[11px]">
            <span>APRILE 1948</span>
            <span>VARO MURANO</span>
          </div>
          <p className="text-[var(--ink-dark)]">
            Consegna del Bragozzo Teresina a Bepi Scarpa. Moneta votiva da 10 Lire incastonata sotto
            il madiere prodiero.
          </p>
        </ParchmentCard>
      </div>

      <div className="pt-3 border-t border-[var(--ink-faded)]/20 flex flex-col gap-2.5">
        <BrassButton
          variant={BrassButtonVariant.Secondary}
          size={BrassButtonSize.Medium}
          fullWidth
          icon={<span className="material-symbols-outlined text-[16px]">palette</span>}
          onClick={onOpenSailEditor}
        >
          Personalizza Araldica Vele
        </BrassButton>

        <BrassButton
          variant={BrassButtonVariant.Secondary}
          size={BrassButtonSize.Medium}
          fullWidth
          icon={<span className="material-symbols-outlined text-[16px]">science</span>}
          onClick={onOpenNavalLab}
        >
          Laboratorio Navale
        </BrassButton>

        <BrassButton
          variant={BrassButtonVariant.Primary}
          size={BrassButtonSize.Medium}
          fullWidth
          icon={<span className="material-symbols-outlined text-[16px]">anchor</span>}
          onClick={onReturnHarbor}
        >
          Torna al Porto Canale
        </BrassButton>
      </div>
    </ParchmentCard>
  )
}
