/**
 * Prologue — the story begins.
 */

import { Plate } from './Plate'
import { INK, OCHRE, PAPER } from './palette'
import type { SVGProps } from 'react'

export function PrologueSvg({
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: { width?: string; height?: string; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <rect width="600" height="300" fill={PAPER} />

      <rect
        x="60"
        y="60"
        width="480"
        height="180"
        rx="8"
        fill="#efe8da"
        stroke={INK}
        strokeWidth="2"
      />
      <rect x="60" y="60" width="480" height="24" fill={OCHRE} rx="8" />

      <path d="M 80 120 Q 300 80 520 120" fill="none" stroke={INK} strokeWidth="2" opacity={0.5} />

      <ellipse cx="160" cy="210" rx="14" ry="9" fill="#1a1410" />
      <path d="M 150 210 Q 160 195 170 210" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M 160 195 L 160 175" stroke={INK} strokeWidth="2" />

      <text
        x="300"
        y="280"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="14"
        fill="#161614"
        textAnchor="middle"
      >
        Prologo — l'inizio del racconto
      </text>
    </Plate>
  )
}
