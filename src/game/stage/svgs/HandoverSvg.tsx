/**
 * Handover — the register passes to the next owner.
 */

import { Plate } from './Plate'
import { INK, OCHRE, PAPER } from './palette'
import type { SVGProps } from 'react'

export function HandoverSvg({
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
        width="220"
        height="160"
        rx="8"
        fill="#efe8da"
        stroke={INK}
        strokeWidth="2"
      />
      <rect
        x="320"
        y="70"
        width="220"
        height="160"
        rx="8"
        fill="#efe8da"
        stroke={INK}
        strokeWidth="2"
      />

      <rect x="60" y="70" width="220" height="20" fill={OCHRE} rx="8" />
      <rect x="320" y="70" width="220" height="20" fill={OCHRE} rx="8" />

      <path
        d="M 160 160 Q 300 120 440 160"
        fill="none"
        stroke={INK}
        strokeWidth="2"
        opacity={0.5}
      />

      <ellipse cx="160" cy="240" rx="14" ry="9" fill="#1a1410" />
      <path d="M 150 240 Q 160 225 170 240" fill="none" stroke={INK} strokeWidth="2" />

      <ellipse cx="440" cy="240" rx="14" ry="9" fill="#1a1410" />
      <path d="M 430 240 Q 440 225 450 240" fill="none" stroke={INK} strokeWidth="2" />

      <text
        x="300"
        y="280"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="12"
        fill="#161614"
        textAnchor="middle"
      >
        Consegna — il registro passa di mano
      </text>
    </Plate>
  )
}
