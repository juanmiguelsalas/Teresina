/**
 * Land — the village ashore: houses, the square, the church bell tower.
 */

import { Plate } from './Plate'
import { INK, OCHRE, PAPER, SAIL_SHADE, STONE } from './palette'
import { BoatSvg } from './BoatSvg'
import { SkySvg } from './SkySvg'
import type { SVGProps } from 'react'

export function LandSvg({
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: { width?: string; height?: string; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <rect width="600" height="300" fill={PAPER} />
      <rect width="600" height="100" fill="#e2d6c8" />

      <SkySvg hour={0.65} width="600" height="100" />

      <g transform="translate(0, 100)">
        {/* Village roofline */}
        <path
          d="M 40 180 L 80 150 L 120 180 L 160 155 L 200 180 L 260 150 L 300 180 L 360 160 L 420 185 L 480 165 L 560 180 L 600 180"
          fill="none"
          stroke={STONE}
          strokeWidth="3"
        />
        <path d="M 40 180 L 600 180" stroke={INK} strokeWidth="1" opacity={0.4} />

        {/* House blocks */}
        <rect
          x="150"
          y="150"
          width="60"
          height="35"
          fill={SAIL_SHADE}
          stroke={INK}
          strokeWidth="2"
        />
        <rect x="150" y="144" width="60" height="10" fill={OCHRE} />
        <rect
          x="290"
          y="155"
          width="50"
          height="30"
          fill={SAIL_SHADE}
          stroke={INK}
          strokeWidth="2"
        />
        <rect x="290" y="149" width="50" height="10" fill={OCHRE} />
        <rect
          x="440"
          y="145"
          width="70"
          height="40"
          fill={SAIL_SHADE}
          stroke={INK}
          strokeWidth="2"
        />
        <rect x="440" y="139" width="70" height="10" fill={OCHRE} />

        {/* Church tower */}
        <rect x="40" y="120" width="10" height="60" fill={STONE} />
        <rect x="35" y="115" width="20" height="8" fill={INK} />
        <rect x="40" y="112" width="10" height="4" fill={INK} />

        <g transform="translate(500, 145)">
          <BoatSvg trim="reefed" width="90" height="60" x="0" y="0" />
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
        Terra — il borgo di Bellaria
      </text>
    </Plate>
  )
}
