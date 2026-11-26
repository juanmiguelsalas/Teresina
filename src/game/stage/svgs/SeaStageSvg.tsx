/**
 * Sea — the bragozzo working out to the fishing ground.
 *
 * Composes the shared Sky and Sea strips with the boat at centre, gulls
 * and the distant shore. Ink-and-wash, no canvas.
 *
 * The plate is live, not a still: `trim` re-poses the sail, `heading`
 * heels the boat, and `wind` roughens the wave lines, so the drawing
 * matches the sortie state set at the sea table.
 */

import { Plate } from './Plate'
import { INK, MOSS, PAPER } from './palette'
import { BoatSvg } from './BoatSvg'
import { SkySvg } from './SkySvg'
import { SeaSvg } from './SeaSvg'
import type { SVGProps } from 'react'
import type { SailTrim, TackHeading, Wind } from '../../../core/types.js'

/** Map the tack heading to a heel angle in degrees. */
function heelForHeading(heading: TackHeading): number {
  switch (heading) {
    case 'bow':
      return 2
    case 'beam':
      return 8
    case 'quarter':
      return 14
  }
}

/** Map wind strength (0-3) to a wave-line opacity boost. */
function chopForWind(wind: Wind | undefined): number {
  if (!wind || wind.strength <= 0) return 0
  return Math.min(0.35, wind.strength * 0.12)
}

const TENSION_DANGER = 7

export function SeaStageSvg({
  trim = 'balanced',
  heading = 'beam',
  wind,
  tension = 0,
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: {
  trim?: SailTrim
  heading?: TackHeading
  wind?: Wind
  tension?: number
  width?: string
  height?: string
  className?: string
} & SVGProps<SVGSVGElement>) {
  const heel = heelForHeading(heading)
  const chop = chopForWind(wind)
  const isStorm = tension >= TENSION_DANGER

  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <rect width="600" height="300" fill={PAPER} />

      <SkySvg hour={0.5} width="600" height="100" />
      <SeaSvg hour={0.5} width="600" height="200" y="100" chop={chop} />

      {isStorm && (
        <rect
          width="600"
          height="300"
          fill="white"
          className="fx-storm-flash"
          style={{ mixBlendMode: 'screen' }}
        />
      )}

      <g transform="translate(0, 100)">
        <path
          d="M 0 140 Q 150 130 300 140 T 600 140"
          fill="none"
          stroke={MOSS}
          strokeWidth="2"
          opacity={0.5 + chop}
        />
        <g transform="translate(200, 110)">
          <BoatSvg trim={trim} heel={heel} animate width="200" height="140" x={0} y={0} />
        </g>

        <g stroke={INK} strokeWidth="2" fill="none" opacity={0.5 + chop}>
          <path d="M 40 160 Q 50 152 60 160" />
          <path d="M 60 160 Q 70 152 80 160" />
          <path d="M 500 155 Q 510 147 520 155" />
          <path d="M 520 155 Q 530 147 540 155" />
        </g>
      </g>

      <text
        x="300"
        y="290"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="12"
        fill={INK}
        textAnchor="middle"
      >
        L'alto mare — la Teresina al lavoro
      </text>
    </Plate>
  )
}
