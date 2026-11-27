import { UIComponent, type ComponentProps } from './UIComponent'
import type { IsometricRenderer } from '../rendering/IsometricRenderer'

export interface IsoLabelProps extends ComponentProps {
  text: string
  font?: string
  color?: string
  align?: CanvasTextAlign
  baseline?: CanvasTextBaseline
  isometric?: boolean
  gx?: number
  gy?: number
}

export class IsoLabel extends UIComponent<IsoLabelProps> {
  constructor(props: IsoLabelProps) {
    super(props)
  }

  override render(renderer: IsometricRenderer, _deltaTime: number): void {
    const {
      text,
      font = '14px "EB Garamond", serif',
      color = '#EFE8DA',
      align = 'center',
      baseline = 'middle',
      isometric = false,
      gx,
      gy,
    } = this.getProps()

    if (isometric && gx !== undefined && gy !== undefined) {
      renderer.drawText(text, gx, gy, this.state.z, {
        font,
        fillStyle: color,
        textAlign: align,
        textBaseline: baseline,
      })
    } else {
      renderer.drawText(text, this.state.x, this.state.y, 0, {
        font,
        fillStyle: color,
        textAlign: align,
        textBaseline: baseline,
      })
    }
  }
}
