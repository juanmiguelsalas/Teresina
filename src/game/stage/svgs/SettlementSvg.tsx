/**
 * Settlement — season's end, accounts settled, the ledger.
 */

import { Plate } from './Plate'
import { INK, OCHRE, PAPER } from './palette'
import type { SVGProps } from 'react'

export function SettlementSvg({
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: { width?: string; height?: string; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <Plate width={width} height={height} className={className} {...rest}>
      <rect width="600" height="300" fill={PAPER} />

      {/* Ledger page */}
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

      {/* Ruled lines */}
      <g stroke={INK} strokeWidth="1" opacity={0.4}>
        <line x1="80" y1="110" x2="520" y2="110" />
        <line x1="80" y1="130" x2="520" y2="130" />
        <line x1="80" y1="150" x2="520" y2="150" />
        <line x1="80" y1="170" x2="520" y2="170" />
        <line x1="80" y1="190" x2="520" y2="190" />
        <line x1="80" y1="210" x2="520" y2="210" />
      </g>

      {/* Totals column */}
      <line x1="300" y1="90" x2="300" y2="220" stroke={INK} strokeWidth="2" opacity={0.5} />

      {/* Inkwell and quill */}
      <ellipse cx="140" cy="240" rx="16" ry="10" fill="#1a1410" />
      <path d="M 130 240 Q 140 225 150 240" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M 140 225 L 140 205" stroke={INK} strokeWidth="2" />
      <path d="M 140 205 Q 135 200 145 205" fill="none" stroke={INK} strokeWidth="1.5" />

      <text
        x="300"
        y="290"
        fontFamily="IM Fell English, Georgia, serif"
        fontSize="12"
        fill="#161614"
        textAnchor="middle"
      >
        Liquidazione — conti della stagione
      </text>
    </Plate>
  )
}
