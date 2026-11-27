import { UIComponent, type ComponentProps } from './UIComponent'
import type { IsometricRenderer } from '../rendering/IsometricRenderer'

export interface IsoMeterProps extends ComponentProps {
  label: string
  value: number
  max: number
  color: string
  bgColor?: string
  width?: number
  height?: number
  showValue?: boolean
  lowThreshold?: number
}

export class IsoMeter extends UIComponent<IsoMeterProps> {
  constructor(props: IsoMeterProps) {
    super(props)
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const {
      label,
      value,
      max,
      color,
      bgColor = '#1E1B18',
      width = 120,
      height = 10,
      showValue = true,
      lowThreshold = 30,
    } = this.getProps()

    const pct = Math.max(0, Math.min(100, (value / max) * 100))
    const isLow = pct < lowThreshold
    const barColor = isLow ? '#9E3B26' : color

    renderer.fillRect(this.state.x, this.state.y, width, height, bgColor)
    renderer.fillRect(this.state.x, this.state.y, (width * pct) / 100, height, barColor)
    renderer.strokeRect(this.state.x, this.state.y, width, height, '#465D70', 1)

    renderer.drawText(label, this.state.x - 4, this.state.y - 10, 0, {
      font: '12px "Space Mono", monospace',
      fillStyle: '#94A3B8',
      textAlign: 'left',
      textBaseline: 'middle',
    })

    if (showValue) {
      renderer.drawText(
        `${Math.round(pct)}%`,
        this.state.x + width + 4,
        this.state.y + height / 2,
        0,
        {
          font: '12px "Space Mono", monospace',
          fillStyle: '#EFE8DA',
          textAlign: 'left',
          textBaseline: 'middle',
        },
      )
    }
  }
}
