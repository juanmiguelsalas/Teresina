/**
 * Directional wipe transition — soft-edged wipe in a given direction.
 * Used for Travel out/back. 600ms.
 */

import { Graphics } from 'pixi.js'
import type { Container } from 'pixi.js'
import { BaseTransition, type TransitionInstance, type TransitionConfig } from './TransitionBase.js'

export class WipeTransition extends BaseTransition {
  private readonly maskGraphics: Graphics
  private readonly featherPixels = 30
  private readonly angle: number

  constructor(config: TransitionConfig, outgoing: Container, incoming: Container) {
    super({ ...config, kind: 'wipe', duration: 600, ease: 'cubicInOut' }, outgoing, incoming)

    this.angle = config.direction ?? 0
    this.maskGraphics = new Graphics()
    this.incoming.mask = this.maskGraphics
  }

  protected override apply(progress: number): void {
    const { width, height } = this.incoming
    const maxDim = Math.hypot(width, height)
    const distance = maxDim * progress

    const cos = Math.cos(this.angle)
    const sin = Math.sin(this.angle)

    this.maskGraphics.clear()

    // Draw the wiped area as a rectangle rotated by angle
    // We use a large rect and clip it with the progress line
    const halfW = maxDim
    const halfH = maxDim

    // Transform to wipe coordinate space
    const corners = [
      { x: -halfW, y: -halfH },
      { x: halfW, y: -halfH },
      { x: halfW, y: halfH },
      { x: -halfW, y: halfH },
    ].map((p) => ({
      x: p.x * cos - p.y * sin + width * 0.5,
      y: p.x * sin + p.y * cos + height * 0.5,
    }))

    // Clip line in wipe space: x = distance
    // Find intersections and draw the clipped polygon
    const clipped = this.clipPolygon(corners, distance, this.featherPixels * (1 - progress))

    if (clipped.length > 0) {
      const first = clipped[0]
      if (first) {
        this.maskGraphics.moveTo(first.x, first.y)
        for (let i = 1; i < clipped.length; i++) {
          const point = clipped[i]
          if (point) {
            this.maskGraphics.lineTo(point.x, point.y)
          }
        }
        this.maskGraphics.closePath().fill(0xffffff)
      }
    }

    this.outgoing.alpha = 1 - progress
    this.incoming.alpha = progress
  }

  private clipPolygon(
    polygon: { x: number; y: number }[],
    distance: number,
    _feather: number,
  ): { x: number; y: number }[] {
    const result: { x: number; y: number }[] = []
    const n = polygon.length

    for (let i = 0; i < n; i++) {
      const curr = polygon[i]
      const next = polygon[(i + 1) % n]

      if (!curr || !next) continue

      const currInside = curr.x <= distance
      const nextInside = next.x <= distance

      if (currInside) result.push(curr)

      if (currInside !== nextInside) {
        const t = (distance - curr.x) / (next.x - curr.x)
        const ix = distance
        const iy = curr.y + (next.y - curr.y) * t
        result.push({ x: ix, y: iy })
      }
    }

    return result
  }

  override destroy(): void {
    this.incoming.mask = null
    this.maskGraphics.destroy()
  }
}

/** Factory function for creating a WipeTransition. */
export function createWipeTransition(
  config: TransitionConfig,
  outgoing: Container,
  incoming: Container,
): TransitionInstance {
  return new WipeTransition(config, outgoing, incoming)
}
