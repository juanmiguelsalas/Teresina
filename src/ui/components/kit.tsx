/**
 * Shared UI kit — thin React wrappers over the component classes in
 * src/styles.css. Screens compose these; no screen sets its own colours.
 */

import {
  forwardRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  useState,
} from 'react'

export enum ButtonVariant {
  Primary = 'btn-primary',
  Secondary = 'btn-secondary',
  Tonal = 'btn-tonal',
  Ghost = 'btn-ghost',
  Danger = 'btn-danger',
}

export enum ButtonSize {
  Small = 'btn-sm',
  Medium = '',
  Large = 'btn-lg',
}

export enum ButtonWidth {
  Auto = '',
  Block = 'btn-block',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  width?: ButtonWidth
  icon?: string
}

/** Forwarded ref so a caller can hand focus back to the button it unmounted. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = ButtonVariant.Primary,
    size = ButtonSize.Medium,
    width = ButtonWidth.Auto,
    icon,
    className = '',
    children,
    type = 'button',
    ...rest
  },
  ref,
): JSX.Element {
  return (
    <button
      ref={ref}
      type={type}
      className={`${variant} ${size} ${width} ${className}`.trim()}
      {...rest}
    >
      {icon && <Icon name={icon} className="text-[16px]" />}
      {children}
    </button>
  )
})

export function Icon({ name, className = '' }: { name: string; className?: string }): JSX.Element {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {name}
    </span>
  )
}

export enum ChipTone {
  Primary = 'chip-primary',
  Solid = 'chip-solid',
  Info = 'chip-info',
  Teal = 'chip-teal',
  Neutral = 'chip-neutral',
  Error = 'chip-error',
  Outline = 'chip-outline',
}

export function Chip({
  tone = ChipTone.Neutral,
  icon,
  className = '',
  children,
}: {
  tone?: ChipTone
  icon?: string
  className?: string
  children: ReactNode
}): JSX.Element {
  return (
    <span className={`${tone} ${className}`.trim()}>
      {icon && <Icon name={icon} className="text-[14px]" />}
      {children}
    </span>
  )
}

export enum MeterTone {
  Primary = 'meter-fill',
  Blue = 'meter-fill-blue',
  Warn = 'meter-fill-warn',
  Ochre = 'meter-fill-ochre',
  Teal = 'meter-fill-teal',
}

/** Horizontal bar. `value` is a 0–100 percentage. Pulses when critically low. */
export function Meter({
  value,
  tone = MeterTone.Primary,
  label,
}: {
  value: number
  tone?: MeterTone
  label?: string
}): JSX.Element {
  const pct = Math.max(0, Math.min(100, value))
  const low = pct < 30

  return (
    <div
      className="meter"
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
    >
      <div className={`${tone} ${low ? 'meter-fill-low' : ''}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

/** Label + percentage line above a Meter. */
export function MeterRow({
  label,
  value,
  tone = MeterTone.Primary,
}: {
  label: string
  value: number
  tone?: MeterTone
}): JSX.Element {
  return (
    <div className="flex flex-col gap-space-xs">
      <div className="row text-xs">
        <span className="font-medium text-on-surface">{label}</span>
        <span className="num font-bold text-on-surface">{Math.round(value)}%</span>
      </div>
      <Meter value={value} tone={tone} label={label} />
    </div>
  )
}

export enum CardTone {
  Plain = 'card',
  Raised = 'card-raised',
  Inset = 'card-inset',
  Dashed = 'card-dashed',
  Register = 'card-register',
}

export function Card({
  tone = CardTone.Plain,
  className = '',
  children,
  ...rest
}: { tone?: CardTone } & HTMLAttributes<HTMLElement>): JSX.Element {
  return (
    <section className={`${tone} ${className}`.trim()} {...rest}>
      {children}
    </section>
  )
}

export enum StampTone {
  Primary = 'stamp-badge',
  Ochre = 'stamp-badge-ochre',
}

/** Rubber-stamp styled tactical and inspection badge. */
export function Stamp({
  tone = StampTone.Primary,
  icon,
  className = '',
  children,
}: {
  tone?: StampTone
  icon?: string
  className?: string
  children: ReactNode
}): JSX.Element {
  return (
    <span className={`${tone} ${className}`.trim()}>
      {icon && <Icon name={icon} className="text-[14px]" />}
      {children}
    </span>
  )
}

interface RegisterCardProps extends HTMLAttributes<HTMLElement> {
  regCode?: string
  regTitle?: string
  icon?: string
  aside?: ReactNode
}

/** Maritime registry container with authentic archival header. */
export function RegisterCard({
  regCode,
  regTitle,
  icon,
  aside,
  className = '',
  children,
  ...rest
}: RegisterCardProps): JSX.Element {
  return (
    <section className={`card-register ${className}`.trim()} {...rest}>
      {(regTitle || regCode) && (
        <header className="card-register-header">
          <span className="flex items-center gap-space-xs">
            {icon && <Icon name={icon} className="text-[14px] text-primary" />}
            {regTitle && <span>{regTitle}</span>}
          </span>
          <span className="flex items-center gap-space-sm">
            {aside}
            {regCode && <span className="font-mono text-xs opacity-75">{regCode}</span>}
          </span>
        </header>
      )}
      {children}
    </section>
  )
}

/** Uppercase small title used on side panels, with an optional icon. */
export function SectionLabel({
  icon,
  children,
  aside,
}: {
  icon?: string
  children: ReactNode
  aside?: ReactNode
}): JSX.Element {
  return (
    <div className="row mb-space-sm">
      <h3 className="section-label flex items-center gap-space-xs">
        {icon && <Icon name={icon} className="text-[16px] text-primary" />}
        {children}
      </h3>
      {aside}
    </div>
  )
}

/** Native select with the theme's own arrow instead of the OS one. */
export function Select({
  className = '',
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>): JSX.Element {
  return (
    <span className="field-select">
      <select className={`field ${className}`.trim()} {...rest}>
        {children}
      </select>
      <Icon name="expand_more" />
    </span>
  )
}

/* ---------------------------------------------------------------- *
 * Animated kit — graphical, entertained layer on top of the base    *
 * components. Every entry animates on mount; hover is physical.    *
 * ---------------------------------------------------------------- */

/** Button with press-scale, hover lift and a click ripple. */
interface AnimatedButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  width?: ButtonWidth
  icon?: string
}

export const AnimatedButton = forwardRef<HTMLButtonElement, AnimatedButtonProps>(
  function AnimatedButton(
    {
      variant = ButtonVariant.Primary,
      size = ButtonSize.Medium,
      width = ButtonWidth.Auto,
      icon,
      className = '',
      children,
      type = 'button',
      ...rest
    },
    ref,
  ): JSX.Element {
    const [ripple, setRipple] = useState<{ x: number; y: number } | null>(null)

    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>): void => {
      const rect = e.currentTarget.getBoundingClientRect()
      setRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top })
    }

    return (
      <button
        ref={ref}
        type={type}
        onPointerDown={handlePointerDown}
        className={`${variant} ${size} ${width} lift ${className}`.trim()}
        {...rest}
      >
        {icon && <Icon name={icon} className="text-[16px]" />}
        {children}
        {ripple && <span className="ripple" style={{ left: ripple.x, top: ripple.y }} />}
      </button>
    )
  },
)

/** Section label that fades up on mount. */
export function AnimatedSectionLabel({
  icon,
  children,
  aside,
  delay = 0,
}: {
  icon?: string
  children: ReactNode
  aside?: ReactNode
  delay?: number
}): JSX.Element {
  return (
    <div className="row mb-space-sm ent-fade-up" style={{ animationDelay: `${delay}ms` }}>
      <h3 className="section-label flex items-center gap-space-xs">
        {icon && <Icon name={icon} className="text-[16px] text-primary" />}
        {children}
      </h3>
      {aside}
    </div>
  )
}

/** Card that lifts on hover and glows around the accent border. */
export function CardGlow({
  className = '',
  children,
  ...rest
}: { className?: string } & HTMLAttributes<HTMLElement>): JSX.Element {
  return (
    <section className={`card card-glow ${className}`.trim()} {...rest}>
      {children}
    </section>
  )
}

/** Chip that pops in on mount. */
export function AnimatedChip({
  tone = ChipTone.Neutral,
  icon,
  className = '',
  children,
  delay = 0,
}: {
  tone?: ChipTone
  icon?: string
  className?: string
  children: ReactNode
  delay?: number
}): JSX.Element {
  return (
    <span
      className={`${tone} ent-scale-in ${className}`.trim()}
      style={{ animationDelay: `${delay}ms` }}
    >
      {icon && <Icon name={icon} className="text-[14px]" />}
      {children}
    </span>
  )
}

/** Reveal wrapper: children stagger up in sequence. */
export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`stagger ${className}`.trim()}>{children}</div>
}

/* ---------------------------------------------------------------- *
 * Ripple keyframe (inline so the component stays self-contained)   *
 * ---------------------------------------------------------------- */
