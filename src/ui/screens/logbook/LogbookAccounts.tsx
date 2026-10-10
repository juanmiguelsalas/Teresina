/**
 * Accounts, treasury and debt notes subcomponent.
 * Displays financial balances, notes, strike alerts, and early repayment actions.
 */

import { useState } from 'react'
import type { GameState } from '../../../core/types.js'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
} from '../../components/kit.js'
import type { Catalog } from '../../../i18n/types.js'

const MAX_NOTE_STRIKES = 3
const LIRE_PER_COIN = 500

export interface LogbookAccountsProps {
  game: GameState
  strings: Catalog
  onPayNote: (noteId: string) => { success: boolean; message: string }
}

export function LogbookAccounts({
  game,
  strings,
  onPayNote,
}: LogbookAccountsProps): JSX.Element {
  const [feedback, setFeedback] = useState<string | null>(null)
  const t = strings.logbook
  const common = strings.common

  const totalDebt = game.notes.reduce((sum, n) => sum + n.amount, 0)

  const handlePay = (noteId: string): void => {
    const res = onPayNote(noteId)
    setFeedback(res.message)
  }

  return (
    <Card tone={CardTone.Raised} className="stack">
      <div className="row border-b border-outline-variant/60 pb-space-sm">
        <h2 className="section-heading border-0 pb-0">{t.accounts.title}</h2>
        <div className="flex items-center gap-space-xs">
          <span className="muted text-xs">{t.accounts.totalDebt}</span>
          <strong className="num text-error">{totalDebt} {common.coins}</strong>
        </div>
      </div>

      {feedback && (
        <Chip tone={ChipTone.Teal} icon="check_circle">
          {feedback}
        </Chip>
      )}

      {/* Cash and Lire banner */}
      <div className="card-inset row">
        <div>
          <span className="stat-label">{t.accounts.cashOnHand}</span>
          <span className="display text-3xl font-bold num text-primary">
            {game.cash} {common.coins}
          </span>
        </div>
        <div className="text-right">
          <span className="stat-label">Equivalente in Lire</span>
          <span className="font-grotesk text-sm font-semibold muted">
            {(game.cash * LIRE_PER_COIN).toLocaleString()} L.
          </span>
        </div>
      </div>

      <h3 className="section-label mt-space-md">
        {t.accounts.notesTitle} ({game.notes.length})
      </h3>

      {game.notes.length === 0 ? (
        <p className="muted py-space-sm">{t.accounts.noDebts}</p>
      ) : (
        <div className="stack">
          {game.notes.map((note) => {
            const creditorName =
              t.creditors[note.creditor as keyof typeof t.creditors] ?? note.creditor
            const dueSeason = note.due?.season
              ? (common.seasons[note.due.season] ?? note.due.season)
              : t.accounts.dueSoon
            const dueYear = note.due?.year ?? ''
            const canAfford = game.cash >= note.amount
            const isNearSeizure = note.strikes >= MAX_NOTE_STRIKES - 1

            return (
              <div key={note.id} className="card-register stack !gap-space-sm">
                <div className="card-register-header">
                  <span className="font-bold">
                    {creditorName}: {note.amount} {common.coins}
                  </span>
                  <div className="flex items-center gap-space-xs">
                    <span className="muted text-xs">
                      {t.accounts.due} {dueSeason} {dueYear}
                    </span>
                    <span
                      className={`font-grotesk text-xs font-bold ${
                        note.strikes > 0 ? 'text-error' : 'muted'
                      }`}
                    >
                      {t.accounts.strikes} {note.strikes} / {MAX_NOTE_STRIKES}
                    </span>
                  </div>
                </div>

                {isNearSeizure && (
                  <div className="flex items-center gap-space-xs text-error text-xs font-semibold">
                    <Icon name="warning" className="text-[16px]" />
                    {t.accounts.seizureDanger}
                  </div>
                )}

                <div className="row justify-between pt-space-xs">
                  <span className="muted text-xs">
                    {(note.amount * LIRE_PER_COIN).toLocaleString()} Lire
                  </span>
                  <Button
                    size={ButtonSize.Small}
                    variant={canAfford ? ButtonVariant.Primary : ButtonVariant.Secondary}
                    icon="payments"
                    disabled={!canAfford}
                    onClick={() => handlePay(note.id)}
                  >
                    {t.accounts.payEarlyBtn} ({note.amount} {common.coins})
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
