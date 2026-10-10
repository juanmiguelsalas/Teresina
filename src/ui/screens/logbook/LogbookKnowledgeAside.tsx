/**
 * Knowledge and heritage side column subcomponent.
 * Displays owner knowledge cards, transmission indicators, and era historical context.
 */

import type { GameState } from '../../../core/types.js'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  Card,
  Chip,
  ChipTone,
  SectionLabel,
} from '../../components/kit.js'
import type { Catalog } from '../../../i18n/types.js'

export interface LogbookKnowledgeAsideProps {
  game: GameState
  strings: Catalog
  onTeachKnowledge: (cardId: string) => void
}

export function LogbookKnowledgeAside({
  game,
  strings,
  onTeachKnowledge,
}: LogbookKnowledgeAsideProps): JSX.Element {
  const t = strings.logbook.family
  const knowledge = game.knowledge?.owner ?? []
  const taught = game.knowledge?.taughtToHeir ?? []

  return (
    <aside className="stack">
      <Card className="stack">
        <SectionLabel
          icon="school"
          aside={<Chip tone={ChipTone.Solid}>{knowledge.length}</Chip>}
        >
          {t.knowledgeTitle}
        </SectionLabel>

        {knowledge.length === 0 && <p className="muted text-xs">{t.noKnowledge}</p>}

        <div className="stack">
          {knowledge.map((cardId) => {
            const card = strings.knowledge[cardId]
            if (!card) {
              return null
            }

            const isTaught = taught.includes(cardId)

            return (
              <div key={cardId} className="card-raised stack !gap-space-xs text-xs">
                <div className="row justify-between items-start">
                  <p className="font-grotesk font-bold text-primary">{card.name}</p>
                  <Button
                    size={ButtonSize.Small}
                    variant={isTaught ? ButtonVariant.Primary : ButtonVariant.Ghost}
                    icon={isTaught ? 'verified' : 'add'}
                    onClick={() => onTeachKnowledge(cardId)}
                    title={isTaught ? t.taughtBadge : t.teachBtn}
                  >
                    {isTaught ? t.taughtBadge : t.teachBtn}
                  </Button>
                </div>
                <p className="muted">{card.desc}</p>
                <p className="text-xs font-medium text-tertiary">{card.effect}</p>
              </div>
            )
          })}
        </div>
      </Card>
    </aside>
  )
}
