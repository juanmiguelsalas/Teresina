/**
 * Harbor & Land — Borgo e Canale (Stitch: "Harbor & Land").
 *
 * Engraved map with numbered hotspots, landmark detail with its action,
 * and the state of the boat.
 */

import { useState } from 'react'
import { AppTab, useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import {
  Button,
  ButtonSize,
  ButtonVariant,
  ButtonWidth,
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  MeterRow,
  MeterTone,
  SectionLabel,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

interface Landmark {
  id: string
  name: string
  subtitle: string
  icon: string
  desc: string
  actionLabel: string
  /** Hotspot position on the engraving, in percent. */
  x: number
  y: number
  action: () => void
}

export function HarborScreen(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const visitFamily = useGameStore((s) => s.visitFamily)
  const landActionsLeft = useGameStore((s) => s.landActionsLeft)
  const { strings } = useTranslation()

  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string>('market')
  const [actionFeedback, setActionFeedback] = useState<string | null>(null)

  const landmarks: Landmark[] = [
    {
      id: 'market',
      name: 'Pescheria Comunale & Asta del Pescato',
      subtitle: 'Banchina Nord del Canale Uso',
      icon: 'storefront',
      desc: 'Le cassette di sarde, canocchie e triglie vengono battute all’asta delle 6:00 del mattino. Prezzi stabili grazie alla cooperativa dei pescatori.',
      actionLabel: 'Consulta Listino Prezzi',
      x: 19,
      y: 70,
      action: () => {
        setActionFeedback('Listino prezzi aggiornato: Sarde 120 L./kg, Canocchie 320 L./kg.')
      },
    },
    {
      id: 'squero-link',
      name: 'Bottega di Mastro Gigi & Squero',
      subtitle: 'Cantiere dei maestri d’ascia',
      icon: 'carpenter',
      desc: 'Mastro Gigi e i suoi garzoni riparano le costole e stendono pece d’Istria calda sulle imbarcazioni in secca.',
      actionLabel: 'Vai allo Squero',
      x: 67,
      y: 58,
      action: () => {
        setActiveTab(AppTab.Squero)
      },
    },
    {
      id: 'home',
      name: 'Casa Famiglia Scarpa (Biroccio)',
      subtitle: 'Borgo Marina',
      icon: 'cottage',
      desc: 'Teresina e i figli preparano il desinare e stendono le reti di canapa sul muretto dell’orto per asciugarle.',
      actionLabel: 'Riposo in Famiglia (+1 Borgo)',
      x: 83,
      y: 53,
      action: () => {
        if (landActionsLeft <= 0) {
          setActionFeedback('Nessuna azione terrestre rimasta per oggi.')
          return
        }
        visitFamily()
        setActionFeedback(
          'Hai trascorso il pomeriggio con la famiglia. Reputazione Borgo aumentata.',
        )
      },
    },
    {
      id: 'tavern',
      name: 'Osteria del Marinaio',
      subtitle: 'Ritrovo dei capitani e maestri di rete',
      icon: 'local_bar',
      desc: 'Davanti a un bicchiere di Sangiovese si scambiano informazioni sulle secche di Cervia e sui banchi di sgombri in arrivo col garbino.',
      actionLabel: 'Ascolta Notizie di Mare',
      x: 11,
      y: 54,
      action: () => {
        setActionFeedback(
          'I vecchi pescatori prevedono venti di Scirocco favorevoli per i prossimi due giorni.',
        )
      },
    },
  ]

  const activeLandmark = landmarks.find((l) => l.id === selectedLandmarkId) ?? landmarks[0]!
  const condition = game.boat.condition

  return (
    <div className="page-grid">
      <div className="stack">
        <div className="row flex-wrap">
          <div>
            <p className="kicker">
              Vita di terra • {strings.nav.eras[game.era] ?? game.era.toUpperCase()}
            </p>
            <h1 className="heading-1">Il Portocanale &amp; il Borgo di Bellaria</h1>
          </div>
          <Button icon="arrow_forward" onClick={() => setActiveTab(AppTab.Game)}>
            {strings.nav.seaTable}
          </Button>
        </div>

        <figure className="plate m-0 max-w-4xl aspect-plate w-full mx-auto">
          <img
            src="/assets/illustrations/portocanale_bellaria_1952.webp"
            alt="Portocanale di Bellaria 1952"
            className="plate-img"
            {...PLATE_IMG_PROPS}
          />
          {landmarks.map((l, index) => (
            <button
              key={l.id}
              type="button"
              className="hotspot"
              style={{ left: `${l.x}%`, top: `${l.y}%` }}
              aria-pressed={selectedLandmarkId === l.id}
              title={l.name}
              aria-label={l.name}
              onClick={() => setSelectedLandmarkId(l.id)}
            >
              {index + 1}
            </button>
          ))}
          <figcaption className="plate-caption">Acquaforte &amp; bulino del 1952</figcaption>
        </figure>

        <div className="grid-cards-2">
          {landmarks.map((l, index) => (
            <button
              key={l.id}
              type="button"
              className="card-interactive"
              aria-pressed={selectedLandmarkId === l.id}
              onClick={() => setSelectedLandmarkId(l.id)}
            >
              <span className="row">
                <span className="flex items-center gap-space-xs">
                  <span className="chip-solid">{index + 1}</span>
                  <span className="kicker">{l.subtitle}</span>
                </span>
                <Icon name={l.icon} className="text-primary" />
              </span>
              <span className="block mt-space-sm font-grotesk text-lg font-bold">{l.name}</span>
            </button>
          ))}
        </div>
      </div>

      <aside className="stack">
        <Card tone={CardTone.Raised}>
          <div className="flex items-start gap-space-sm border-b border-outline-variant/60 pb-space-sm">
            <Icon name={activeLandmark.icon} className="text-[28px] text-primary" />
            <div>
              <h2 className="heading-4">{activeLandmark.name}</h2>
              <span className="muted">{activeLandmark.subtitle}</span>
            </div>
          </div>

          <p className="muted my-space-md">{activeLandmark.desc}</p>

          {/* Live region stays mounted so each new message is announced. */}
          <div role="status">
            {actionFeedback && (
              <div className="mb-space-md rounded-lg bg-tertiary-fixed p-space-sm text-sm text-on-tertiary-fixed">
                <Icon name="check" className="mr-1 align-middle text-[16px]" />
                {actionFeedback}
              </div>
            )}
          </div>

          <Button width={ButtonWidth.Block} size={ButtonSize.Large} onClick={activeLandmark.action}>
            {activeLandmark.actionLabel}
          </Button>
        </Card>

        <Card>
          <SectionLabel
            icon="directions_boat"
            aside={<Chip tone={ChipTone.Primary}>{game.era}</Chip>}
          >
            {strings.logbook.boat.conditionTitle}
          </SectionLabel>
          <div className="stack gap-space-sm">
            <MeterRow label={strings.logbook.boat.hull} value={condition.hull} />
            <MeterRow label={strings.logbook.boat.rigging} value={condition.rigging} />
            <MeterRow
              label={strings.logbook.boat.sails}
              value={condition.sails}
              tone={MeterTone.Blue}
            />
            <MeterRow
              label={strings.logbook.boat.gear}
              value={condition.gear}
              tone={MeterTone.Blue}
            />
          </div>
          <Button
            className="mt-space-md"
            variant={ButtonVariant.Secondary}
            size={ButtonSize.Small}
            width={ButtonWidth.Block}
            onClick={() => setActiveTab(AppTab.Squero)}
          >
            {strings.nav.squero}
          </Button>
        </Card>

        <Card tone={CardTone.Inset}>
          <p className="section-label mb-space-sm">Condizioni Canale Uso</p>
          <div className="row-divided text-sm">
            <span className="text-on-surface-variant">Marea</span>
            <strong className="num">Alta Marea (+0.65 m)</strong>
          </div>
          <div className="row-divided text-sm">
            <span className="text-on-surface-variant">Accesso alla Barra</span>
            <strong className="text-tertiary">Aperto e Navigabile</strong>
          </div>
        </Card>
      </aside>
    </div>
  )
}
