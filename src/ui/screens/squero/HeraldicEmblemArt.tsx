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
        <circle r="44" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="3" />
        <circle r="12" className={fillClass} />
        <g className={strokeClass} strokeWidth="3" strokeLinecap="round">
          {SUN_RAYS.map((deg) => (
            <line key={deg} x1="0" y1="-44" x2="0" y2="-14" transform={`rotate(${deg})`} />
          ))}
        </g>
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Star) {
    return (
      <g transform={transform} data-testid="star-emblem">
        <circle r="40" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        <polygon
          points="0,-32 9,-10 32,-9 14,7 20,30 0,16 -20,30 -14,7 -32,-9 -9,-10"
          className={fillClass}
        />
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Anchor) {
    return (
      <g transform={transform} data-testid="anchor-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        <g className={strokeClass} strokeWidth="4" strokeLinecap="round" fill="none">
          <circle cy="-18" r="8" />
          <line x1="0" y1="-10" x2="0" y2="28" />
          <line x1="-16" y1="-2" x2="16" y2="-2" />
          <path d="M -24 16 C -18 32 18 32 24 16" />
        </g>
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Stripes) {
    return (
      <g transform={transform} data-testid="stripes-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        <g className={strokeClass} strokeWidth="5" strokeLinecap="round">
          <line x1="-24" y1="-14" x2="24" y2="-14" />
          <line x1="-28" y1="0" x2="28" y2="0" />
          <line x1="-24" y1="14" x2="24" y2="14" />
        </g>
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Oculus) {
    return (
      <g transform={transform} data-testid="oculus-emblem">
        <ellipse
          rx="42"
          ry="24"
          className={`fill-surface-container-lowest ${strokeClass}`}
          strokeWidth="3"
        />
        <circle r="14" className={`${fillClass} ${strokeClass}`} strokeWidth="1.5" />
        <circle cx="3" cy="-3" r="4" className="fill-surface-container-lowest" />
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Fish) {
    return (
      <g transform={transform} data-testid="fish-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        <g className={`${fillClass} ${strokeClass}`} strokeWidth="2">
          <ellipse rx="26" ry="12" />
          <polygon points="18,0 36,-14 36,14" />
          <circle cx="-16" cy="-3" r="2.5" className="fill-surface-container-lowest" />
        </g>
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Moon) {
    return (
      <g transform={transform} data-testid="moon-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        <path
          d="M 12 -30 A 32 32 0 1 0 12 30 A 24 24 0 1 1 12 -30 Z"
          className={`${fillClass} ${strokeClass}`}
          strokeWidth="1.5"
        />
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Heart) {
    return (
      <g transform={transform} data-testid="heart-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        <path
          d="M 0 28 C -28 6 -28 -20 0 -8 C 28 -20 28 6 0 28 Z"
          className={`${fillClass} ${strokeClass}`}
          strokeWidth="1.5"
        />
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Pentacle) {
    return (
      <g transform={transform} data-testid="pentacle-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        <polygon
          points={PENTACLE_POINTS}
          fill="none"
          className={strokeClass}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Initials) {
    return (
      <g transform={transform} data-testid="initials-emblem">
        <circle r="42" className={`fill-primary-fixed ${strokeClass}`} strokeWidth="2.5" />
        <text
          x="0"
          y="10"
          textAnchor="middle"
          className={`${fillClass} font-bold text-2xl tracking-wider select-none font-serif`}
        >
          {monogram.slice(0, 2).toUpperCase()}
        </text>
      </g>
    )
  }

  return null
}
