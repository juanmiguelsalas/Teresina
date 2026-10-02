/**
 * Melted wax seal and lineage stamp component (§12.1).
 *
 * Implements tactile wax seals for eras, completion markers, official stamps,
 * and captain's credentials with relief embossing and stamped rim.
 */

import React from 'react'

export enum WaxSealColor {
  Vermilion = 'vermilion',
  Gold = 'gold',
  Emerald = 'emerald',
  Prussian = 'prussian',
  Bronze = 'bronze',
}

export enum WaxSealSize {
  Small = 'sm',
  Medium = 'md',
  Large = 'lg',
}

export interface WaxSealBadgeProps {
  label?: string
  sublabel?: string
  icon?: React.ReactNode
  color?: WaxSealColor
  size?: WaxSealSize
  onClick?: () => void
  interactive?: boolean
  className?: string
  title?: string
}

export function WaxSealBadge({
  label,
  sublabel,
  icon,
  color = WaxSealColor.Vermilion,
  size = WaxSealSize.Medium,
  onClick,
  interactive = false,
  className = '',
  title,
}: WaxSealBadgeProps): JSX.Element {
  const isButton = interactive || Boolean(onClick)

  const classes = [
    'wax-seal',
    `wax-seal-${color}`,
    `wax-seal-${size}`,
    isButton ? 'wax-seal-interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <span className="wax-seal-inner">
      <span className="wax-seal-relief" aria-hidden="true" />
      {icon && <span className="wax-seal-icon" aria-hidden="true">{icon}</span>}
      {label && <span className="wax-seal-label">{label}</span>}
      {sublabel && <span className="wax-seal-sublabel">{sublabel}</span>}
    </span>
  )

  if (isButton) {
    return (
      <button
        type="button"
        className={classes}
        onClick={onClick}
        title={title ?? label}
      >
        {content}
      </button>
    )
  }

  return (
    <span className={classes} title={title ?? label}>
      {content}
    </span>
  )
}
