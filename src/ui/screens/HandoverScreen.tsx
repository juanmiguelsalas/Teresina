/**
 * Handover Screen between eras (§5.13.4, §6).
 */

import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { Button, ButtonSize, ButtonVariant, Card, CardTone, Chip, ChipTone, Icon, SectionLabel } from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

export function HandoverScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

  const eraKey = game.era as keyof typeof strings.nav.eras
  const eraTitle = strings.nav.eras[eraKey] ?? game.era.toUpperCase()
  const debtTotal = game.notes.reduce((acc, n) => acc + n.amount, 0)

  const handleStartEra = (): void => {
    setActiveTab(AppTab.Game)
  }

  return (
    <div className="page-grid">
      <div className="stack gap-space-md">
        <div className="row flex-wrap">
          <div>
            <p className="kicker">Passaggio Generazionale • §5.13.4</p>
            <h1 className="heading-1">{eraTitle}</h1>
            <p className="muted mt-space-xs">
              L&apos;era precedente si chiude. La famiglia Scarpa e il bragozzo Teresina continuano la rotta.
            </p>
          </div>
          <Chip tone={ChipTone.Teal} icon="flag">
            Anno {game.date.year}
          </Chip>
        </div>

        <div className="canvas-viewport">
          <img
            src="/assets/illustrations/bragozzo_teresina_chioggia_1952.webp"
            alt="Il bragozzo Teresina pronto per la nuova era"
            className="plate-img"
            {...PLATE_IMG_PROPS}
          />
        </div>

        <div className="grid-cards-3">
          <Card tone={CardTone.Inset}>
            <SectionLabel icon="payments">Cassa &amp; Debiti</SectionLabel>
            <p className="num text-xl font-bold">{game.cash} {strings.common.coins}</p>
            <p className="muted text-xs">
              Debito ereditato: {debtTotal} {strings.common.coins} ({game.notes.length} cambiali)
            </p>
          </Card>

          <Card tone={CardTone.Inset}>
            <SectionLabel icon="sailing">Stato Imbarcazione</SectionLabel>
            <p className="num text-xl font-bold">{game.boat.condition.hull ?? 100}%</p>
            <p className="muted text-xs">
              Integrità storica e fasciame preservati nel passaggio.
            </p>
          </Card>

          <Card tone={CardTone.Inset}>
            <SectionLabel icon="favorite">Famiglia &amp; Flotta</SectionLabel>
            <p className="num text-xl font-bold">{game.family.morale}% Morale</p>
            <p className="muted text-xs">
              Reputazione Flotta: {game.reputation.fleet ?? 50}
            </p>
          </Card>
        </div>

        <Button
          size={ButtonSize.Large}
          variant={ButtonVariant.Primary}
          icon="navigation"
          onClick={handleStartEra}
        >
          Salpa nella Nuova Era
        </Button>
      </div>
    </div>
  )
}
