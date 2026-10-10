/**
 * Reusable SVG Heraldic Emblem component.
 * Renders traditional Chioggia and Bellaria maritime emblems.
 */

import type { SailColorName } from '../../../core/types.js'
import { HeraldicEmblem, sailColorFillClass, sailColorStrokeClass } from './heraldic.js'

export interface HeraldicEmblemArtProps {
  emblem: HeraldicEmblem
  x?: number
  y?: number
  scale?: number
  monogram?: string
  color?: SailColorName
}

const SUN_RAYS: readonly number[] = [0, 45, 90, 135, 180, 225, 270, 315]

const PENTACLE_POINTS = ['0,-38', '22,30', '-36,-12', '36,-12', '-22,30'].join(' ')

export function HeraldicEmblemArt({
  emblem,
  x = 0,
  y = 0,
  scale = 1,
  monogram = 'TS',
  color,
}: HeraldicEmblemArtProps): JSX.Element | null {
  const transform = `translate(${x}, ${y}) scale(${scale})`
  const fillClass = color ? sailColorFillClass(color) : 'fill-primary'
  const strokeClass = color ? sailColorStrokeClass(color) : 'stroke-primary'

  if (emblem === HeraldicEmblem.Sun) {
    return (
      <g transform={transform} data-testid="sun-emblem">
        <circle r="44" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        <circle
          r="38"
          fill="none"
          className={strokeClass}
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        <circle r="13" className={`${fillClass} ${strokeClass}`} strokeWidth="2" />
        <circle r="4" className="fill-surface-container-lowest" />
        {/* 12 Traditional Chioggia solar rays: alternating straight triangular and flame curves */}
        <g className={strokeClass} strokeWidth="2.5" strokeLinecap="round">
          {SUN_RAYS.map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <line x1="0" y1="-38" x2="0" y2="-17" />
              {/* Flame ray offset by 22.5 deg */}
              <path
                d="M 0 -19 Q 4 -28 0 -36"
                fill="none"
                strokeWidth="1.8"
                transform="rotate(22.5)"
              />
            </g>
          ))}
        </g>
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Star) {
    return (
      <g transform={transform} data-testid="star-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        <circle r="37" fill="none" className={strokeClass} strokeWidth="1" strokeDasharray="2 2" />
        {/* Faceted 8-point Venetian compass star */}
        <g className={strokeClass} strokeWidth="1.5" strokeLinejoin="round">
          {/* Cardinal points (N, S, E, W) */}
          <polygon points="0,-35 4,-8 0,0" className={fillClass} />
          <polygon points="0,-35 -4,-8 0,0" className="fill-surface-container-lowest" />
          <polygon points="0,35 -4,8 0,0" className={fillClass} />
          <polygon points="0,35 4,8 0,0" className="fill-surface-container-lowest" />
          <polygon points="35,0 8,4 0,0" className={fillClass} />
          <polygon points="35,0 8,-4 0,0" className="fill-surface-container-lowest" />
          <polygon points="-35,0 -8,-4 0,0" className={fillClass} />
          <polygon points="-35,0 -8,4 0,0" className="fill-surface-container-lowest" />
          {/* Ordinal points (NE, SE, SW, NW) */}
          <polygon points="18,-18 3,-5 0,0" className={fillClass} />
          <polygon points="18,-18 5,-3 0,0" className="fill-surface-container-lowest" />
          <polygon points="18,18 5,3 0,0" className={fillClass} />
          <polygon points="18,18 3,5 0,0" className="fill-surface-container-lowest" />
          <polygon points="-18,18 -3,5 0,0" className={fillClass} />
          <polygon points="-18,18 -5,3 0,0" className="fill-surface-container-lowest" />
          <polygon points="-18,-18 -5,-3 0,0" className={fillClass} />
          <polygon points="-18,-18 -3,-5 0,0" className="fill-surface-container-lowest" />
        </g>
        <circle r="3" className={`${fillClass} ${strokeClass}`} strokeWidth="1" />
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Anchor) {
    return (
      <g transform={transform} data-testid="anchor-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        {/* Shackle ring */}
        <circle cy="-27" r="6" className={strokeClass} strokeWidth="2.5" fill="none" />
        {/* Wooden stock / ceppo */}
        <rect
          x="-22"
          y="-20"
          width="44"
          height="6"
          rx="2"
          className={`${fillClass} ${strokeClass}`}
          strokeWidth="1.2"
        />
        {/* Shank / fuso */}
        <line
          x1="0"
          y1="-14"
          x2="0"
          y2="28"
          className={strokeClass}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        {/* Curved arms / bracci */}
        <path
          d="M -26 14 C -22 34 22 34 26 14"
          className={strokeClass}
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
        {/* Triangular flukes / patte con unghie */}
        <polygon points="-28,12 -19,13 -25,22" className={fillClass} />
        <polygon points="28,12 19,13 25,22" className={fillClass} />
        {/* Anchor crown collar */}
        <circle cy="28" r="3" className={fillClass} />
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Stripes) {
    return (
      <g transform={transform} data-testid="stripes-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        {/* Venetian maritime cross & striped bars */}
        <g className={strokeClass} strokeLinecap="round">
          {/* Horizontal main bar */}
          <rect
            x="-28"
            y="-6"
            width="56"
            height="12"
            rx="2"
            className={`${fillClass} ${strokeClass}`}
            strokeWidth="2"
          />
          {/* Secondary parallel stripes */}
          <line x1="-24" y1="-18" x2="24" y2="-18" strokeWidth="4.5" />
          <line x1="-24" y1="18" x2="24" y2="18" strokeWidth="4.5" />
          {/* Potent cross end finials */}
          <line x1="-28" y1="-10" x2="-28" y2="10" strokeWidth="3" />
          <line x1="28" y1="-10" x2="28" y2="10" strokeWidth="3" />
        </g>
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Oculus) {
    return (
      <g transform={transform} data-testid="oculus-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        {/* Protective almond eye profile */}
        <path
          d="M -34 0 Q 0 -22 34 0 Q 0 22 -34 0 Z"
          className={`fill-surface-container-lowest ${strokeClass}`}
          strokeWidth="2.5"
        />
        {/* Iris ring */}
        <circle r="14" className={`${fillClass} ${strokeClass}`} strokeWidth="2" />
        {/* Inner pupil */}
        <circle r="6" className="fill-on-surface" />
        {/* Specular light glint */}
        <circle cx="3" cy="-3" r="3" className="fill-surface-container-lowest" />
        {/* Apotropaic sun-flare lashes */}
        <g className={strokeClass} strokeWidth="1.8" strokeLinecap="round">
          <line x1="-18" y1="-13" x2="-25" y2="-21" />
          <line x1="0" y1="-17" x2="0" y2="-26" />
          <line x1="18" y1="-13" x2="25" y2="-21" />
          <line x1="-18" y1="13" x2="-25" y2="21" />
          <line x1="0" y1="17" x2="0" y2="26" />
          <line x1="18" y1="13" x2="25" y2="21" />
        </g>
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Fish) {
    return (
      <g transform={transform} data-testid="fish-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        {/* Streamlined Adriatic mackerel (sgombro) */}
        <g className={strokeClass} strokeWidth="2" strokeLinejoin="round">
          {/* Dorsal fin */}
          <path d="M -8 -13 Q 5 -24 16 -10 Z" className={fillClass} />
          {/* Fish torso */}
          <path
            d="M -30 0 C -24 -14 12 -14 26 -2 C 22 14 -20 14 -30 0 Z"
            className={`${fillClass} ${strokeClass}`}
            strokeWidth="2.5"
          />
          {/* Forked tail fin */}
          <polygon points="24,-1 36,-13 32,0 36,13 24,1" className={fillClass} />
          {/* Operculum / gill slit */}
          <path d="M -16 -8 Q -12 0 -16 8" fill="none" strokeWidth="1.8" />
          {/* Pectoral fin */}
          <path d="M -10 2 Q 0 8 -4 12 Z" className={fillClass} />
          {/* Eye & specular glint */}
          <circle cx="-22" cy="-3" r="3.5" className="fill-surface-container-lowest" />
          <circle cx="-22" cy="-3" r="1.8" className="fill-on-surface" />
        </g>
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Moon) {
    return (
      <g transform={transform} data-testid="moon-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        {/* Beveled waxing crescent moon */}
        <path
          d="M 14 -32 A 34 34 0 1 0 14 32 A 26 26 0 1 1 14 -32 Z"
          className={`${fillClass} ${strokeClass}`}
          strokeWidth="2"
        />
        {/* Star accents in celestial void */}
        <polygon
          points="-2,-6 0,-1 5,0 1,3 2,8 -2,4 -6,7 -4,2 -8,0 -3,-1"
          className={fillClass}
          transform="translate(18, -4) scale(0.6)"
        />
        <circle cx="20" cy="14" r="2.2" className={fillClass} />
        <circle cx="12" cy="-18" r="1.5" className={fillClass} />
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Heart) {
    return (
      <g transform={transform} data-testid="heart-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        {/* Sacred ex-voto flame crest on top */}
        <path
          d="M -7 -13 Q 0 -29 0 -31 Q 7 -22 3 -13 Q 0 -10 -7 -13 Z"
          className={`${fillClass} ${strokeClass}`}
          strokeWidth="1.5"
        />
        {/* Volumetric maritime heart */}
        <path
          d="M 0 29 C -30 6 -30 -18 0 -8 C 30 -18 30 6 0 29 Z"
          className={`${fillClass} ${strokeClass}`}
          strokeWidth="2.5"
        />
        {/* Inner highlight contour */}
        <path
          d="M -20 -4 C -22 5 -12 16 0 23"
          fill="none"
          stroke="currentColor"
          className="stroke-surface-container-lowest opacity-40"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Pentacle) {
    return (
      <g transform={transform} data-testid="pentacle-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        {/* Inner protective cord circle */}
        <circle
          r="34"
          fill="none"
          className={strokeClass}
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        {/* Interlaced pentacle lines */}
        <polygon
          points={PENTACLE_POINTS}
          fill="none"
          className={strokeClass}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <circle r="6" className={`${fillClass} ${strokeClass}`} strokeWidth="1.5" />
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Initials) {
    return (
      <g transform={transform} data-testid="initials-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        {/* Decorative nautical rope border */}
        <circle
          r="36"
          fill="none"
          className={strokeClass}
          strokeWidth="1.5"
          strokeDasharray="4 2"
        />
        <circle r="33" fill="none" className={strokeClass} strokeWidth="0.8" />
        {/* Monogram letters */}
        <text
          x="0"
          y="10"
          textAnchor="middle"
          className={`${fillClass} font-bold text-2xl tracking-widest select-none font-serif`}
        >
          {monogram.slice(0, 2).toUpperCase()}
        </text>
      </g>
    )
  }

  return null
}
