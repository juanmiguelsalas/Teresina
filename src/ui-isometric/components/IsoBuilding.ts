import { UIComponent, type ComponentProps } from './UIComponent'
import type { IsometricRenderer } from '../rendering/IsometricRenderer'
import { gridToScreen } from '../rendering/isoMath'

export interface IsoBuildingProps extends ComponentProps {
  gx: number
  gy: number
  footprintW: number
  footprintD: number
  height: number
  roofColor: string
  wallColor: string
  doorColor?: string
  eraTint?: string
  onClick?: () => void
  label?: string
}

export class IsoBuilding extends UIComponent<IsoBuildingProps> {
  constructor(props: IsoBuildingProps) {
    super(props)
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const {
      gx,
      gy,
      footprintW,
      footprintD,
      height,
      roofColor,
      wallColor,
      doorColor,
      eraTint,
      z = 0,
    } = this.getProps()

    const center = gridToScreen(gx + footprintW / 2, gy + footprintD / 2, z + height)

    renderer.drawIsoRect(gx, gy, footprintW, footprintD, '#00000033', z)
    renderer.drawIsoRect(gx, gy, footprintW, footprintD, wallColor, z + height / 2)
    renderer.drawIsoRect(gx, gy, footprintW, footprintD, roofColor, z + height)

    if (eraTint) {
      renderer.drawIsoRect(gx, gy, footprintW, footprintD, eraTint, z + height, 0.15)
    }

    if (doorColor) {
      renderer.drawIsoRect(
        gx + Math.floor(footprintW / 2) - 1,
        gy + footprintD - 1,
        2,
        1,
        doorColor,
        z + height,
      )
    }

    if (this.getProps().label) {
      renderer.drawText(
        this.getProps().label!,
        gx + footprintW / 2,
        gy + footprintD / 2,
        z + height + 8,
        {
          font: 'bold 12px "EB Garamond", serif',
          fillStyle: '#EFE8DA',
          textAlign: 'center',
          textBaseline: 'middle',
          offsetY: -height - 10,
        },
      )
    }

    this.state.x = center.sx
    this.state.y = center.sy
  }

  override hitTest(sx: number, sy: number): boolean {
    const { gx, gy, footprintW, footprintD, height, z = 0 } = this.getProps()
    const top = gridToScreen(gx + footprintW / 2, gy, z + height)
    const right = gridToScreen(gx + footprintW, gy + footprintD / 2, z + height)
    const bottom = gridToScreen(gx + footprintW / 2, gy + footprintD, z + height)
    const left = gridToScreen(gx, gy + footprintD / 2, z + height)

    const cx = (top.sx + bottom.sx) / 2
    const cy = (top.sy + bottom.sy) / 2
    const dx = Math.abs(sx - cx) / (Math.abs(right.sx - left.sx) / 2)
    const dy = Math.abs(sy - cy) / (Math.abs(top.sy - bottom.sy) / 2)
    return dx + dy <= 1
  }
}
