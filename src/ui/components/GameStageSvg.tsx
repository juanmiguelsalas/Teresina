/**
 * GameStageSvg — vector replacement for the PixiJS canvas stage.
 *
 * Renders a drawn plate for the requested scene instead of a live WebGL
 * animation. Plates are 600×300 (2:1), ink-and-wash, no ticker, no GPU
 * context.
 *
 *   <GameStageSvg scene="sea" caption="..." trim={...} heading={...} wind={...} />
 *
 * The `scene` id picks the plate. The sea plate additionally takes the
 * live sortie state (sail trim, tack heading, wind) so the drawing matches
 * what the player just set at the sea table.
 */

import { TitleSvg } from '@/game/stage/svgs/TitleSvg'
import { HarborSvg } from '@/game/stage/svgs/HarborSvg'
import { SeaStageSvg } from '@/game/stage/svgs/SeaStageSvg'
import { SqueroSvg } from '@/game/stage/svgs/SqueroSvg'
import { DawnSvg } from '@/game/stage/svgs/DawnSvg'
import { PrepSvg } from '@/game/stage/svgs/PrepSvg'
import { MarketSvg } from '@/game/stage/svgs/MarketSvg'
import { LandSvg } from '@/game/stage/svgs/LandSvg'
import { NightSvg } from '@/game/stage/svgs/NightSvg'
import { SettlementSvg } from '@/game/stage/svgs/SettlementSvg'
import { EpilogueSvg } from '@/game/stage/svgs/EpilogueSvg'
import { PrologueSvg } from '@/game/stage/svgs/PrologueSvg'
import { HandoverSvg } from '@/game/stage/svgs/HandoverSvg'
import type { SailTrim, TackHeading, Wind } from '../../core/types.js'

type SceneId =
  | 'title'
  | 'harbor'
  | 'sea'
  | 'squero'
  | 'dawn'
  | 'prep'
  | 'market'
  | 'land'
  | 'night'
  | 'settlement'
  | 'epilogue'
  | 'prologue'
  | 'handover'

interface SeaSceneProps {
  trim?: SailTrim
  heading?: TackHeading
  wind?: Wind
  tension?: number
}

export function GameStageSvg({
  scene,
  caption,
  trim,
  heading,
  wind,
  tension,
}: {
  scene: SceneId
  caption?: string
} & SeaSceneProps): JSX.Element {
  return (
    <div className="game-stage" role="img" aria-label={caption ?? scene}>
      <div className="game-stage__plate">
        {scene === 'title' && <TitleSvg />}
        {scene === 'harbor' && <HarborSvg />}
        {scene === 'sea' && (
          <SeaStageSvg trim={trim} heading={heading} wind={wind} tension={tension} />
        )}
        {scene === 'squero' && <SqueroSvg />}
        {scene === 'dawn' && <DawnSvg />}
        {scene === 'prep' && <PrepSvg />}
        {scene === 'market' && <MarketSvg />}
        {scene === 'land' && <LandSvg />}
        {scene === 'night' && <NightSvg />}
        {scene === 'settlement' && <SettlementSvg />}
        {scene === 'epilogue' && <EpilogueSvg />}
        {scene === 'prologue' && <PrologueSvg />}
        {scene === 'handover' && <HandoverSvg />}
      </div>
    </div>
  )
}
