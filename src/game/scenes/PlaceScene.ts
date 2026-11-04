/**
 * A scene set in a place.
 *
 * The place is the drawn world — the port canal, the open sea, the market —
 * and the scene is what happens in it. This base owns the sky, the weather
 * and the place, so a scene only has to build its own actors and its beats.
 *
 * Everything here is vector art. There is no photograph behind the animation
 * and no raster plate waiting underneath it: the picture and the motion are
 * the same drawing.
 */

import type { Place } from '../art/place.js'
import { NIGHT_PALETTE, Sky, SKY_PALETTES, type SkyPalette } from '../fx/Sky.js'
import { WeatherFX } from '../fx/WeatherFX.js'
import type { PostFXStack } from '../fx/PostFXStack.js'
import { GameScene } from '../runtime/Scene.js'
import type { SceneContext } from '../runtime/Scene.js'

/**
 * How far the camera may travel, and how much wider than the frame the
 * drawing is made to allow for it.
 *
 * The place is a picture with edges, and the camera pans across it. Without
 * this margin the pan drags the edge of the world into the frame and the
 * picture stops short of filling it.
 */
export const PLACE_OVERSCAN = 180

/** The hour after which the light has gone and the sky belongs to the night. */
const NIGHT_HOUR = 0.86

export abstract class PlaceScene<TView = unknown, TStage = TView> extends GameScene<TView, TStage> {
  /**
   * How much wider than the frame the place is drawn.
   *
   * A scene whose camera never moves has no need of it: the place is drawn
   * exactly the size of the frame and nothing is cut off at the edges. A
   * scene that pans widens the drawing by this much on each side, so the edge
   * of the world never comes into the picture.
   */
  protected readonly overscan: number = 0

  /** The sky, behind everything. */
  protected sky = new Sky()
  /** The rain, the snow and the fog. */
  protected weatherLayer: WeatherFX | null = null
  /** The drawn place. */
  protected place: Place | null = null

  /** The hour of the day, 0 at first light and 1 at the end. */
  protected daylight = 0.35
  /** The weather, 0 clear and 1 a full storm. */
  protected atmosphere = 0

  /** The post-processing stack for this scene. */
  protected postFX: PostFXStack | null = null

  constructor(ctx: SceneContext, initialView: TView) {
    super(ctx, initialView)
  }

  /** Build the place this scene is set in. */
  protected abstract createPlace(): Promise<Place>

  /** Set the post-FX stack for this scene. */
  setPostFX(postFX: PostFXStack): void {
    this.postFX = postFX
  }

  override async onEnter(): Promise<void> {
    this.sky.container.alpha = 1
    this.stack.backdrop.addChild(this.sky.container)

    const weather = await this.loadWeather()
    if (weather) {
      this.weatherLayer = weather
      this.stack.world.addChild(weather.container)
    }

    this.place = await this.createPlace()
    this.stack.world.addChild(this.place.container)

    await this.build()
    this.onResize(this.ctx.width, this.ctx.height)
  }

  /** Load the textures the weather needs. */
  protected async loadWeather(): Promise<WeatherFX | null> {
    const assets = this.ctx.assets
    const [rain, snow, fog, lightning, splash] = await Promise.all([
      assets.load('fx.rain'),
      assets.load('fx.snow'),
      assets.load('fx.fog'),
      assets.load('fx.lightning'),
      assets.load('fx.splash'),
    ])
    return new WeatherFX({ rain, snow, fog, lightning, splash }, this.ctx.random)
  }

  /** Build the scene's own contents. */
  protected async build(): Promise<void> {}

  /** Set the hour of the day. */
  setDaylight(t: number): void {
    this.daylight = t
    this.sky.setPalette(this.skyPalette())
    this.sky.setDisc(t, Math.max(8, this.ctx.height * 0.045))
    if (this.daylight > NIGHT_HOUR) {
      this.sky.showStars(this.ctx.random)
    } else {
      this.sky.hideStars()
    }
    this.place?.setDaylight(t)
  }

  /** Set the weather. */
  setAtmosphere(atmosphere: number): void {
    this.atmosphere = atmosphere
    this.weatherLayer?.setRain(atmosphere * 0.85)
    this.weatherLayer?.setFog(atmosphere * 0.45)
    this.place?.setWeather(atmosphere)
  }

  override onResize(width: number, height: number): void {
    // The sky and the place are drawn wider than the frame and then shifted
    // back by the margin, so a camera that pans has room to move without the
    // edge of the drawing ever coming into the picture.
    const margin = this.overscan
    this.camera.margin = margin

    this.sky.resize(width + margin * 2, height)
    this.sky.container.x = -margin
    if (this.weatherLayer) {
      this.weatherLayer.resize(width + margin * 2, height)
      this.weatherLayer.container.x = -margin
    }
    if (this.place) {
      this.place.resize(width + margin * 2, height)
      this.place.container.x = -margin
    }
    if (this.postFX) {
      this.postFX.resize(width, height)
    }
  }

  override update(dtMs: number): void {
    this.sky.update(dtMs)
    this.weatherLayer?.update(dtMs)
    this.place?.update(dtMs)
    if (this.postFX) {
      this.postFX.update(dtMs / 1000)
    }
  }

  /** The colours of the sky for the current hour. */
  protected skyPalette(): SkyPalette {
    if (this.daylight > NIGHT_HOUR) {
      return NIGHT_PALETTE
    }
    const index = Math.round(Math.max(0, Math.min(1, this.daylight)) * (SKY_PALETTES.length - 1))
    return SKY_PALETTES[index]!
  }
}
