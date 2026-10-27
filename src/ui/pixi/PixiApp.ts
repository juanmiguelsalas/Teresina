import { Application, Assets } from 'pixi.js'

export interface PixiAppConfig {
  width: number
  height: number
  backgroundColor?: number
  resolution?: number
  autoDensity?: boolean
}

let appInstance: Application | null = null

export async function createPixiApp(config: PixiAppConfig): Promise<Application> {
  if (appInstance) {
    await resizeApp(config.width, config.height)
    return appInstance
  }

  const app = new Application()

  await app.init({
    width: config.width,
    height: config.height,
    backgroundColor: config.backgroundColor ?? 0x000000,
    backgroundAlpha: 0,
    antialias: true,
    resolution: config.resolution ?? window.devicePixelRatio ?? 1,
    autoDensity: config.autoDensity ?? true,
    preference: 'webgl',
  })

  appInstance = app
  return app
}

export function getPixiApp(): Application | null {
  return appInstance
}

export async function resizeApp(width: number, height: number): Promise<void> {
  if (!appInstance) return
  appInstance.renderer.resize(width, height)
}

export function destroyPixiApp(): void {
  if (appInstance) {
    appInstance.destroy(true, { children: true, texture: true })
    appInstance = null
    Assets.reset()
  }
}

export function getPixiAppSync(): Application {
  if (!appInstance) {
    throw new Error('PixiJS Application not initialized. Call createPixiApp first.')
  }
  return appInstance
}
