import { Screen } from './Screen'
import type { IsometricRenderer } from '../rendering/IsometricRenderer'
import { IsoGrid } from '../components/IsoTile'
import { IsoBuilding } from '../components/IsoBuilding'
import { IsoBoat } from '../components/IsoBoat'
import { IsoLabel } from '../components/IsoLabel'
import { IsoMeter } from '../components/IsoMeter'
import { eraPalettes } from '../tokens/eraPalettes'
import type { EraId, EraPalette } from '../tokens/types'
import type { ComponentProps } from '../components/UIComponent'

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

export class HarborScreen extends Screen<HarborScreenProps> {
  private grid: IsoGrid
  private boat: IsoBoat
  private squero: IsoBuilding
  private pescheria: IsoBuilding
  private osteria: IsoBuilding
  private church: IsoBuilding
  private home: IsoBuilding
  private cashMeter: IsoMeter
  private cashLabel: IsoLabel
  private eraLabel: IsoLabel

  constructor(props: HarborScreenProps) {
    super(props)

    const palette: EraPalette = eraPalettes.find((p) => p.id === props.era) ?? eraPalettes[1]!

    this.grid = new IsoGrid({
      id: 'harbor-grid',
      width: 16,
      height: 16,
      tileColor: palette.water,
      borderColor: '#35566A',
    })
    this.addChild(this.grid)

    this.squero = new IsoBuilding({
      id: 'building-squero',
      gx: 2,
      gy: 2,
      footprintW: 3,
      footprintD: 3,
      height: 28,
      roofColor: '#8A5A34',
      wallColor: '#A79D8D',
      doorColor: '#9E3B26',
      label: 'Squero',
      eraTint: palette.ambient,
    })
    this.addChild(this.squero)

    this.pescheria = new IsoBuilding({
      id: 'building-pescheria',
      gx: 8,
      gy: 2,
      footprintW: 3,
      footprintD: 2,
      height: 24,
      roofColor: '#4E7F74',
      wallColor: '#D9C49A',
      doorColor: '#3E6E86',
      label: 'Pescheria',
      eraTint: palette.ambient,
    })
    this.addChild(this.pescheria)

    this.osteria = new IsoBuilding({
      id: 'building-osteria',
      gx: 2,
      gy: 9,
      footprintW: 3,
      footprintD: 2,
      height: 20,
      roofColor: '#9E3B26',
      wallColor: '#8A5A34',
      doorColor: '#C8902E',
      label: 'Osteria',
      eraTint: palette.ambient,
    })
    this.addChild(this.osteria)

    this.church = new IsoBuilding({
      id: 'building-church',
      gx: 10,
      gy: 9,
      footprintW: 3,
      footprintD: 3,
      height: 32,
      roofColor: '#3E6E86',
      wallColor: '#A79D8D',
      doorColor: '#4E7F74',
      label: 'Church',
      eraTint: palette.ambient,
    })
    this.addChild(this.church)

    this.home = new IsoBuilding({
      id: 'building-home',
      gx: 6,
      gy: 12,
      footprintW: 2,
      footprintD: 2,
      height: 20,
      roofColor: '#8A5A34',
      wallColor: '#D9C49A',
      doorColor: '#E07A22',
      label: 'Home',
      eraTint: palette.ambient,
    })
    this.addChild(this.home)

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
      sailColor: '#EFE8DA',
      sailPattern: 'bands_2',
      bowArt: 'dove',
      selected: true,
      onClick: props.onGoToSea,
    })
    this.addChild(this.boat)

    this.cashMeter = new IsoMeter({
      id: 'hud-cash',
      x: 20,
      y: 20,
      label: 'Cash',
      value: props.cash,
      max: 999,
      color: '#C8902E',
      showValue: true,
      width: 140,
      height: 12,
    })
    this.addChild(this.cashMeter)

    this.cashLabel = new IsoLabel({
      id: 'hud-cash-label',
      x: 20,
      y: 8,
      text: 'Lire',
      font: '12px "Space Mono", monospace',
      color: '#94A3B8',
      align: 'left',
    })
    this.addChild(this.cashLabel)

    this.eraLabel = new IsoLabel({
      id: 'hud-era',
      x: -20,
      y: 20,
      text: props.era.toUpperCase(),
      font: 'bold 14px "IM Fell English", serif',
      color: palette.accent,
      align: 'right',
    })
    this.addChild(this.eraLabel)

    this.onUpdate = (_deltaTime) => {
      const bob = Math.sin(Date.now() / 1500) * 2
      this.boat.setPosition(6, 6, bob)
    }
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const { width, height } = renderer.getSize()
    renderer.fillRect(-width / 2, -height / 2, width, height, '#1B2F3D')
    renderer.fillRect(-width / 2 + 10, -height / 2 + 10, 200, 100, '#00000066')
    renderer.strokeRect(-width / 2 + 10, -height / 2 + 10, 200, 100, '#465D70', 1)
  }

  updateCash(value: number): void {
    this.cashMeter.getProps().value = value
    this.cashMeter.invalidate()
  }
}
