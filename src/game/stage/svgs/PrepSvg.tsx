/**
 * Prep — sortie preparation: provisions, zone choice, the boat readied.
 */

import { Plate } from './Plate'
import { INK, OCHRE, PAPER, STONE } from './palette'
import { BoatSvg } from './BoatSvg'
import { SkySvg } from './SkySvg'
import { SeaSvg } from './SeaSvg'
import type { SVGProps } from 'react'

export function PrepSvg({
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: { width?: string; height?: string; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <rect width="600" height="300" fill={PAPER} />
      <rect width="600" height="100" fill="#e2d6c8" />

      <SkySvg hour={0.4} width="600" height="90" />

      <g transform="translate(0, 90)">
        <SeaSvg hour={0.4} width="600" height="120" y="90" />
        <path
          d="M 0 160 Q 300 150 600 160"
          fill="none"
          stroke={STONE}
          strokeWidth="2"
          opacity={0.6}
        />

        {/* Boat berthed for prep */}
        <g transform="translate(400, 140)">
          <BoatSvg trim="reefed" width="140" height="90" x="0" y="0" />
        </g>

        {/* Provision crates */}
        <rect
          x="40"
          y="160"
          width="40"
          height="30"
          rx="2"
          fill="#8d6a4c"
          stroke={INK}
          strokeWidth="2"
        />
        <rect
          x="90"
          y="165"
          width="35"
          height="25"
          rx="2"
          fill="#6b4a35"
          stroke={INK}
          strokeWidth="2"
        />
        <rect
          x="40"
          y="135"
          width="40"
          height="20"
          rx="2"
          fill={OCHRE}
          stroke={INK}
          strokeWidth="2"
        />

        <line x1="50" y1="145" x2="80" y2="145" stroke={INK} strokeWidth="1" />
        <line x1="50" y1="150" x2="80" y2="150" stroke={INK} strokeWidth="1" />
      </g>

      <text
        x="300"
        y="290"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="12"
        fill="#161614"
        textAnchor="middle"
      >
        Preparazione — viveri, rotta, equipaggio
      </text>
    </Plate>
  )
}
