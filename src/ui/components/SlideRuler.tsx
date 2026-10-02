/**
 * Wood-and-brass nautical slide ruler component (§12.1).
 *
 * Replaces generic range sliders with an authentic navigator's scale ruler
 * featuring millimeter hash marks, aged wood inlay, and stamped brass cursor.
 */

import React from 'react'

export interface SlideRulerProps {
  value: number
  min?: number
  max?: number
  step?: number
  label?: string
  unit?: string
  onChange: (value: number) => void
  disabled?: boolean
  className?: string
  ticks?: number
}

export function SlideRuler({
  value,
  min = 0,
  max = 100,
  step = 1,
  label,
  unit = '',
  onChange,
  disabled = false,
  className = '',
  ticks = 10,
}: SlideRulerProps): JSX.Element {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    onChange(Number(e.target.value))
  }

  const ratio = Math.max(0, Math.min(1, (value - min) / Math.max(1, max - min)))
  const percentage = (ratio * 100).toFixed(1)

  return (
    <div className={`slide-ruler-container ${disabled ? 'slide-ruler-disabled' : ''} ${className}`}>
      {(label || unit) && (
        <div className="slide-ruler-header">
          {label && <label className="slide-ruler-label">{label}</label>}
          <span className="slide-ruler-value">
            {value} {unit}
          </span>
        </div>
      )}

      <div className="slide-ruler-track-box">
        {/* Wood scale backing with ruler ticks */}
        <div className="slide-ruler-scale">
          {Array.from({ length: ticks + 1 }, (_, i) => (
            <span
              key={i}
              className={`ruler-tick ${i % 2 === 0 ? 'tick-major' : 'tick-minor'}`}
              style={{ left: `${(i / ticks) * 100}%` }}
              aria-hidden="true"
            />
          ))}
        </div>

        {/* Custom Brass Cursor Visual */}
        <div
          className="slide-ruler-brass-cursor"
          style={{ left: `${percentage}%` }}
          aria-hidden="true"
        >
          <span className="cursor-sight-line" />
        </div>

        {/* Accessible range input */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={handleChange}
          disabled={disabled}
          className="slide-ruler-input"
          aria-label={label ?? 'Slide ruler scale'}
        />
      </div>
    </div>
  )
}
