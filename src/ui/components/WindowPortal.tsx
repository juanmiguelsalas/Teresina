import { CSSProperties } from 'react'

export type PortalShape = 'circle' | 'rounded-rect' | 'arch' | 'custom'
export type PortalSize = 'sm' | 'md' | 'lg' | 'xl'
export type PortalPosition =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'center'
  | { x: string; y: string }

interface WindowPortalProps {
  shape?: PortalShape
  size?: PortalSize
  position?: PortalPosition
  className?: string
  style?: CSSProperties
}

const SHAPE_CLASSES: Record<PortalShape, string> = {
  circle: 'window-portal--circle',
  'rounded-rect': 'window-portal--rounded-rect',
  arch: 'window-portal--arch',
  custom: 'window-portal--custom',
}

const SIZE_CLASSES: Record<PortalSize, string> = {
  sm: 'window-portal--sm',
  md: 'window-portal--md',
  lg: 'window-portal--lg',
  xl: 'window-portal--xl',
}

const POSITION_STYLES: Record<Exclude<PortalPosition, { x: string; y: string }>, CSSProperties> = {
  'top-left': { top: '8px', left: '8px' },
  'top-right': { top: '8px', right: '8px' },
  'bottom-left': { bottom: '8px', left: '8px' },
  'bottom-right': { bottom: '8px', right: '8px' },
  center: { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' },
}

export function WindowPortal({
  shape = 'rounded-rect',
  size = 'md',
  position = 'center',
  className = '',
  style,
}: WindowPortalProps): JSX.Element {
  const positionStyle =
    typeof position === 'object' && 'x' in position
      ? { left: position.x, top: position.y, transform: 'translate(-50%, -50%)' }
      : POSITION_STYLES[position]

  return (
    <div
      className={`window-portal ${SHAPE_CLASSES[shape]} ${SIZE_CLASSES[size]} ${className}`}
      style={{ ...positionStyle, ...style }}
      aria-hidden="true"
    />
  )
}