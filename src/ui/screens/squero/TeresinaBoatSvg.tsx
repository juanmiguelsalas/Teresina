/**
 * Technical SVG Elevation Drawing of Bragozzo Teresina.
 * Dynamically projects heraldic sail colors and family emblems.
 */

import type { SailDesign } from '../../../core/types.js'
import { fromSailSymbol, sailColorFillClass } from './heraldic.js'
import { HeraldicEmblemArt } from './HeraldicEmblemArt.js'

export interface TeresinaBoatSvgProps {
  sail: SailDesign
}

export function TeresinaBoatSvg({ sail }: TeresinaBoatSvgProps): JSX.Element {
  const baseFill = sailColorFillClass(sail.baseColor)
  const stripeFill = sailColorFillClass(sail.patternColor)
  const emblem = fromSailSymbol(sail.symbol)

  return (
    <svg
      className="h-full w-full select-none"
      viewBox="0 0 1376 768"
      fill="none"
      role="img"
      aria-label="Profilo Tecnico Bragozzo Teresina"
      data-testid="teresina-blueprint-svg"
    >
      {/* Blueprint background grid watermark */}
      <defs>
        <pattern id="blueprint-grid" width="64" height="64" patternUnits="userSpaceOnUse">
          <path
            d="M 64 0 L 0 0 0 64"
            fill="none"
            className="stroke-outline-variant"
            strokeWidth="0.5"
            strokeOpacity="0.3"
          />
        </pattern>
      </defs>
      <rect width="1376" height="768" fill="url(#blueprint-grid)" opacity="0.5" />

      {/* Waterline reference axis */}
      <line
        x1="80"
        y1="640"
        x2="1300"
        y2="640"
        className="stroke-primary-fixed"
        strokeWidth="1.5"
        strokeDasharray="8 6"
        opacity="0.4"
      />

      {/* Standing Rigging & Stays (Manovre e Sartie) */}
      <g className="stroke-outline" strokeWidth="2" strokeLinecap="round" opacity="0.65">
        {/* Main mast rigging */}
        <line x1="320" y1="580" x2="520" y2="100" />
        <line x1="620" y1="580" x2="520" y2="100" />
        <line x1="720" y1="580" x2="980" y2="150" />
        <line x1="1120" y1="590" x2="980" y2="150" />
        {/* Triatic stay between mastheads */}
        <line x1="520" y1="100" x2="980" y2="150" strokeWidth="2.5" />
        {/* Forestay to bow stem */}
        <line x1="980" y1="150" x2="1240" y2="580" strokeWidth="2" />
      </g>

      {/* Masts (Albero Maestro & Trinchetto) */}
      <g className="stroke-on-surface-variant" strokeWidth="10" strokeLinecap="round">
        <line x1="520" y1="590" x2="520" y2="85" />
        <line x1="980" y1="595" x2="980" y2="135" />
      </g>

      {/* Yards (Antenne al terzo) */}
      <g className="stroke-on-surface-variant" strokeWidth="6" strokeLinecap="round">
        {/* Main yard */}
        <line x1="360" y1="210" x2="650" y2="110" />
        {/* Fore yard */}
        <line x1="840" y1="230" x2="1100" y2="150" />
      </g>

      {/* --- Vela Maestra (Mainsail) --- */}
      <g>
        {/* Sail canvas body */}
        <path
          d="M 368 218 L 642 118 L 610 510 L 400 530 Z"
          className={`${baseFill} stroke-on-surface-variant`}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Heraldic horizontal band (Fascia araldica) */}
        <path d="M 378 330 L 632 230 L 624 380 L 390 440 Z" className={stripeFill} opacity="0.95" />

        {/* Heraldic emblem on mainsail center */}
        <HeraldicEmblemArt emblem={emblem} x={480} y={290} scale={0.85} />
      </g>

      {/* --- Vela di Trinchetto (Foresail) --- */}
      <g>
        {/* Foresail canvas body */}
        <path
          d="M 848 238 L 1092 158 L 1060 520 L 870 535 Z"
          className={`${baseFill} stroke-on-surface-variant`}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Heraldic horizontal band on foresail */}
        <path
          d="M 856 340 L 1084 255 L 1076 390 L 864 450 Z"
          className={stripeFill}
          opacity="0.95"
        />

        {/* Heraldic emblem on foresail center */}
        <HeraldicEmblemArt emblem={emblem} x={960} y={320} scale={0.7} />
      </g>

      {/* --- Scafo (Hull & Keel) --- */}
      <g>
        {/* Lower hull & bottom pitch */}
        <path
          d="M 220 580 C 240 650 340 675 560 675 L 1020 675 C 1140 675 1210 635 1245 580 Z"
          className="fill-inverse-surface stroke-on-surface"
          strokeWidth="3.5"
        />

        {/* Upper topsides & sheer strake */}
        <path
          d="M 205 580 C 220 635 300 660 540 660 L 1040 660 C 1160 660 1220 620 1255 580 C 1260 568 1250 562 1230 562 L 215 562 C 200 562 198 568 205 580 Z"
          className="fill-primary-container stroke-primary"
          strokeWidth="2.5"
        />

        {/* Wood planking lines (Fasciame in rovere) */}
        <g className="stroke-outline-variant" strokeWidth="1.5" strokeOpacity="0.5">
          <path d="M 230 605 C 400 625 900 625 1235 600" />
          <path d="M 260 630 C 450 645 880 645 1205 625" />
        </g>
      </g>

      {/* --- Timone (Rudder) --- */}
      <g>
        <path
          d="M 202 560 L 140 560 C 125 595 115 670 135 715 C 142 725 165 725 178 710 C 190 675 198 620 202 560 Z"
          className="fill-inverse-surface stroke-on-surface"
          strokeWidth="3"
        />
        {/* Tiller / Barra del timone */}
        <line
          x1="140"
          y1="560"
          x2="240"
          y2="548"
          className="stroke-on-surface-variant"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  )
}
