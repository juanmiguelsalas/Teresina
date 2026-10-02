/**
 * Circular brass analog gauge and meter component (§12.1).
 *
 * Implements physical nautical desk dials: barometers, pelorus compasses,
 * sea tension indicators, and wind roses with brass bezels and rotating needles.
 */

import React from 'react'

export enum DialType {
  Gauge = 'gauge',
  Compass = 'compass',
  Barometer = 'barometer',
  Tension = 'tension',
}

export interface AnalogDialProps {
  value: number
  min?: number
  max?: number
  label?: string
  sublabel?: string
  unit?: string
  dialType?: DialType
  size?: number
  dangerThreshold?: number
  className?: string
  showTicks?: boolean
}

export function AnalogDial({
  value,
  min = 0,
  max = 10,
  label,
  sublabel,
  unit = '',
  dialType = DialType.Gauge,
  size = 110,
  dangerThreshold,
  className = '',
  showTicks = true,
}: AnalogDialProps): JSX.Element {
  // Clamp value between min and max
  const clampedValue = Math.max(min, Math.min(max, value))
  const ratio = (clampedValue - min) / Math.max(1, max - min)

  // Map 0..1 ratio to -125deg .. +125deg arc for gauge or 0..360deg for compass
  const angle = dialType === DialType.Compass ? value % 360 : -125 + ratio * 250

  const isDanger = dangerThreshold !== undefined && value >= dangerThreshold

  const radius = 42
  const center = 50

  // Generate 9 tick lines around the arc
  const tickCount = 9
  const ticks = Array.from({ length: tickCount }, (_, i) => {
    const tickRatio = i / (tickCount - 1)
    const tickAngle = (-125 + tickRatio * 250) * (Math.PI / 180)
    const innerR = i % 2 === 0 ? 32 : 36
    const outerR = 40
    return {
      x1: center + Math.sin(tickAngle) * innerR,
      y1: center - Math.cos(tickAngle) * innerR,
      x2: center + Math.sin(tickAngle) * outerR,
      y2: center - Math.cos(tickAngle) * outerR,
      isMajor: i % 2 === 0,
    }
  })

  return (
    <div
      className={`analog-dial analog-dial-${dialType} ${isDanger ? 'analog-dial-danger' : ''} ${className}`}
      style={{ width: size, height: size }}
      title={`${label ?? 'Dial'}: ${value}${unit}`}
    >
      <div className="brass-bezel-ring">
        <svg viewBox="0 0 100 100" className="dial-svg" aria-hidden="true" focusable="false">
          {/* Dial Face Background */}
          <circle cx={center} cy={center} r={radius} className="dial-face" />

          {/* Dial Ticks */}
          {showTicks &&
            ticks.map((t, i) => (
              <line
                key={i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                className={t.isMajor ? 'dial-tick-major' : 'dial-tick-minor'}
              />
            ))}

          {/* Compass cardinal points if compass mode */}
          {dialType === DialType.Compass && (
            <g className="compass-cardinals">
              <text x="50" y="24" textAnchor="middle" className="cardinal-label">
                N
              </text>
              <text x="78" y="53" textAnchor="middle" className="cardinal-label">
                E
              </text>
              <text x="50" y="82" textAnchor="middle" className="cardinal-label">
                S
              </text>
              <text x="22" y="53" textAnchor="middle" className="cardinal-label">
                W
              </text>
            </g>
          )}

          {/* Needle */}
          <g
            className="dial-needle-group"
            style={{
              transform: `rotate(${angle}deg)`,
              transformOrigin: `${center}px ${center}px`,
              transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            <path
              d="M 48 50 L 50 16 L 52 50 L 50 56 Z"
              className={isDanger ? 'dial-needle needle-danger' : 'dial-needle'}
            />
            <circle cx={center} cy={center} r="4.5" className="dial-needle-cap" />
          </g>

          {/* Glass Highlight Arc */}
          <path d="M 20 30 A 42 42 0 0 1 80 30" fill="none" className="dial-glass-glare" />
        </svg>

        {/* Readout Slip */}
        <div className="dial-readout">
          <span className="dial-value">
            {value}
            {unit && <span className="dial-unit">{unit}</span>}
          </span>
          {label && <span className="dial-label">{label}</span>}
          {sublabel && <span className="dial-sublabel">{sublabel}</span>}
        </div>
      </div>
    </div>
  )
}
