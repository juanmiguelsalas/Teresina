/**
 * Shared plate wrapper: every scene SVG is a 600×300 ink-and-wash drawing
 * that fills its stage box. The wrapper owns the viewBox and the default
 * sizing so each scene file only draws.
 */

import type { ReactNode } from 'react'
import type { SVGProps } from 'react'

export function Plate({
  children,
  width = '100%',
  height = '100%',
  className = '',
  ...rest
}: {
  children: ReactNode
  width?: string
  height?: string
  className?: string
} & SVGProps<SVGSVGElement>) {
  return (
    <svg width={width} height={height} viewBox="0 0 600 300" className={className} {...rest}>
      {children}
    </svg>
  )
}
