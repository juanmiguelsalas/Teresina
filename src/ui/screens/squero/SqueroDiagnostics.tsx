/**
 * Squero Diagnostics subcomponent.
 * Displays structural wear diagnostic cards and intervention buttons.
 */

import React from 'react'
import { ParchmentCard, ParchmentVariant } from '../../components/ParchmentCard.js'
import { BrassButton, BrassButtonVariant, BrassButtonSize } from '../../components/BrassButton.js'

export interface SqueroDiagnosticsProps {
  activePin: number | null
  hullCond: number
  sailCond: number
  riggingCond: number
  onRepair: (part: 'hull' | 'sails' | 'rigging' | 'gear', costCoins: number) => void
  onOpenSailEditor: () => void
}

export function SqueroDiagnostics({
  activePin,
  hullCond,
  sailCond,
  riggingCond,
  onRepair,
  onOpenSailEditor,
}: SqueroDiagnosticsProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-[var(--ink-faded)]/30 pb-2">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-[var(--brass-edge)]">
            build
          </span>
          <h2 className="font-serif text-sm font-bold text-[var(--ink-dark)] tracking-wide uppercase">
            Diagnostica & Servizi di Bottega
          </h2>
        </div>
        <span className="font-serif text-xs text-[var(--ink-faded)] uppercase">
          3 Punti Meccanici
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {/* Item 1: Scafo */}
        <ParchmentCard
          variant={ParchmentVariant.Standard}
          className={`p-4 flex flex-col gap-3 transition-all ${
            activePin === 1 ? 'ring-2 ring-amber-600' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-[var(--parchment-aged)] text-[var(--ink-dark)] font-serif font-bold text-xs flex items-center justify-center shrink-0 border border-[var(--ink-faded)]/40 shadow-sm">
                1
              </div>
              <div>
                <h3 className="font-serif text-sm font-bold text-[var(--ink-dark)]">
                  Scafo in Rovere & Fasciame
                </h3>
                <p className="font-serif text-xs text-[var(--ink-faded)]">
                  Legname di Murano con chiodatura in rame battuto
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="font-serif text-sm font-bold text-[var(--ink-dark)]">
                {hullCond}%
              </span>
              <span className="font-serif text-[11px] font-semibold text-amber-800">
                Usura: +1.2%/uscita
              </span>
            </div>
          </div>

          <div className="w-full bg-[var(--parchment-aged)] h-2 rounded-full overflow-hidden border border-[var(--ink-faded)]/30">
            <div
              className="bg-amber-800 h-full rounded-full transition-all"
              style={{ width: `${hullCond}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <BrassButton
              variant={BrassButtonVariant.Primary}
              size={BrassButtonSize.Small}
              onClick={() => {
                onRepair('hull', 2)
              }}
              className="flex justify-between items-center"
            >
              <span>Riparazione (2 Monete)</span>
            </BrassButton>
            <BrassButton
              variant={BrassButtonVariant.Secondary}
              size={BrassButtonSize.Small}
              onClick={() => {
                onRepair('hull', 1)
              }}
              className="flex justify-between items-center"
            >
              <span>Rattoppo (1 Moneta)</span>
            </BrassButton>
          </div>
        </ParchmentCard>

        {/* Item 2: Vele */}
        <ParchmentCard
          variant={ParchmentVariant.Standard}
          className={`p-4 flex flex-col gap-3 transition-all ${
            activePin === 2 ? 'ring-2 ring-amber-600' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-[var(--parchment-aged)] text-[var(--ink-dark)] font-serif font-bold text-xs flex items-center justify-center shrink-0 border border-[var(--ink-faded)]/40 shadow-sm">
                2
              </div>
              <div>
                <h3 className="font-serif text-sm font-bold text-[var(--ink-dark)]">
                  Vele al Terzo (Olona di Canapa)
                </h3>
                <p className="font-serif text-xs text-[var(--ink-faded)]">
                  Trattamento terra rossa e scorza di pino
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="font-serif text-sm font-bold text-[var(--ink-dark)]">
                {sailCond}%
              </span>
              <span className="font-serif text-[11px] text-[var(--ink-faded)]">
                Nessuno strappo
              </span>
            </div>
          </div>

          <div className="w-full bg-[var(--parchment-aged)] h-2 rounded-full overflow-hidden border border-[var(--ink-faded)]/30">
            <div
              className="bg-orange-700 h-full rounded-full transition-all"
              style={{ width: `${sailCond}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--ink-faded)]/20 text-xs font-serif">
            <span className="text-[var(--ink-faded)]">
              Segno: <strong className="text-[var(--ink-dark)]">Ruota Solare Scarpa</strong>
            </span>
            <BrassButton
              variant={BrassButtonVariant.Secondary}
              size={BrassButtonSize.Small}
              icon={<span className="material-symbols-outlined text-[14px]">palette</span>}
              onClick={onOpenSailEditor}
            >
              Araldica Vele
            </BrassButton>
          </div>
        </ParchmentCard>

        {/* Item 3: Manovre e Timone */}
        <ParchmentCard
          variant={ParchmentVariant.Standard}
          className={`p-4 flex flex-col gap-3 transition-all ${
            activePin === 3 ? 'ring-2 ring-amber-600' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-[var(--parchment-aged)] text-[var(--ink-dark)] font-serif font-bold text-xs flex items-center justify-center shrink-0 border border-[var(--ink-faded)]/40 shadow-sm">
                3
              </div>
              <div>
                <h3 className="font-serif text-sm font-bold text-[var(--ink-dark)]">
                  Manovre, Timone & Sartie
                </h3>
                <p className="font-serif text-xs text-[var(--ink-faded)]">
                  Timone mobile da laguna, canapa ritorta e bozzelli
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="font-serif text-sm font-bold text-[var(--ink-dark)]">
                {riggingCond}%
              </span>
              <span className="font-serif text-[11px] text-[var(--ink-faded)]">Tensione salda</span>
            </div>
          </div>

          <div className="w-full bg-[var(--parchment-aged)] h-2 rounded-full overflow-hidden border border-[var(--ink-faded)]/30">
            <div
              className="bg-amber-700 h-full rounded-full transition-all"
              style={{ width: `${riggingCond}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--ink-faded)]/20 text-xs font-serif">
            <span className="text-[var(--ink-faded)]">
              Perno timone: <strong className="text-[var(--ink-dark)]">Saldo</strong>
            </span>
            <BrassButton
              variant={BrassButtonVariant.Primary}
              size={BrassButtonSize.Small}
              onClick={() => {
                onRepair('rigging', 1)
              }}
            >
              Trincatura (1 Moneta)
            </BrassButton>
          </div>
        </ParchmentCard>
      </div>
    </div>
  )
}
