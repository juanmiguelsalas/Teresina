/**
 * Diegetic brass and stamped metal button component (§12.1).
 *
 * Simulates physical ship hardware with beveled metallic borders,
 * stamped letterpress text, tactile click throw, and optional corner rivets.
 */

import React from 'react'

export enum BrassButtonVariant {
  Primary = 'primary',
  Secondary = 'secondary',
  Danger = 'danger',
  Wood = 'wood',
  Plaque = 'plaque',
}

export enum BrassButtonSize {
  Small = 'sm',
  Medium = 'md',
  Large = 'lg',
}

export interface BrassButtonProps {
  children?: React.ReactNode
  variant?: BrassButtonVariant
  size?: BrassButtonSize
  icon?: React.ReactNode
  onClick?: () => void
  disabled?: boolean
  className?: string
  title?: string
  type?: 'button' | 'submit' | 'reset'
  fullWidth?: boolean
}

export function BrassButton({
  children,
  variant = BrassButtonVariant.Primary,
  size = BrassButtonSize.Medium,
  icon,
  onClick,
  disabled = false,
  className = '',
  title,
  type = 'button',
  fullWidth = false,
}: BrassButtonProps): JSX.Element {
  const classes = [
    'brass-btn',
    `brass-btn-${variant}`,
    `brass-btn-${size}`,
    fullWidth ? 'brass-btn-full' : '',
    icon && children ? 'brass-btn-with-icon' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button type={type} className={classes} onClick={onClick} disabled={disabled} title={title}>
      <span className="brass-btn-bezel" aria-hidden="true">
        <span className="brass-rivet rivet-tl" />
        <span className="brass-rivet rivet-tr" />
      </span>

      <span className="brass-btn-content">
        {icon && (
          <span className="brass-btn-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        {children && <span className="brass-btn-text">{children}</span>}
      </span>

      <span className="brass-btn-bezel" aria-hidden="true">
        <span className="brass-rivet rivet-bl" />
        <span className="brass-rivet rivet-br" />
      </span>
    </button>
  )
}
