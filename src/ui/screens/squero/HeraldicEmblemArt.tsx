/**
 * Reusable SVG Heraldic Emblem component.
 * Renders the Chioggia and Bellaria traditional maritime emblems.
 */

import { HeraldicEmblem } from './heraldic.js'

export interface HeraldicEmblemArtProps {
  emblem: HeraldicEmblem
  x?: number
  y?: number
  scale?: number
}

const SUN_RAYS: readonly number[] = [0, 45, 90, 135, 180, 225, 270, 315]

export function HeraldicEmblemArt({
  emblem,
  x = 0,
  y = 0,
  scale = 1,
}: HeraldicEmblemArtProps): JSX.Element | null {
  const transform = `translate(${x}, ${y}) scale(${scale})`

  if (emblem === HeraldicEmblem.Sun) {
    return (
      <g transform={transform} data-testid="sun-emblem">
        <circle r="44" className="fill-primary-fixed stroke-primary" strokeWidth="3" />
        <circle r="12" className="fill-primary" />
        <g className="stroke-primary" strokeWidth="3" strokeLinecap="round">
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
        <circle r="40" className="fill-primary-fixed stroke-primary" strokeWidth="2.5" />
        <polygon
          points="0,-32 9,-10 32,-9 14,7 20,30 0,16 -20,30 -14,7 -32,-9 -9,-10"
          className="fill-primary"
        />
      </g>
    )
  }

  if (emblem === HeraldicEmblem.Anchor) {
    return (
      <g transform={transform} data-testid="anchor-emblem">
        <circle r="42" className="fill-primary-fixed stroke-primary" strokeWidth="2.5" />
        <g className="stroke-primary" strokeWidth="4" strokeLinecap="round" fill="none">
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
        <circle r="42" className="fill-primary-fixed stroke-primary" strokeWidth="2.5" />
        <g className="stroke-primary" strokeWidth="5" strokeLinecap="round">
          <line x1="-24" y1="-14" x2="24" y2="-14" />
          <line x1="-28" y1="0" x2="28" y2="0" />
          <line x1="-24" y1="14" x2="24" y2="14" />
        </g>
      </g>
    )
  }

  return null
}
