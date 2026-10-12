/**
 * Technical SVG Elevation Drawing of Bragozzo Teresina.
 * Detailed naval construction plan (Piano Costruttivo) with dynamic heraldic sails.
 */

import type { SailDesign } from '../../../core/types.js'
import { useTranslation } from '../../../i18n/index.js'
import { fromSailSymbol, sailColorFillClass } from './heraldic.js'
import { HeraldicEmblemArt } from './HeraldicEmblemArt.js'

export interface TeresinaBoatSvgProps {
  readonly sail: SailDesign
  readonly activePin?: number | null
}

const VIEW_WIDTH = 1376
const VIEW_HEIGHT = 768

/* Construction frame stations across the keel (from stern to bow) */
const STATIONS = [
  { id: '0', x: 200, label: '0' },
  { id: 'I', x: 310, label: 'I' },
  { id: 'II', x: 420, label: 'II' },
  { id: 'III', x: 520, label: 'III' },
  { id: 'IV', x: 630, label: 'IV' },
  { id: 'V', x: 740, label: 'V' },
  { id: 'VI', x: 850, label: 'VI' },
  { id: 'VII', x: 970, label: 'VII' },
  { id: 'VIII', x: 1080, label: 'VIII' },
  { id: 'IX', x: 1190, label: 'IX' },
  { id: 'X', x: 1250, label: 'X' },
] as const

/* Vertical sail cloth seam intervals (ferzi di tela olona) */
const MAINSAIL_SEAMS = [400, 435, 470, 505, 540, 575, 605] as const
const FORESAIL_SEAMS = [880, 915, 950, 985, 1020, 1055] as const

/* Reef point rope coordinates (terzaroli) */
const MAIN_REEF_1 = [395, 430, 465, 500, 535, 570, 605] as const
const MAIN_REEF_2 = [405, 440, 475, 510, 545, 580, 615] as const
const FORE_REEF_1 = [875, 910, 945, 980, 1015, 1050] as const
const FORE_REEF_2 = [885, 920, 955, 990, 1025, 1060] as const

/* Geometric sail canvas perimeters */
const MAIN_SAIL_PATH = 'M 345 242 L 642 112 L 610 505 L 375 525 Z'
const FORE_SAIL_PATH = 'M 845 240 L 1095 152 L 1065 520 L 865 538 Z'

/* Vertical emblem positions centered on sail canvas geometry (at X:485 and X:965) */
const MAIN_EMBLEM_Y = {
  upper: 265,
  center: 348,
  lower: 430,
} as const

const FORE_EMBLEM_Y = {
  upper: 280,
  center: 363,
  lower: 445,
} as const

export function TeresinaBoatSvg({ sail, activePin }: TeresinaBoatSvgProps): JSX.Element {
  const { strings } = useTranslation()
  const plate = strings.squero.blueprint
  const baseFill = sailColorFillClass(sail.baseColor)
  const stripeFill = sailColorFillClass(sail.patternColor)
  const emblem = fromSailSymbol(sail.symbol)

  const mainEmblemY = MAIN_EMBLEM_Y[sail.symbolPosition] ?? MAIN_EMBLEM_Y.center
  const foreEmblemY = FORE_EMBLEM_Y[sail.symbolPosition] ?? FORE_EMBLEM_Y.center

  return (
    <svg
      className="h-full w-full select-none"
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      fill="none"
      role="img"
      aria-label={plate.plateAria}
      data-testid="teresina-blueprint-svg"
    >
      <defs>
        {/* Blueprint millimeter grid pattern */}
        <pattern id="blueprint-grid" width="64" height="64" patternUnits="userSpaceOnUse">
          <path
            d="M 64 0 L 0 0 0 64"
            fill="none"
            className="stroke-outline-variant"
            strokeWidth="0.5"
            strokeOpacity="0.25"
          />
          <path
            d="M 16 0 L 16 64 M 32 0 L 32 64 M 48 0 L 48 64 M 0 16 L 64 16 M 0 32 L 64 32 M 0 48 L 64 48"
            fill="none"
            className="stroke-outline-variant"
            strokeWidth="0.2"
            strokeOpacity="0.12"
          />
        </pattern>

        <clipPath id="boat-main-sail-clip">
          <path d={MAIN_SAIL_PATH} />
        </clipPath>
        <clipPath id="boat-fore-sail-clip">
          <path d={FORE_SAIL_PATH} />
        </clipPath>

        {/* Volumetric canvas belly gradients (gonfio aerodinamico vele) */}
        <linearGradient id="boat-sail-belly-main" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="40%" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="70%" stopColor="#000000" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.24" />
        </linearGradient>

        <linearGradient id="boat-sail-belly-fore" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="40%" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="70%" stopColor="#000000" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.24" />
        </linearGradient>

        {/* Wood mast and spar timber gradients */}
        <linearGradient id="wood-mast-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#2c1a11" />
          <stop offset="35%" stopColor="#6e462d" />
          <stop offset="75%" stopColor="#8a5b3a" />
          <stop offset="100%" stopColor="#2c1a11" />
        </linearGradient>

        <linearGradient id="wood-spar-grad" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#28170f" />
          <stop offset="45%" stopColor="#754b30" />
          <stop offset="75%" stopColor="#96633f" />
          <stop offset="100%" stopColor="#28170f" />
        </linearGradient>
      </defs>

      <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} fill="url(#blueprint-grid)" opacity="0.6" />

      {/* Blueprint header stamp & title */}
      <g className="fill-on-surface-variant font-grotesk tracking-widest opacity-60" fontSize="10">
        <text x="50" y="45" fontWeight="bold">
          {plate.plateTitleLine}
        </text>
        <text x="50" y="60">
          {plate.plateVesselLine}
        </text>
        <text x="1050" y="45" textAnchor="end">
          {plate.plateLengthLine}
        </text>
        <text x="1050" y="60" textAnchor="end">
          {plate.plateDraftLine}
        </text>
      </g>

      {/* Nautical Compass Rose (Rosa dei Venti del Cantiere) */}
      <g
        data-testid="compass-rose"
        transform="translate(1260, 95)"
        className="stroke-outline fill-none"
        opacity="0.65"
      >
        <circle cx="0" cy="0" r="38" strokeWidth="1" strokeDasharray="3 3" />
        <circle cx="0" cy="0" r="34" strokeWidth="0.8" />
        <circle cx="0" cy="0" r="28" strokeWidth="0.5" />
        <circle cx="0" cy="0" r="4" className="fill-on-surface-variant stroke-none" />
        {/* Cardinal North Star Arrow */}
        <polygon
          points="0,-34 4,-6 0,0"
          className="fill-primary stroke-primary"
          strokeWidth="0.8"
        />
        <polygon
          points="0,-34 -4,-6 0,0"
          className="fill-primary-container stroke-primary"
          strokeWidth="0.8"
        />
        {/* South Arrow */}
        <polygon points="0,34 4,6 0,0" className="fill-outline stroke-outline" strokeWidth="0.8" />
        <polygon
          points="0,34 -4,6 0,0"
          className="fill-surface-container-high stroke-outline"
          strokeWidth="0.8"
        />
        {/* East Arrow */}
        <polygon points="34,0 6,4 0,0" className="fill-outline stroke-outline" strokeWidth="0.8" />
        <polygon
          points="34,0 6,-4 0,0"
          className="fill-surface-container-high stroke-outline"
          strokeWidth="0.8"
        />
        {/* West Arrow */}
        <polygon
          points="-34,0 -6,4 0,0"
          className="fill-outline stroke-outline"
          strokeWidth="0.8"
        />
        <polygon
          points="-34,0 -6,-4 0,0"
          className="fill-surface-container-high stroke-outline"
          strokeWidth="0.8"
        />
        {/* Intercardinal points */}
        <line x1="-20" y1="-20" x2="20" y2="20" strokeWidth="0.8" />
        <line x1="-20" y1="20" x2="20" y2="-20" strokeWidth="0.8" />
        {/* Wind names */}
        <text
          x="0"
          y="-38"
          textAnchor="middle"
          className="fill-primary font-grotesk font-bold"
          fontSize="8"
        >
          {plate.plateNorth}
        </text>
        <text
          x="44"
          y="3"
          textAnchor="start"
          className="fill-on-surface-variant font-grotesk"
          fontSize="7"
        >
          E
        </text>
        <text
          x="0"
          y="47"
          textAnchor="middle"
          className="fill-on-surface-variant font-grotesk"
          fontSize="7"
        >
          S
        </text>
        <text
          x="-44"
          y="3"
          textAnchor="end"
          className="fill-on-surface-variant font-grotesk"
          fontSize="7"
        >
          W
        </text>
      </g>

      {/* Naval construction stations (Ordinate di costruzione) */}
      <g data-testid="construction-frames" className="stroke-outline-variant" strokeOpacity="0.35">
        {STATIONS.map((station) => (
          <g key={station.id}>
            <line
              x1={station.x}
              y1={490}
              x2={station.x}
              y2={685}
              strokeWidth="0.8"
              strokeDasharray="4 4"
            />
            <circle
              cx={station.x}
              cy={690}
              r="7"
              className="fill-surface stroke-outline-variant"
              strokeWidth="0.8"
            />
            <text
              x={station.x}
              y={693}
              textAnchor="middle"
              className="fill-on-surface-variant font-grotesk font-bold"
              fontSize="8"
            >
              {station.label}
            </text>
          </g>
        ))}
      </g>

      {/* Waterlines & Keel Reference Axis */}
      <g data-testid="waterlines">
        {/* CWL - Galleggiamento di progetto */}
        <line
          x1="60"
          y1="615"
          x2="1320"
          y2="615"
          className="stroke-primary-fixed"
          strokeWidth="1.5"
          strokeDasharray="10 5"
          opacity="0.6"
        />
        <text
          x="70"
          y="610"
          className="fill-primary-fixed font-grotesk font-bold opacity-75"
          fontSize="9"
        >
          C.W.L. (+0.00)
        </text>

        {/* DWL - Galleggiamento a vuoto */}
        <line
          x1="60"
          y1="635"
          x2="1320"
          y2="635"
          className="stroke-outline-variant"
          strokeWidth="0.8"
          strokeDasharray="6 4"
          opacity="0.3"
        />
        <text
          x="70"
          y="630"
          className="fill-on-surface-variant font-grotesk opacity-50"
          fontSize="8"
        >
          D.W.L. (-0.20)
        </text>

        {/* Base flat bottom line */}
        <line
          x1="180"
          y1="675"
          x2="1220"
          y2="675"
          className="stroke-outline-variant"
          strokeWidth="1"
          strokeDasharray="2 4"
          opacity="0.4"
        />
        <text
          x="70"
          y="670"
          className="fill-on-surface-variant font-grotesk opacity-50"
          fontSize="8"
        >
          {plate.plateBase}
        </text>

        {/* Metric scale bar */}
        <g
          transform="translate(1080, 715)"
          className="stroke-outline fill-on-surface-variant font-grotesk"
          fontSize="9"
        >
          <line x1="0" y1="0" x2="200" y2="0" strokeWidth="1.5" />
          <line x1="0" y1="-5" x2="0" y2="5" strokeWidth="1.5" />
          <line x1="50" y1="-3" x2="50" y2="3" strokeWidth="1" />
          <line x1="100" y1="-5" x2="100" y2="5" strokeWidth="1.5" />
          <line x1="200" y1="-5" x2="200" y2="5" strokeWidth="1.5" />
          <text x="0" y="14" textAnchor="middle">
            0m
          </text>
          <text x="50" y="14" textAnchor="middle">
            2.5m
          </text>
          <text x="100" y="14" textAnchor="middle">
            5m
          </text>
          <text x="200" y="14" textAnchor="middle">
            10m
          </text>
        </g>
      </g>

      {/* Atmospheric Lagoon Water & Surface Ripples (Laguna Veneta & Riflesso) */}
      <g
        data-testid="lagoon-water-ripples"
        className="stroke-primary-fixed opacity-40"
        strokeLinecap="round"
      >
        {/* Gentle surface waves around CWL */}
        <path
          d="M 60 622 Q 160 618 260 622 T 460 622 T 660 622 T 860 622 T 1060 622 T 1260 622"
          fill="none"
          strokeWidth="1.2"
          strokeDasharray="16 8"
        />
        <path
          d="M 120 632 Q 220 628 320 632 T 520 632 T 720 632 T 920 632 T 1120 632 T 1320 632"
          fill="none"
          strokeWidth="0.8"
          strokeDasharray="12 12"
        />
        {/* Submerged water movement / ripples under keel */}
        <path
          d="M 180 682 Q 300 686 420 682 T 660 682 T 900 682 T 1140 682"
          fill="none"
          strokeWidth="1"
          strokeDasharray="24 16"
          opacity="0.6"
        />
        <path
          d="M 220 705 Q 360 709 500 705 T 740 705 T 980 705 T 1180 705"
          fill="none"
          strokeWidth="0.7"
          strokeDasharray="30 20"
          opacity="0.35"
        />
        {/* Subtle reflection below the flat bottom */}
        <path
          d="M 240 686 C 360 694 560 696 1020 694 C 1120 692 1180 688 1220 684"
          fill="none"
          className="stroke-outline-variant"
          strokeWidth="1.5"
          strokeDasharray="4 6"
          opacity="0.3"
        />
      </g>

      {/* Standing Rigging & Stays (Manovre e Sartie con bigotte e arridatoi) */}
      <g
        className={`stroke-outline ${activePin === 3 ? 'filter drop-shadow-[0_0_12px_rgba(50,115,220,0.85)]' : ''}`}
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.75"
      >
        {/* Main mast shrouds with lanyards and deadeyes */}
        <line x1="330" y1="565" x2="520" y2="100" />
        <line x1="390" y1="565" x2="520" y2="100" />
        <line x1="610" y1="565" x2="520" y2="100" />

        {/* Foremast shrouds (raked) */}
        <line x1="880" y1="565" x2="1015" y2="130" />
        <line x1="1070" y1="565" x2="1015" y2="130" />

        {/* Triatic stay between mastheads */}
        <line x1="520" y1="100" x2="1015" y2="130" strokeWidth="2.5" />

        {/* Forestay to bow stempost */}
        <line x1="1015" y1="130" x2="1245" y2="530" strokeWidth="2.2" />

        {/* Deadeyes / Bigotte on gunwales */}
        <g className="fill-on-surface stroke-outline" strokeWidth="1">
          <circle cx="330" cy="565" r="3.5" />
          <circle cx="390" cy="565" r="3.5" />
          <circle cx="610" cy="565" r="3.5" />
          <circle cx="880" cy="565" r="3.5" />
          <circle cx="1070" cy="565" r="3.5" />
        </g>

        {/* Sheets & tack ropes (scotte e mure) */}
        <line x1="375" y1="520" x2="260" y2="550" strokeWidth="1.2" strokeDasharray="3 2" />
        <line x1="610" y1="505" x2="530" y2="560" strokeWidth="1.2" strokeDasharray="3 2" />
        <line x1="865" y1="535" x2="780" y2="560" strokeWidth="1.2" strokeDasharray="3 2" />
        <line x1="1065" y1="520" x2="1000" y2="560" strokeWidth="1.2" strokeDasharray="3 2" />
      </g>

      {/* Masts (Albero Maestro & Trinchetto inclinato in avanti a 12°) */}
      <g strokeLinecap="round">
        {/* Main Mast (Albero Maestro) - vertical */}
        <line x1="520" y1="580" x2="520" y2="80" stroke="url(#wood-mast-grad)" strokeWidth="11" />
        <line
          x1="517"
          y1="580"
          x2="517"
          y2="80"
          strokeWidth="2"
          className="stroke-outline-variant"
          opacity="0.6"
        />
        {/* Main masthead truck / formaggetta */}
        <ellipse cx="520" cy="80" rx="9" ry="4" className="fill-on-surface-variant" />
        {/* Halyard block / bozzello di drizza */}
        <rect
          x="515"
          y="88"
          width="10"
          height="7"
          rx="1.5"
          className="fill-on-surface stroke-outline"
          strokeWidth="1"
        />
        <line
          x1="520"
          y1="80"
          x2="520"
          y2="65"
          className="stroke-on-surface-variant"
          strokeWidth="2.5"
        />
        {/* Wind vane / mustacio */}
        <path
          d="M 520 65 L 485 70 L 520 75 Z"
          className="fill-primary stroke-primary"
          strokeWidth="1"
        />

        {/* Foremast (Albero di Trinchetto) - raked forward toward bow */}
        <line
          x1="975"
          y1="580"
          x2="1015"
          y2="125"
          stroke="url(#wood-mast-grad)"
          strokeWidth="9.5"
        />
        <line
          x1="973"
          y1="580"
          x2="1013"
          y2="125"
          strokeWidth="1.8"
          className="stroke-outline-variant"
          opacity="0.6"
        />
        {/* Fore masthead truck / formaggetta */}
        <ellipse cx="1015" cy="125" rx="8" ry="3.5" className="fill-on-surface-variant" />
        <rect
          x="1011"
          y="132"
          width="8"
          height="6"
          rx="1.5"
          className="fill-on-surface stroke-outline"
          strokeWidth="1"
        />
        <line
          x1="1015"
          y1="125"
          x2="1020"
          y2="112"
          className="stroke-on-surface-variant"
          strokeWidth="2"
        />
        {/* Wind pennant */}
        <path
          d="M 1020 112 L 990 116 L 1020 120 Z"
          className="fill-primary-container stroke-primary"
          strokeWidth="1"
        />
      </g>

      {/* Yards (Antenne al Terzo con penna, carro e trincature) */}
      <g
        className={`${activePin === 2 ? 'filter drop-shadow-[0_0_14px_rgba(230,138,0,0.85)]' : ''}`}
        strokeLinecap="round"
      >
        {/* Main yard */}
        <line x1="335" y1="240" x2="648" y2="108" stroke="url(#wood-spar-grad)" strokeWidth="6" />
        <line
          x1="335"
          y1="240"
          x2="648"
          y2="108"
          className="stroke-on-surface-variant"
          strokeWidth="1.2"
          opacity="0.5"
        />
        <circle cx="335" cy="240" r="3.2" className="fill-on-surface" />
        <circle cx="648" cy="108" r="3" className="fill-on-surface" />
        {/* Yard splice lashings (trincature dell'antenna) */}
        <g strokeWidth="2.5" className="stroke-outline">
          <line x1="475" y1="184" x2="480" y2="176" />
          <line x1="485" y1="180" x2="490" y2="172" />
          <line x1="495" y1="176" x2="500" y2="168" />
        </g>

        {/* Fore yard */}
        <line
          x1="840"
          y1="240"
          x2="1100"
          y2="150"
          stroke="url(#wood-spar-grad)"
          strokeWidth="5.5"
        />
        <line
          x1="840"
          y1="240"
          x2="1100"
          y2="150"
          className="stroke-on-surface-variant"
          strokeWidth="1.2"
          opacity="0.5"
        />
        <circle cx="840" cy="240" r="3" className="fill-on-surface" />
        <circle cx="1100" cy="150" r="2.8" className="fill-on-surface" />
        <g strokeWidth="2.5" className="stroke-outline">
          <line x1="960" y1="202" x2="965" y2="194" />
          <line x1="970" y1="198" x2="975" y2="190" />
        </g>
      </g>

      {/* --- Vela Maestra (Mainsail) --- */}
      <g>
        {/* Main canvas body */}
        <path
          d="M 345 242 L 642 112 L 610 505 L 375 525 Z"
          className={`${baseFill} stroke-on-surface-variant`}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Sail cloth seams (ferzi di canapa olona) */}
        <g
          data-testid="sail-cloth-seams"
          className="stroke-on-surface-variant"
          strokeWidth="0.7"
          strokeOpacity="0.35"
        >
          {MAINSAIL_SEAMS.map((sx) => {
            const topY = 242 + ((sx - 345) / (642 - 345)) * (112 - 242)
            const botY = 525 + ((sx - 375) / (610 - 375)) * (505 - 525)
            return <line key={`m-seam-${sx}`} x1={sx} y1={topY} x2={sx} y2={botY} />
          })}
        </g>

        {/* Clipped Geometric Patterns on Mainsail */}
        <g clipPath="url(#boat-main-sail-clip)">
          {sail.pattern === 'bands_2' && (
            <path
              d="M 358 340 L 632 230 L 623 380 L 370 445 Z"
              className={stripeFill}
              opacity="0.95"
            />
          )}

          {sail.pattern === 'bands_3' && (
            <>
              <path
                d="M 350 280 L 636 150 L 630 210 L 354 340 Z"
                className={stripeFill}
                opacity="0.95"
              />
              <path
                d="M 365 420 L 620 310 L 615 390 L 370 480 Z"
                className={stripeFill}
                opacity="0.95"
              />
            </>
          )}

          {sail.pattern === 'diagonal' && (
            <polygon points="345,242 642,112 375,525" className={stripeFill} opacity="0.95" />
          )}

          {sail.pattern === 'vertical_split' && (
            <rect x="493" y="100" width="160" height="430" className={stripeFill} opacity="0.95" />
          )}

          {sail.pattern === 'quarters' && (
            <>
              <polygon
                points="345,242 493,177 493,373 360,383"
                className={stripeFill}
                opacity="0.95"
              />
              <polygon
                points="493,373 626,308 610,505 493,515"
                className={stripeFill}
                opacity="0.95"
              />
            </>
          )}

          {sail.pattern === 'border' && (
            <path
              d={MAIN_SAIL_PATH}
              className={`${stripeFill} stroke-current`}
              strokeWidth="32"
              fill="none"
              opacity="0.95"
            />
          )}

          {/* Volumetric wind belly lighting overlay */}
          <rect x="340" y="100" width="310" height="430" fill="url(#boat-sail-belly-main)" />
        </g>

        {/* Reef bands & dangling reef points (Mani di terzaroli) */}
        <g data-testid="reef-points">
          {/* Main reef band 1 */}
          <path
            d="M 368 450 L 620 385"
            className="stroke-on-surface-variant"
            strokeWidth="1.2"
            strokeDasharray="6 3"
            opacity="0.6"
          />
          {MAIN_REEF_1.map((rx) => {
            const ry = 450 + ((rx - 368) / (620 - 368)) * (385 - 450)
            return (
              <g
                key={`m-rf1-${rx}`}
                className="stroke-on-surface"
                strokeWidth="1.2"
                strokeLinecap="round"
              >
                <line x1={rx} y1={ry} x2={rx - 2} y2={ry + 9} />
                <line x1={rx + 3} y1={ry} x2={rx + 1} y2={ry + 9} />
              </g>
            )
          })}

          {/* Main reef band 2 */}
          <path
            d="M 372 485 L 615 440"
            className="stroke-on-surface-variant"
            strokeWidth="1.2"
            strokeDasharray="6 3"
            opacity="0.6"
          />
          {MAIN_REEF_2.map((rx) => {
            const ry = 485 + ((rx - 372) / (615 - 372)) * (440 - 485)
            return (
              <g
                key={`m-rf2-${rx}`}
                className="stroke-on-surface"
                strokeWidth="1.2"
                strokeLinecap="round"
              >
                <line x1={rx} y1={ry} x2={rx - 2} y2={ry + 9} />
                <line x1={rx + 3} y1={ry} x2={rx + 1} y2={ry + 9} />
              </g>
            )
          })}
        </g>

        {/* Corner reinforcement patches (Fazzoletti di rinforzo) */}
        <polygon
          points="345,242 370,250 360,270"
          className="fill-on-surface-variant"
          opacity="0.25"
        />
        <polygon
          points="642,112 620,135 635,145"
          className="fill-on-surface-variant"
          opacity="0.25"
        />
        <polygon
          points="375,525 395,505 405,523"
          className="fill-on-surface-variant"
          opacity="0.25"
        />
        <polygon
          points="610,505 595,490 610,480"
          className="fill-on-surface-variant"
          opacity="0.25"
        />

        {/* Corner bolt rope cringles (patte di bolina) */}
        <circle
          cx="345"
          cy="242"
          r="3.2"
          className="fill-surface stroke-on-surface"
          strokeWidth="1.2"
        />
        <circle
          cx="642"
          cy="112"
          r="3.2"
          className="fill-surface stroke-on-surface"
          strokeWidth="1.2"
        />
        <circle
          cx="610"
          cy="505"
          r="3.2"
          className="fill-surface stroke-on-surface"
          strokeWidth="1.2"
        />
        <circle
          cx="375"
          cy="525"
          r="3.2"
          className="fill-surface stroke-on-surface"
          strokeWidth="1.2"
        />

        {/* Heraldic emblem on mainsail */}
        <HeraldicEmblemArt
          emblem={emblem}
          x={485}
          y={mainEmblemY}
          scale={0.85}
          monogram={sail.monogram}
          color={sail.symbolColor}
        />
      </g>

      {/* --- Vela di Trinchetto (Foresail) --- */}
      <g>
        {/* Fore canvas body */}
        <path
          d="M 845 240 L 1095 152 L 1065 520 L 865 538 Z"
          className={`${baseFill} stroke-on-surface-variant`}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Sail cloth seams on foresail */}
        <g className="stroke-on-surface-variant" strokeWidth="0.7" strokeOpacity="0.35">
          {FORESAIL_SEAMS.map((sx) => {
            const topY = 240 + ((sx - 845) / (1095 - 845)) * (152 - 240)
            const botY = 538 + ((sx - 865) / (1065 - 865)) * (520 - 538)
            return <line key={`f-seam-${sx}`} x1={sx} y1={topY} x2={sx} y2={botY} />
          })}
        </g>

        {/* Clipped Geometric Patterns on Foresail */}
        <g clipPath="url(#boat-fore-sail-clip)">
          {sail.pattern === 'bands_2' && (
            <path
              d="M 852 342 L 1088 250 L 1080 390 L 860 452 Z"
              className={stripeFill}
              opacity="0.95"
            />
          )}

          {sail.pattern === 'bands_3' && (
            <>
              <path
                d="M 848 290 L 1092 185 L 1086 240 L 852 342 Z"
                className={stripeFill}
                opacity="0.95"
              />
              <path
                d="M 858 410 L 1076 320 L 1070 390 L 862 480 Z"
                className={stripeFill}
                opacity="0.95"
              />
            </>
          )}

          {sail.pattern === 'diagonal' && (
            <polygon points="845,240 1095,152 865,538" className={stripeFill} opacity="0.95" />
          )}

          {sail.pattern === 'vertical_split' && (
            <rect x="970" y="140" width="140" height="420" className={stripeFill} opacity="0.95" />
          )}

          {sail.pattern === 'quarters' && (
            <>
              <polygon
                points="845,240 970,196 970,385 855,392"
                className={stripeFill}
                opacity="0.95"
              />
              <polygon
                points="970,385 1080,336 1065,520 970,529"
                className={stripeFill}
                opacity="0.95"
              />
            </>
          )}

          {sail.pattern === 'border' && (
            <path
              d={FORE_SAIL_PATH}
              className={`${stripeFill} stroke-current`}
              strokeWidth="26"
              fill="none"
              opacity="0.95"
            />
          )}

          {/* Volumetric wind belly lighting overlay */}
          <rect x="840" y="140" width="265" height="405" fill="url(#boat-sail-belly-fore)" />
        </g>

        {/* Reef points on foresail */}
        <g>
          {/* Fore reef band 1 */}
          <path
            d="M 858 458 L 1076 395"
            className="stroke-on-surface-variant"
            strokeWidth="1.2"
            strokeDasharray="6 3"
            opacity="0.6"
          />
          {FORE_REEF_1.map((rx) => {
            const ry = 458 + ((rx - 858) / (1076 - 858)) * (395 - 458)
            return (
              <g
                key={`f-rf1-${rx}`}
                className="stroke-on-surface"
                strokeWidth="1.2"
                strokeLinecap="round"
              >
                <line x1={rx} y1={ry} x2={rx - 2} y2={ry + 8} />
                <line x1={rx + 3} y1={ry} x2={rx + 1} y2={ry + 8} />
              </g>
            )
          })}

          {/* Fore reef band 2 */}
          <path
            d="M 862 498 L 1070 445"
            className="stroke-on-surface-variant"
            strokeWidth="1.2"
            strokeDasharray="6 3"
            opacity="0.6"
          />
          {FORE_REEF_2.map((rx) => {
            const ry = 498 + ((rx - 862) / (1070 - 862)) * (445 - 498)
            return (
              <g
                key={`f-rf2-${rx}`}
                className="stroke-on-surface"
                strokeWidth="1.2"
                strokeLinecap="round"
              >
                <line x1={rx} y1={ry} x2={rx - 2} y2={ry + 8} />
                <line x1={rx + 3} y1={ry} x2={rx + 1} y2={ry + 8} />
              </g>
            )
          })}
        </g>

        {/* Corner reinforcement patches */}
        <polygon
          points="845,240 870,248 860,265"
          className="fill-on-surface-variant"
          opacity="0.25"
        />
        <polygon
          points="1095,152 1075,170 1090,180"
          className="fill-on-surface-variant"
          opacity="0.25"
        />
        <polygon
          points="865,538 885,520 895,536"
          className="fill-on-surface-variant"
          opacity="0.25"
        />
        <polygon
          points="1065,520 1050,505 1065,495"
          className="fill-on-surface-variant"
          opacity="0.25"
        />

        {/* Corner bolt rope cringles on foresail */}
        <circle
          cx="845"
          cy="240"
          r="3"
          className="fill-surface stroke-on-surface"
          strokeWidth="1.2"
        />
        <circle
          cx="1095"
          cy="152"
          r="3"
          className="fill-surface stroke-on-surface"
          strokeWidth="1.2"
        />
        <circle
          cx="1065"
          cy="520"
          r="3"
          className="fill-surface stroke-on-surface"
          strokeWidth="1.2"
        />
        <circle
          cx="865"
          cy="538"
          r="3"
          className="fill-surface stroke-on-surface"
          strokeWidth="1.2"
        />

        {/* Heraldic emblem on foresail */}
        <HeraldicEmblemArt
          emblem={emblem}
          x={965}
          y={foreEmblemY}
          scale={0.7}
          monogram={sail.monogram}
          color={sail.symbolColor}
        />
      </g>

      {/* --- Coperta & Attrezzatura di Bordo (Deck, Hatches, Winch & Nets) --- */}
      <g>
        {/* Working deck sheer line */}
        <path
          d="M 215 562 C 340 568 680 570 1080 562 C 1160 558 1215 548 1245 528"
          fill="none"
          className="stroke-on-surface"
          strokeWidth="2"
        />

        {/* Cargo Hatch (Boccaporto di maestro) */}
        <g
          className={`fill-surface-container-high stroke-outline ${activePin === 4 ? 'filter drop-shadow-[0_0_12px_rgba(0,168,150,0.85)]' : ''}`}
          strokeWidth="1.5"
        >
          <rect x="650" y="555" width="85" height="12" rx="2" />
          <line x1="665" y1="555" x2="665" y2="567" strokeWidth="1" />
          <line x1="685" y1="555" x2="685" y2="567" strokeWidth="1" />
          <line x1="705" y1="555" x2="705" y2="567" strokeWidth="1" />
          <line x1="720" y1="555" x2="720" y2="567" strokeWidth="1" />
        </g>

        {/* Fore crew hatch (Tambuccio di prua) */}
        <rect
          x="1100"
          y="546"
          width="45"
          height="10"
          rx="2"
          className="fill-surface-container-high stroke-outline"
          strokeWidth="1.2"
        />

        {/* Deck Fishing Winch / Argano da pesca (Tartana / Calata reti) */}
        <g data-testid="fishing-winch" className="stroke-on-surface">
          {/* Winch barrel / tamburo */}
          <rect
            x="775"
            y="548"
            width="36"
            height="18"
            rx="3"
            className="fill-surface-container-lowest stroke-outline"
            strokeWidth="1.5"
          />
          <line x1="782" y1="548" x2="782" y2="566" strokeWidth="1" className="stroke-outline" />
          <line x1="793" y1="548" x2="793" y2="566" strokeWidth="1" className="stroke-outline" />
          <line x1="804" y1="548" x2="804" y2="566" strokeWidth="1" className="stroke-outline" />
          {/* Winch cheek plates */}
          <line x1="772" y1="568" x2="775" y2="544" strokeWidth="3" strokeLinecap="round" />
          <line x1="814" y1="568" x2="811" y2="544" strokeWidth="3" strokeLinecap="round" />
          {/* Handspikes / levers */}
          <line
            x1="793"
            y1="548"
            x2="793"
            y2="532"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="stroke-primary"
          />
          <circle cx="793" cy="532" r="3" className="fill-primary stroke-none" />
          {/* Coiled warp rope */}
          <path
            d="M 770 565 Q 755 570 745 565 Q 735 560 740 568"
            fill="none"
            strokeWidth="1.5"
            className="stroke-outline-variant"
          />
        </g>

        {/* Stowed fishing net bundles (Reti da posta e sugheri) */}
        <g className="stroke-outline-variant" strokeWidth="1.2">
          <path
            d="M 825 566 Q 840 554 855 566 Z"
            className="fill-primary-container"
            opacity="0.6"
          />
          <path d="M 828 564 Q 840 557 852 564" fill="none" strokeDasharray="2 2" />
          {/* Cork floats */}
          <circle cx="832" cy="560" r="1.8" className="fill-primary stroke-none" />
          <circle cx="840" cy="558" r="1.8" className="fill-primary stroke-none" />
          <circle cx="848" cy="561" r="1.8" className="fill-primary stroke-none" />
        </g>
      </g>

      {/* --- Scafo (Hull, Keel, Strakes & Planking) --- */}
      <g
        className={
          activePin === 1 ? 'filter drop-shadow-[0_0_14px_rgba(184,93,25,0.85)]' : undefined
        }
      >
        {/* Lower hull & bottom pitch (Opera viva - fondo piatto bragozzo) */}
        <path
          d="M 215 580 C 235 650 335 675 560 675 L 1020 675 C 1140 675 1215 635 1255 580 Z"
          className="fill-inverse-surface stroke-on-surface"
          strokeWidth="3.5"
        />

        {/* Upper topsides & sheer strake (Opera morta - fianchi e fasciame) */}
        <path
          d="M 205 580 C 220 635 300 660 540 660 L 1040 660 C 1160 660 1220 620 1255 580 C 1262 565 1250 540 1228 535 C 1140 550 700 558 215 558 C 195 558 198 568 205 580 Z"
          className="fill-primary-container stroke-primary"
          strokeWidth="2.5"
        />

        {/* Traditional Chioggia Geometric Frieze (Fregio a denti di lupo chioggiotto) */}
        <g
          data-testid="decorative-frieze"
          className="fill-primary stroke-outline-variant"
          strokeWidth="0.5"
          opacity="0.85"
        >
          {[
            260, 290, 320, 350, 380, 410, 440, 470, 500, 530, 560, 590, 620, 650, 680, 710, 740,
            770, 800, 830, 860, 890, 920, 950, 980, 1010, 1040, 1070, 1100, 1130, 1160, 1190,
          ].map((fx) => {
            const fy =
              563 + ((fx - 200) / (1256 - 200)) * (550 - 563) + Math.sin((fx - 200) / 300) * 12
            return (
              <polygon
                key={`frieze-${fx}`}
                points={`${fx},${fy} ${fx + 10},${fy - 7} ${fx + 20},${fy}`}
                className="fill-primary-container stroke-primary"
              />
            )
          })}
        </g>

        {/* Detailed oak planking lines (Fasciame in rovere calafatato) */}
        <g className="stroke-outline-variant" strokeWidth="1.2" strokeOpacity="0.55">
          {/* Garboard strake / torello */}
          <path d="M 240 650 C 450 665 920 665 1195 645" fill="none" />
          {/* Bottom planking seams */}
          <path d="M 230 625 C 430 645 940 645 1220 620" fill="none" />
          {/* Waterline planking strake */}
          <path d="M 220 605 C 410 625 960 625 1240 595" fill="none" />
          {/* Upper sheer strake */}
          <path d="M 210 585 C 400 602 980 602 1250 575" fill="none" />
        </g>

        {/* Rub rail / Cinta di protezione (Bottazzo) with copper rivets */}
        <g>
          <path
            d="M 200 572 C 400 590 980 590 1256 560"
            fill="none"
            className="stroke-on-surface"
            strokeWidth="4"
          />
          {/* Fastener rivet heads along rub rail */}
          <g className="fill-primary-fixed stroke-none">
            {[260, 340, 420, 500, 580, 660, 740, 820, 900, 980, 1060, 1140, 1220].map((rx) => {
              const ry =
                572 + ((rx - 200) / (1256 - 200)) * (560 - 572) + Math.sin((rx - 200) / 300) * 16
              return <circle key={`rivet-${rx}`} cx={rx} cy={ry} r="1.5" />
            })}
          </g>
        </g>

        {/* Gunwale (Falchetta) with scupper holes (ombrali) */}
        <g className="stroke-outline" strokeWidth="1">
          <ellipse cx="450" cy="565" rx="3" ry="1.5" className="fill-surface" />
          <ellipse cx="650" cy="567" rx="3" ry="1.5" className="fill-surface" />
          <ellipse cx="850" cy="567" rx="3" ry="1.5" className="fill-surface" />
          <ellipse cx="1050" cy="564" rx="3" ry="1.5" className="fill-surface" />
        </g>

        {/* Duck-bill bow stempost (Asta di prua a becco d'anatra) */}
        <path
          d="M 1228 535 C 1250 520 1268 495 1272 480 C 1275 470 1265 465 1258 472 C 1250 482 1242 505 1225 525 Z"
          className="fill-inverse-surface stroke-on-surface"
          strokeWidth="2"
        />

        {/* Traditional Venetian Bragozzo Bow Eye (Occhio di prua chioggiotto apotropaico) */}
        <g data-testid="bragozzo-bow-eye" transform="translate(1208, 542)">
          {/* Outer protective almond eye */}
          <path
            d="M -16 0 Q 0 -10 16 0 Q 0 10 -16 0 Z"
            className="fill-surface-container-lowest stroke-on-surface"
            strokeWidth="1.8"
          />
          {/* Inner contour ring */}
          <path
            d="M -12 0 Q 0 -7 12 0 Q 0 7 -12 0 Z"
            fill="none"
            className="stroke-primary"
            strokeWidth="0.8"
          />
          {/* Iris */}
          <circle cx="0" cy="0" r="6" className="fill-primary stroke-primary" strokeWidth="1" />
          {/* Pupil */}
          <circle cx="0" cy="0" r="2.5" className="fill-on-surface stroke-none" />
          <circle cx="1.2" cy="-1.2" r="1" className="fill-surface-container-lowest stroke-none" />
          {/* Eyelash / sun flare rays */}
          <line x1="-10" y1="-7" x2="-14" y2="-12" className="stroke-primary" strokeWidth="1.2" />
          <line x1="0" y1="-9" x2="0" y2="-15" className="stroke-primary" strokeWidth="1.2" />
          <line x1="10" y1="-7" x2="14" y2="-12" className="stroke-primary" strokeWidth="1.2" />
        </g>

        {/* Admiralty Bow Anchor (Ancora ammiragliato con ceppo in legno) */}
        <g
          transform="translate(1160, 560) rotate(25)"
          className="stroke-on-surface"
          strokeWidth="2"
        >
          {/* Anchor shank */}
          <line x1="0" y1="0" x2="0" y2="38" />
          {/* Wooden stock / ceppo */}
          <line
            x1="-12"
            y1="6"
            x2="12"
            y2="6"
            strokeWidth="4"
            className="stroke-on-surface-variant"
            strokeLinecap="round"
          />
          {/* Curved arms and flukes */}
          <path d="M -15 30 Q 0 42 15 30" fill="none" strokeWidth="2.5" />
          {/* Ring */}
          <circle cx="0" cy="-3" r="3.5" fill="none" strokeWidth="1.8" />
        </g>
      </g>

      {/* --- Timone da Bragozzo (Iconic Laguna Rudder & Tiller) --- */}
      <g>
        {/* Massive wooden rudder blade (Timone a zampa) extending below the flat bottom */}
        <path
          d="M 205 558 L 142 558 C 120 600 110 670 130 720 C 140 732 170 730 185 710 C 196 675 202 620 205 558 Z"
          className="fill-inverse-surface stroke-on-surface"
          strokeWidth="3"
        />

        {/* Sternpost gudgeons & pintles (Agugliotti e femminelle sul dritto di poppa) */}
        <rect
          x="200"
          y="580"
          width="7"
          height="12"
          rx="2"
          className="fill-on-surface stroke-outline"
          strokeWidth="1"
        />
        <rect
          x="200"
          y="635"
          width="7"
          height="12"
          rx="2"
          className="fill-on-surface stroke-outline"
          strokeWidth="1"
        />

        {/* Rudder blade plank seams & iron straps (Ferramenta del timone) */}
        <g className="stroke-outline-variant" strokeWidth="1.2">
          {/* Vertical wood grain lines */}
          <path d="M 160 560 C 148 610 145 665 155 715" fill="none" />
          <path d="M 180 560 C 172 610 172 660 178 700" fill="none" />

          {/* Horizontal iron reinforcing bands with bolt heads */}
          <line x1="135" y1="600" x2="204" y2="595" strokeWidth="2.5" className="stroke-outline" />
          <circle cx="160" cy="599" r="1.5" className="fill-primary stroke-none" />
          <circle cx="185" cy="597" r="1.5" className="fill-primary stroke-none" />

          <line x1="125" y1="650" x2="198" y2="645" strokeWidth="2.5" className="stroke-outline" />
          <circle cx="150" cy="649" r="1.5" className="fill-primary stroke-none" />
          <circle cx="175" cy="647" r="1.5" className="fill-primary stroke-none" />

          <line x1="135" y1="695" x2="188" y2="690" strokeWidth="2.5" className="stroke-outline" />
        </g>

        {/* Rudder lifting chains / tackle with forged links (Catena di recupero del timone) */}
        <g className="stroke-outline fill-none" strokeWidth="1.2">
          <ellipse cx="152" cy="556" rx="4" ry="2.5" />
          <ellipse cx="162" cy="552" rx="4" ry="2.5" />
          <ellipse cx="172" cy="548" rx="4" ry="2.5" />
          <ellipse cx="182" cy="544" rx="4" ry="2.5" />
          <ellipse cx="192" cy="541" rx="4" ry="2.5" />
        </g>

        {/* Tiller / Barra del timone with shaped grip */}
        <path
          d="M 138 558 C 160 550 200 542 250 542"
          fill="none"
          className="stroke-on-surface-variant"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Tiller grip handle */}
        <circle
          cx="250"
          cy="542"
          r="3.5"
          className="fill-primary stroke-on-surface"
          strokeWidth="1"
        />
      </g>
    </svg>
  )
}
