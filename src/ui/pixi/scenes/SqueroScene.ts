import { Sprite, ParticleContainer, Particle, Texture, Graphics } from 'pixi.js'
import type { Ticker, Application } from 'pixi.js'
import { BaseScene } from './BaseScene'
import type { SceneContext } from '../sync/GameStateSync'
import { loadAsset, getTexture, releaseAllAssets } from '../assets'
import { respectsReducedMotion } from '../accessibility'

const SPARK_PARTICLE_COUNT = 100
const DUST_PARTICLE_COUNT = 50

interface WorkshopParticle {
  sprite: Particle
  velocity: { x: number; y: number }
  life: number
  maxLife: number
  type: 'spark' | 'dust'
}

export class SqueroScene extends BaseScene {
  private sparkParticles: WorkshopParticle[] = []
  private dustParticles: WorkshopParticle[] = []
  private boatSprite: Sprite | null = null
  private repairGlow: Graphics | null = null
  private activeRepair: string | null = null
  private tickerCallback: ((ticker: Ticker) => void) | null = null

  constructor(app: Application) {
    super(app)
    this.container.zIndex = 0
  }

  protected async onMount(): Promise<void> {
    await this.loadAssets()
    this.createBoat()
    this.createParticles()
    this.createRepairGlow()
    this.startTicker()
  }

  protected onUnmount(): void {
    this.stopTicker()
    this.sparkParticles = []
    this.dustParticles = []
    this.activeRepair = null
    releaseAllAssets()
  }

  protected onUpdate(context: SceneContext): void {
    const condition = context.boat.condition
    const hull = condition.hull ?? 100
    const sails = condition.sails ?? 100
    const rigging = condition.rigging ?? 100
    const gear = condition.gear ?? 100
    const avgCondition = (hull + sails + rigging + gear) / 4
    this.updateDustIntensity(1 - avgCondition / 100)
  }

  private async loadAssets(): Promise<void> {
    await loadAsset('ui', 'squero')
    await loadAsset('particles', 'spark')
    await loadAsset('particles', 'dust')
  }

  private createBoat(): void {
    const texture = getTexture('ui', 'squero') ?? Texture.WHITE
    this.boatSprite = new Sprite(texture)
    this.boatSprite.anchor.set(0.5, 0.6)
    this.boatSprite.x = this.app.screen.width * 0.5
    this.boatSprite.y = this.app.screen.height * 0.65
    this.boatSprite.scale.set(0.8)
    this.container.addChild(this.boatSprite)
  }

  private createParticles(): void {
    const sparkTexture = getTexture('particles', 'spark') ?? Texture.WHITE
    const dustTexture = getTexture('particles', 'dust') ?? Texture.WHITE

    const sparkContainer = new ParticleContainer({
      dynamicProperties: { position: true, scale: true, rotation: true, color: true },
    })

    const dustContainer = new ParticleContainer({
      dynamicProperties: { position: true, scale: true, rotation: false, color: true },
    })

    this.container.addChild(dustContainer, sparkContainer)

    if (!respectsReducedMotion()) {
      for (let i = 0; i < SPARK_PARTICLE_COUNT; i++) {
        const particle = new Particle(sparkTexture)
        particle.x = this.app.screen.width * 0.5 + (Math.random() - 0.5) * 200
        particle.y = this.app.screen.height * 0.5 + (Math.random() - 0.5) * 200
        const scale = 0.1 + Math.random() * 0.3
        particle.scaleX = scale
        particle.scaleY = scale
        particle.alpha = 0.5 + Math.random() * 0.5
        sparkContainer.addParticle(particle)
        this.sparkParticles.push({
          sprite: particle,
          velocity: { x: (Math.random() - 0.5) * 2, y: -1 - Math.random() * 3 },
          life: Math.random() * 30,
          maxLife: 30 + Math.random() * 60,
          type: 'spark',
        })
      }

      for (let i = 0; i < DUST_PARTICLE_COUNT; i++) {
        const particle = new Particle(dustTexture)
        particle.x = Math.random() * this.app.screen.width
        particle.y = Math.random() * this.app.screen.height * 0.5
        const scale = 0.5 + Math.random() * 1
        particle.scaleX = scale
        particle.scaleY = scale
        particle.alpha = 0.05 + Math.random() * 0.1
        dustContainer.addParticle(particle)
        this.dustParticles.push({
          sprite: particle,
          velocity: { x: (Math.random() - 0.5) * 0.1, y: -0.05 - Math.random() * 0.1 },
          life: Math.random() * 200,
          maxLife: 200 + Math.random() * 500,
          type: 'dust',
        })
      }
    }
  }

  private createRepairGlow(): void {
    this.repairGlow = new Graphics()
    this.repairGlow.zIndex = 20
    this.repairGlow.visible = false
    this.container.addChild(this.repairGlow)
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

    this.updateSparks(dt)
    this.updateDust(dt)
    this.updateRepairGlow(time)
  }

  private updateSparks(dt: number): void {
    if (respectsReducedMotion() || !this.activeRepair) return

    for (const p of this.sparkParticles) {
      p.life -= dt * 60
      p.sprite.x += p.velocity.x * dt * 60
      p.sprite.y += p.velocity.y * dt * 60
      p.sprite.rotation += 0.1 * dt * 60
      p.sprite.alpha = Math.max(0, p.life / p.maxLife)

      if (p.life <= 0) {
        p.sprite.x = this.app.screen.width * 0.5 + (Math.random() - 0.5) * 200
        p.sprite.y = this.app.screen.height * 0.5 + (Math.random() - 0.5) * 200
        p.life = p.maxLife
        p.sprite.alpha = 1
        const scale = 0.1 + Math.random() * 0.3
        p.sprite.scaleX = scale
        p.sprite.scaleY = scale
        p.velocity = { x: (Math.random() - 0.5) * 2, y: -1 - Math.random() * 3 }
      }
    }
  }

  private updateDust(dt: number): void {
    if (respectsReducedMotion()) return

    for (const p of this.dustParticles) {
      p.life -= dt * 60
      p.sprite.x += p.velocity.x * dt * 60
      p.sprite.y += p.velocity.y * dt * 60

      if (p.life <= 0 || p.sprite.y < 0) {
        p.sprite.x = Math.random() * this.app.screen.width
        p.sprite.y = this.app.screen.height * 0.5 + Math.random() * this.app.screen.height * 0.3
        p.life = p.maxLife
        p.sprite.alpha = 0.05 + Math.random() * 0.1
      }
    }
  }

  private updateRepairGlow(time: number): void {
    if (!this.repairGlow || !this.activeRepair || respectsReducedMotion()) return

    this.repairGlow.clear()
    const pulse = Math.sin(time * 5) * 0.5 + 0.5
    const x = this.app.screen.width * 0.5 + (Math.random() - 0.5) * 100
    const y = this.app.screen.height * 0.5 + (Math.random() - 0.5) * 100

    this.repairGlow.circle(x, y, 40 + pulse * 20)
    this.repairGlow.fill({ color: 0xff8800, alpha: 0.2 + pulse * 0.3 })
    this.repairGlow.circle(x, y, 20 + pulse * 10)
    this.repairGlow.fill({ color: 0xffaa00, alpha: 0.4 + pulse * 0.3 })
  }

  private updateDustIntensity(intensity: number): void {
    for (const p of this.dustParticles) {
      p.sprite.alpha = 0.05 + intensity * 0.15 + Math.random() * 0.1
    }
  }

  public triggerRepair(component: string): void {
    this.activeRepair = component
    if (this.repairGlow) {
      this.repairGlow.visible = true
    }
    this.burstSparks()
  }

  public clearRepair(): void {
    this.activeRepair = null
    if (this.repairGlow) {
      this.repairGlow.visible = false
      this.repairGlow.clear()
    }
  }

  private burstSparks(): void {
    if (respectsReducedMotion()) return

    for (let i = 0; i < 20; i++) {
      const p = this.sparkParticles[Math.floor(Math.random() * this.sparkParticles.length)]
      if (p) {
        p.sprite.x = this.app.screen.width * 0.5 + (Math.random() - 0.5) * 150
        p.sprite.y = this.app.screen.height * 0.5 + (Math.random() - 0.5) * 150
        p.life = p.maxLife
        p.sprite.alpha = 1
        const scale = 0.2 + Math.random() * 0.4
        p.sprite.scaleX = scale
        p.sprite.scaleY = scale
        p.velocity = { x: (Math.random() - 0.5) * 4, y: -2 - Math.random() * 4 }
      }
    }
  }
}
