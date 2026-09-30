/**
 * §2.2, §5.9, §10.4: Procedural lug sail (vela al terzo) renderer.
 * Draws trapezoidal sails with patterns and family symbols.
 */
import { Container, Graphics } from 'pixi.js'
import type { SailDesign, SailPattern, SailSymbol } from '../../core/types.js'
import { getPaletteColor } from './palette.js'

export interface Point2D {
  x: number
  y: number
}

export interface SailRenderOptions {
  design: SailDesign
  /** Points defining the 4 corners: [tack (bottom-left), throat (top-left), peak (top-right), clew (bottom-right)] */
  corners: [Point2D, Point2D, Point2D, Point2D]
  condition?: number
  billowOffset?: number
}

export class SailRenderer {
  public static renderSail(options: SailRenderOptions): Container {
    const container = new Container()
    const { design, corners, billowOffset = 0 } = options

    const [p0, p1, p2, p3] = corners

    const baseColor = getPaletteColor(design.baseColor)
    const patternColor = getPaletteColor(design.patternColor)
    const symbolColor = getPaletteColor(design.symbolColor)

    // Base sail cloth
    const sailGfx = new Graphics()
    sailGfx.poly([p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, p3.x, p3.y])
    sailGfx.fill({ color: baseColor })
    sailGfx.stroke({ color: 0x1e1b18, width: 2, alpha: 0.8 })
    container.addChild(sailGfx)

    // Patterns
    if (design.pattern && design.pattern !== 'none') {
      SailRenderer.drawPattern(container, design.pattern, corners, patternColor)
    }

    // Yard (antenna) and boom (boma) spars
    const sparGfx = new Graphics()
    // Upper yard
    sparGfx.moveTo(p1.x - 10, p1.y - 4)
    sparGfx.lineTo(p2.x + 12, p2.y - 5)
    sparGfx.stroke({ color: 0x8a5a34, width: 5 })
    // Lower boom
    sparGfx.moveTo(p0.x - 8, p0.y + 2)
    sparGfx.lineTo(p3.x + 10, p3.y + 2)
    sparGfx.stroke({ color: 0x8a5a34, width: 4 })
    container.addChild(sparGfx)

    // Symbol
    if (design.symbol) {
      const centerX = (p0.x + p1.x + p2.x + p3.x) / 4 + billowOffset * 0.2
      let centerY = (p0.y + p1.y + p2.y + p3.y) / 4
      if (design.symbolPosition === 'upper') {
        centerY -= 35
      } else if (design.symbolPosition === 'lower') {
        centerY += 35
      }
      SailRenderer.drawSymbol(container, design.symbol, centerX, centerY, symbolColor)
    }

    return container
  }

  private static drawPattern(
    container: Container,
    pattern: SailPattern,
    corners: [Point2D, Point2D, Point2D, Point2D],
    color: number,
  ): void {
    const [p0, p1, p2, p3] = corners
    const gfx = new Graphics()

    switch (pattern) {
      case 'bands_2': {
        // Upper half colored band
        const midLeft = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }
        const midRight = { x: (p2.x + p3.x) / 2, y: (p2.y + p3.y) / 2 }
        gfx.poly([midLeft.x, midLeft.y, p1.x, p1.y, p2.x, p2.y, midRight.x, midRight.y])
        gfx.fill({ color })
        break
      }
      case 'bands_3': {
        // Middle third horizontal band
        const t1 = 0.33
        const t2 = 0.66
        const l1 = { x: p1.x + (p0.x - p1.x) * t1, y: p1.y + (p0.y - p1.y) * t1 }
        const l2 = { x: p1.x + (p0.x - p1.x) * t2, y: p1.y + (p0.y - p1.y) * t2 }
        const r1 = { x: p2.x + (p3.x - p2.x) * t1, y: p2.y + (p3.y - p2.y) * t1 }
        const r2 = { x: p2.x + (p3.x - p2.x) * t2, y: p2.y + (p3.y - p2.y) * t2 }
        gfx.poly([l1.x, l1.y, r1.x, r1.y, r2.x, r2.y, l2.x, l2.y])
        gfx.fill({ color })
        break
      }
      case 'vertical_split': {
        // Split sail vertically
        const topMid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }
        const botMid = { x: (p0.x + p3.x) / 2, y: (p0.y + p3.y) / 2 }
        gfx.poly([topMid.x, topMid.y, p2.x, p2.y, p3.x, p3.y, botMid.x, botMid.y])
        gfx.fill({ color })
        break
      }
      case 'diagonal': {
        // Diagonal half
        gfx.poly([p1.x, p1.y, p2.x, p2.y, p0.x, p0.y])
        gfx.fill({ color })
        break
      }
      case 'quarters': {
        // Checkerboard quarters
        const topMid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }
        const botMid = { x: (p0.x + p3.x) / 2, y: (p0.y + p3.y) / 2 }
        const midLeft = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }
        const midRight = { x: (p2.x + p3.x) / 2, y: (p2.y + p3.y) / 2 }
        const center = { x: (topMid.x + botMid.x) / 2, y: (topMid.y + botMid.y) / 2 }
        // Quarter 1: top-left
        gfx.poly([p1.x, p1.y, topMid.x, topMid.y, center.x, center.y, midLeft.x, midLeft.y])
        gfx.fill({ color })
        // Quarter 4: bottom-right
        gfx.poly([center.x, center.y, midRight.x, midRight.y, p3.x, p3.y, botMid.x, botMid.y])
        gfx.fill({ color })
        break
      }
      case 'border': {
        // Inset border
        gfx.poly([p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, p3.x, p3.y])
        gfx.stroke({ color, width: 14 })
        break
      }
      default:
        break
    }

    container.addChild(gfx)
  }

  private static drawSymbol(
    container: Container,
    symbol: SailSymbol,
    cx: number,
    cy: number,
    color: number,
  ): void {
    const gfx = new Graphics()
    const size = 26

    switch (symbol) {
      case 'cross': {
        gfx.rect(cx - 5, cy - size, 10, size * 2)
        gfx.rect(cx - size * 0.7, cy - 8, size * 1.4, 10)
        gfx.fill({ color })
        break
      }
      case 'star': {
        SailRenderer.drawStar(gfx, cx, cy, 5, size, size * 0.45, color)
        break
      }
      case 'sun_wheel': {
        gfx.circle(cx, cy, size * 0.8)
        gfx.stroke({ color, width: 5 })
        gfx.circle(cx, cy, size * 0.25)
        gfx.fill({ color })
        // Radiating spokes
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4
          const x1 = cx + Math.cos(angle) * (size * 0.25)
          const y1 = cy + Math.sin(angle) * (size * 0.25)
          const x2 = cx + Math.cos(angle) * (size * 0.8)
          const y2 = cy + Math.sin(angle) * (size * 0.8)
          gfx.moveTo(x1, y1)
          gfx.lineTo(x2, y2)
          gfx.stroke({ color, width: 3 })
        }
        break
      }
      case 'moon': {
        gfx.circle(cx, cy, size * 0.8)
        gfx.fill({ color })
        // Subtract inner circle to form crescent
        gfx.circle(cx + size * 0.35, cy - size * 0.1, size * 0.65)
        gfx.fill({ color: 0xc8902e }) // Knockout with complementary ochre or transparent cutout
        break
      }
      case 'heart': {
        gfx.moveTo(cx, cy + size * 0.7)
        gfx.bezierCurveTo(cx - size, cy, cx - size, cy - size * 0.6, cx, cy - size * 0.3)
        gfx.bezierCurveTo(cx + size, cy - size * 0.6, cx + size, cy, cx, cy + size * 0.7)
        gfx.fill({ color })
        break
      }
      case 'anchor': {
        // Shank and ring
        gfx.circle(cx, cy - size * 0.6, size * 0.25)
        gfx.stroke({ color, width: 4 })
        gfx.rect(cx - 3, cy - size * 0.4, 6, size * 1.2)
        gfx.fill({ color })
        // Stock
        gfx.rect(cx - size * 0.6, cy - size * 0.3, size * 1.2, 5)
        gfx.fill({ color })
        // Flukes arc
        gfx.arc(cx, cy + size * 0.5, size * 0.6, 0, Math.PI)
        gfx.stroke({ color, width: 6 })
        break
      }
      case 'oculus': {
        // Traditional eye of Chioggia
        gfx.ellipse(cx, cy, size, size * 0.55)
        gfx.fill({ color: 0xefe8da })
        gfx.stroke({ color: 0x1e1b18, width: 3 })
        gfx.circle(cx, cy, size * 0.3)
        gfx.fill({ color })
        gfx.circle(cx + 3, cy - 2, size * 0.08)
        gfx.fill({ color: 0xefe8da })
        break
      }
      case 'fish': {
        // Stylized Adriatic mackerel
        gfx.ellipse(cx, cy, size * 0.9, size * 0.4)
        gfx.fill({ color })
        // Tail
        gfx.poly([
          cx + size * 0.8,
          cy,
          cx + size * 1.3,
          cy - size * 0.45,
          cx + size * 1.3,
          cy + size * 0.45,
        ])
        gfx.fill({ color })
        // Eye
        gfx.circle(cx - size * 0.5, cy - 3, 3)
        gfx.fill({ color: 0xefe8da })
        break
      }
      default: {
        // Default monogram 'T'
        gfx.rect(cx - size * 0.6, cy - size * 0.7, size * 1.2, 6)
        gfx.rect(cx - 3, cy - size * 0.7, 6, size * 1.4)
        gfx.fill({ color })
        break
      }
    }

    container.addChild(gfx)
  }

  private static drawStar(
    gfx: Graphics,
    cx: number,
    cy: number,
    spikes: number,
    outerR: number,
    innerR: number,
    color: number,
  ): void {
    let rot = (Math.PI / 2) * 3
    const step = Math.PI / spikes
    const points: number[] = []

    for (let i = 0; i < spikes; i++) {
      points.push(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR)
      rot += step
      points.push(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR)
      rot += step
    }

    gfx.poly(points)
    gfx.fill({ color })
  }
}
