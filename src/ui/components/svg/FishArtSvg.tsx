/**
 * FishArtSvg: Historical Adriatic marine species illustrations in vector SVG.
 * Covers all 14 fish, cephalopod, crustacean and bivalve species.
 */

import type { SpeciesId } from '../../../core/types.js'

export enum FishSvgSize {
  Small = 'sm',
  Medium = 'md',
  Large = 'lg',
}

export interface FishArtSvgProps {
  readonly speciesId: SpeciesId
  readonly size?: FishSvgSize
  readonly className?: string
}

const SIZE_CLASSES: Record<FishSvgSize, string> = {
  [FishSvgSize.Small]: 'w-8 h-4',
  [FishSvgSize.Medium]: 'w-16 h-8',
  [FishSvgSize.Large]: 'w-28 h-14',
}

/** Renders species-specific SVG paths. */
function renderSpeciesPath(speciesId: SpeciesId): JSX.Element {
  switch (speciesId) {
    case 'mixed_fish':
      return (
        <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Top fish */}
          <path d="M 20 22 C 35 12, 65 12, 85 22 C 95 27, 102 24, 108 18 L 104 25 L 108 32 C 100 26, 92 24, 85 26 C 65 32, 35 32, 20 22 Z" />
          <circle cx="30" cy="20" r="1.8" fill="currentColor" />
          <path d="M 50 16 Q 58 12 65 17" fill="none" />
          {/* Bottom small fish */}
          <path
            d="M 35 38 C 48 30, 72 30, 88 38 C 96 42, 102 40, 106 35 L 103 41 L 106 46 C 100 42, 94 40, 88 41 C 72 46, 48 46, 35 38 Z"
            opacity="0.85"
          />
          <circle cx="43" cy="37" r="1.4" fill="currentColor" />
        </g>
      )

    case 'anchovy':
      return (
        <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Slender Adriatic anchovy (sardoni) */}
          <path d="M 12 30 C 25 18, 70 18, 95 28 C 102 31, 107 26, 112 21 L 108 30 L 112 39 C 107 34, 102 29, 95 32 C 70 42, 25 42, 12 30 Z" />
          <circle cx="22" cy="27" r="2.2" fill="currentColor" />
          <path d="M 14 32 Q 22 35 28 32" fill="none" />
          {/* Lateral line & dorsal fin */}
          <path d="M 30 30 Q 60 29 90 30" fill="none" strokeDasharray="3 2" />
          <path d="M 52 20 Q 60 14 66 21" fill="none" />
          <path d="M 58 39 Q 63 44 68 39" fill="none" />
        </g>
      )

    case 'sardine':
      return (
        <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Fusiform sardine (sarde) */}
          <path d="M 14 30 C 26 16, 68 15, 94 27 C 102 31, 107 25, 111 20 L 107 30 L 111 40 C 107 35, 102 29, 94 33 C 68 45, 26 44, 14 30 Z" />
          <circle cx="24" cy="27" r="2.4" fill="currentColor" />
          <path d="M 15 32 Q 23 34 27 31" fill="none" />
          {/* Spots along the flank */}
          <circle cx="40" cy="26" r="1.2" fill="currentColor" />
          <circle cx="48" cy="26" r="1.2" fill="currentColor" />
          <circle cx="56" cy="27" r="1.2" fill="currentColor" />
          <circle cx="64" cy="28" r="1.2" fill="currentColor" />
          <path d="M 50 18 Q 58 11 65 19" fill="none" />
          <path d="M 34 33 Q 40 38 45 34" fill="none" />
        </g>
      )

    case 'cuttlefish':
      return (
        <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Cuttlefish mantle and lateral fins */}
          <path d="M 32 30 C 32 15, 82 14, 96 30 C 82 46, 32 45, 32 30 Z" />
          <path d="M 35 18 Q 64 12 92 20" fill="none" />
          <path d="M 35 42 Q 64 48 92 40" fill="none" />
          {/* Head & 8 arms + tentacles */}
          <circle cx="28" cy="25" r="2" fill="currentColor" />
          <circle cx="28" cy="35" r="2" fill="currentColor" />
          <path d="M 28 24 Q 16 18 8 22" fill="none" />
          <path d="M 26 27 Q 12 26 6 28" fill="none" />
          <path d="M 26 33 Q 12 34 6 32" fill="none" />
          <path d="M 28 36 Q 16 42 8 38" fill="none" />
          {/* Subtle zebra bars */}
          <path d="M 50 20 L 52 40" fill="none" opacity="0.6" strokeDasharray="2 3" />
          <path d="M 64 18 L 66 42" fill="none" opacity="0.6" strokeDasharray="2 3" />
          <path d="M 78 20 L 80 40" fill="none" opacity="0.6" strokeDasharray="2 3" />
        </g>
      )

    case 'mantis_shrimp':
      return (
        <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Mantis shrimp / canocchia */}
          <path d="M 12 26 Q 24 22 36 24 L 88 24 Q 98 25 106 30 Q 98 35 88 36 L 36 36 Q 24 38 12 34 Z" />
          {/* Segmented abdominal plates */}
          <line x1="48" y1="24" x2="48" y2="36" />
          <line x1="60" y1="24" x2="60" y2="36" />
          <line x1="72" y1="24" x2="72" y2="36" />
          <line x1="84" y1="24" x2="84" y2="36" />
          {/* Tail fan with characteristic dark ocelli */}
          <path d="M 88 24 Q 104 20 110 30 Q 104 40 88 36" fill="none" />
          <circle cx="98" cy="27" r="2.2" fill="currentColor" />
          <circle cx="98" cy="33" r="2.2" fill="currentColor" />
          {/* Raptorial claws folded forward */}
          <path d="M 24 24 Q 16 14 26 12 Q 32 18 28 24" fill="none" />
          <path d="M 24 36 Q 16 46 26 48 Q 32 42 28 36" fill="none" />
        </g>
      )

    case 'red_mullet':
      return (
        <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Steep red mullet (triglia) */}
          <path d="M 15 35 C 20 18, 64 15, 92 26 C 100 29, 106 24, 110 19 L 106 30 L 110 41 C 106 36, 100 31, 92 34 C 64 45, 25 46, 15 35 Z" />
          <circle cx="26" cy="25" r="2.5" fill="currentColor" />
          {/* Chin barbels (barbigli) */}
          <path d="M 20 40 Q 22 49 18 52" fill="none" strokeWidth="1.6" />
          <path d="M 24 40 Q 27 48 24 51" fill="none" strokeWidth="1.6" />
          {/* Spiny dorsal fins */}
          <path d="M 44 20 L 52 10 L 58 20" fill="none" />
          <path d="M 64 20 L 72 13 L 78 22" fill="none" />
        </g>
      )

    case 'hake':
      return (
        <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Predatory Adriatic hake (nasello) */}
          <path d="M 10 30 C 24 18, 70 17, 96 27 C 103 30, 108 25, 113 20 L 109 30 L 113 40 C 108 35, 103 30, 96 33 C 70 43, 24 42, 10 30 Z" />
          <circle cx="22" cy="26" r="2.3" fill="currentColor" />
          {/* Sharp mouth line */}
          <path d="M 11 31 L 26 34" fill="none" />
          {/* Double dorsal fin */}
          <path d="M 38 21 L 46 13 L 50 21" fill="none" />
          <path d="M 58 22 Q 74 16 90 26" fill="none" />
          <path d="M 60 38 Q 76 44 90 34" fill="none" />
        </g>
      )

    case 'musky_octopus':
      return (
        <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Musky octopus (moscardino) */}
          <ellipse cx="68" cy="28" rx="20" ry="16" />
          <circle cx="58" cy="25" r="2.2" fill="currentColor" />
          {/* 8 curled tentacles */}
          <path d="M 50 32 Q 34 26 22 34 Q 14 42 22 46" fill="none" />
          <path d="M 52 36 Q 38 38 28 48 Q 24 54 32 54" fill="none" />
          <path d="M 58 40 Q 48 50 42 56" fill="none" />
          <path d="M 66 42 Q 62 52 64 58" fill="none" />
          <path d="M 54 22 Q 40 16 32 10 Q 24 6 18 14" fill="none" />
          <path d="M 50 26 Q 34 18 20 22" fill="none" />
        </g>
      )

    case 'squid':
      return (
        <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Calamaro: spear-shaped mantle */}
          <path d="M 40 30 C 50 20, 80 18, 114 30 C 80 42, 50 40, 40 30 Z" />
          {/* Rhombic fins */}
          <path d="M 80 20 L 112 30 L 80 40" fill="none" />
          {/* Head & eye */}
          <circle cx="35" cy="27" r="2" fill="currentColor" />
          {/* Tentacles */}
          <path d="M 32 26 Q 18 22 6 26" fill="none" />
          <path d="M 30 29 Q 14 28 4 30" fill="none" />
          <path d="M 30 31 Q 14 32 4 30" fill="none" />
          <path d="M 32 34 Q 18 38 6 34" fill="none" />
        </g>
      )

    case 'prawn':
      return (
        <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Caramote prawn (mazzancolla) */}
          <path d="M 28 22 C 40 18, 62 18, 76 24 C 88 30, 96 40, 102 52 C 92 48, 82 44, 72 40 C 56 34, 38 34, 28 22 Z" />
          {/* Segmented abdominal lines */}
          <path d="M 42 20 Q 46 28 44 34" fill="none" />
          <path d="M 56 20 Q 60 28 58 36" fill="none" />
          <path d="M 70 23 Q 74 32 72 39" fill="none" />
          {/* Head rostrum & long antenna */}
          <path d="M 28 22 L 12 16" fill="none" />
          <path d="M 24 20 Q 8 8 2 14" fill="none" strokeWidth="1.2" />
          {/* Fan tail */}
          <path d="M 102 52 L 112 55 L 106 46" fill="none" />
        </g>
      )

    case 'sole':
      return (
        <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Oval flatfish (sogliola) */}
          <path d="M 16 30 C 26 14, 74 14, 96 26 C 102 29, 107 26, 110 23 L 107 30 L 110 37 C 107 34, 102 31, 96 34 C 74 46, 26 46, 16 30 Z" />
          {/* Continuous fin fringe */}
          <path d="M 24 19 Q 60 12 90 23" fill="none" strokeDasharray="3 2" />
          <path d="M 24 41 Q 60 48 90 37" fill="none" strokeDasharray="3 2" />
          {/* Both eyes on right ocular side */}
          <circle cx="28" cy="26" r="1.8" fill="currentColor" />
          <circle cx="33" cy="24" r="1.8" fill="currentColor" />
          {/* Curved mouth */}
          <path d="M 18 32 Q 22 35 25 31" fill="none" />
        </g>
      )

    case 'turbot':
      return (
        <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Broad diamond rhombus turbot (rombo) */}
          <path d="M 15 30 C 30 8, 68 8, 92 26 C 98 29, 104 25, 108 20 L 105 30 L 108 40 C 104 35, 98 31, 92 34 C 68 52, 30 52, 15 30 Z" />
          {/* Both eyes on left dorsal side */}
          <circle cx="28" cy="24" r="2.2" fill="currentColor" />
          <circle cx="34" cy="21" r="2.2" fill="currentColor" />
          <path d="M 16 33 Q 24 37 30 32" fill="none" />
          {/* Tubercles */}
          <circle cx="50" cy="25" r="1" fill="currentColor" />
          <circle cx="62" cy="30" r="1" fill="currentColor" />
          <circle cx="54" cy="36" r="1" fill="currentColor" />
          <circle cx="70" cy="26" r="1" fill="currentColor" />
        </g>
      )

    case 'striped_venus':
      return (
        <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Striped venus clam (vongole lupini) */}
          <path d="M 28 36 C 24 20, 48 10, 60 12 C 72 10, 96 20, 92 36 C 88 50, 32 50, 28 36 Z" />
          {/* Concentric growth ridges */}
          <path d="M 36 34 C 42 22, 78 22, 84 34" fill="none" />
          <path d="M 44 32 C 48 24, 72 24, 76 32" fill="none" />
          {/* Shell hinge umbo */}
          <circle cx="60" cy="13" r="1.8" fill="currentColor" />
        </g>
      )

    case 'smooth_clam':
      return (
        <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Smooth clam (fasolari): glossy heavy shell */}
          <path d="M 24 34 C 20 16, 52 8, 62 10 C 74 8, 100 16, 96 34 C 92 48, 28 48, 24 34 Z" />
          {/* Concentric colored bands */}
          <path d="M 32 32 C 40 20, 80 20, 88 32" fill="none" strokeWidth="1.8" />
          <path d="M 40 30 C 46 22, 74 22, 80 30" fill="none" strokeWidth="1.2" />
          <circle cx="62" cy="10" r="2.2" fill="currentColor" />
        </g>
      )

    default: {
      const _exhaustiveCheck: never = speciesId
      return _exhaustiveCheck
    }
  }
}

export function FishArtSvg({
  speciesId,
  size = FishSvgSize.Medium,
  className = '',
}: FishArtSvgProps): JSX.Element {
  const sizeClass = SIZE_CLASSES[size]

  return (
    <svg
      viewBox="0 0 120 60"
      className={`inline-block fill-none stroke-current transition-transform duration-200 ${sizeClass} ${className}`}
      data-species={speciesId}
      data-testid="fish-art-svg"
      aria-hidden="true"
    >
      {renderSpeciesPath(speciesId)}
    </svg>
  )
}
