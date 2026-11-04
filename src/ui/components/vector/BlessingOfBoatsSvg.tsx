/**
 * The blessing of the boats.
 *
 * The one event in the game that is drawn rather than staged: the Teresina
 * on the stones, dressed with ribbons and a branch of laurel, the priest's
 * boat alongside, and the flowers going down the canal on the water.
 *
 * It is a React SVG rather than a Pixi scene because it lives in a dialog
 * over a screen that already has the canvas, and two WebGL contexts is one
 * too many. The drawing is the same ink-and-wash language as the rest of the
 * game: flat washes, broken lines, no gradients that would fight the paper.
 */

import {
  PAPER,
  SEA_LIGHT,
  INK,
  TERRA,
  OCHRE,
  VERDIGRIS,
  TIMBER,
  TIMBER_DEEP,
} from '../../../game/art/palette.js'

/** The palette is numbers for Pixi; SVG wants strings. */
function css(colour: number): string {
  return `#${colour.toString(16).padStart(6, '0')}`
}

export interface BlessingOfBoatsSvgProps {
  className?: string
  title?: string
}

export function BlessingOfBoatsSvg({
  className,
  title = 'The blessing of the boats',
}: BlessingOfBoatsSvgProps): JSX.Element {
  return (
    <svg
      viewBox="0 0 640 360"
      className={className}
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="640" height="360" fill={css(PAPER)} />

      {/* The sky. */}
      <path d="M0 0 H640 V196 H0 Z" fill="#dfe4e3" opacity="0.55" />

      {/* The far shore and the campanile. */}
      <path
        d="M0 196 L78 190 L150 194 L226 186 L320 192 L420 184 L520 190 L640 182 V212 H0 Z"
        fill={css(VERDIGRIS)}
        opacity="0.35"
      />
      <path
        d="M0 196 L78 190 L150 194 L226 186 L320 192 L420 184 L520 190 L640 182"
        fill="none"
        stroke={css(INK)}
        strokeWidth="1.4"
        opacity="0.55"
      />
      <rect
        x="470"
        y="140"
        width="16"
        height="52"
        fill="#cfc6b2"
        stroke={css(INK)}
        strokeWidth="1.2"
      />
      <path d="M470 140 L478 130 L486 140 Z" fill={css(TERRA)} />
      <circle cx="478" cy="150" r="3.4" fill="none" stroke={css(INK)} strokeWidth="1" />

      {/* The canal. */}
      <rect x="0" y="196" width="640" height="164" fill={css(SEA_LIGHT)} opacity="0.45" />

      {/* The ripples. */}
      {[
        'M20 232 q30 -7 60 0 t60 0',
        'M330 224 q28 -6 56 0 t56 0',
        'M470 248 q26 -6 52 0 t52 0',
        'M60 288 q34 -8 68 0 t68 0',
        'M400 306 q30 -7 60 0 t60 0',
        'M180 330 q30 -7 60 0 t60 0',
      ].map((d) => (
        <path key={d} d={d} fill="none" stroke={css(INK)} strokeWidth="1" opacity="0.24" />
      ))}

      {/* The Teresina, dressed for the blessing. */}
      <g>
        <path
          d="M132 262 Q168 300 300 300 Q418 300 452 262 L436 258 Q404 282 300 282 Q192 282 148 258 Z"
          fill={css(TIMBER)}
          stroke={css(INK)}
          strokeWidth="2"
        />
        <path
          d="M150 262 Q296 292 438 262"
          fill="none"
          stroke={css(TERRA)}
          strokeWidth="3"
          opacity="0.85"
        />
        <path
          d="M300 282 L300 196"
          stroke={css(TIMBER_DEEP)}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M300 196 L214 258 Q258 284 300 282 Z"
          fill="#efe7d4"
          stroke={css(INK)}
          strokeWidth="1.6"
          opacity="0.94"
        />
        <path d="M300 196 L300 282" stroke={css(INK)} strokeWidth="1" opacity="0.4" />
        <path
          d="M300 282 L392 262"
          stroke={css(TIMBER_DEEP)}
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* The ribbons and the laurel. */}
        <path
          d="M250 274 q14 12 28 2 q12 -12 26 4"
          fill="none"
          stroke={css(TERRA)}
          strokeWidth="3"
          opacity="0.9"
        />
        <path
          d="M356 276 q16 10 30 -2"
          fill="none"
          stroke={css(OCHRE)}
          strokeWidth="3"
          opacity="0.9"
        />
        <path d="M300 196 q-16 -14 -6 -28 q16 6 8 28" fill={css(VERDIGRIS)} opacity="0.9" />
        <path d="M300 196 q14 -12 4 -26 q-14 6 -6 26" fill={css(VERDIGRIS)} opacity="0.75" />
        <circle cx="300" cy="262" r="4.4" fill={css(OCHRE)} stroke={css(INK)} strokeWidth="0.8" />
      </g>

      {/* The priest's boat alongside. */}
      <g>
        <path
          d="M470 274 Q500 296 560 296 Q590 296 598 282 L592 280 Q586 288 560 288 Q504 288 476 272 Z"
          fill={css(TIMBER)}
          stroke={css(INK)}
          strokeWidth="1.8"
        />
        <path
          d="M524 276 L524 226"
          stroke={css(TIMBER_DEEP)}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M524 226 L572 272 Q548 282 524 280 Z"
          fill="#efe7d4"
          stroke={css(INK)}
          strokeWidth="1.3"
          opacity="0.92"
        />
        <circle cx="512" cy="270" r="5" fill="#c9a184" stroke={css(INK)} strokeWidth="1" />
        <path d="M508 274 q-8 12 -4 18 h16 q4 -8 -4 -18 Z" fill="#2f3336" />
        <circle cx="512" cy="262" r="3" fill="#1d1f21" />
      </g>

      {/* The flowers going down the canal. */}
      {[
        [96, 312, css(OCHRE)],
        [150, 330, css(TERRA)],
        [228, 318, '#e6dcc6'],
        [420, 330, css(OCHRE)],
        [492, 316, css(TERRA)],
        [596, 334, '#e6dcc6'],
      ].map(([x, y, colour]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x as number} cy={y as number} r="4.4" fill={colour as string} opacity="0.9" />
          <circle
            cx={x as number}
            cy={y as number}
            r="4.4"
            fill="none"
            stroke={css(INK)}
            strokeWidth="0.7"
            opacity="0.5"
          />
          <path
            d={`M${(x as number) - 4} ${(y as number) + 2} q-10 8 -4 14`}
            fill="none"
            stroke={css(VERDIGRIS)}
            strokeWidth="1"
            opacity="0.7"
          />
        </g>
      ))}

      {/* The people on the quay at the top of the picture. */}
      {[250, 276, 304, 332].map((x, i) => (
        <g key={x} opacity="0.85">
          <circle
            cx={x}
            cy={176 + (i % 2) * 3}
            r="3.2"
            fill="#c9a184"
            stroke={css(INK)}
            strokeWidth="0.7"
          />
          <path
            d={`M${x - 5} 194 q0 -14 5 -14 q5 0 5 14 Z`}
            fill={i % 2 === 0 ? '#4a5a63' : '#6b4a3f'}
            stroke={css(INK)}
            strokeWidth="0.7"
          />
        </g>
      ))}

      {/* The gulls. */}
      <path
        d="M70 74 q10 -9 20 0 q10 -9 20 0"
        fill="none"
        stroke={css(INK)}
        strokeWidth="1.6"
        opacity="0.55"
      />
      <path
        d="M150 52 q8 -7 16 0 q8 -7 16 0"
        fill="none"
        stroke={css(INK)}
        strokeWidth="1.3"
        opacity="0.42"
      />

      {/* The paper edge. */}
      <rect
        x="1"
        y="1"
        width="638"
        height="358"
        fill="none"
        stroke={css(INK)}
        strokeWidth="1"
        opacity="0.25"
      />
    </svg>
  )
}
