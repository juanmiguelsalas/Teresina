/**
 * MarketScreen — isometric market stalls for selling catch.
 *
 * Complete visual redesign: era-paletted stalls with awnings, signs, and
 * hanging goods; animated water ripples; polished HUD with cash and catch
 * value; buyer stalls glow on hover; Done button with pulse animation.
 */
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer'
import { PixiComponent, type ComponentProps } from '../components/PixiComponent'
import { IsoGrid } from '../components/PixiIsoTile'
import type { IsoTile } from '../components/PixiIsoTile'
import { IsoMeter } from '../components/PixiIsoMeter'
import { IsoLabel } from '../components/PixiIsoLabel'
import { eraPalettes } from '../tokens/eraPalettes'
import type { EraId } from '../tokens/types'
import { Graphics, Container, Text } from 'pixi.js'

export interface MarketScreenProps extends ComponentProps {
  era: EraId
  cash: number
  catchValue: number
  buyers: Array<{ id: string; name: string; modifier: number; repRequired: number }>
  onSell: (buyerId: string) => void
  onDone: () => void
}

type EraColorKey = 'ambient' | 'ambientMid' | 'water' | 'land' | 'hull' | 'accent' | 'warning'

export class MarketScreen extends PixiComponent<MarketScreenProps> {
  private grid: IsoGrid
  private stalls: Map<string, IsoStallComponent> = new Map()
  private cashMeter: IsoMeter
  private totalLabel: IsoLabel
  private doneBtn: IsoMarketButton
  private waterLayer: Container
  private stallLayer: Container
  private waterTime = 0

  constructor(props: MarketScreenProps) {
    super(props)

    const palette = eraPalettes.find((p) => p.id === props.era) ?? eraPalettes[1]!
    const pc = palette as Record<EraColorKey, string>

    // Layer containers
    this.waterLayer = new Container()
    this.waterLayer.name = 'water-layer'
    this.container.addChild(this.waterLayer)

    this.stallLayer = new Container()
    this.stallLayer.name = 'stall-layer'
    this.container.addChild(this.stallLayer)

    // Grid — water tiles
    this.grid = new IsoGrid({
      id: 'market-grid',
      width: 14,
      height: 14,
      tileColor: this.hex(pc.water),
      borderColor: this.darken(this.hex(pc.water), 0.15),
    })
    this.addChild(this.grid)

    // Stalls
    const stallPositions = [
      { gx: 2, gy: 4, label: 'Pescheria', footprintW: 2, footprintD: 2, height: 16 },
      { gx: 6, gy: 4, label: 'Quay', footprintW: 2, footprintD: 2, height: 14 },
      { gx: 10, gy: 4, label: 'Trattoria', footprintW: 2, footprintD: 2, height: 18 },
      { gx: 2, gy: 8, label: 'Hotel', footprintW: 2, footprintD: 2, height: 16 },
      { gx: 6, gy: 8, label: 'Wholesaler', footprintW: 2, footprintD: 2, height: 14 },
    ]

    stallPositions.forEach((pos, i) => {
      const buyer = props.buyers[i]
      const stall = new IsoStallComponent({
        id: `stall-${pos.label.toLowerCase()}`,
        gx: pos.gx,
        gy: pos.gy,
        footprintW: pos.footprintW,
        footprintD: pos.footprintD,
        height: pos.height,
        label: pos.label,
        roofColor: this.hex(pc.hull),
        wallColor: this.hex(pc.land),
        doorColor: this.hex(pc.accent),
        eraTint: this.hex(pc.ambient),
        onClick: buyer ? () => props.onSell(buyer.id) : undefined,
        onHover: (hovered: boolean) => this.setStallHover(pos.label.toLowerCase(), hovered),
        hasBuyer: !!buyer,
      })
      this.stalls.set(pos.label.toLowerCase(), stall)
      this.addChild(stall)
    })

    // HUD
    this.cashMeter = new IsoMeter({
      id: 'hud-cash',
      x: 20,
      y: 16,
      label: 'Cash',
      value: props.cash,
      max: 9999,
      color: 0xc8902e,
      bgColor: 0x1e1b18,
      showValue: true,
      width: 150,
      height: 14,
    })
    this.addChild(this.cashMeter)

    this.totalLabel = new IsoLabel({
      id: 'hud-total',
      x: 20,
      y: 4,
      text: `Catch value: ${props.catchValue}`,
      fontSize: 12,
      fontFamily: 'Space Mono, monospace',
      fill: 0x94a3b8,
      align: 'left',
    })
    this.addChild(this.totalLabel)

    this.doneBtn = new IsoMarketButton({
      id: 'btn-done',
      x: 0,
      y: 150,
      width: 140,
      height: 40,
      label: 'Done Selling',
      color: 0x4e7f74,
      textColor: 0xefe8da,
      onClick: props.onDone,
    })
    this.addChild(this.doneBtn)

    this.onUpdate = (_renderer, deltaTime) => {
      this.waterTime += deltaTime
      this.updateWaterRipples()
      this.doneBtn.tick(deltaTime)
    }
  }

  private setStallHover(id: string, hovered: boolean): void {
    const s = this.stalls.get(id)
    if (s) s.setHovered(hovered)
  }

  private updateWaterRipples(): void {
    const time = this.waterTime / 1000
    const children = this.grid.getChildren()
    children.forEach((tile, idx) => {
      const isoTile = tile as IsoTile
      const wave = Math.sin(time + idx * 0.4) * 0.08 + 0.92
      isoTile.setWaterTint(wave)
    })
  }

  override render(renderer: PixiIsometricRenderer, _deltaTime: number): void {
    this.clearGraphics()

    // HUD background panel
    const pad = 16
    const w = 260
    const h = 120
    const x = -renderer.size.width / 2 + pad
    const y = -renderer.size.height / 2 + pad

    const bg = new Graphics()
    bg.beginFill(0x000000, 0.55)
    bg.drawRoundedRect(x, y, w, h, 8)
    bg.endFill()
    this.trackHUD(bg)
    this.container.addChild(bg)

    const border = new Graphics()
    border.stroke({ width: 2, color: 0x465d70, alpha: 0.8 })
    border.drawRoundedRect(x, y, w, h, 8)
    this.trackHUD(border)
    this.container.addChild(border)
  }

  private hex(css: string): number {
    return parseInt(css.replace('#', ''), 16)
  }

  private darken(hex: number, amount: number): number {
    const r = Math.max(0, ((hex >> 16) & 0xff) * (1 - amount))
    const g = Math.max(0, ((hex >> 8) & 0xff) * (1 - amount))
    const b = Math.max(0, (hex & 0xff) * (1 - amount))
    return ((r << 16) | (g << 8) | b) >>> 0
  }

  updateCash(value: number): void {
    this.cashMeter.getProps().value = value
    this.cashMeter.invalidate()
  }
}

/**
 * IsoStallComponent — market stall with awning, sign, hanging goods, and hover glow.
 */
class IsoStallComponent extends PixiComponent {
  private hovered = false
  private hasBuyer = false
  private onHover?: (hovered: boolean) => void
  private onClick?: () => void

  constructor(props: {
    id: string
    gx: number
    gy: number
    footprintW: number
    footprintD: number
    height: number
    label: string
    roofColor: number
    wallColor: number
    doorColor: number
    eraTint: number
    onClick?: () => void
    onHover?: (hovered: boolean) => void
    hasBuyer: boolean
  }) {
    super(props)
    this.hasBuyer = props.hasBuyer
    this.onHover = props.onHover
    this.onClick = props.onClick
    if (this.onClick) {
      this.container.eventMode = 'static'
      this.container.cursor = 'pointer'
      this.container.on('pointerdown', () => this.onClick?.())
      this.container.on('pointerover', () => {
        this.setHovered(true)
      })
      this.container.on('pointerout', () => {
        this.setHovered(false)
      })
    }
  }

  setHovered(hovered: boolean): void {
    this.hovered = hovered
    if (this.onHover) this.onHover(hovered)
    this.invalidate()
  }

  override render(_renderer: PixiIsometricRenderer, _deltaTime: number): void {
    const props = this.getProps() as {
      gx: number
      gy: number
      footprintW: number
      footprintD: number
      height: number
      roofColor: number
      wallColor: number
      doorColor: number
      eraTint: number
      z: number
    }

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
    } = props

    this.clearGraphics()

    const cx = (gx - gy) * 32
    const cy = (gx + gy) * 16

    // Ground shadow
    const shadow = new Graphics()
    shadow.beginFill(0x000000, 0.2)
    shadow.drawEllipse(cx, cy + height / 2, footprintW * 16, footprintD * 8)
    shadow.endFill()
    this.track(shadow)
    this.container.addChild(shadow)

    // Walls
    const wall = new Graphics()
    wall.beginFill(wallColor)
    wall.drawRect(cx - footprintW * 16, cy - height - footprintD * 8, footprintW * 32, height)
    wall.endFill()
    this.track(wall)
    this.container.addChild(wall)

    // Roof
    const roof = new Graphics()
    roof.beginFill(roofColor)
    roof.drawRect(
      cx - footprintW * 16,
      cy - height - footprintD * 8,
      footprintW * 32,
      footprintD * 16,
    )
    roof.endFill()
    this.track(roof)
    this.container.addChild(roof)

    // Era tint
    if (eraTint) {
      const tint = new Graphics()
      tint.beginFill(eraTint, 0.1)
      tint.drawRect(
        cx - footprintW * 16,
        cy - height - footprintD * 8,
        footprintW * 32,
        footprintD * 16,
      )
      tint.endFill()
      this.track(tint)
      this.container.addChild(tint)
    }

    // Door (only if has buyer)
    if (this.hasBuyer && doorColor) {
      const door = new Graphics()
      door.beginFill(doorColor)
      door.drawRect(cx - 8, cy - height - 16, 16, 16)
      door.endFill()
      this.track(door)
      this.container.addChild(door)
    }

    // Awning
    const awning = new Graphics()
    awning.beginFill(this.darken(roofColor, 0.2))
    awning.drawRect(cx - 14, cy - height - footprintD * 8 - 4, 28, 4)
    awning.endFill()
    this.track(awning)
    this.container.addChild(awning)

    // Hanging goods (stripes below awning)
    const goodsColors = [0xc8902e, 0x4e7f74, 0x9e3b26, 0xefe8da]
    for (let g = 0; g < 3; g++) {
      const good = new Graphics()
      good.beginFill(goodsColors[g % goodsColors.length]!)
      good.drawRect(cx - 10 + g * 10, cy - height - footprintD * 8, 6, 6)
      good.endFill()
      this.track(good)
      this.container.addChild(good)
    }

    // Hover glow
    if (this.hovered) {
      const glow = new Graphics()
      glow.lineStyle(3, 0xc8902e, 0.9)
      glow.drawCircle(cx, cy - footprintD * 8 - 4, footprintW * 18)
      glow.endFill()
      this.track(glow)
      this.container.addChild(glow)
    }

    const center = gridToScreenP(gx + footprintW / 2, gy + footprintD / 2, z + height)
    this.container.position.set(center.sx, center.sy)
    this.state.x = center.sx
    this.state.y = center.sy
  }

  private darken(hex: number, amount: number): number {
    const r = Math.max(0, ((hex >> 16) & 0xff) * (1 - amount))
    const g = Math.max(0, ((hex >> 8) & 0xff) * (1 - amount))
    const b = Math.max(0, (hex & 0xff) * (1 - amount))
    return ((r << 16) | (g << 8) | b) >>> 0
  }

  override unmount(): void {
    this.container.off('pointerdown')
    this.container.off('pointerover')
    this.container.off('pointerout')
    super.unmount()
  }
}

/**
 * IsoMarketButton — market CTA with glow pulse.
 */
class IsoMarketButton extends PixiComponent {
  private hovered = false
  private pressed = false
  private onClick?: () => void
  private pulseTime = 0

  constructor(props: {
    id: string
    x: number
    y: number
    width: number
    height: number
    label: string
    color: number
    textColor: number
    onClick: () => void
  }) {
    super(props)
    this.onClick = props.onClick
    this.container.eventMode = 'static'
    this.container.cursor = 'pointer'
    this.container.on('pointerdown', () => {
      this.pressed = true
      this.invalidate()
    })
    this.container.on('pointerup', () => {
      if (this.hovered) {
        this.pressed = false
        this.invalidate()
        this.onClick?.()
      } else {
        this.pressed = false
        this.invalidate()
      }
    })
    this.container.on('pointerupoutside', () => {
      this.pressed = false
      this.invalidate()
    })
    this.container.on('pointerover', () => {
      this.hovered = true
      this.invalidate()
    })
    this.container.on('pointerout', () => {
      this.hovered = false
      this.invalidate()
    })
  }

  tick(deltaTime: number): void {
    this.pulseTime += deltaTime
    this.invalidate()
  }

  override render(_renderer: PixiIsometricRenderer, _deltaTime: number): void {
    const props = this.getProps() as {
      x: number
      y: number
      width: number
      height: number
      label: string
      color: number
      textColor: number
    }

    const { x, y, width, height, label, color, textColor } = props

    this.clearGraphics()

    const pulse = Math.sin(this.pulseTime / 600) * 0.15 + 0.85
    const active = this.hovered || this.pressed
    const barColor = active ? 0xe07a22 : color
    const borderColor = active ? 0xffd79a : 0x465d70

    const glow = new Graphics()
    glow.lineStyle(2, 0xc8902e, pulse * 0.6)
    glow.drawRoundedRect(-width / 2 - 4, -height / 2 - 4, width + 8, height + 8, 10)
    glow.endFill()
    this.track(glow)
    this.container.addChild(glow)

    const bg = new Graphics()
    bg.beginFill(barColor)
    bg.drawRoundedRect(-width / 2, -height / 2, width, height, 8)
    bg.endFill()
    this.track(bg)
    this.container.addChild(bg)

    const border = new Graphics()
    border.stroke({ width: active ? 3 : 2, color: borderColor, alpha: 1 })
    border.drawRoundedRect(-width / 2, -height / 2, width, height, 8)
    this.track(border)
    this.container.addChild(border)

    if (active) {
      const hl = new Graphics()
      hl.beginFill(0xffffff, 0.15)
      hl.drawRoundedRect(-width / 2 + 2, -height / 2 + 2, width - 4, 4, 2)
      hl.endFill()
      this.track(hl)
      this.container.addChild(hl)
    }

    const labelText = new Text({
      text: label,
      style: {
        fontSize: 14,
        fontFamily: 'IM Fell English, serif',
        fill: textColor,
        fontWeight: 'bold',
      },
    })
    labelText.anchor.set(0.5, 0.5)
    labelText.position.set(0, active ? 1 : 0)
    this.track(labelText)
    this.container.addChild(labelText)

    this.container.position.set(x, y)
    this.state.x = x
    this.state.y = y
  }

  override unmount(): void {
    this.container.off('pointerdown')
    this.container.off('pointerup')
    this.container.off('pointerupoutside')
    this.container.off('pointerover')
    this.container.off('pointerout')
    super.unmount()
  }
}

function gridToScreenP(gx: number, gy: number, z = 0): { sx: number; sy: number } {
  const sx = (gx - gy) * 32
  const sy = (gx + gy) * 16 - z
  return { sx, sy }
}
