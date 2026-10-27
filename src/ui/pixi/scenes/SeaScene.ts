import {
  Sprite,
  ParticleContainer,
  Particle,
  Texture,
  Point,
  DisplacementFilter,
  Graphics,
  ColorMatrixFilter,
} from 'pixi.js'
import type { Ticker, Application } from 'pixi.js'
import { BaseScene } from './BaseScene'
import type { SceneContext } from '../sync/GameStateSync'
import { loadAsset, getTexture, releaseAllAssets } from '../assets'
import { respectsReducedMotion } from '../accessibility'

const SEA_PARTICLE_COUNT = 500
const FOAM_PARTICLE_COUNT = 200
const SPRAY_PARTICLE_COUNT = 150

interface SeaParticle {
  sprite: Particle
  velocity: Point
  life: number
  maxLife: number
  type: 'bubble' | 'foam' | 'spray'
}

interface BoatState {
  sprite: Sprite
  baseY: number
  baseRotation: number
  heavePhase: number
  rollPhase: number
}

export class SeaScene extends BaseScene {
  private particles: SeaParticle[] = []
  private foamParticles: SeaParticle[] = []
  private sprayParticles: SeaParticle[] = []
  private boat: BoatState | null = null
  private displacementFilter: DisplacementFilter | null = null
  private displacementSprite: Sprite | null = null
  private stormFlash: Graphics | null = null
  private lastStormTrigger = 0
  private weatherIntensity = 0
  private windDirection = 'calm'
  private windStrength = 0
  private paired = false
  private tickerCallback: ((ticker: Ticker) => void) | null = null
  private eraFilter: ColorMatrixFilter | null = null
  private currentEra = ''
  private transitionState: 'none' | 'outbound' | 'returning' | 'arriving' = 'none'
  private transitionProgress = 0
  private transitionDuration = 2
  private screenShakeIntensity = 0
  private screenShakeTime = 0

  constructor(app: Application) {
    super(app)
    this.container.zIndex = 0
  }

  protected async onMount(): Promise<void> {
    await this.loadAssets()
    this.createParticleContainers()
    this.createBoat()
    this.createDisplacementEffect()
    this.createStormFlash()
    this.startTicker()
  }

  protected onUnmount(): void {
    this.stopTicker()
    this.particles = []
    this.foamParticles = []
    this.sprayParticles = []
    this.boat = null
    releaseAllAssets()
  }

  protected onUpdate(context: SceneContext): void {
    if (context.era !== this.currentEra) {
      this.currentEra = context.era
      this.updateEraFilter()
    }

    if (context.sortie) {
      this.paired = context.sortie.paired
      this.updateWeather(
        context.sortie.prevailingWind,
        context.sortie.tension,
        context.sortie.pendingStorm,
      )
      this.updateBoatState(context.sortie.phase)

      if (context.sortie.phase === 'outbound' && this.transitionState === 'none') {
        this.startTransition('outbound')
      } else if (context.sortie.phase === 'return' && this.transitionState !== 'returning') {
        this.startTransition('returning')
      } else if (context.sortie.phase === 'arrived' && this.transitionState !== 'arriving') {
        this.startTransition('arriving')
      }
    }
    this.weatherIntensity = this.calculateWeatherIntensity(context)
  }

  private startTransition(state: 'outbound' | 'returning' | 'arriving'): void {
    this.transitionState = state
    this.transitionProgress = 0
    this.transitionDuration = state === 'arriving' ? 1.5 : 2
  }

  private async loadAssets(): Promise<void> {
    await loadAsset('ui', 'boat')
    await loadAsset('ui', 'boatStorm')
    await loadAsset('ui', 'boatPaired1')
    await loadAsset('ui', 'boatPaired2')
    await loadAsset('particles', 'bubble')
    await loadAsset('particles', 'foam')
    await loadAsset('particles', 'spray')
    await loadAsset('particles', 'splash')
    await loadAsset('displacement', 'water')
    await loadAsset('displacement', 'storm')
  }

  private createParticleContainers(): void {
    const bubbleTexture = getTexture('particles', 'bubble') ?? Texture.WHITE
    const foamTexture = getTexture('particles', 'foam') ?? Texture.WHITE
    const sprayTexture = getTexture('particles', 'spray') ?? Texture.WHITE

    const bubbleContainer = new ParticleContainer({
      dynamicProperties: { position: true, scale: true, rotation: false, color: true },
    })

    const foamContainer = new ParticleContainer({
      dynamicProperties: { position: true, scale: true, rotation: true, color: true },
    })

    const sprayContainer = new ParticleContainer({
      dynamicProperties: { position: true, scale: true, rotation: true, color: true },
    })

    this.container.addChild(bubbleContainer, foamContainer, sprayContainer)

    if (!respectsReducedMotion()) {
      for (let i = 0; i < SEA_PARTICLE_COUNT; i++) {
        const particle = new Particle(bubbleTexture)
        particle.x = Math.random() * this.app.screen.width
        particle.y = this.app.screen.height * 0.6 + Math.random() * this.app.screen.height * 0.4
        const scale = 0.3 + Math.random() * 0.5
        particle.scaleX = scale
        particle.scaleY = scale
        particle.alpha = 0.2 + Math.random() * 0.3
        bubbleContainer.addParticle(particle)
        this.particles.push({
          sprite: particle,
          velocity: new Point(0, -0.5 - Math.random() * 1),
          life: Math.random() * 100,
          maxLife: 100 + Math.random() * 200,
          type: 'bubble',
        })
      }

      for (let i = 0; i < FOAM_PARTICLE_COUNT; i++) {
        const particle = new Particle(foamTexture)
        particle.x = Math.random() * this.app.screen.width
        particle.y = this.app.screen.height * 0.55 + Math.random() * 50
        const scale = 0.5 + Math.random() * 0.8
        particle.scaleX = scale
        particle.scaleY = scale
        particle.alpha = 0.3 + Math.random() * 0.4
        foamContainer.addParticle(particle)
        this.foamParticles.push({
          sprite: particle,
          velocity: new Point((Math.random() - 0.5) * 0.5, -0.2 - Math.random() * 0.5),
          life: Math.random() * 50,
          maxLife: 50 + Math.random() * 150,
          type: 'foam',
        })
      }

      for (let i = 0; i < SPRAY_PARTICLE_COUNT; i++) {
        const particle = new Particle(sprayTexture)
        particle.x = Math.random() * this.app.screen.width
        particle.y = this.app.screen.height * 0.4 + Math.random() * this.app.screen.height * 0.3
        const scale = 0.2 + Math.random() * 0.4
        particle.scaleX = scale
        particle.scaleY = scale
        particle.alpha = 0.1 + Math.random() * 0.2
        sprayContainer.addParticle(particle)
        this.sprayParticles.push({
          sprite: particle,
          velocity: new Point((Math.random() - 0.5) * 2, -1 - Math.random() * 2),
          life: Math.random() * 30,
          maxLife: 30 + Math.random() * 80,
          type: 'spray',
        })
      }
    }
  }

  private createBoat(): void {
    const boatTexture = getTexture('ui', 'boat') ?? Texture.WHITE
    const sprite = new Sprite(boatTexture)
    sprite.anchor.set(0.5, 0.8)
    sprite.x = this.app.screen.width * 0.5
    sprite.y = this.app.screen.height * 0.65
    sprite.scale.set(0.6)

    this.boat = {
      sprite,
      baseY: sprite.y,
      baseRotation: 0,
      heavePhase: Math.random() * Math.PI * 2,
      rollPhase: Math.random() * Math.PI * 2,
    }

    this.container.addChild(sprite)
  }

  private createDisplacementEffect(): void {
    const displacementTexture = getTexture('displacement', 'water')
    if (displacementTexture && displacementTexture !== Texture.WHITE) {
      this.displacementSprite = new Sprite(displacementTexture)
      this.displacementSprite.anchor.set(0.5)
      this.displacementSprite.x = this.app.screen.width * 0.5
      this.displacementSprite.y = this.app.screen.height * 0.5
      this.displacementSprite.scale.set(2)
      this.displacementSprite.texture.baseTexture.wrapMode = 'repeat'

      this.displacementFilter = new DisplacementFilter({
        sprite: this.displacementSprite,
        scale: 10,
      })

      this.eraFilter = new ColorMatrixFilter()
      this.updateEraFilter()

      this.container.filters = [this.displacementFilter, this.eraFilter]
      this.container.addChild(this.displacementSprite)
    }
  }

  private createStormFlash(): void {
    this.stormFlash = new Graphics()
    this.stormFlash.rect(0, 0, this.app.screen.width, this.app.screen.height)
    this.stormFlash.fill({ color: 0xffffff, alpha: 0 })
    this.stormFlash.zIndex = 100
    this.container.addChild(this.stormFlash)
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

    this.updateParticles(dt)
    this.updateBoatAnimation(dt)
    this.updateDisplacement()
    this.updateStormFlash(dt)
    this.updateScreenShake(dt)
    this.updateTransition(dt)
  }

  private updateParticles(dt: number): void {
    if (respectsReducedMotion()) return

    const updateParticleArray = (
      particles: SeaParticle[],
      containerWidth: number,
      containerHeight: number,
      respawnY: number,
    ) => {
      for (const p of particles) {
        p.life -= dt * 60
        p.sprite.x += p.velocity.x * dt * 60
        p.sprite.y += p.velocity.y * dt * 60

        if (p.type === 'bubble') {
          p.sprite.x += Math.sin(p.life * 0.1) * 0.3
        } else if (p.type === 'foam') {
          p.sprite.rotation += p.velocity.x * 0.01
        } else if (p.type === 'spray') {
          p.sprite.rotation += 0.02
        }

        if (p.life <= 0 || p.sprite.y < 0 || p.sprite.x < -50 || p.sprite.x > containerWidth + 50) {
          p.sprite.x = Math.random() * containerWidth
          p.sprite.y = respawnY + Math.random() * 100
          p.life = p.maxLife
          p.sprite.alpha =
            p.type === 'bubble'
              ? 0.2 + Math.random() * 0.3
              : p.type === 'foam'
                ? 0.3 + Math.random() * 0.4
                : 0.1 + Math.random() * 0.2
          const scale =
            p.type === 'bubble'
              ? 0.3 + Math.random() * 0.5
              : p.type === 'foam'
                ? 0.5 + Math.random() * 0.8
                : 0.2 + Math.random() * 0.4
          p.sprite.scaleX = scale
          p.sprite.scaleY = scale
        }
      }
    }

    updateParticleArray(
      this.particles,
      this.app.screen.width,
      this.app.screen.height,
      this.app.screen.height * 0.6,
    )
    updateParticleArray(
      this.foamParticles,
      this.app.screen.width,
      this.app.screen.height,
      this.app.screen.height * 0.55,
    )
    updateParticleArray(
      this.sprayParticles,
      this.app.screen.width,
      this.app.screen.height,
      this.app.screen.height * 0.4,
    )
  }

  private updateBoatAnimation(dt: number): void {
    if (!this.boat || respectsReducedMotion()) return

    const { sprite, baseY } = this.boat
    const intensity = this.weatherIntensity

    this.boat.heavePhase += dt * 0.8
    this.boat.rollPhase += dt * 0.6

    const heave = Math.sin(this.boat.heavePhase) * (4 + intensity * 8)
    const roll = Math.sin(this.boat.rollPhase) * (0.5 + intensity * 1.5) * (Math.PI / 180)

    sprite.y = baseY + heave
    sprite.rotation = this.boat.baseRotation + roll

    if (this.windStrength >= 3) {
      const windPush = this.windStrength * 0.3
      const windAngle = this.getWindAngle()
      sprite.x += Math.cos(windAngle) * windPush * dt
      sprite.y += Math.sin(windAngle) * windPush * dt * 0.5
    }

    sprite.x = Math.max(100, Math.min(this.app.screen.width - 100, sprite.x))
  }

  private updateDisplacement(): void {
    if (!this.displacementSprite || !this.displacementFilter || respectsReducedMotion()) return

    this.displacementSprite.x += 0.5 * this.weatherIntensity
    this.displacementSprite.y += 0.2 * this.weatherIntensity

    const scale = 10 + this.weatherIntensity * 30
    this.displacementFilter.scale.x = scale
    this.displacementFilter.scale.y = scale
  }

  private updateEraFilter(): void {
    if (!this.eraFilter) return

    const era = this.currentEra
    let saturation = 1
    let contrast = 1
    let hue = 0
    let brightness = 1

    switch (era) {
      case 'prologue':
      case 'e1':
        saturation = 0.85
        contrast = 1.1
        hue = -0.05
        brightness = 0.95
        break
      case 'e2':
        saturation = 1.1
        contrast = 1.05
        hue = 0.05
        brightness = 1.02
        break
      case 'e3':
        saturation = 1.3
        contrast = 1.15
        hue = 0.08
        brightness = 1.1
        break
      case 'e4':
        saturation = 0.6
        contrast = 0.9
        hue = 0.15
        brightness = 0.85
        break
      case 'epilogue':
        saturation = 0.9
        contrast = 1.2
        hue = 0
        brightness = 1
        break
    }

    this.eraFilter.saturate(saturation, false)
    this.eraFilter.contrast(contrast, false)
    this.eraFilter.hue(hue, false)
    this.eraFilter.brightness(brightness, false)
  }

  private updateScreenShake(dt: number): void {
    if (this.screenShakeIntensity <= 0 || respectsReducedMotion()) return

    this.screenShakeTime += dt
    const shakeX = (Math.random() - 0.5) * this.screenShakeIntensity
    const shakeY = (Math.random() - 0.5) * this.screenShakeIntensity
    const shakeRot = (Math.random() - 0.5) * this.screenShakeIntensity * 0.01

    if (this.boat?.sprite) {
      this.boat.sprite.x += shakeX
      this.boat.sprite.y += shakeY
      this.boat.sprite.rotation += shakeRot
    }

    this.screenShakeIntensity = Math.max(0, this.screenShakeIntensity - dt * 30)

    if (this.screenShakeIntensity <= 0.1) {
      this.screenShakeIntensity = 0
      if (this.boat?.sprite) {
        this.boat.sprite.rotation = this.boat.baseRotation
      }
    }
  }

  private updateTransition(dt: number): void {
    if (this.transitionState === 'none') return

    this.transitionProgress += dt / this.transitionDuration

    if (this.transitionProgress >= 1) {
      this.transitionProgress = 1
      if (this.transitionState === 'outbound') {
        this.transitionState = 'returning'
        this.transitionProgress = 0
      } else if (this.transitionState === 'arriving') {
        this.transitionState = 'none'
      }
    }
  }

  private updateStormFlash(dt: number): void {
    if (!this.stormFlash || respectsReducedMotion()) return

    if (this.stormFlash.alpha > 0) {
      this.stormFlash.alpha = Math.max(0, this.stormFlash.alpha - dt * 10)
      if (this.stormFlash.alpha <= 0) {
        this.stormFlash.clear()
        this.stormFlash.rect(0, 0, this.app.screen.width, this.app.screen.height)
        this.stormFlash.fill({ color: 0xffffff, alpha: 0 })
      }
    }
  }

  private updateWeather(
    wind: { direction: string; strength: number },
    tension: number,
    pendingStorm?: unknown,
  ): void {
    this.windDirection = wind.direction as 'maestrale' | 'scirocco' | 'bora' | 'garbino' | 'calm'
    this.windStrength = wind.strength

    const baseIntensity = wind.strength / 3
    const stormIntensity = pendingStorm ? 1 : 0
    const tensionIntensity = Math.min(tension / 10, 1) * 0.5

    this.weatherIntensity = Math.min(1, baseIntensity + stormIntensity + tensionIntensity)

    if (this.displacementFilter) {
      const displacementTexture = pendingStorm
        ? getTexture('displacement', 'storm')
        : getTexture('displacement', 'water')
      if (displacementTexture && displacementTexture !== Texture.WHITE && this.displacementSprite) {
        this.displacementSprite.texture = displacementTexture
      }
    }

    if (pendingStorm && Date.now() - this.lastStormTrigger > 2000) {
      this.triggerStormFlash()
      this.lastStormTrigger = Date.now()
    }
  }

  private triggerStormFlash(): void {
    if (!this.stormFlash || respectsReducedMotion()) return

    this.stormFlash.clear()
    this.stormFlash.rect(0, 0, this.app.screen.width, this.app.screen.height)
    this.stormFlash.fill({ color: 0xffffff, alpha: 0.35 })
    this.stormFlash.alpha = 0.35

    this.triggerScreenShake(8)
  }

  private triggerScreenShake(intensity: number): void {
    if (respectsReducedMotion()) return
    this.screenShakeIntensity = Math.max(this.screenShakeIntensity, intensity)
  }

  private calculateWeatherIntensity(context: SceneContext): number {
    if (!context.sortie) return 0

    let intensity = context.sortie.prevailingWind.strength / 3
    if (context.sortie.pendingStorm) intensity = 1
    intensity += (context.sortie.tension / 10) * 0.5
    return Math.min(1, intensity)
  }

  private updateBoatState(phase: string): void {
    if (!this.boat) return

    const stormTexture = getTexture('ui', 'boatStorm')
    const pairedTexture1 = getTexture('ui', 'boatPaired1')
    const normalTexture = getTexture('ui', 'boat')

    if (phase === 'stranded' || phase === 'sunk') {
      return
    }

    if (this.windStrength >= 3 && stormTexture && stormTexture !== Texture.WHITE) {
      this.boat.sprite.texture = stormTexture
    } else if (this.paired && pairedTexture1 && pairedTexture1 !== Texture.WHITE) {
      this.boat.sprite.texture = pairedTexture1
    } else if (normalTexture && normalTexture !== Texture.WHITE) {
      this.boat.sprite.texture = normalTexture
    }
  }

  private getWindAngle(): number {
    const angles: Record<string, number> = {
      maestrale: -Math.PI / 2,
      scirocco: Math.PI / 2,
      bora: -Math.PI / 4,
      garbino: Math.PI / 4,
      calm: 0,
    }
    return angles[this.windDirection] ?? 0
  }
}
