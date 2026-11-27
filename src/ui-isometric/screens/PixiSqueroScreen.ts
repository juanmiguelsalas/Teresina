/**
 * SqueroScreen — boatyard for repairing components and installing engine.
 *
 * Complete visual redesign: era-paletted boatyard with detailed walls/roof/
 * door, condition meters with color-coded fills, repair buttons with
 * traditional/quick modes, engine install option, and a Leave button with
 * pulse animation.
 */
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer'
import { PixiComponent, type ComponentProps } from '../components/PixiComponent'
import { IsoGrid } from '../components/PixiIsoTile'
import type { IsoTile } from '../components/PixiIsoTile'
import { IsoMeter } from '../components/PixiIsoMeter'
import { eraPalettes } from '../tokens/eraPalettes'
import type { EraId } from '../tokens/types'
import { Graphics, Container, Text } from 'pixi.js'

export interface SqueroScreenProps extends ComponentProps {
  era: EraId
  cash: number
  boatCondition: Record<string, number>
  hasEngine: boolean
  onRepair: (component: string, mode: 'traditional' | 'quick') => void
  onInstallEngine: (mode: 'careful' | 'quick') => void
  onDone: () => void
}

type EraColorKey = 'ambient' | 'ambientMid' | 'water' | 'land' | 'hull' | 'accent' | 'warning'

interface RepairPart {
  id: string
  label: string
}

export class SqueroScreen extends PixiComponent<SqueroScreenProps> {
  private squero: IsoSqueroComponent
  private grid: IsoGrid
  private conditionMeters: IsoMeter[] = []
  private cashMeter: IsoMeter
  private repairBtns: Array<{ id: string; btn: IsoSqueroButton }> = []
  private doneBtn: IsoSqueroButton
  private engineBtn?: IsoSqueroButton
  private waterLayer: Container
  private waterTime = 0

  constructor(props: SqueroScreenProps) {
    super(props)

    const palette = eraPalettes.find((p) => p.id === props.era) ?? eraPalettes[1]!
    const pc = palette as Record<EraColorKey, string>

    // Layer containers
    this.waterLayer = new Container()
    this.waterLayer.name = 'water-layer'
    this.container.addChild(this.waterLayer)

    // Grid — water tiles around the boatyard
    this.grid = new IsoGrid({
      id: 'squero-grid',
      width: 12,
      height: 12,
      tileColor: this.hex(pc.water),
      borderColor: this.darken(this.hex(pc.water), 0.15),
    })
    this.addChild(this.grid)

    // Boatyard building
    this.squero = new IsoSqueroComponent({
      id: 'building-squero',
      gx: 4,
      gy: 4,
      footprintW: 4,
      footprintD: 4,
      height: 36,
      roofColor: this.hex(pc.hull),
      wallColor: this.hex(pc.land),
      doorColor: this.hex(pc.warning),
      eraTint: this.hex(pc.ambient),
      label: 'Squero',
    })
    this.addChild(this.squero)

    // Cash meter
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

    // Condition meters for each boat part
    const parts: RepairPart[] = [
      { id: 'hull', label: 'Hull' },
      { id: 'rigging', label: 'Rigging' },
      { id: 'sails', label: 'Sails' },
      { id: 'paint', label: 'Paint' },
      { id: 'gear', label: 'Gear' },
    ]

    parts.forEach((part, i) => {
      const meter = new IsoMeter({
        id: `meter-${part.id}`,
        x: 20,
        y: 48 + i * 26,
        label: part.label,
        value: props.boatCondition[part.id] ?? 100,
        max: 100,
        color: 0x4e7f74,
        bgColor: 0x1e1b18,
        showValue: true,
        width: 160,
        height: 14,
        lowThreshold: 40,
      })
      this.addChild(meter)
      this.conditionMeters.push(meter)

      // Traditional repair button
      const btnTrad = new IsoSqueroButton({
        id: `btn-${part.id}-trad`,
        x: 200,
        y: 42 + i * 26,
        width: 90,
        height: 24,
        label: 'Traditional',
        color: 0x8a5a34,
        textColor: 0xefe8da,
        onClick: () => props.onRepair(part.id, 'traditional'),
      })
      this.addChild(btnTrad)
      this.repairBtns.push({ id: part.id, btn: btnTrad })

      // Quick repair button
      const btnQuick = new IsoSqueroButton({
        id: `btn-${part.id}-quick`,
        x: 300,
        y: 42 + i * 26,
        width: 90,
        height: 24,
        label: 'Quick',
        color: 0x8c8c88,
        textColor: 0xefe8da,
        onClick: () => props.onRepair(part.id, 'quick'),
      })
      this.addChild(btnQuick)
      this.repairBtns.push({ id: part.id, btn: btnQuick })
    })

    // Engine install button (when no engine and not prologue/e1)
    if (!props.hasEngine && props.era !== 'prologue' && props.era !== 'e1') {
      this.engineBtn = new IsoSqueroButton({
        id: 'btn-install-engine',
        x: 20,
        y: 48 + parts.length * 26 + 12,
        width: 160,
        height: 40,
        label: 'Install Engine',
        color: 0x3e6e86,
        textColor: 0xefe8da,
        onClick: () => props.onInstallEngine('careful'),
      })
      this.addChild(this.engineBtn)
    }

    // Done button
    const doneY = this.engineBtn ? 48 + parts.length * 26 + 64 : 48 + parts.length * 26 + 12
    this.doneBtn = new IsoSqueroButton({
      id: 'btn-done',
      x: 0,
      y: doneY,
      width: 140,
      height: 40,
      label: 'Leave Boatyard',
      color: 0x4e7f74,
      textColor: 0xefe8da,
      onClick: props.onDone,
    })
    this.addChild(this.doneBtn)

    this.onUpdate = (_renderer, deltaTime) => {
      this.waterTime += deltaTime
      this.updateWaterRipples()
      this.doneBtn.tick(deltaTime)
      this.repairBtns.forEach(({ btn }) => btn.tick(deltaTime))
      if (this.engineBtn) this.engineBtn.tick(deltaTime)
    }
  }

  private updateWaterRipples(): void {
    const time = this.waterTime / 1000
    const children = this.grid.getChildren()
    children.forEach((tile, idx) => {
      const isoTile = tile as IsoTile
      const wave = Math.sin(time + idx * 0.5) * 0.08 + 0.92
      isoTile.setWaterTint(wave)
    })
  }

  override render(renderer: PixiIsometricRenderer, _deltaTime: number): void {
    this.clearGraphics()

    // HUD background panel
    const pad = 16
    const w = 320
    const h = 52 + this.conditionMeters.length * 26 + 64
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

  updateCondition(part: string, value: number): void {
    const meter = this.conditionMeters.find((m) => m.getProps().label === part)
    if (meter) {
      meter.getProps().value = value
      meter.invalidate()
    }
  }

  updateCash(value: number): void {
    this.cashMeter.getProps().value = value
    this.cashMeter.invalidate()
  }
}

/**
 * IsoSqueroComponent — boatyard building with detailed walls, roof, door,
 * awning, and tool details.
 */
class IsoSqueroComponent extends PixiComponent {
  constructor(props: {
    id: string
    gx: number
    gy: number
    footprintW: number
    footprintD: number
    height: number
    roofColor: number
    wallColor: number
    doorColor: number
    eraTint: number
    label: string
  }) {
    super(props)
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
    shadow.beginFill(0x000000, 0.25)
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

    // Wall courses
    const detail = new Graphics()
    detail.lineStyle(1, this.darken(wallColor, 0.2), 0.5)
    for (let h = 8; h < height; h += 12) {
      detail.moveTo(cx - footprintW * 16, cy - footprintD * 8 - h)
      detail.lineTo(cx + footprintW * 16, cy - footprintD * 8 - h)
    }
    detail.endFill()
    this.track(detail)
    this.container.addChild(detail)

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

    // Door
    const door = new Graphics()
    door.beginFill(doorColor)
    door.drawRect(cx - 10, cy - height - 20, 20, 20)
    door.endFill()
    this.track(door)
    this.container.addChild(door)

    // Door frame
    const frame = new Graphics()
    frame.lineStyle(1, this.darken(doorColor, 0.3), 0.5)
    frame.drawRect(cx - 10, cy - height - 20, 20, 20)
    frame.endFill()
    this.track(frame)
    this.container.addChild(frame)

    // Tools leaning against wall (visual detail)
    for (let t = 0; t < 3; t++) {
      const tool = new Graphics()
      tool.beginFill(0x53524e)
      tool.drawRect(cx - footprintW * 16 + 4 + t * 14, cy - height - 6, 4, 6)
      tool.endFill()
      this.track(tool)
      this.container.addChild(tool)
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
}

/**
 * IsoSqueroButton — boatyard CTA with glow pulse.
 */
class IsoSqueroButton extends PixiComponent {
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
        fontSize: 12,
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
