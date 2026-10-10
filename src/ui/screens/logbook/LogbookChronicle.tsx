/**
 * Ship's Logbook & Historical Chronicle subcomponent.
 * Renders chronological logs, filters by era and skipper, and allows adding reflections.
 */

import { useState } from 'react'
import type { EraId, GameState, LogEntry, LogOwner } from '../../../core/types.js'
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

export interface LogbookChronicleProps {
  game: GameState
  strings: Catalog
  onAddReflection: (text: string) => void
}

/** Formats template string using variables. */
function formatLogText(entry: LogEntry): string {
  if (entry.vars && typeof entry.vars.text === 'string') {
    return entry.vars.text
  }

  let text = entry.templateKey
  for (const [key, val] of Object.entries(entry.vars ?? {})) {
    text = text.replace(new RegExp(`\\{${key}\\}`, 'g'), String(val))
  }

  return text
}

export function LogbookChronicle({
  game,
  strings,
  onAddReflection,
}: LogbookChronicleProps): JSX.Element {
  const [selectedEra, setSelectedEra] = useState<string>('all')
  const [selectedOwner, setSelectedOwner] = useState<string>('all')
  const [memoriesOnly, setMemoriesOnly] = useState<boolean>(false)
  const [isWriting, setIsWriting] = useState<boolean>(false)
  const [reflectionText, setReflectionText] = useState<string>('')

  const t = strings.logbook.chronicle
  const common = strings.common

  const entries = [...game.log].reverse()

  const filteredEntries = entries.filter((entry) => {
    if (selectedEra !== 'all' && entry.era !== selectedEra) {
      return false
    }

    if (selectedOwner !== 'all' && entry.owner !== selectedOwner) {
      return false
    }

    if (memoriesOnly && entry.importance < 2) {
      return false
    }

    return true
  })

  const handleSave = (): void => {
    if (!reflectionText.trim()) {
      return
    }

    onAddReflection(reflectionText)
    setReflectionText('')
    setIsWriting(false)
  }

  return (
    <Card tone={CardTone.Raised} className="stack">
      {/* Header and counter */}
      <div className="row border-b border-outline-variant/60 pb-space-sm">
        <div>
          <h2 className="heading-2 flex items-center gap-space-xs">
            <Icon name="history_edu" className="text-primary text-[28px]" />
            {t.title}
          </h2>
          <p className="muted text-xs">{t.subtitle}</p>
        </div>

        <div className="flex items-center gap-space-xs">
          <Chip tone={ChipTone.Neutral}>
            {game.log.length} {t.entryCount}
          </Chip>
          <Button
            size={ButtonSize.Small}
            icon="edit_note"
            onClick={() => setIsWriting(!isWriting)}
          >
            {t.newEntryBtn}
          </Button>
        </div>
      </div>

      {/* New reflection box */}
      {isWriting && (
        <Card tone={CardTone.Inset} className="stack !gap-space-sm">
          <label htmlFor="log-reflection-input" className="section-label">
            {t.newEntryBtn}
          </label>
          <textarea
            id="log-reflection-input"
            className="w-full rounded border border-outline-variant/80 bg-surface-container-lowest p-space-sm font-serif text-sm text-on-surface"
            rows={3}
            placeholder={t.writePlaceholder}
            value={reflectionText}
            onChange={(e) => setReflectionText(e.target.value)}
          />
          <div className="flex justify-end gap-space-sm">
            <Button
              variant={ButtonVariant.Secondary}
              size={ButtonSize.Small}
              onClick={() => setIsWriting(false)}
            >
              {t.cancelBtn}
            </Button>
            <Button size={ButtonSize.Small} icon="check" onClick={handleSave}>
              {t.saveEntryBtn}
            </Button>
          </div>
        </Card>
      )}

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center gap-space-xs border-b border-outline-variant/40 pb-space-sm text-xs">
        <select
          className="rounded border border-outline-variant/60 bg-surface-container px-space-sm py-space-xs font-grotesk text-xs"
          value={selectedEra}
          onChange={(e) => setSelectedEra(e.target.value)}
          aria-label="Filter by Era"
        >
          <option value="all">{t.filterAll}</option>
          <option value="e1">Era I (1948–1958)</option>
          <option value="e2">Era II (1959–1972)</option>
          <option value="e3">Era III (1973–1982)</option>
          <option value="e4">Era IV (1983–1989)</option>
        </select>

        <select
          className="rounded border border-outline-variant/60 bg-surface-container px-space-sm py-space-xs font-grotesk text-xs"
          value={selectedOwner}
          onChange={(e) => setSelectedOwner(e.target.value)}
          aria-label="Filter by Skipper"
        >
          <option value="all">{t.filterOwner}: All</option>
          <option value="bepi">{t.owners.bepi}</option>
          <option value="nina">{t.owners.nina}</option>
          <option value="ivo">{t.owners.ivo}</option>
          <option value="marta">{t.owners.marta}</option>
          <option value="system">{t.owners.system}</option>
        </select>

        <button
          type="button"
          className={`btn-sm rounded px-space-sm py-space-xs font-grotesk font-semibold transition-colors ${
            memoriesOnly
              ? 'bg-primary text-on-primary'
              : 'border border-outline-variant bg-surface-container text-on-surface-variant'
          }`}
          onClick={() => setMemoriesOnly(!memoriesOnly)}
        >
          {t.filterMemories}
        </button>
      </div>

      {/* Entries timeline */}
      {filteredEntries.length === 0 ? (
        <p className="muted py-space-md text-center">{t.noEntries}</p>
      ) : (
        <div className="stack max-h-[520px] overflow-y-auto pr-space-xs">
          {filteredEntries.map((entry) => {
            const seasonName = common.seasons[entry.date.season] ?? entry.date.season
            const isMemory = entry.importance >= 2

            return (
              <div key={entry.id} className="card-register">
                <div className="card-register-header">
                  <span>
                    {seasonName} {entry.date.day}, {entry.date.year}
                  </span>
                  <div className="flex items-center gap-space-xs">
                    <span className="text-primary font-bold">
                      {t.owners[entry.owner] ?? entry.owner}
                    </span>
                    {isMemory && (
                      <span className="stamp-badge">
                        <Icon name="bookmark" className="text-[14px]" />
                        {t.memoryBadge}
                      </span>
                    )}
                  </div>
                </div>

                <p className="font-serif text-sm leading-relaxed text-on-surface">
                  {formatLogText(entry)}
                </p>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
