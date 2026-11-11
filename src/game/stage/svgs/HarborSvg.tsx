/**
 * Harbor — Bellaria's port canal at midday.
 *
 * The quay, the moored bragozzo, the canal mouth bar. Ink-and-wash.
 */

import { Plate } from './Plate'
import { INK, PAPER, STONE } from './palette'
import { BoatSvg } from './BoatSvg'
import { SkySvg } from './SkySvg'
import { SeaSvg } from './SeaSvg'
import type { SVGProps } from 'react'

export function HarborSvg({
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: { width?: string; height?: string; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <rect width="600" height="300" fill={PAPER} />

      <SkySvg hour={0.55} width="600" height="90" />
      <SeaSvg hour={0.55} width="600" height="210" y="90" />

      <g transform="translate(0, 90)">
        {/* Quay wall */}
        <path d="M 0 180 Q 100 170 300 180 T 600 180 L 600 210 L 0 210 Z" fill="#e2d6c8" />
        <path
          d="M 0 180 Q 300 170 600 180"
          fill="none"
          stroke={STONE}
          strokeWidth="2"
          opacity={0.7}
        />

        {/* Moored boat */}
        <g transform="translate(380, 150)">
          <BoatSvg trim="reefed" width="150" height="100" x="0" y="0" />
        </g>

        {/* Canal mouth posts */}
        <rect x="20" y="185" width="4" height="25" fill={STONE} />
        <rect x="560" y="185" width="4" height="25" fill={STONE} />
      </g>

      {/* Gulls over the quay */}
      <g stroke={INK} strokeWidth="2" fill="none" opacity={0.5}>
        <path d="M 120 130 Q 130 122 140 130" />
        <path d="M 140 130 Q 150 122 160 130" />
        <path d="M 460 125 Q 470 117 480 125" />
        <path d="M 480 125 Q 490 117 500 125" />
      </g>

      <text
        x="300"
        y="285"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="12"
        fill="#161614"
        textAnchor="middle"
      >
        Bacino di Bellaria — molo e barca in porto
      </text>
    </Plate>
  )
}
