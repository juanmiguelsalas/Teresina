/**
 * Aged parchment and vellum container component (§12.1).
 *
 * Renders physical nautical documents, cartas, notice board dispatches,
 * and tackle tray cards with warm paper textures, deckled borders, and lift shadows.
 */

import React from 'react'

export enum ParchmentVariant {
  Standard = 'standard',
  Aged = 'aged',
  Tackle = 'tackle',
  Chalkboard = 'chalkboard',
  Dispatch = 'dispatch',
  Plaque = 'plaque',
  Baize = 'baize',
}

export interface ParchmentCardProps {
  children?: React.ReactNode
  variant?: ParchmentVariant
  title?: React.ReactNode
  subtitle?: React.ReactNode
  action?: React.ReactNode
  badge?: React.ReactNode
  className?: string
  onClick?: () => void
  selected?: boolean
  interactive?: boolean
  role?: string
  tabIndex?: number
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => void
  style?: React.CSSProperties
}

export function ParchmentCard({
  children,
  variant = ParchmentVariant.Standard,
  title,
  subtitle,
  action,
  badge,
  className = '',
  onClick,
  selected = false,
  interactive = false,
  role,
  tabIndex,
  onKeyDown,
  style,
}: ParchmentCardProps): JSX.Element {
  const isClickable = interactive || Boolean(onClick)

  const classes = [
    'parchment-card',
    `parchment-${variant}`,
    selected ? 'parchment-selected' : '',
    isClickable ? 'parchment-interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={classes}
      onClick={onClick}
      role={role ?? (isClickable ? 'button' : undefined)}
      tabIndex={tabIndex ?? (isClickable ? 0 : undefined)}
      onKeyDown={onKeyDown}
      style={style}
    >
      {/* Corner rivets / wax pins */}
      <span className="parchment-pin pin-tl" aria-hidden="true" />
      <span className="parchment-pin pin-tr" aria-hidden="true" />

      {(title || subtitle || action || badge) && (
        <header className="parchment-header">
          <div className="parchment-heading-group">
            {title && <h3 className="parchment-title">{title}</h3>}
            {subtitle && <p className="parchment-subtitle">{subtitle}</p>}
          </div>

          <div className="parchment-header-actions">
            {badge && <span className="parchment-badge-wrap">{badge}</span>}
            {action && <div className="parchment-action-wrap">{action}</div>}
          </div>
        </header>
      )}

      <div className="parchment-body">{children}</div>

      <span className="parchment-pin pin-bl" aria-hidden="true" />
      <span className="parchment-pin pin-br" aria-hidden="true" />
    </div>
  )
}
