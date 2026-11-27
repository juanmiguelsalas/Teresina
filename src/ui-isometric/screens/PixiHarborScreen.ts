/**
 * HarborScreen — main harbor view with isometric buildings and docked boat.
 *
 * Complete visual redesign: era-paletted buildings with windows/awnings/signs,
 * animated water with ripples and foam, a bobbing boat with condition-based
 * visual state, dock pilings with ropes, sea birds, and a polished HUD.
 */
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer'
import { PixiComponent } from '../components/PixiComponent'
import { IsoGrid } from '../components/PixiIsoTile'
import type { IsoTile } from '../components/PixiIsoTile'
import { IsoBoat } from '../components/PixiIsoBoat'
import { IsoMeter } from '../components/PixiIsoMeter'
import { IsoLabel } from '../components/PixiIsoLabel'
import { eraPalettes } from '../tokens/eraPalettes'
import type { ComponentProps } from '../components/PixiComponent'
import type { EraId } from '../tokens/types'
import { Graphics, Container, Text } from 'pixi.js'

export interface HarborScreenProps extends ComponentProps {
  era: EraId
  cash: number
  boatCondition: Record<string, number>
  onGoToSea: () => void
  onVisitSquero: () => void
  onVisitPescheria: () => void
  onVisitOsteria: () => void
  onVisitChurch: () => void
  onVisitHome: () => void
}

interface BuildingDef {
  id: string
  gx: number
  gy: number
  footprintW: number
  footprintD: number
  height: number
  label: string
  roofKey: 'ambient' | 'ambientMid' | 'water' | 'land' | 'hull' | 'accent' | 'warning'
  wallKey: 'ambient' | 'ambientMid' | 'water' | 'land' | 'hull' | 'accent' | 'warning'
  doorKey: 'ambient' | 'ambientMid' | 'water' | 'land' | 'hull' | 'accent' | 'warning'
  onClick: () => void
}

type EraColorKey = 'ambient' | 'ambientMid' | 'water' | 'land' | 'hull' | 'accent' | 'warning'

export class HarborScreen extends PixiComponent<HarborScreenProps> {
  private grid: IsoGrid
  private boat: IsoBoat
  private buildings: Map<string, IsoBuildingComponent> = new Map()
  private cashMeter: IsoMeter
  private cashLabel: IsoLabel
  private eraLabel: IsoLabel
  private goToSeaBtn: IsoGoToSeaButton
  private waterLayer: Container
  private dockLayer: Container
  private birdLayer: Container
  private waterTime = 0
  private birdTime = 0

  constructor(props: HarborScreenProps) {
    super(props)

    const palette = eraPalettes.find((p) => p.id === props.era) ?? eraPalettes[1]!
    const pc = palette as Record<EraColorKey, string>

    // Layer containers
    this.waterLayer = new Container()
    this.waterLayer.name = 'water-layer'
    this.container.addChild(this.waterLayer)

    this.dockLayer = new Container()
    this.dockLayer.name = 'dock-layer'
    this.container.addChild(this.dockLayer)

    this.birdLayer = new Container()
    this.birdLayer.name = 'bird-layer'
    this.container.addChild(this.birdLayer)

    // Grid — water tiles
    this.grid = new IsoGrid({
      id: 'harbor-grid',
      width: 18,
      height: 18,
      tileColor: this.hex(pc.water),
      borderColor: this.darken(this.hex(pc.water), 0.15),
    })
    this.addChild(this.grid)

    // Buildings
    const buildings: BuildingDef[] = [
      {
        id: 'squero',
        gx: 2,
        gy: 2,
        footprintW: 3,
        footprintD: 3,
        height: 28,
        label: 'Squero',
        roofKey: 'hull',
        wallKey: 'land',
        doorKey: 'warning',
        onClick: props.onVisitSquero,
      },
      {
        id: 'pescheria',
        gx: 9,
        gy: 2,
        footprintW: 3,
        footprintD: 2,
        height: 24,
        label: 'Pescheria',
        roofKey: 'hull',
        wallKey: 'land',
        doorKey: 'accent',
        onClick: props.onVisitPescheria,
      },
      {
        id: 'osteria',
        gx: 2,
        gy: 10,
        footprintW: 3,
        footprintD: 2,
        height: 20,
        label: 'Osteria',
        roofKey: 'warning',
        wallKey: 'hull',
        doorKey: 'accent',
        onClick: props.onVisitOsteria,
      },
      {
        id: 'church',
        gx: 11,
        gy: 10,
        footprintW: 3,
        footprintD: 3,
        height: 34,
        label: 'Church',
        roofKey: 'hull',
        wallKey: 'land',
        doorKey: 'warning',
        onClick: props.onVisitChurch,
      },
      {
        id: 'home',
        gx: 6,
        gy: 14,
        footprintW: 2,
        footprintD: 2,
        height: 20,
        label: 'Home',
        roofKey: 'hull',
        wallKey: 'land',
        doorKey: 'accent',
        onClick: props.onVisitHome,
      },
    ]

    buildings.forEach((def) => {
      const b = new IsoBuildingComponent({
        id: `building-${def.id}`,
        gx: def.gx,
        gy: def.gy,
        footprintW: def.footprintW,
        footprintD: def.footprintD,
        height: def.height,
        roofColor: this.hex(pc[def.roofKey]),
        wallColor: this.hex(pc[def.wallKey]),
        doorColor: this.hex(pc[def.doorKey]),
        eraTint: this.hex(pc.ambient),
        label: def.label,
        onClick: def.onClick,
        onHover: (hovered: boolean) => this.setBuildingHover(def.id, hovered),
      })
      this.buildings.set(def.id, b)
      this.addChild(b)
    })

    // Boat at center
    this.boat = new IsoBoat({
      id: 'harbor-boat',
      gx: 6,
      gy: 6,
      condition: props.boatCondition as Record<
        'hull' | 'rigging' | 'sails' | 'paint' | 'gear' | 'engine',
        number
      >,
      hi: { hull: 100, rigging: 100, sails: 100, paint: 100 },
      hasEngine: false,
      scarOverlays: [],
      sailColor: 0xefe8da,
      sailPattern: 'bands_2',
      bowArt: 'dove',
      selected: true,
      onClick: props.onGoToSea,
    })
    this.addChild(this.boat)

    // Dock pilings along edges
    this.addDockPilings(pc)

    // HUD
    this.cashMeter = new IsoMeter({
      id: 'hud-cash',
      x: 20,
      y: 16,
      label: 'Lire',
      value: props.cash,
      max: 9999,
      color: 0xc8902e,
      bgColor: 0x1e1b18,
      showValue: true,
      width: 150,
      height: 14,
      lowThreshold: 100,
    })
    this.addChild(this.cashMeter)

    this.cashLabel = new IsoLabel({
      id: 'hud-cash-label',
      x: 20,
      y: 4,
      text: 'LIRE',
      fontSize: 10,
      fontFamily: 'Space Mono, monospace',
      fill: 0x94a3b8,
      align: 'left',
    })
    this.addChild(this.cashLabel)

    this.eraLabel = new IsoLabel({
      id: 'hud-era',
      x: -20,
      y: 16,
      text: props.era.toUpperCase(),
      fontSize: 14,
      fontFamily: 'IM Fell English, serif',
      fill: this.hex(pc.accent),
      align: 'right',
    })
    this.addChild(this.eraLabel)

    this.goToSeaBtn = new IsoGoToSeaButton({
      id: 'btn-go-to-sea',
      x: 0,
      y: 150,
      width: 160,
      height: 44,
      label: 'Set Sail',
      color: 0xc8902e,
      textColor: 0x1e1b18,
      onClick: props.onGoToSea,
    })
    this.addChild(this.goToSeaBtn)

    this.onUpdate = (_renderer, deltaTime) => {
      this.waterTime += deltaTime
      this.birdTime += deltaTime

      // Bob the boat
      const bob = Math.sin(this.waterTime / 1200) * 3
      this.boat.setPosition(6, 6, bob)

      // Animate water ripples
      this.updateWaterRipples()

      // Animate birds
      this.updateBirds()

      // Update button pulse
      this.goToSeaBtn.tick(deltaTime)
    }
  }

  private addDockPilings(pc: Record<EraColorKey, string>): void {
    const pilingColor = this.hex(pc.hull)
    const ropeColor = 0x53524e
    const waterEdgeY = 16

    // Pilings along the near edge
    for (let gx = 0; gx <= 16; gx += 2) {
      const piling = new Graphics()
      piling.beginFill(pilingColor)
      piling.drawRect(-4, -16, 8, 16)
      piling.endFill()
      const center = gridToScreenP(gx, waterEdgeY, -8)
      piling.position.set(center.sx, center.sy)
      this.waterLayer.addChild(piling)

      // Rope
      const rope = new Graphics()
      rope.lineStyle(1, ropeColor, 0.6)
      rope.moveTo(0, -16)
      rope.lineTo(0, -20)
      rope.endFill()
      rope.position.set(center.sx, center.sy)
      this.waterLayer.addChild(rope)
    }

    // Pilings along the far edge
    for (let gx = 0; gx <= 16; gx += 2) {
      const piling = new Graphics()
      piling.beginFill(pilingColor)
      piling.drawRect(-4, -16, 8, 16)
      piling.endFill()
      const center = gridToScreenP(gx, 0, -8)
      piling.position.set(center.sx, center.sy)
      this.waterLayer.addChild(piling)
    }
  }

  private setBuildingHover(id: string, hovered: boolean): void {
    const b = this.buildings.get(id)
    if (b) b.setHovered(hovered)
  }

  private updateWaterRipples(): void {
    const time = this.waterTime / 1000
    const children = this.grid.getChildren()
    children.forEach((tile, idx) => {
      const isoTile = tile as IsoTile
      const wave = Math.sin(time + idx * 0.3) * 0.05 + 0.95
      isoTile.setWaterTint(wave)
    })
  }

  private updateBirds(): void {
    const flap = Math.sin(this.birdTime / 200) > 0
    this.birdLayer.removeChildren()
    const birdCount = 3
    for (let i = 0; i < birdCount; i++) {
      const bird = new Graphics()
      bird.beginFill(0x1e1b18)
      const wingFlap = flap ? 0 : 4
      bird.drawPolygon([-6 - wingFlap, 0, 0, -3, 6 + wingFlap, 0, 0, 3])
      bird.endFill()
      const angle = (this.birdTime / 800 + i * 2) % (Math.PI * 2)
      const r = 120 + i * 40
      bird.position.set(Math.cos(angle) * r, Math.sin(angle) * r * 0.5 - 60)
      this.track(bird)
      this.birdLayer.addChild(bird)
    }
  }

  override render(renderer: PixiIsometricRenderer, _deltaTime: number): void {
    this.clearGraphics()

    // HUD background panel
    const pad = 16
    const w = 260
    const h = 150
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
 * IsoBuildingComponent — detailed isometric building with windows, awning,
 * door, sign, and hover glow.
 */
class IsoBuildingComponent extends PixiComponent {
  private hovered = false
  private onHover?: (hovered: boolean) => void
  private onClick?: () => void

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
    onClick: () => void
    onHover?: (hovered: boolean) => void
  }) {
    super(props)
    this.onHover = props.onHover
    this.onClick = props.onClick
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
    shadow.beginFill(0x000000, 0.25)
    shadow.drawEllipse(cx, cy + height / 2, footprintW * 16, footprintD * 8)
    shadow.endFill()
    this.track(shadow)
    this.container.addChild(shadow)

    // Walls with slight era tint
    const wall = new Graphics()
    wall.beginFill(wallColor)
    wall.drawRect(cx - footprintW * 16, cy - height - footprintD * 8, footprintW * 32, height)
    wall.endFill()
    this.track(wall)
    this.container.addChild(wall)

    // Wall detail lines (horizontal courses)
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

    // Roof overhang detail
    const overhang = new Graphics()
    overhang.lineStyle(1, this.darken(roofColor, 0.3), 0.5)
    overhang.moveTo(cx - footprintW * 16, cy - height - footprintD * 8)
    overhang.lineTo(cx + footprintW * 16, cy - height - footprintD * 8)
    overhang.endFill()
    this.track(overhang)
    this.container.addChild(overhang)

    // Era tint overlay (subtle atmospheric)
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
    door.drawRect(cx - 8, cy - height - 16, 16, 16)
    door.endFill()
    this.track(door)
    this.container.addChild(door)

    // Door knob
    const knob = new Graphics()
    knob.beginFill(0xc8902e)
    knob.drawCircle(cx + 4, cy - height - 8, 2)
    knob.endFill()
    this.track(knob)
    this.container.addChild(knob)

    // Windows (symmetric pairs)
    const winColor = 0x22394a
    const winSpacing = (footprintW * 32) / 3
    for (let w = 1; w <= 2; w++) {
      const wx = cx - footprintW * 16 + w * winSpacing
      const wy = cy - height - footprintD * 8 + 10
      const window = new Graphics()
      window.beginFill(winColor)
      window.drawRect(wx - 6, wy - 8, 12, 12)
      window.endFill()
      this.track(window)
      this.container.addChild(window)

      // Window sill
      const sill = new Graphics()
      sill.beginFill(this.darken(wallColor, 0.2))
      sill.drawRect(wx - 7, wy - 2, 14, 3)
      sill.endFill()
      this.track(sill)
      this.container.addChild(sill)
    }

    // Awning above door
    const awning = new Graphics()
    awning.beginFill(this.darken(roofColor, 0.15))
    awning.drawRect(cx - 14, cy - height - footprintD * 8 - 4, 28, 4)
    awning.endFill()
    this.track(awning)
    this.container.addChild(awning)

    // Hover glow ring
    if (this.hovered) {
      const glow = new Graphics()
      glow.lineStyle(3, 0xc8902e, 0.9)
      glow.drawCircle(cx, cy - footprintD * 8 - 4, footprintW * 18)
      glow.endFill()
      this.track(glow)
      this.container.addChild(glow)
    }

    // Position at isometric center top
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
 * IsoGoToSeaButton — large primary CTA with glow pulse and press animation.
 */
class IsoGoToSeaButton extends PixiComponent {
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

    // Outer glow pulse
    const glow = new Graphics()
    glow.lineStyle(2, 0xc8902e, pulse * 0.6)
    glow.drawRoundedRect(-width / 2 - 4, -height / 2 - 4, width + 8, height + 8, 10)
    glow.endFill()
    this.track(glow)
    this.container.addChild(glow)

    // Button body
    const bg = new Graphics()
    bg.beginFill(barColor)
    bg.drawRoundedRect(-width / 2, -height / 2, width, height, 8)
    bg.endFill()
    this.track(bg)
    this.container.addChild(bg)

    // Border
    const border = new Graphics()
    border.stroke({ width: active ? 3 : 2, color: borderColor, alpha: 1 })
    border.drawRoundedRect(-width / 2, -height / 2, width, height, 8)
    this.track(border)
    this.container.addChild(border)

    // Inner highlight
    if (active) {
      const hl = new Graphics()
      hl.beginFill(0xffffff, 0.15)
      hl.drawRoundedRect(-width / 2 + 2, -height / 2 + 2, width - 4, 4, 2)
      hl.endFill()
      this.track(hl)
      this.container.addChild(hl)
    }

    // Label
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
