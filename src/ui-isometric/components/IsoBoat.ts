import { UIComponent, type ComponentProps } from './UIComponent'
import type { IsometricRenderer } from '../rendering/IsometricRenderer'
import { gridToScreen } from '../rendering/isoMath'

export type ComponentId = 'hull' | 'rigging' | 'sails' | 'paint' | 'gear' | 'engine'
export type ScarSeverity = 'minor' | 'major' | 'grave'

export interface ScarOverlay {
  component: ComponentId
  severity: ScarSeverity
  x: number
  y: number
  size: number
}

export interface IsoBoatProps extends ComponentProps {
  gx: number
  gy: number
  condition: Record<ComponentId, number>
  hi: Record<'hull' | 'rigging' | 'sails' | 'paint', number>
  hasEngine: boolean
  scarOverlays: ScarOverlay[]
  sailColor: string
  sailPattern: string
  bowArt: 'none' | 'dove' | 'angel'
  eraTint?: string
  onClick?: () => void
  selected?: boolean
}

export class IsoBoat extends UIComponent<IsoBoatProps> {
  constructor(props: IsoBoatProps) {
    super(props)
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const {
      gx,
      gy,
      condition,
      hi,
      hasEngine,
      scarOverlays,
      sailColor,
      sailPattern,
      bowArt,
      eraTint,
      z = 0,
      selected = false,
    } = this.getProps()
    const _sailPattern = sailPattern
    const _eraTint = eraTint

    const center = gridToScreen(gx, gy, z)

    renderer.fillCircle(center.sx, center.sy + 10, 50, '#00000022')

    const hullColor = this.conditionColor(condition.hull)
    renderer.fillRect(center.sx - 44, center.sy - 12, 88, 24, hullColor)
    renderer.strokeRect(center.sx - 44, center.sy - 12, 88, 24, '#1E1B18', 2)

    const hiAvg = (hi.hull + hi.rigging + hi.sails + hi.paint) / 4
    if (hiAvg < 100) {
      renderer.fillRect(
        center.sx - 44,
        center.sy - 12,
        88,
        24,
        hiAvg < 50 ? '#9E3B2644' : '#C8902E44',
      )
    }

    renderer.fillRect(center.sx - 20, center.sy - 48, 40, 36, sailColor)
    renderer.strokeRect(center.sx - 20, center.sy - 48, 40, 36, '#1E1B18', 1)

    renderer.fillRect(center.sx - 2, center.sy - 56, 4, 16, '#53524E')

    if (bowArt !== 'none') {
      renderer.fillCircle(
        center.sx - 38,
        center.sy - 4,
        6,
        bowArt === 'dove' ? '#EFE8DA' : '#C8902E',
      )
    }

    if (hasEngine) {
      renderer.fillRect(center.sx + 36, center.sy - 6, 16, 12, '#53524E')
      renderer.fillRect(center.sx + 44, center.sy - 4, 4, 8, '#FFD79A')
    }

    scarOverlays.forEach((scar) => {
      const scarColor =
        scar.severity === 'grave' ? '#9E3B26' : scar.severity === 'major' ? '#C8902E' : '#8C8C88'
      renderer.fillRect(
        center.sx + scar.x - scar.size / 2,
        center.sy + scar.y - scar.size / 2,
        scar.size,
        scar.size,
        scarColor,
      )
    })

    if (selected) {
      renderer.strokeCircle(center.sx, center.sy - 20, 52, '#C8902E', 2)
    }

    this.renderConditionMeters(renderer, center, condition)

    this.state.x = center.sx
    this.state.y = center.sy
  }

  private renderConditionMeters(
    renderer: IsometricRenderer,
    center: { sx: number; sy: number },
    condition: Record<ComponentId, number>,
  ): void {
    const parts: ComponentId[] = ['hull', 'rigging', 'sails', 'paint', 'gear']
    const meterW = 60
    const meterH = 6
    const gap = 10
    const startY = center.sy - 70

    parts.forEach((part, i) => {
      const val = condition[part]
      const color = this.conditionColor(val)
      const y = startY + i * gap

      renderer.fillRect(center.sx - meterW / 2, y, meterW, meterH, '#00000044')
      renderer.fillRect(center.sx - meterW / 2, y, (meterW * val) / 100, meterH, color)
      renderer.drawText(
        part.toUpperCase().slice(0, 3),
        center.sx - meterW / 2 - 10,
        y + meterH / 2,
        0,
        {
          font: '10px "Space Mono", monospace',
          fillStyle: '#94A3B8',
          textAlign: 'right',
          textBaseline: 'middle',
        },
      )
    })
  }

  private conditionColor(val: number): string {
    if (val >= 70) return '#4E7F74'
    if (val >= 40) return '#C8902E'
    if (val >= 20) return '#E07A22'
    return '#9E3B26'
  }

  override hitTest(sx: number, sy: number): boolean {
    const { gx, gy, z = 0 } = this.getProps()
    const center = gridToScreen(gx, gy, z)
    const dx = Math.abs(sx - center.sx)
    const dy = Math.abs(sy - center.sy)
    return dx < 50 && dy < 40
  }
}
