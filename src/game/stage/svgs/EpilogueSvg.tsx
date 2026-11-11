/**
 * Epilogue — the final page of the register.
 */

import { Plate } from './Plate'
import { INK, OCHRE, PAPER } from './palette'
import type { SVGProps } from 'react'

export function EpilogueSvg({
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
        y="70"
        width="480"
        height="140"
        rx="8"
        fill="#efe8da"
        stroke={INK}
        strokeWidth="2"
      />
      <rect x="60" y="70" width="480" height="24" fill={OCHRE} rx="8" />

      <path d="M 80 130 Q 300 90 520 130" fill="none" stroke={INK} strokeWidth="2" opacity={0.5} />

      <ellipse cx="150" cy="220" rx="14" ry="9" fill="#1a1410" />
      <path d="M 140 220 Q 150 205 160 220" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M 150 205 L 150 185" stroke={INK} strokeWidth="2" />

      <text
        x="300"
        y="270"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="14"
        fill="#161614"
        textAnchor="middle"
      >
        Epilogo — l'ultima pagina del registro
      </text>
    </Plate>
  )
}
