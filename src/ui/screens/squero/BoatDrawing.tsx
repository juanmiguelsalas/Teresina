/**
 * Line art of the bragozzo. Colours come from Tailwind token classes
 * (fill-/stroke-*), never raw values.
 */

export function BoatDrawing(): JSX.Element {
  return (
    <svg
      className="h-full w-full select-none"
      viewBox="80 40 760 460"
      fill="none"
      role="img"
      aria-label="Bragozzo Teresina"
    >
      {/* Rigging */}
      <g className="stroke-outline" strokeWidth="1.5" strokeLinecap="round" opacity="0.6">
        <line x1="230" y1="390" x2="370" y2="80" />
        <line x1="430" y1="390" x2="370" y2="80" />
        <line x1="490" y1="390" x2="640" y2="115" />
        <line x1="730" y1="395" x2="640" y2="115" />
        <line x1="370" y1="80" x2="640" y2="115" />
      </g>

      {/* Masts */}
      <g className="stroke-on-surface-variant" strokeWidth="7" strokeLinecap="round">
        <line x1="370" y1="395" x2="370" y2="65" />
        <line x1="600" y1="400" x2="640" y2="95" />
      </g>

      {/* Mainsail */}
      <path
        d="M 245 166 L 430 81 L 415 350 L 270 365 Z"
        className="fill-ochre stroke-on-surface-variant"
        strokeWidth="1.5"
      />
      <path d="M 252 235 L 424 172 L 418 248 L 261 292 Z" className="fill-primary-container" />
      <circle
        cx="345"
        cy="230"
        r="30"
        className="fill-primary-fixed stroke-primary"
        strokeWidth="2.5"
      />
      <circle cx="345" cy="230" r="9" className="fill-primary" />

      {/* Foresail */}
      <path
        d="M 510 168 L 705 106 L 675 355 L 535 365 Z"
        className="fill-ochre stroke-on-surface-variant"
        strokeWidth="1.5"
      />
      <path d="M 518 238 L 696 172 L 688 238 L 526 288 Z" className="fill-primary-container" />
      <circle
        cx="608"
        cy="232"
        r="22"
        className="fill-primary-fixed stroke-primary"
        strokeWidth="2"
      />
      <circle cx="608" cy="232" r="6.5" className="fill-primary" />

      {/* Hull */}
      <path
        d="M 160 388 C 175 435 230 450 350 450 L 640 450 C 730 450 790 424 815 388 Z"
        className="fill-inverse-surface"
      />
      <path
        d="M 148 388 C 158 424 205 440 325 440 L 660 440 C 740 440 795 416 824 388 C 828 380 820 376 805 376 L 155 376 C 145 376 144 380 148 388 Z"
        className="fill-primary-container stroke-primary"
        strokeWidth="2"
      />

      {/* Rudder */}
      <path
        d="M 146 374 L 122 374 C 114 396 106 448 115 480 C 119 488 133 490 142 482 C 149 458 152 416 154 376 Z"
        className="fill-inverse-surface stroke-on-surface"
        strokeWidth="2"
      />
    </svg>
  )
}
