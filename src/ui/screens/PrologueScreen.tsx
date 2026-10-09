/**
 * Prologue — Murano 1948 (Stitch: "Prologo: Murano 1948").
 *
 * Launch survey of the Teresina and the hand-over to the 1952 campaign.
 */

import { AppTab, useGameStore } from '../../app/store.js'
import {
  Button,
  ButtonSize,
  ButtonWidth,
  Card,
  CardTone,
  Chip,
  ChipTone,
  Icon,
  SectionLabel,
} from '../components/kit.js'
import { PLATE_IMG_PROPS } from '../plateProps.js'

const SPECS: Array<[string, string]> = [
  ['Legname Chiglia', "Rovere dell'Alpago"],
  ['Fasciame Superiore', 'Larice del Cadore'],
  ['Pescaggio a Vuoto', '0.42 m (Fondo Piatto)'],
  ['Superficie Velica', '58 m² (Vele al Terzo)'],
  ['Stiva Pescato', '32 Casse Sarde'],
]

export function PrologueScreen(): JSX.Element {
  const setActiveTab = useGameStore((s) => s.setActiveTab)
  const initGame = useGameStore((s) => s.initGame)

  const handleBeginCampaign = (): void => {
    initGame('teresina-1948', 'e1')
    setActiveTab(AppTab.Game)
  }

  return (
    <div className="stack gap-space-lg">
      <div className="row flex-wrap">
        <div>
          <p className="kicker">Prologo storico • Aprile 1948</p>
          <h1 className="heading-1">Murano 1948: La Nascita del Bragozzo Teresina</h1>
        </div>
        <Button size={ButtonSize.Large} icon="arrow_forward" onClick={handleBeginCampaign}>
          Prendi il comando (1952)
        </Button>
      </div>

      <div className="page-grid">
        <Card tone={CardTone.Raised} className="overflow-hidden p-0">
          <figure className="plate m-0 max-w-4xl aspect-plate w-full mx-auto rounded-none border-0">
            <img
              src="/assets/illustrations/squero_murano_1948.webp"
              alt="Cantiere Navale di Murano – Varo del Bragozzo Teresina, 1948"
              className="plate-img rounded-none"
              {...PLATE_IMG_PROPS}
            />
            <figcaption className="plate-caption">
              Scheda scafo n. 14 • Canale degli Angeli (L.F.T 11.20 m)
            </figcaption>
          </figure>

          <div className="flex items-center gap-space-md p-space-lg">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-container font-grotesk font-bold text-on-primary">
              AZ
            </div>
            <div>
              <p className="section-label">Mastro Anzolo — Maestro d'Ascia a Murano</p>
              <blockquote className="quote mt-space-xs">
                «Questa barca ricorderà ogni colpo di mare e ogni mano che la governerà. Trattala
                con rispetto, Bepi: il rovere asciutto non perdona l'arroganza.»
              </blockquote>
            </div>
          </div>
        </Card>

        <aside className="stack">
          <Card>
            <SectionLabel icon="fact_check" aside={<Chip tone={ChipTone.Teal}>Conforme</Chip>}>
              Perizia di varo
            </SectionLabel>

            <div>
              {SPECS.map(([label, value]) => (
                <div key={label} className="row-divided text-sm">
                  <span className="text-on-surface-variant">{label}</span>
                  <strong className="text-right">{value}</strong>
                </div>
              ))}
            </div>

            <div className="card-inset mt-space-md">
              <p className="section-label mb-space-xs flex items-center gap-space-xs">
                <Icon name="stars" className="text-[16px] text-primary" />
                Segno del costruttore
              </p>
              <p className="muted">
                Sotto il madiere prodiero, Mastro Anzolo ha martellato una moneta da 10 Lire del
                1947 raffigurante l'olivo e il pegaso. Segno propiziatorio di ritorno in porto.
              </p>
            </div>

            <Button
              className="mt-space-lg"
              size={ButtonSize.Large}
              width={ButtonWidth.Block}
              onClick={handleBeginCampaign}
            >
              Entra in campagna (1952)
            </Button>
            <p className="muted mt-space-xs text-center">
              Inizia l'avventura generazionale della Teresina.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  )
}
