import { Sprite, ParticleContainer, Particle, Texture, Graphics } from 'pixi.js'
import type { Ticker, Application } from 'pixi.js'
import { BaseScene } from './BaseScene'
import type { SceneContext } from '../sync/GameStateSync'
import { loadAsset, getTexture, releaseAllAssets } from '../assets'
import { respectsReducedMotion } from '../accessibility'

const MARKET_DUST_COUNT = 60
const MARKET_SPARK_COUNT = 20

interface MarketParticle {
  sprite: Particle
  velocity: { x: number; y: number }
  life: number
  maxLife: number
  type: 'dust' | 'spark'
}

export class MarketScene extends BaseScene {
  private particles: MarketParticle[] = []
  private marketSprite: Sprite | null = null
  private coinSparkles: Graphics | null = null
  private saleAnimation = 0
  private tickerCallback: ((ticker: Ticker) => void) | null = null

  constructor(app: Application) {
    super(app)
    this.container.zIndex = 0
  }

  protected async onMount(): Promise<void> {
    await this.loadAssets()
    this.createMarket()
    this.createParticles()
    this.createCoinSparkles()
    this.startTicker()
  }

  protected onUnmount(): void {
    this.stopTicker()
    this.particles = []
    releaseAllAssets()
  }

  protected onUpdate(context: SceneContext): void {
    if (context.emitted.length > 0) {
      const recentSale = context.emitted.find(
        (e) => e.type === 'CARD_KEPT' || e.type === 'EVENT_FIRED',
      )
      if (recentSale) {
        this.triggerSaleAnimation()
      }
    }
  }

  private async loadAssets(): Promise<void> {
    await loadAsset('ui', 'market1')
    await loadAsset('ui', 'market2')
    await loadAsset('particles', 'dust')
    await loadAsset('particles', 'spark')
  }

  private createMarket(): void {
    const textures = [getTexture('ui', 'market1'), getTexture('ui', 'market2')].filter(
      (t): t is Texture => t !== undefined && t !== Texture.WHITE,
    )

    const texture = textures.length > 0 ? textures[0] : Texture.WHITE
    this.marketSprite = new Sprite(texture)
    this.marketSprite.anchor.set(0.5, 1)
    this.marketSprite.x = this.app.screen.width * 0.5
    this.marketSprite.y = this.app.screen.height
    this.marketSprite.scale.set(1.1)
    this.container.addChild(this.marketSprite)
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
      for (let i = 0; i < MARKET_DUST_COUNT; i++) {
        const particle = new Particle(dustTexture)
        particle.x = Math.random() * this.app.screen.width
        particle.y = Math.random() * this.app.screen.height * 0.6
        const scale = 0.5 + Math.random() * 1
        particle.scaleX = scale
        particle.scaleY = scale
        particle.alpha = 0.04 + Math.random() * 0.08
        dustContainer.addParticle(particle)
        this.particles.push({
          sprite: particle,
          velocity: { x: (Math.random() - 0.5) * 0.1, y: -0.03 - Math.random() * 0.08 },
          life: Math.random() * 300,
          maxLife: 300 + Math.random() * 500,
          type: 'dust',
        })
      }

      for (let i = 0; i < MARKET_SPARK_COUNT; i++) {
        const particle = new Particle(sparkTexture)
        particle.x = Math.random() * this.app.screen.width
        particle.y = this.app.screen.height * 0.7 + Math.random() * this.app.screen.height * 0.2
        const scale = 0.15 + Math.random() * 0.25
        particle.scaleX = scale
        particle.scaleY = scale
        particle.alpha = 0.4 + Math.random() * 0.4
        sparkContainer.addParticle(particle)
        this.particles.push({
          sprite: particle,
          velocity: { x: (Math.random() - 0.5) * 0.3, y: -0.3 - Math.random() * 0.7 },
          life: Math.random() * 80,
          maxLife: 80 + Math.random() * 150,
          type: 'spark',
        })
      }
    }
  }

  private createCoinSparkles(): void {
    this.coinSparkles = new Graphics()
    this.coinSparkles.zIndex = 20
    this.coinSparkles.visible = false
    this.container.addChild(this.coinSparkles)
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
    this.updateSaleAnimation(dt, time)
  }

  private updateParticles(dt: number): void {
    if (respectsReducedMotion()) return

    for (const p of this.particles) {
      p.life -= dt * 60
      p.sprite.x += p.velocity.x * dt * 60
      p.sprite.y += p.velocity.y * dt * 60

      if (p.type === 'spark') {
        p.sprite.rotation += 0.05 * dt * 60
      }

      if (p.life <= 0 || p.sprite.y < this.app.screen.height * 0.5) {
        p.sprite.x = Math.random() * this.app.screen.width
        p.sprite.y = this.app.screen.height * 0.7 + Math.random() * this.app.screen.height * 0.2
        p.life = p.maxLife
        p.sprite.alpha = p.type === 'dust' ? 0.04 + Math.random() * 0.08 : 0.4 + Math.random() * 0.4
        const scale = p.type === 'dust' ? 0.5 + Math.random() * 1 : 0.15 + Math.random() * 0.25
        p.sprite.scaleX = scale
        p.sprite.scaleY = scale
      }
    }
  }

  private updateSaleAnimation(dt: number, time: number): void {
    if (this.saleAnimation > 0) {
      this.saleAnimation = Math.max(0, this.saleAnimation - dt)

      if (this.coinSparkles) {
        this.coinSparkles.visible = true
        this.coinSparkles.clear()

        const cx = this.app.screen.width * 0.5
        const cy = this.app.screen.height * 0.6

        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * Math.PI * 2 + time * 3
          const radius = 40 + this.saleAnimation * 100
          const x = cx + Math.cos(angle) * radius
          const y = cy + Math.sin(angle) * radius - this.saleAnimation * 50

          this.coinSparkles.circle(x, y, 8 * (1 - this.saleAnimation))
          this.coinSparkles.fill({ color: 0xffd700, alpha: this.saleAnimation })
        }

        if (this.saleAnimation <= 0) {
          this.coinSparkles.visible = false
        }
      }
    }
  }

  private triggerSaleAnimation(): void {
    this.saleAnimation = 1
  }
}
