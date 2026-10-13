/**
 * Accounts, treasury and debt notes subcomponent.
 * Displays financial balances, notes, strike alerts, and early repayment actions.
 */

import { useState } from 'react'
import type { Cambiale, GameState, Season } from '../../../core/types.js'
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
import type { Catalog, Language } from '../../../i18n/types.js'
import { formatOutcome } from '../../../i18n/index.js'
import { lireRate } from '../../../core/balance.js'
import type { NoteOutcome } from '../../../app/store.js'

const MAX_NOTE_STRIKES = 3
const SEASONS_CYCLE: Season[] = ['spring', 'summer', 'autumn', 'winter']

function getMaturity(note: Cambiale): { season: Season; year: number } {
  if (note.due) {
    return note.due
  }

  const startIdx = SEASONS_CYCLE.indexOf(note.issuedSeason)
  const offset = note.dueInSeasons ?? 1
  const totalIdx = startIdx + offset
  const season = SEASONS_CYCLE[totalIdx % SEASONS_CYCLE.length]!
  const year = note.issuedYear + Math.floor(totalIdx / SEASONS_CYCLE.length)

  return { season, year }
}

export interface LogbookAccountsProps {
  game: GameState
  strings: Catalog
  lang: Language
  onPayNote: (noteId: string) => NoteOutcome
}

export function LogbookAccounts({
  game,
  strings,
  lang,
  onPayNote,
}: LogbookAccountsProps): JSX.Element {
  // The store names the line it just took (paid, short of funds, gone); the
  // sentence it reads as is the catalog's, in whatever language is active.
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null)
  const t = strings.logbook
  const common = strings.common

  const totalDebt = game.notes.reduce((sum, n) => sum + n.amount, 0)

  const handlePay = (noteId: string): void => {
    const res = onPayNote(noteId)
    setFeedback({ text: formatOutcome(lang, res), ok: res.success })
  }

  return (
    <Card tone={CardTone.Raised} className="stack">
      <div className="row border-b border-outline-variant/60 pb-space-sm">
        <h2 className="section-heading border-0 pb-0">{t.accounts.title}</h2>
        <div className="flex items-center gap-space-xs">
          <span className="muted text-xs">{t.accounts.totalDebt}</span>
          <strong className="num text-error">
            {totalDebt} {common.coins}
          </strong>
        </div>
      </div>

      {feedback && (
        <Chip
          tone={feedback.ok ? ChipTone.Teal : ChipTone.Error}
          icon={feedback.ok ? 'check_circle' : 'error'}
        >
          {feedback.text}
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
          <span className="stat-label">{t.accounts.lireEquivalent}</span>
          <span className="font-grotesk text-sm font-semibold muted">
            {(game.cash * lireRate(game.era)).toLocaleString()} {t.accounts.lire}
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
            const maturity = getMaturity(note)
            const dueSeason = common.seasons[maturity.season] ?? maturity.season
            const dueYear = maturity.year
            const canAfford = game.cash >= note.amount
            const isNearSeizure = note.strikes >= MAX_NOTE_STRIKES - 1

            return (
              <div key={note.id} className="card-register stack !gap-space-sm">
                <div className="card-register-header">
                  <span className="font-bold">
                    {creditorName}: {note.amount} {common.coins}
                  </span>
                  <div className="flex items-center gap-space-xs">
                    {note.instalments && (
                      <Chip tone={ChipTone.Neutral}>
                        {t.accounts.instalmentsProgress
                          .replace('%{paid}', String(note.instalments.paid))
                          .replace('%{total}', String(note.instalments.seasons))}
                      </Chip>
                    )}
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
                    {(note.amount * lireRate(game.era)).toLocaleString()} {t.accounts.lire}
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
