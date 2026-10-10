/**
 * Epilogue Screen at campaign conclusion (§7, §12.1).
 */

import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  Card,
  CardTone,
  Chip,
  ChipTone,
  SectionLabel,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

export function EpilogueScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const { strings } = useTranslation()

  const debtTotal = game.notes.reduce((acc, n) => acc + n.amount, 0)
  const notesCleared = game.notes.length === 0

  const handleReturnTitle = (): void => {
    setActiveTab(AppTab.Title)
  }

  return (
    <div className="page-grid">
      <div className="stack gap-space-md">
        <div className="row flex-wrap">
          <div>
            <p className="kicker">Rotta Conclusa • 1948–1992</p>
            <h1 className="heading-1">Epilogo: La Memoria della Teresina</h1>
            <p className="muted mt-space-xs">
              Quarant&apos;anni di mare, di reti e di cambiali. La storia della famiglia Scarpa e
              del loro bragozzo giunge al porto finale.
            </p>
          </div>
          <Chip tone={ChipTone.Teal} icon="emoji_events">
            Campagna Completata
          </Chip>
        </div>

        <div className="canvas-viewport">
          <img
            src="/assets/illustrations/portocanale_bellaria_1952.webp"
            alt="Il portocanale nella quiete serale"
            className="plate-img"
            {...PLATE_IMG_PROPS}
          />
        </div>

        <div className="grid-cards-3">
          <Card tone={CardTone.Inset}>
            <SectionLabel icon="payments">Eredità Economica</SectionLabel>
            <p className="num text-xl font-bold">
              {game.cash} {strings.common.coins}
            </p>
            <p className="muted text-xs">
              {notesCleared
                ? 'Tutti i debiti sono stati onorati.'
                : `Debiti residui: ${debtTotal} monete.`}
            </p>
          </Card>

          <Card tone={CardTone.Inset}>
            <SectionLabel icon="sailing">L&apos;Imbarcazione</SectionLabel>
            <p className="num text-xl font-bold">{game.boat.condition.hull ?? 100}% Scafo</p>
            <p className="muted text-xs">
              Il bragozzo ha superato le tempeste dell&apos;Adriatico e i decenni di trasformazione
              della pesca.
            </p>
          </Card>

          <Card tone={CardTone.Inset}>
            <SectionLabel icon="favorite">Famiglia &amp; Comunità</SectionLabel>
            <p className="num text-xl font-bold">{game.family.morale}% Morale</p>
            <p className="muted text-xs">
              Riconoscimento nella flotta: {game.reputation.fleet ?? 50} pt.
            </p>
          </Card>
        </div>

        <Button
          size={ButtonSize.Large}
          variant={ButtonVariant.Primary}
          icon="home"
          onClick={handleReturnTitle}
        >
          Ritorna al Titolo
        </Button>
      </div>
    </div>
  )
}
