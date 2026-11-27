import { Text } from 'pixi.js'
import { PixiComponent, type ComponentProps } from './PixiComponent'
import type { PixiIsometricRenderer } from '../rendering/PixiIsometricRenderer'
import { gridToScreen } from '../rendering/isoMath'

export interface IsoLabelProps extends ComponentProps {
  text: string
  fontSize?: number
  fontFamily?: string
  fill?: number | string
  align?: CanvasTextAlign
  anchorX?: number
  anchorY?: number
  isometric?: boolean
  gx?: number
  gy?: number
}

export class IsoLabel extends PixiComponent<IsoLabelProps> {
  private textObj?: Text

  constructor(props: IsoLabelProps) {
    super(props)
  }

  override render(_renderer: PixiIsometricRenderer, _deltaTime: number): void {
    const {
      text,
      fontSize = 14,
      fontFamily = 'EB Garamond, serif',
      fill = 0xefe8da,
      anchorX = 0.5,
      anchorY = 0.5,
      isometric = false,
      gx,
      gy,
    } = this.getProps()

    this.clearGraphics()

    const textObj = new Text({
      text,
      style: {
        fontSize,
        fontFamily,
        fill,
      },
    })
    textObj.anchor.set(anchorX, anchorY)

    if (isometric && gx !== undefined && gy !== undefined) {
      const center = gridToScreen(gx, gy, this.state.z)
      textObj.position.set(center.sx, center.sy)
    } else {
      textObj.position.set(this.state.x, this.state.y)
    }

    this.track(textObj)
    this.container.addChild(textObj)
    this.textObj = textObj
  }

  setText(text: string): void {
    if (this.textObj) {
      this.textObj.text = text
    }
    this.invalidate()
  }
}
