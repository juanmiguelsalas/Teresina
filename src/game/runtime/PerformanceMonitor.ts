/**
 * Performance Monitor.
 *
 * Tracks frame time, GPU/CPU timing, and per-system budgets.
 * Auto-degrades quality when budgets are exceeded.
 * DevTools panel toggled with 'P' key.
 */

import { Container, Graphics, Text, TextStyle } from 'pixi.js'
import { SHADOW } from '../art/palette.js'

export interface SystemBudget {
  name: string
  budgetMs: number
  currentMs: number
  avgMs: number
  maxMs: number
  samples: number[]
}

export interface PerformanceSnapshot {
  frameTime: number
  frameCount: number
  systems: SystemBudget[]
  fps: number
  degraded: boolean
  degradationLevel: number
}

const SAMPLE_SIZE = 120
const BUDGET_EXCEED_THRESHOLD = 3

export class PerformanceMonitor {
  private readonly container = new Container()
  private readonly bg = new Graphics()
  private readonly text = new Text({
    text: '',
    style: new TextStyle({ fontFamily: 'monospace', fontSize: 11, fill: 0xffffff, lineHeight: 14 }),
  })
  private visible = false

  private frameCount = 0
  private lastFrameTime = 0
  private frameTimes: number[] = []
  private systemMarks = new Map<string, number>()

  readonly systems: SystemBudget[] = [
    { name: 'Ocean', budgetMs: 1.5, currentMs: 0, avgMs: 0, maxMs: 0, samples: [] },
    { name: 'Sky', budgetMs: 0.8, currentMs: 0, avgMs: 0, maxMs: 0, samples: [] },
    { name: 'Weather', budgetMs: 1.0, currentMs: 0, avgMs: 0, maxMs: 0, samples: [] },
    { name: 'Boat', budgetMs: 2.0, currentMs: 0, avgMs: 0, maxMs: 0, samples: [] },
    { name: 'PostFX', budgetMs: 1.5, currentMs: 0, avgMs: 0, maxMs: 0, samples: [] },
  ]

  private budgetExceedCount = 0
  public degraded = false
  public degradationLevel = 0

  private onDegradationChange: (level: number) => void = () => {}

  constructor() {
    this.container.visible = false
    this.container.addChild(this.bg, this.text)
    this.text.x = 8
    this.text.y = 8

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', (e) => {
        if (e.key === 'p' || e.key === 'P') {
          this.toggle()
        }
      })
    }
  }

  getContainer(): Container {
    return this.container
  }

  toggle(): void {
    this.visible = !this.visible
    this.container.visible = this.visible
  }

  setDegradationCallback(cb: (level: number) => void): void {
    this.onDegradationChange = cb
  }

  startFrame(): void {
    this.lastFrameTime = performance.now()
    performance.mark('frame-start')
  }

  markSystemStart(name: string): void {
    this.systemMarks.set(name, performance.now())
  }

  markSystemEnd(name: string): void {
    const start = this.systemMarks.get(name)
    if (start !== undefined) {
      const duration = performance.now() - start
      const system = this.systems.find((s) => s.name === name)
      if (system) {
        system.currentMs = duration
        system.samples.push(duration)
        if (system.samples.length > SAMPLE_SIZE) system.samples.shift()
        system.avgMs = system.samples.reduce((a, b) => a + b, 0) / system.samples.length
        system.maxMs = Math.max(system.maxMs, duration)
      }
      this.systemMarks.delete(name)
    }
  }

  endFrame(): void {
    const frameTime = performance.now() - this.lastFrameTime
    this.frameTimes.push(frameTime)
    if (this.frameTimes.length > SAMPLE_SIZE) this.frameTimes.shift()

    this.frameCount++

    const totalAvg = this.systems.reduce((sum, s) => sum + s.avgMs, 0)
    const frameBudget = 16.67

    if (totalAvg > frameBudget || frameTime > frameBudget) {
      this.budgetExceedCount++
      if (this.budgetExceedCount >= BUDGET_EXCEED_THRESHOLD && !this.degraded) {
        this.degrade()
      }
    } else {
      this.budgetExceedCount = 0
    }

    if (this.visible) this.updateDisplay(frameTime)
  }

  private degrade(): void {
    this.degraded = true
    this.degradationLevel++

    if (this.degradationLevel === 1) {
      // Disable PostFX bloom
      this.onDegradationChange(1)
    } else if (this.degradationLevel === 2) {
      // Reduce particle counts
      this.onDegradationChange(2)
    } else if (this.degradationLevel >= 3) {
      // Disable Gerstner mesh
      this.onDegradationChange(3)
    }
  }

  public resetDegradation(): void {
    this.degraded = false
    this.degradationLevel = 0
    this.budgetExceedCount = 0
    this.onDegradationChange(0)
  }

  private updateDisplay(frameTime: number): void {
    const fps =
      this.frameTimes.length > 1
        ? 1000 / (this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length)
        : 60

    const lines = [
      `FPS: ${fps.toFixed(1)} | Frame: ${frameTime.toFixed(2)}ms`,
      `Frame #${this.frameCount}`,
      `--- System Budgets ---`,
    ]

    for (const sys of this.systems) {
      const status = sys.avgMs > sys.budgetMs ? '⚠' : '✓'
      lines.push(
        `${status} ${sys.name}: ${sys.currentMs.toFixed(2)}/${sys.budgetMs}ms (avg: ${sys.avgMs.toFixed(2)}, max: ${sys.maxMs.toFixed(2)})`,
      )
    }

    lines.push('')
    lines.push(`Degradation: ${this.degradationLevel} ${this.degraded ? '(ACTIVE)' : ''}`)
    lines.push('[P] Toggle panel')

    this.text.text = lines.join('\n')

    const padding = 8
    this.bg.clear()
    this.bg.rect(0, 0, this.text.width + padding * 2, this.text.height + padding * 2)
    this.bg.fill({ color: SHADOW, alpha: 0.8 })
  }

  getSnapshot(): PerformanceSnapshot {
    return {
      frameTime: this.frameTimes[this.frameTimes.length - 1] ?? 0,
      frameCount: this.frameCount,
      systems: this.systems.map((s) => ({ ...s })),
      fps:
        this.frameTimes.length > 1
          ? 1000 / (this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length)
          : 60,
      degraded: this.degraded,
      degradationLevel: this.degradationLevel,
    }
  }

  resize(_width: number, _height: number): void {
    this.container.x = 10
    this.container.y = 10
  }

  destroy(): void {
    this.container.destroy({ children: true })
  }
}

export function createPerformanceMonitor(): PerformanceMonitor {
  return new PerformanceMonitor()
}
