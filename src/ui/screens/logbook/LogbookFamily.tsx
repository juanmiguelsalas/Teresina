/**
 * Family, crew, lineage, and vows subcomponent.
 * Displays household morale, crew roster, heir vocational calls, and promises.
 */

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
  MeterRow,
  MeterTone,
} from '../../components/kit.js'
import type { Catalog } from '../../../i18n/types.js'

export interface LogbookFamilyProps {
  game: GameState
  strings: Catalog
  onTeachKnowledge: (cardId: string) => void
}

export function LogbookFamily({
  game,
  strings,
  onTeachKnowledge,
}: LogbookFamilyProps): JSX.Element {
  const t = strings.logbook.family
  const heir = game.family.heir
  const knowledge = game.knowledge?.owner ?? []
  const taught = game.knowledge?.taughtToHeir ?? []
  const promises = Object.entries(game.promises ?? {})

  const crewNames = game.family.crew
    .map(
      (id) =>
        (strings.prep.crewRoster as Record<string, { name: string } | undefined>)[id]?.name ?? id,
    )
    .join(', ')

  const heirName =
    (strings.prep.crewRoster as Record<string, { name: string } | undefined>)[heir.id]?.name ??
    heir.id

  return (
    <Card tone={CardTone.Raised} className="stack">
      <h2 className="section-heading">{t.title}</h2>

      {/* Morale */}
      <div className="pt-space-xs">
        <MeterRow label={t.morale} value={game.family.morale} tone={MeterTone.Teal} />
      </div>

      {/* Roster & Heir Stats */}
      <div className="stat-grid mt-space-sm">
        <div className="stat">
          <span className="stat-label">{t.roster}</span>
          <span className="stat-value">{crewNames}</span>
        </div>
        <div className="stat">
          <span className="stat-label">{t.heir}</span>
          <span className="stat-value">{heirName}</span>
        </div>
      </div>

      {/* Heir Vocational Calls */}
      <div className="card-inset stack !gap-space-sm">
        <div className="row">
          <span className="kicker">{t.heirVocations}</span>
          <span className="muted text-xs">{heirName}</span>
        </div>
        <MeterRow
          label={t.seaCall}
          value={Math.min(100, heir.seaCall * 10)}
          tone={MeterTone.Blue}
        />
        <MeterRow
          label={t.shoreCall}
          value={Math.min(100, heir.shoreCall * 10)}
          tone={MeterTone.Ochre}
        />
      </div>

      {/* Generational Knowledge Transmission */}
      <div className="border-t border-outline-variant/60 pt-space-md stack !gap-space-xs">
        <div className="row">
          <h3 className="section-label flex items-center gap-space-xs">
            <Icon name="school" className="text-[16px] text-primary" />
            {t.knowledgeTitle}
          </h3>
          <Chip tone={ChipTone.Teal}>
            {taught.length} / {knowledge.length}
          </Chip>
        </div>

        {knowledge.length === 0 ? (
          <p className="muted py-space-sm text-xs">{t.noKnowledge}</p>
        ) : (
          <div className="stack pt-space-xs">
            {knowledge.map((cardId) => {
              const card = strings.knowledge[cardId]
              if (!card) {
                return null
              }

              const isTaught = taught.includes(cardId)

              return (
                <div key={cardId} className="card-inset row justify-between text-xs">
                  <div className="flex flex-col flex-1 mr-space-sm">
                    <span className="font-bold text-primary">{card.name}</span>
                    <span className="muted text-xs">{card.desc}</span>
                  </div>

                  <Button
                    size={ButtonSize.Small}
                    variant={isTaught ? ButtonVariant.Primary : ButtonVariant.Secondary}
                    icon={isTaught ? 'check' : 'add'}
                    onClick={() => onTeachKnowledge(cardId)}
                  >
                    {isTaught ? t.taughtBadge : t.teachBtn}
                  </Button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Family Promises */}
      <div className="border-t border-outline-variant/60 pt-space-md stack !gap-space-xs">
        <h3 className="section-label flex items-center gap-space-xs">
          <Icon name="handshake" className="text-[16px] text-primary" />
          {t.promisesTitle}
        </h3>

        {promises.length === 0 ? (
          <p className="muted py-space-sm text-xs">{t.noPromises}</p>
        ) : (
          <div className="stack pt-space-xs">
            {promises.map(([promiseId, status]) => {
              const promiseName = t.promises[promiseId] ?? promiseId
              const statusLabel = t.promiseStatuses[status] ?? status.toUpperCase()
              const tone =
                status === 'kept'
                  ? ChipTone.Teal
                  : status === 'failed'
                    ? ChipTone.Error
                    : ChipTone.Neutral

              return (
                <div key={promiseId} className="card-inset row text-xs">
                  <span className="font-semibold">{promiseName}</span>
                  <Chip tone={tone}>{statusLabel}</Chip>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Card>
  )
}
