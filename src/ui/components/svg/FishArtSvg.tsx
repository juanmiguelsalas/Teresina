/**
 * FishArtSvg: Historical Adriatic marine species anatomical vector paths.
 * Renders scientific 19th/20th-century ichthyological profiles for all 14 species.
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

/*
 * Anatomical projection system:
 *
 * ┌─────────────────────────────────────────────────────────────┐
 * │ (0,0)                120 x 60 VIEWBOX               (120,0) │
 * │                                                             │
 * │       [Dorsal Fin / Spines]         [Adipose / 2nd Dorsal]  │
 * │             \                              /                │
 * │  [Rostrum /  ─────── Anatomical Body ───────   [Caudal Fin] │
 * │   Snout /       /          \             \          /       │
 * │   Barbels]  [Operculum]  [Pectoral]   [Anal Fin]  Forked /  │
 * │                  \            \            /      Rounded   │
 * │                   [Pelvic / Ventral Scutes]                 │
 * │                                                             │
 * │ (0,60)                                             (120,60) │
 * └─────────────────────────────────────────────────────────────┘
 */

/** Mixed small littoral fry (pesce misto / fritto di paranza). */
function renderMixed(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Primary smelt fry */}
      <path
        d="M 14 20 C 34 10, 68 11, 92 19 C 94 20, 94 22, 92 23 C 68 28, 36 27, 14 20 Z"
        data-part="mixed-primary-body"
      />
      <path d="M 92 20 L 106 13 L 102 20 L 106 27 L 92 21" fill="none" />
      <circle cx="22" cy="18" r="1.8" fill="currentColor" />
      <path d="M 28 17 Q 31 20 28 24" fill="none" strokeWidth="1.1" />
      <path d="M 52 12 L 58 7 L 64 12" fill="none" strokeWidth="1.2" />
      <path d="M 32 20 Q 60 19 88 21" fill="none" strokeWidth="0.9" strokeDasharray="3 2" />

      {/* Secondary deeper-bodied goby fry */}
      <path
        d="M 28 38 C 46 29, 74 30, 92 37 C 94 38, 94 40, 92 41 C 74 47, 46 47, 28 38 Z"
        opacity="0.9"
        data-part="mixed-secondary-body"
      />
      <path d="M 92 39 Q 104 34 105 39 Q 104 44 92 39" fill="none" />
      <circle cx="36" cy="36" r="1.6" fill="currentColor" />
      <path d="M 42 34 Q 45 38 42 42" fill="none" strokeWidth="1.1" />
      <path d="M 48 31 L 54 26 L 60 31 L 66 27 L 72 32" fill="none" strokeWidth="1.1" />

      {/* Third tiny juvenile fry */}
      <path
        d="M 16 46 Q 24 51 36 48 Q 46 45 54 48 L 57 45 L 56 48 L 57 51 Z"
        opacity="0.75"
        strokeWidth="1.1"
      />
      <circle cx="20" cy="47" r="1.1" fill="currentColor" />
    </g>
  )
}

/** Adriatic anchovy (sardoni / Engraulis encrasicolus). */
function renderAnchovy(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Fusiform body with pointed snout */}
      <path d="M 10 29 C 26 19, 66 18, 96 28 L 96 32 C 66 41, 26 40, 14 32 Z" />

      {/* Inferior mouth cleft extending behind eye */}
      <path
        d="M 10 29 C 12 31, 14 31, 16 32 L 32 33"
        fill="none"
        strokeWidth="1.3"
        data-part="snout-inferior-mouth"
      />

      {/* Prominent anterior eye */}
      <circle cx="20" cy="25" r="2.3" fill="currentColor" />
      <circle cx="19.5" cy="24.5" r="0.7" fill="var(--color-surface, #fff)" />

      {/* Operculum gill opening */}
      <path d="M 28 22 Q 33 27 30 35" fill="none" strokeWidth="1.1" />

      {/* Single mid-body dorsal fin */}
      <path d="M 54 19 L 62 11 L 68 19" fill="none" strokeWidth="1.3" />
      <path d="M 58 15 L 64 19" fill="none" strokeWidth="0.9" />

      {/* Pectoral and pelvic fins */}
      <path d="M 33 34 Q 40 37 43 34" fill="none" strokeWidth="1.1" />
      <path d="M 52 38 Q 57 43 60 38" fill="none" strokeWidth="1.1" />
      <path d="M 72 36 L 78 41 L 84 35" fill="none" strokeWidth="1.1" />

      {/* Silvery lateral band */}
      <path
        d="M 32 29 Q 64 28 94 30"
        fill="none"
        strokeWidth="1.0"
        strokeDasharray="4 2"
        opacity="0.8"
      />

      {/* Deeply forked homocercal caudal fin */}
      <path d="M 96 28 L 112 16 L 106 30 L 112 44 L 96 32 Z" />
    </g>
  )
}

/** Adriatic sardine (sarde / Sardina pilchardus). */
function renderSardine(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Torpedo body with keeled belly */}
      <path d="M 12 28 C 28 17, 68 16, 96 27 L 96 33 C 68 43, 28 42, 12 30 Z" />

      {/* Terminal mouth */}
      <path d="M 12 28 L 16 30 L 24 31" fill="none" strokeWidth="1.2" />

      {/* Radiating opercular striations */}
      <path
        d="M 28 32 Q 32 35 31 39 M 26 33 Q 30 37 28 40 M 30 30 Q 34 33 34 37"
        fill="none"
        strokeWidth="1.0"
        opacity="0.85"
        data-part="opercular-striations"
      />

      {/* Eye with adipose eyelid */}
      <circle cx="22" cy="25" r="2.4" fill="currentColor" />
      <circle cx="21.5" cy="24.5" r="0.7" fill="var(--color-surface, #fff)" />

      {/* Forward-set dorsal fin */}
      <path d="M 46 17 L 54 9 L 62 17" fill="none" strokeWidth="1.3" />
      <path d="M 50 13 L 56 17" fill="none" strokeWidth="0.9" />

      {/* Diagnostic row of dark flank spots */}
      <circle cx="36" cy="24" r="1.3" fill="currentColor" />
      <circle cx="44" cy="24" r="1.3" fill="currentColor" />
      <circle cx="52" cy="25" r="1.3" fill="currentColor" />
      <circle cx="60" cy="26" r="1.3" fill="currentColor" />
      <circle cx="68" cy="27" r="1.3" fill="currentColor" />

      {/* Ventral scutes / keeled belly serrations */}
      <path
        d="M 34 40 L 36 41 L 42 41 L 44 42 L 50 41 L 52 42 L 58 40"
        fill="none"
        strokeWidth="0.9"
      />

      {/* Paired ventral and anal fins */}
      <path d="M 32 33 Q 40 36 42 32" fill="none" strokeWidth="1.1" />
      <path d="M 56 39 L 61 44 L 64 38" fill="none" strokeWidth="1.1" />
      <path d="M 74 37 L 80 41 L 84 35" fill="none" strokeWidth="1.1" />

      {/* Deeply forked caudal fin */}
      <path d="M 96 27 L 112 17 L 105 30 L 112 43 L 96 33 Z" />
    </g>
  )
}

/** Adriatic cuttlefish (seppie / Sepia officinalis). */
function renderCuttlefish(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Broad oval mantle with cuttlebone contour */}
      <path d="M 36 30 C 38 15, 78 13, 98 30 C 78 47, 38 45, 36 30 Z" />
      <path
        d="M 42 30 Q 70 28 92 30"
        fill="none"
        strokeWidth="1.0"
        strokeDasharray="3 3"
        opacity="0.6"
      />

      {/* Continuous undulating lateral fin skirt */}
      <path
        d="M 38 18 Q 45 12 52 14 T 66 13 T 80 15 T 94 22 L 98 30"
        fill="none"
        strokeWidth="1.1"
      />
      <path
        d="M 38 42 Q 45 48 52 46 T 66 47 T 80 45 T 94 38 L 98 30"
        fill="none"
        strokeWidth="1.1"
      />

      {/* Zebra camouflage chevron stripes */}
      <path
        d="M 48 19 Q 54 30 48 41 M 58 17 Q 65 30 58 43 M 68 18 Q 75 30 68 42 M 78 20 Q 84 30 78 40 M 88 23 Q 92 30 88 37"
        fill="none"
        strokeWidth="1.1"
        opacity="0.65"
      />

      {/* Head with distinct cephalopod eyes and W-shaped pupil */}
      <circle cx="30" cy="24" r="2.6" fill="none" strokeWidth="1.2" />
      <path
        d="M 28 24 L 29 25 L 30 24 L 31 25 L 32 24"
        fill="none"
        strokeWidth="1.2"
        data-part="w-pupil"
      />
      <circle cx="30" cy="36" r="2.6" fill="none" strokeWidth="1.2" />
      <path d="M 28 36 L 29 37 L 30 36 L 31 37 L 32 36" fill="none" strokeWidth="1.2" />

      {/* 8 arms curved inward */}
      <path d="M 28 21 Q 18 15 10 19" fill="none" strokeWidth="1.2" />
      <path d="M 26 24 Q 14 22 8 25" fill="none" strokeWidth="1.2" />
      <path d="M 26 27 Q 16 28 12 29" fill="none" strokeWidth="1.0" />
      <path d="M 26 33 Q 16 32 12 31" fill="none" strokeWidth="1.0" />
      <path d="M 26 36 Q 14 38 8 35" fill="none" strokeWidth="1.2" />
      <path d="M 28 39 Q 18 45 10 41" fill="none" strokeWidth="1.2" />

      {/* 2 long extensible tentacles with sucker clubs */}
      <path d="M 26 28 Q 14 26 6 21 Q 3 23 5 27 L 8 26" fill="none" strokeWidth="1.1" />
      <path d="M 26 32 Q 14 34 6 39 Q 3 37 5 33 L 8 34" fill="none" strokeWidth="1.1" />
    </g>
  )
}

/** Adriatic mantis shrimp (canocchie / Squilla mantis). */
function renderMantis(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Carapace and articulated abdominal somites */}
      <path d="M 12 25 Q 24 22 36 24 L 88 24 Q 96 25 102 28 L 102 32 Q 96 35 88 36 L 36 36 Q 24 38 12 35 Z" />

      {/* Somite segments with lateral spines */}
      <line x1="48" y1="24" x2="48" y2="36" strokeWidth="1.1" />
      <line x1="58" y1="24" x2="58" y2="36" strokeWidth="1.1" />
      <line x1="68" y1="24" x2="68" y2="36" strokeWidth="1.1" />
      <line x1="78" y1="24" x2="78" y2="36" strokeWidth="1.1" />
      <line x1="88" y1="24" x2="88" y2="36" strokeWidth="1.1" />

      {/* Longitudinal median carinae */}
      <line x1="38" y1="28" x2="88" y2="28" strokeWidth="0.9" opacity="0.6" />
      <line x1="38" y1="32" x2="88" y2="32" strokeWidth="0.9" opacity="0.6" />

      {/* Rostrum and stalked bilobed eyes */}
      <path d="M 10 30 L 6 30" fill="none" strokeWidth="1.2" />
      <circle cx="12" cy="22" r="1.8" fill="currentColor" />
      <circle cx="12" cy="38" r="1.8" fill="currentColor" />

      {/* Raptorial folded claws with dactylar spines */}
      <path d="M 24 24 C 18 15, 26 10, 34 16 C 30 20, 26 22, 24 24 Z" fill="none" />
      <path
        d="M 22 14 L 20 11 M 25 13 L 24 9 M 28 14 L 28 10 M 31 15 L 32 11"
        fill="none"
        strokeWidth="1.1"
      />
      <path d="M 24 36 C 18 45, 26 50, 34 44 C 30 40, 26 38, 24 36 Z" fill="none" />
      <path
        d="M 22 46 L 20 49 M 25 47 L 24 51 M 28 46 L 28 50 M 31 45 L 32 49"
        fill="none"
        strokeWidth="1.1"
      />

      {/* Telson with hallmark dark ocelli */}
      <path d="M 88 24 Q 104 20 112 30 Q 104 40 88 36" fill="none" />
      <circle cx="98" cy="27" r="2.3" fill="currentColor" data-part="telson-ocelli" />
      <circle cx="98" cy="27" r="3.4" fill="none" strokeWidth="0.8" />
      <circle cx="98" cy="33" r="2.3" fill="currentColor" />
      <circle cx="98" cy="33" r="3.4" fill="none" strokeWidth="0.8" />

      {/* Uropod paddles */}
      <path d="M 94 22 Q 108 17 110 23" fill="none" strokeWidth="1.1" />
      <path d="M 94 38 Q 108 43 110 37" fill="none" strokeWidth="1.1" />
    </g>
  )
}

/** Adriatic red mullet (triglie / Mullus barbatus). */
function renderRedMullet(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Steep blunt profile and deep body */}
      <path d="M 14 36 C 18 19, 58 17, 94 28 L 94 32 C 64 45, 22 45, 14 36 Z" />

      {/* Tactile chin barbels */}
      <path
        d="M 18 39 Q 20 51 16 55 M 22 39 Q 25 50 22 54"
        fill="none"
        strokeWidth="1.6"
        data-part="chin-barbels"
      />

      {/* High eye position */}
      <circle cx="26" cy="24" r="2.6" fill="currentColor" />
      <circle cx="25.5" cy="23.5" r="0.8" fill="var(--color-surface, #fff)" />

      {/* Opercular margin */}
      <path d="M 30 23 Q 36 29 32 38" fill="none" strokeWidth="1.1" />

      {/* 1st spiny dorsal fin */}
      <path d="M 40 18 L 48 8 L 56 18" fill="none" strokeWidth="1.3" />
      <path d="M 44 13 L 48 8 M 52 13 L 48 8" fill="none" strokeWidth="0.9" />

      {/* 2nd soft dorsal fin */}
      <path d="M 66 18 L 74 12 L 80 19" fill="none" strokeWidth="1.2" />
      <path d="M 70 15 L 75 19 M 74 13 L 78 19" fill="none" strokeWidth="0.9" />

      {/* Pectoral, pelvic and anal fins */}
      <path d="M 34 32 Q 43 35 44 30" fill="none" strokeWidth="1.1" />
      <path d="M 28 40 L 33 47 L 37 40" fill="none" strokeWidth="1.2" />
      <path d="M 68 36 L 74 42 L 79 36" fill="none" strokeWidth="1.1" />

      {/* Longitudinal flank stripes */}
      <path d="M 36 28 Q 65 26 92 29" fill="none" strokeWidth="0.9" opacity="0.6" />
      <path d="M 36 33 Q 65 32 92 32" fill="none" strokeWidth="0.9" opacity="0.6" />

      {/* Forked caudal fin */}
      <path d="M 94 28 L 112 17 L 106 30 L 112 43 L 94 32 Z" />
    </g>
  )
}

/** Adriatic hake (naselli / Merluccius merluccius). */
function renderHake(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Elongated predatory body with protruding lower jaw */}
      <path d="M 12 28 C 26 18, 70 17, 96 28 L 96 32 C 70 42, 26 41, 10 32 Z" />

      {/* Voracious mouth cleft with projecting chin and sharp teeth */}
      <path d="M 9 32 L 28 33" fill="none" strokeWidth="1.3" />
      <path
        d="M 11 31 L 12 33 L 14 31 L 16 33 L 19 32 L 21 33 L 24 32"
        fill="none"
        strokeWidth="1.1"
        data-part="predatory-teeth"
      />

      {/* Large predatory eye */}
      <circle cx="22" cy="24" r="2.5" fill="currentColor" />
      <circle cx="21.5" cy="23.5" r="0.7" fill="var(--color-surface, #fff)" />

      {/* Operculum and dark branchial line */}
      <path d="M 30 22 Q 36 27 32 36" fill="none" strokeWidth="1.1" />

      {/* 1st triangular dorsal fin */}
      <path d="M 38 19 L 45 10 L 50 19" fill="none" strokeWidth="1.3" />
      <path d="M 42 14 L 46 19" fill="none" strokeWidth="0.9" />

      {/* 2nd notched dorsal fin */}
      <path
        d="M 56 19 L 64 13 L 72 18 L 76 20 L 84 14 L 94 20"
        fill="none"
        strokeWidth="1.2"
        data-part="notched-dorsal"
      />

      {/* Matching notched anal fin */}
      <path d="M 58 39 L 66 45 L 74 40 L 78 38 L 86 44 L 94 38" fill="none" strokeWidth="1.2" />

      {/* Pectoral fin and lateral line */}
      <path d="M 32 31 Q 42 33 46 29" fill="none" strokeWidth="1.1" />
      <path
        d="M 32 28 Q 42 25 56 28 L 94 30"
        fill="none"
        strokeWidth="0.9"
        strokeDasharray="4 2"
        opacity="0.75"
      />

      {/* Slightly emarginate caudal fin */}
      <path d="M 96 28 L 112 21 L 108 30 L 112 39 L 96 32 Z" />
    </g>
  )
}

/** Adriatic musky octopus (moscardini / Eledone moschata). */
function renderOctopus(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Compact pear-shaped mantle */}
      <path d="M 48 24 C 48 12, 88 12, 88 28 C 88 42, 50 42, 48 28 Z" />

      {/* Dorsal granulations */}
      <circle cx="68" cy="22" r="1" fill="currentColor" opacity="0.6" />
      <circle cx="76" cy="25" r="1" fill="currentColor" opacity="0.6" />
      <circle cx="72" cy="31" r="1" fill="currentColor" opacity="0.6" />

      {/* Elevated head with horizontal slit pupil */}
      <circle cx="48" cy="23" r="2.4" fill="none" strokeWidth="1.2" />
      <line x1="46" y1="23" x2="50" y2="23" strokeWidth="1.5" />

      {/* Sinuous curling arms */}
      <path d="M 44 20 Q 32 10 22 14 Q 14 18 18 24" fill="none" strokeWidth="1.3" />
      <path d="M 42 24 Q 28 18 16 22 Q 8 26 12 32" fill="none" strokeWidth="1.3" />
      <path d="M 40 28 Q 24 26 12 34 Q 6 40 14 44" fill="none" strokeWidth="1.3" />
      <path d="M 42 32 Q 28 36 18 46 Q 14 52 22 54" fill="none" strokeWidth="1.3" />
      <path d="M 46 36 Q 34 46 32 54 Q 38 58 44 52" fill="none" strokeWidth="1.2" />
      <path d="M 50 38 Q 44 50 48 56 Q 54 58 58 52" fill="none" strokeWidth="1.2" />

      {/* Umbrella webbing */}
      <path d="M 44 22 Q 41 24 42 26 M 42 26 Q 39 29 40 31 M 40 31 Q 39 34 42 35" fill="none" />

      {/* Hallmark single-row suckers */}
      <g fill="currentColor" data-part="single-row-suckers">
        <circle cx="36" cy="15" r="0.9" />
        <circle cx="28" cy="13" r="0.9" />
        <circle cx="20" cy="16" r="0.8" />
        <circle cx="34" cy="22" r="0.9" />
        <circle cx="24" cy="21" r="0.9" />
        <circle cx="15" cy="24" r="0.8" />
        <circle cx="32" cy="28" r="0.9" />
        <circle cx="22" cy="30" r="0.9" />
        <circle cx="13" cy="37" r="0.8" />
        <circle cx="34" cy="36" r="0.9" />
        <circle cx="26" cy="42" r="0.9" />
        <circle cx="19" cy="50" r="0.8" />
      </g>
    </g>
  )
}

/** Adriatic squid (calamari / Loligo vulgaris). */
function renderSquid(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Hydrodynamic torpedo mantle */}
      <path d="M 44 30 C 50 19, 82 17, 114 30 C 82 43, 50 41, 44 30 Z" />

      {/* Rhombic lateral fins */}
      <path
        d="M 68 24 L 94 10 L 114 30 L 94 50 L 68 36"
        fill="none"
        strokeWidth="1.3"
        data-part="rhombic-fins"
      />
      <path d="M 76 25 L 94 14 M 76 35 L 94 46" fill="none" strokeWidth="0.9" opacity="0.7" />

      {/* Dorsal gladius internal seam */}
      <path
        d="M 46 30 L 110 30"
        fill="none"
        strokeWidth="1.0"
        strokeDasharray="4 2"
        opacity="0.6"
      />

      {/* Head and eyes */}
      <circle cx="38" cy="26" r="2.4" fill="currentColor" />
      <circle cx="37.5" cy="25.5" r="0.7" fill="var(--color-surface, #fff)" />
      <path d="M 42 34 L 40 38 L 44 38" fill="none" strokeWidth="1.1" />

      {/* 8 sessile arms */}
      <path d="M 34 25 Q 22 20 14 23" fill="none" strokeWidth="1.2" />
      <path d="M 34 28 Q 20 26 10 29" fill="none" strokeWidth="1.2" />
      <path d="M 34 32 Q 20 34 10 31" fill="none" strokeWidth="1.2" />
      <path d="M 34 35 Q 22 40 14 37" fill="none" strokeWidth="1.2" />

      {/* 2 long feeding tentacles with expanded clubs */}
      <path d="M 34 27 Q 20 22 10 18 Q 4 19 6 23 L 9 21" fill="none" strokeWidth="1.2" />
      <circle cx="7" cy="20" r="0.8" fill="currentColor" />
      <circle cx="9" cy="20" r="0.8" fill="currentColor" />
      <path d="M 34 33 Q 20 38 10 42 Q 4 41 6 37 L 9 39" fill="none" strokeWidth="1.2" />
      <circle cx="7" cy="40" r="0.8" fill="currentColor" />
      <circle cx="9" cy="40" r="0.8" fill="currentColor" />
    </g>
  )
}

/** Adriatic caramote prawn (mazzancolle / Penaeus kerathurus). */
function renderPrawn(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Arched cephalothorax and pleon */}
      <path d="M 30 22 C 44 18, 64 18, 78 24 C 88 30, 96 40, 102 52 C 92 48, 82 44, 72 40 C 56 34, 38 34, 30 22 Z" />

      {/* Serrated rostrum with dorsal spine crest */}
      <path d="M 30 22 L 10 16" fill="none" strokeWidth="1.4" />
      <path
        d="M 14 17 L 15 14 M 18 18 L 19 15 M 22 19 L 23 16 M 26 21 L 27 18"
        fill="none"
        strokeWidth="1.1"
        data-part="serrated-rostrum"
      />

      {/* Stalked eye */}
      <circle cx="28" cy="20" r="2.1" fill="currentColor" />

      {/* Long sweeping antennae */}
      <path d="M 24 20 C 14 8, 40 2, 70 6 C 92 10, 108 18, 114 26" fill="none" strokeWidth="1.0" />
      <path d="M 26 22 C 16 12, 6 18, 2 26" fill="none" strokeWidth="0.9" />

      {/* Abdominal somite dividers */}
      <path d="M 44 20 Q 48 28 46 34" fill="none" strokeWidth="1.1" />
      <path d="M 58 20 Q 62 28 60 36" fill="none" strokeWidth="1.1" />
      <path d="M 72 23 Q 76 32 74 39" fill="none" strokeWidth="1.1" />
      <path d="M 84 28 Q 88 37 86 44" fill="none" strokeWidth="1.1" />

      {/* Diagnostic zebra banding on pleon */}
      <path
        d="M 52 20 L 51 34 M 64 21 L 63 37 M 78 25 L 77 41 M 88 31 L 86 46"
        fill="none"
        strokeWidth="1.2"
        opacity="0.65"
      />

      {/* Pereiopods and pleopods */}
      <path d="M 36 34 L 33 42 L 38 44 M 42 34 L 40 42 L 45 44" fill="none" strokeWidth="1.0" />
      <path d="M 60 37 L 57 44 M 70 41 L 67 48 M 80 46 L 77 52" fill="none" strokeWidth="1.0" />

      {/* Tail fan uropods and telson */}
      <path d="M 102 52 L 112 55 L 106 46 Z" fill="none" strokeWidth="1.2" />
      <path d="M 98 44 Q 110 48 114 56 Q 104 55 100 48" fill="none" strokeWidth="1.1" />
    </g>
  )
}

/** Adriatic common sole (sogliole / Solea solea). */
function renderSole(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Tongue-shaped oval body */}
      <path d="M 16 30 C 26 14, 74 14, 96 26 C 102 29, 107 26, 110 23 L 107 30 L 110 37 C 107 34, 102 31, 96 34 C 74 46, 26 46, 16 30 Z" />

      {/* Rounded hooked snout overhanging mouth */}
      <path
        d="M 14 30 C 16 34, 20 35, 25 32"
        fill="none"
        strokeWidth="1.3"
        data-part="hooked-snout"
      />
      <path d="M 17 35 L 17 38 M 20 36 L 20 39 M 23 35 L 23 38" fill="none" strokeWidth="0.8" />

      {/* Closely paired dextral eyes on right side */}
      <circle cx="26" cy="24" r="1.8" fill="currentColor" />
      <circle cx="31" cy="22" r="1.8" fill="currentColor" />

      {/* Continuous dorsal fin fringe */}
      <path
        d="M 22 17 L 22 21 M 32 13 L 32 18 M 44 11 L 44 16 M 56 10 L 56 16 M 68 11 L 68 17 M 80 14 L 80 20 M 90 19 L 90 25"
        fill="none"
        strokeWidth="0.9"
        opacity="0.8"
      />

      {/* Continuous anal fin fringe */}
      <path
        d="M 34 42 L 34 38 M 46 47 L 46 42 M 58 48 L 58 42 M 70 47 L 70 41 M 82 43 L 82 38 M 90 38 L 90 33"
        fill="none"
        strokeWidth="0.9"
        opacity="0.8"
      />

      {/* Pectoral fin with dark blotch */}
      <path d="M 36 29 Q 44 26 47 31 Q 42 35 36 33" fill="none" strokeWidth="1.1" />
      <circle cx="43" cy="30" r="1.5" fill="currentColor" />

      {/* Lateral line */}
      <path
        d="M 36 26 Q 48 23 58 29 L 94 30"
        fill="none"
        strokeWidth="0.9"
        strokeDasharray="4 2"
        opacity="0.75"
      />
    </g>
  )
}

/** Adriatic turbot (rombo / Scophthalmus maximus). */
function renderTurbot(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Broad diamond / rhomboid circular disc */}
      <path d="M 14 30 C 30 8, 70 8, 94 26 C 98 29, 104 25, 108 20 L 105 30 L 108 40 C 104 35, 98 31, 94 34 C 70 52, 30 52, 14 30 Z" />

      {/* Sinistral eyes on left side with interorbital ridge */}
      <circle cx="26" cy="27" r="2.3" fill="currentColor" />
      <circle cx="32" cy="20" r="2.3" fill="currentColor" />
      <path d="M 24 23 Q 28 25 31 19" fill="none" strokeWidth="1.1" />

      {/* Oblique wide mouth with projecting lower jaw */}
      <path d="M 12 32 L 24 35" fill="none" strokeWidth="1.3" />

      {/* Conical bony tubercles (tubercoli ossei) */}
      <g fill="currentColor" data-part="bony-tubercles">
        <circle cx="42" cy="22" r="1.4" />
        <circle cx="48" cy="32" r="1.8" />
        <circle cx="56" cy="18" r="1.5" />
        <circle cx="58" cy="27" r="2.0" />
        <circle cx="64" cy="38" r="1.6" />
        <circle cx="70" cy="22" r="1.4" />
        <circle cx="74" cy="32" r="1.8" />
        <circle cx="82" cy="28" r="1.3" />
      </g>

      {/* Fringing dorsal and anal rays */}
      <path
        d="M 28 17 L 31 22 M 42 10 L 44 16 M 56 8 L 56 15 M 70 11 L 68 17 M 82 17 L 79 22"
        fill="none"
        strokeWidth="0.9"
        opacity="0.8"
      />
      <path
        d="M 28 43 L 31 38 M 42 50 L 44 44 M 56 52 L 56 45 M 70 49 L 68 43 M 82 43 L 79 38"
        fill="none"
        strokeWidth="0.9"
        opacity="0.8"
      />
    </g>
  )
}

/** Adriatic striped venus clam (vongole, lupini / Chamelea gallina). */
function renderStripedVenus(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Cordiform solid triangular-rounded shell */}
      <path d="M 26 36 C 22 20, 46 10, 54 12 C 64 10, 96 20, 92 36 C 88 50, 30 50, 26 36 Z" />

      {/* Anterior curved umbo and lunule depression */}
      <circle cx="54" cy="12" r="1.9" fill="currentColor" />
      <path d="M 50 14 C 44 18, 36 24, 32 28" fill="none" strokeWidth="1.1" />
      <path d="M 58 12 C 68 18, 78 24, 86 32" fill="none" strokeWidth="1.1" />

      {/* Sharp concentric growth ridges */}
      <g fill="none" strokeWidth="1.1" data-part="concentric-ridges">
        <path d="M 38 28 C 44 20, 68 20, 78 30" />
        <path d="M 32 34 C 40 25, 74 25, 84 36" />
        <path d="M 28 40 C 38 31, 80 31, 90 42" />
        <path d="M 26 44 C 38 37, 82 37, 94 46" />
      </g>

      {/* Radiating color flames */}
      <path
        d="M 52 14 L 38 48 M 55 13 L 58 52 M 58 14 L 80 48"
        fill="none"
        strokeWidth="0.9"
        strokeDasharray="2 3"
        opacity="0.6"
      />
    </g>
  )
}

/** Adriatic smooth clam (fasolari / Callista chione). */
function renderSmoothClam(): JSX.Element {
  return (
    <g strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Elongate-oval glossy heavy shell */}
      <path d="M 20 34 C 18 16, 42 8, 48 12 C 64 8, 102 16, 100 34 C 96 50, 24 50, 20 34 Z" />

      {/* Prominent umbo and external hinge ligament */}
      <circle cx="48" cy="12" r="2.2" fill="currentColor" />
      <path d="M 52 12 Q 66 14 74 18" fill="none" strokeWidth="2.4" data-part="hinge-ligament" />

      {/* Broad porcelain concentric growth bands */}
      <path d="M 36 24 C 44 17, 68 18, 76 25" fill="none" strokeWidth="1.3" />
      <path d="M 28 30 C 40 22, 78 23, 86 31" fill="none" strokeWidth="1.5" />
      <path d="M 24 37 C 38 28, 86 29, 94 38" fill="none" strokeWidth="1.6" />
      <path d="M 20 42 C 36 34, 90 35, 98 43" fill="none" strokeWidth="1.3" />

      {/* Smooth ventral margin */}
      <path d="M 20 36 C 36 50, 84 50, 100 36" fill="none" strokeWidth="1.2" opacity="0.75" />
    </g>
  )
}

/** Renders species-specific SVG paths. */
function renderSpeciesPath(speciesId: SpeciesId): JSX.Element {
  switch (speciesId) {
    case 'mixed_fish':
      return renderMixed()

    case 'anchovy':
      return renderAnchovy()

    case 'sardine':
      return renderSardine()

    case 'cuttlefish':
      return renderCuttlefish()

    case 'mantis_shrimp':
      return renderMantis()

    case 'red_mullet':
      return renderRedMullet()

    case 'hake':
      return renderHake()

    case 'musky_octopus':
      return renderOctopus()

    case 'squid':
      return renderSquid()

    case 'prawn':
      return renderPrawn()

    case 'sole':
      return renderSole()

    case 'turbot':
      return renderTurbot()

    case 'striped_venus':
      return renderStripedVenus()

    case 'smooth_clam':
      return renderSmoothClam()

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
