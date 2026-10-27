import { Sprite, ParticleContainer, Particle, Texture, Graphics } from 'pixi.js'
import type { Ticker, Application } from 'pixi.js'
import { BaseScene } from './BaseScene'
import type { SceneContext } from '../sync/GameStateSync'
import { loadAsset, getTexture, releaseAllAssets } from '../assets'
import { respectsReducedMotion } from '../accessibility'

const TITLE_DUST_COUNT = 80
const TITLE_SPARK_COUNT = 30

interface TitleParticle {
  sprite: Particle
  velocity: { x: number; y: number }
  life: number
  maxLife: number
  type: 'dust' | 'spark'
}

export class TitleScene extends BaseScene {
  private particles: TitleParticle[] = []
  private heroSprite: Sprite | null = null
  private titleGlow: Graphics | null = null
  private tickerCallback: ((ticker: Ticker) => void) | null = null

  constructor(app: Application) {
    super(app)
    this.container.zIndex = 0
  }

  protected async onMount(): Promise<void> {
    await this.loadAssets()
    this.createHero()
    this.createParticles()
    this.createTitleGlow()
    this.startTicker()
  }

  protected onUnmount(): void {
    this.stopTicker()
    this.particles = []
    releaseAllAssets()
  }

  protected onUpdate(_context: SceneContext): void {}

  private async loadAssets(): Promise<void> {
    await loadAsset('ui', 'titleHero')
    await loadAsset('particles', 'dust')
    await loadAsset('particles', 'spark')
  }

  private createHero(): void {
    const texture = getTexture('ui', 'titleHero') ?? Texture.WHITE
    this.heroSprite = new Sprite(texture)
    this.heroSprite.anchor.set(0.5)
    this.heroSprite.x = this.app.screen.width * 0.5
    this.heroSprite.y = this.app.screen.height * 0.5
    this.heroSprite.scale.set(1)
    this.container.addChild(this.heroSprite)
  }

  private createParticles(): void {
    const dustTexture = getTexture('particles', 'dust') ?? Texture.WHITE
    const sparkTexture = getTexture('particles', 'spark') ?? Texture.WHITE

    const dustContainer = new ParticleContainer({
      dynamicProperties: { position: true, scale: true, rotation: false, color: true },
    })

    const sparkContainer = new ParticleContainer({
      dynamicProperties: { position: true, scale: true, rotation: true, color: true },
    })

    this.container.addChild(dustContainer, sparkContainer)

    if (!respectsReducedMotion()) {
      for (let i = 0; i < TITLE_DUST_COUNT; i++) {
        const particle = new Particle(dustTexture)
        particle.x = Math.random() * this.app.screen.width
        particle.y = Math.random() * this.app.screen.height
        const scale = 0.5 + Math.random() * 1.5
        particle.scaleX = scale
        particle.scaleY = scale
        particle.alpha = 0.03 + Math.random() * 0.08
        dustContainer.addParticle(particle)
        this.particles.push({
          sprite: particle,
          velocity: { x: (Math.random() - 0.5) * 0.05, y: -0.02 - Math.random() * 0.05 },
          life: Math.random() * 500,
          maxLife: 500 + Math.random() * 1000,
          type: 'dust',
        })
      }

      for (let i = 0; i < TITLE_SPARK_COUNT; i++) {
        const particle = new Particle(sparkTexture)
        particle.x = this.app.screen.width * 0.5 + (Math.random() - 0.5) * 300
        particle.y = this.app.screen.height * 0.5 + (Math.random() - 0.5) * 200
        const scale = 0.1 + Math.random() * 0.2
        particle.scaleX = scale
        particle.scaleY = scale
        particle.alpha = 0.3 + Math.random() * 0.4
        sparkContainer.addParticle(particle)
        this.particles.push({
          sprite: particle,
          velocity: { x: (Math.random() - 0.5) * 0.5, y: -0.5 - Math.random() * 1 },
          life: Math.random() * 100,
          maxLife: 100 + Math.random() * 200,
          type: 'spark',
        })
      }
    }
  }

  private createTitleGlow(): void {
    this.titleGlow = new Graphics()
    this.titleGlow.zIndex = 10
    this.container.addChild(this.titleGlow)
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
    this.updateTitleGlow(time)
    this.updateHeroSway(time)
  }

  private updateParticles(dt: number): void {
    if (respectsReducedMotion()) return

    for (const p of this.particles) {
      p.life -= dt * 60
      p.sprite.x += p.velocity.x * dt * 60
      p.sprite.y += p.velocity.y * dt * 60

      if (p.type === 'spark') {
        p.sprite.rotation += 0.02 * dt * 60
      }

      if (p.life <= 0 || p.sprite.y < -50) {
        p.sprite.x = Math.random() * this.app.screen.width
        p.sprite.y = this.app.screen.height + 50
        p.life = p.maxLife
        p.sprite.alpha = p.type === 'dust' ? 0.03 + Math.random() * 0.08 : 0.3 + Math.random() * 0.4
        const scale = p.type === 'dust' ? 0.5 + Math.random() * 1.5 : 0.1 + Math.random() * 0.2
        p.sprite.scaleX = scale
        p.sprite.scaleY = scale
      }
    }
  }

  private updateTitleGlow(time: number): void {
    if (!this.titleGlow || respectsReducedMotion()) return

    this.titleGlow.clear()
    const pulse = Math.sin(time * 0.5) * 0.5 + 0.5
    const cx = this.app.screen.width * 0.5
    const cy = this.app.screen.height * 0.5

    this.titleGlow.circle(cx, cy, 300 + pulse * 50)
    this.titleGlow.fill({ color: 0xffd700, alpha: 0.05 + pulse * 0.05 })
  }

  private updateHeroSway(time: number): void {
    if (!this.heroSprite || respectsReducedMotion()) return

    this.heroSprite.x = this.app.screen.width * 0.5 + Math.sin(time * 0.2) * 2
    this.heroSprite.y = this.app.screen.height * 0.5 + Math.cos(time * 0.15) * 1
  }
}
