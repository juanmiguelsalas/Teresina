import { Sprite, ParticleContainer, Particle, Texture, Graphics, BlurFilter } from 'pixi.js'
import type { Ticker, Application } from 'pixi.js'
import { BaseScene } from './BaseScene'
import type { SceneContext } from '../sync/GameStateSync'
import { loadAsset, getTexture, releaseAllAssets } from '../assets'
import { respectsReducedMotion } from '../accessibility'

const HARBOR_PARTICLE_COUNT = 200

interface HarborParticle {
  sprite: Particle
  velocity: { x: number; y: number }
  life: number
  maxLife: number
}

export class HarborScene extends BaseScene {
  private particles: HarborParticle[] = []
  private waterSprite: Sprite | null = null
  private displacementFilter: BlurFilter | null = null
  private tideLevel = 0
  private landmarkGlows: Map<string, Graphics> = new Map()
  private tickerCallback: ((ticker: Ticker) => void) | null = null

  constructor(app: Application) {
    super(app)
    this.container.zIndex = 0
  }

  protected async onMount(): Promise<void> {
    await this.loadAssets()
    this.createWater()
    this.createParticles()
    this.createLandmarkGlows()
    this.startTicker()
  }

  protected onUnmount(): void {
    this.stopTicker()
    this.particles = []
    this.landmarkGlows.clear()
    releaseAllAssets()
  }

  protected onUpdate(context: SceneContext): void {
    this.tideLevel = this.calculateTideLevel(context)
    this.updateWaterLevel()
  }

  private async loadAssets(): Promise<void> {
    await loadAsset('ui', 'harborNight1')
    await loadAsset('ui', 'harborNight2')
    await loadAsset('ui', 'harborNight3')
    await loadAsset('particles', 'bubble')
  }

  private createWater(): void {
    const nightTextures = [
      getTexture('ui', 'harborNight1'),
      getTexture('ui', 'harborNight2'),
      getTexture('ui', 'harborNight3'),
    ].filter((t): t is Texture => t !== undefined && t !== Texture.WHITE)

    const texture = nightTextures.length > 0 ? nightTextures[0] : Texture.WHITE

    this.waterSprite = new Sprite(texture)
    this.waterSprite.anchor.set(0.5, 1)
    this.waterSprite.x = this.app.screen.width * 0.5
    this.waterSprite.y = this.app.screen.height * 0.7
    this.waterSprite.scale.set(1.2)

    this.displacementFilter = new BlurFilter({ strength: 2, quality: 3 })
    this.waterSprite.filters = [this.displacementFilter]

    this.container.addChild(this.waterSprite)
  }

  private createParticles(): void {
    const bubbleTexture = getTexture('particles', 'bubble') ?? Texture.WHITE
    const container = new ParticleContainer({
      dynamicProperties: { position: true, scale: true, rotation: false, color: true },
    })

    this.container.addChild(container)

    if (!respectsReducedMotion()) {
      for (let i = 0; i < HARBOR_PARTICLE_COUNT; i++) {
        const particle = new Particle(bubbleTexture)
        particle.x = Math.random() * this.app.screen.width
        particle.y = this.app.screen.height * 0.6 + Math.random() * this.app.screen.height * 0.3
        const scale = 0.2 + Math.random() * 0.4
        particle.scaleX = scale
        particle.scaleY = scale
        particle.alpha = 0.15 + Math.random() * 0.25
        container.addParticle(particle)
        this.particles.push({
          sprite: particle,
          velocity: { x: (Math.random() - 0.5) * 0.2, y: -0.3 - Math.random() * 0.5 },
          life: Math.random() * 100,
          maxLife: 100 + Math.random() * 300,
        })
      }
    }
  }

  private createLandmarkGlows(): void {
    const landmarks = ['market', 'squero-link', 'home', 'tavern']
    for (const id of landmarks) {
      const glow = new Graphics()
      glow.zIndex = 10
      glow.visible = false
      this.landmarkGlows.set(id, glow)
      this.container.addChild(glow)
    }
  }

  private startTicker(): void {
    this.tickerCallback = (ticker: Ticker) => this.updateAnimation(ticker)
    this.app.ticker.add(this.tickerCallback)
  }

  private stopTicker(): void {
    if (this.tickerCallback) {
      this.app.ticker.remove(this.tickerCallback)
      this.tickerCallback = null
    }
  }

  private updateAnimation(ticker: Ticker): void {
    const dt = ticker.deltaTime / 60
    const time = ticker.elapsedMS * 0.001

    this.updateParticles(dt)
    this.updateWaterAnimation(time)
    this.updateLandmarkGlows(time)
  }

  private updateParticles(dt: number): void {
    if (respectsReducedMotion()) return

    for (const p of this.particles) {
      p.life -= dt * 60
      p.sprite.x += p.velocity.x * dt * 60
      p.sprite.y += p.velocity.y * dt * 60

      if (p.life <= 0 || p.sprite.y < this.app.screen.height * 0.5) {
        p.sprite.x = Math.random() * this.app.screen.width
        p.sprite.y = this.app.screen.height * 0.7 + Math.random() * this.app.screen.height * 0.2
        p.life = p.maxLife
        p.sprite.alpha = 0.15 + Math.random() * 0.25
      }
    }
  }

  private updateWaterAnimation(time: number): void {
    if (!this.waterSprite || respectsReducedMotion()) return

    this.waterSprite.y =
      this.app.screen.height * 0.7 + Math.sin(time * 0.5) * 3 + this.tideLevel * 10
    this.waterSprite.alpha = 0.6 + Math.sin(time * 0.7) * 0.1
  }

  private updateLandmarkGlows(time: number): void {
    for (const [, glow] of this.landmarkGlows) {
      if (glow.visible) {
        glow.clear()
        glow.circle(0, 0, 30 + Math.sin(time * 3) * 5)
        glow.fill({ color: 0xffd700, alpha: 0.3 + Math.sin(time * 3) * 0.2 })
      }
    }
  }

  private calculateTideLevel(context: SceneContext): number {
    const hour = context.date.day % 24
    const tideCycle = Math.sin((hour / 24) * Math.PI * 2)
    return tideCycle * 0.5
  }

  private updateWaterLevel(): void {
    if (this.waterSprite) {
      this.waterSprite.y += this.tideLevel * 0.1
    }
  }

  public highlightLandmark(id: string, highlight: boolean): void {
    const glow = this.landmarkGlows.get(id)
    if (glow) {
      glow.visible = highlight
    }
  }
}
