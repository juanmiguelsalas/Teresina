/**
 * BarometerSvg: Historical 1948 marine aneroid barometer.
 * Indicates atmospheric pressure, sea tension and imminent storm risks.
 */

export interface BarometerSvgProps {
  readonly tension: number
  readonly maxTension?: number
  readonly size?: number
  readonly className?: string
}

const BAROMETER_CENTER = 80
const OUTER_RADIUS = 72
const DIAL_RADIUS = 58

const MIN_ANGLE_DEG = -60 // High tension / Tempesta (Storm)
const MAX_ANGLE_DEG = 60 // Low tension / Bonaccia (Calm)
const DEFAULT_MAX_TENSION = 10

export function BarometerSvg({
  tension,
  maxTension = DEFAULT_MAX_TENSION,
  size = 140,
  className = '',
}: BarometerSvgProps): JSX.Element {
  // Ratio between 0 (calm) and 1 (storm)
  const clampedTension = Math.max(0, Math.min(tension, maxTension))
  const ratio = clampedTension / maxTension

  // Angle: +60deg (calm/right) to -60deg (storm/left)
  const needleAngle = Math.round(MAX_ANGLE_DEG - ratio * (MAX_ANGLE_DEG - MIN_ANGLE_DEG))

  return (
    <svg
      viewBox="0 0 160 160"
      width={size}
      height={size}
      className={`select-none ${className}`}
      data-testid="marine-barometer"
      data-needle-angle={needleAngle}
      aria-label={`Barometro marino: tensione barometrica ${clampedTension}/${maxTension}`}
    >
      <defs>
        <radialGradient id="barometerCasing" cx="50%" cy="50%" r="50%">
          <stop offset="75%" stopColor="var(--color-surface-container-high, #eae5dc)" />
          <stop offset="96%" stopColor="var(--color-outline-variant, #c8bda8)" />
          <stop offset="100%" stopColor="var(--color-primary, #6e5024)" />
        </radialGradient>
      </defs>

      {/* Brass casing */}
      <circle
        cx={BAROMETER_CENTER}
        cy={BAROMETER_CENTER}
        r={OUTER_RADIUS}
        fill="url(#barometerCasing)"
        stroke="currentColor"
        strokeWidth="2.5"
        className="text-primary"
      />

      {/* Dial face */}
      <circle
        cx={BAROMETER_CENTER}
        cy={BAROMETER_CENTER}
        r={DIAL_RADIUS}
        fill="var(--color-surface, #fcf8f0)"
        stroke="currentColor"
        strokeWidth="1.2"
        className="text-outline"
      />

      {/* Arc graduations */}
      <path
        d="M 34 100 A 54 54 0 0 1 126 100"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="text-outline"
      />

      {/* Historical Weather Sectors */}
      <g className="font-mono font-bold text-on-surface" fontSize={6.5} dominantBaseline="middle">
        <text x="32" y="80" textAnchor="start">
          TEMPESTA
        </text>
        <text x="50" y="48" textAnchor="middle">
          PIOGGIA
        </text>
        <text x="80" y="38" textAnchor="middle">
          VARIABILE
        </text>
        <text x="110" y="48" textAnchor="middle">
          BELLO
        </text>
        <text x="128" y="80" textAnchor="end">
          BONACCIA
        </text>
      </g>

      {/* Millibar / mmHg tick scale */}
      <g className="font-mono text-outline" fontSize={5.5} textAnchor="middle">
        <text x="38" y="94">
          730
        </text>
        <text x="60" y="60">
          745
        </text>
        <text x="80" y="52">
          760
        </text>
        <text x="100" y="60">
          775
        </text>
        <text x="122" y="94">
          790
        </text>
      </g>

      {/* Subtitle */}
      <text
        x="80"
        y="108"
        textAnchor="middle"
        fontSize={6}
        className="font-serif tracking-wider text-outline"
      >
        ANEROIDE 1948
      </text>

      {/* Dynamic Needle */}
      <g
        transform={`rotate(${needleAngle}, ${BAROMETER_CENTER}, ${BAROMETER_CENTER})`}
        className="transition-transform duration-700 ease-out"
      >
        <line
          x1={BAROMETER_CENTER}
          y1={BAROMETER_CENTER + 12}
          x2={BAROMETER_CENTER}
          y2={BAROMETER_CENTER - 46}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="text-error"
        />
        {/* Needle pointer tip */}
        <polygon points="80,30 82,38 78,38" className="fill-error" />
        {/* Counterweight disc */}
        <circle cx={BAROMETER_CENTER} cy={BAROMETER_CENTER + 8} r="3" className="fill-error" />
      </g>

      {/* Center pivot hub */}
      <circle
        cx={BAROMETER_CENTER}
        cy={BAROMETER_CENTER}
        r="5"
        className="fill-primary stroke-background"
        strokeWidth="1.5"
      />
      <circle cx={BAROMETER_CENTER} cy={BAROMETER_CENTER} r="2" className="fill-surface" />
    </svg>
  )
}
