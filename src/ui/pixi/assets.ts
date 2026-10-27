import { Assets, Texture } from 'pixi.js'

export interface AssetManifest {
  particles: {
    bubble: string
    foam: string
    spray: string
    splash: string
    spark: string
    dust: string
  }
  weather: {
    rain: string
    snow: string
    lightning: string
    fog: string
  }
  displacement: {
    water: string
    storm: string
  }
  ui: {
    boat: string
    boatStorm: string
    boatPaired1: string
    boatPaired2: string
    harborNight1: string
    harborNight2: string
    harborNight3: string
    dawn: string
    prepSolo1: string
    prepSolo2: string
    prepPaired1: string
    prepPaired2: string
    squero: string
    market1: string
    market2: string
    night1: string
    night2: string
    night3: string
    titleHero: string
  }
}

const ASSET_PATHS: AssetManifest = {
  particles: {
    bubble: '/assets/particles/bubble.png',
    foam: '/assets/particles/foam.png',
    spray: '/assets/particles/spray.png',
    splash: '/assets/particles/splash.png',
    spark: '/assets/particles/spark.png',
    dust: '/assets/particles/dust.png',
  },
  weather: {
    rain: '/assets/weather/rain.png',
    snow: '/assets/weather/snow.png',
    lightning: '/assets/weather/lightning.png',
    fog: '/assets/weather/fog.png',
  },
  displacement: {
    water: '/assets/displacement/water.jpg',
    storm: '/assets/displacement/storm.jpg',
  },
  ui: {
    boat: '/assets/illustrations/bragozzo_teresina_pesca_mare_1952.webp',
    boatStorm: '/assets/illustrations/burrasca_di_bora_1952.webp',
    boatPaired1: '/assets/illustrations/pesca_a_coccia_assunta_1952.webp',
    boatPaired2: '/assets/illustrations/pesca_a_coccia_manovra_1952.webp',
    harborNight1: '/assets/illustrations/portocanale_bellaria_notte_1952.webp',
    harborNight2: '/assets/illustrations/portocanale_bellaria_notte_ormeggio_1952.webp',
    harborNight3: '/assets/illustrations/portocanale_bellaria_notte_luna_1952.webp',
    dawn: '/assets/illustrations/uscita_alba_portocanale_1952.webp',
    prepSolo1: '/assets/illustrations/uscita_alba_portocanale_1952.webp',
    prepSolo2: '/assets/illustrations/bragozzo_teresina_chioggia_1952.webp',
    prepPaired1: '/assets/illustrations/pesca_a_coccia_assunta_1952.webp',
    prepPaired2: '/assets/illustrations/pesca_a_coccia_manovra_1952.webp',
    squero: '/assets/illustrations/squero_bellaria_calafato_1952.webp',
    market1: '/assets/illustrations/pescheria_asta_banchina_1952.webp',
    market2: '/assets/illustrations/pescheria_scarico_autunno_1952.webp',
    night1: '/assets/illustrations/portocanale_bellaria_notte_1952.webp',
    night2: '/assets/illustrations/portocanale_bellaria_notte_ormeggio_1952.webp',
    night3: '/assets/illustrations/portocanale_bellaria_notte_luna_1952.webp',
    titleHero: '/assets/illustrations/bragozzo_teresina_alba_1952.webp',
  },
}

const loadedTextures = new Map<string, Texture>()

export async function loadAsset(
  key: keyof AssetManifest | string,
  subKey?: string,
): Promise<Texture> {
  const cacheKey = subKey ? `${key}.${subKey}` : key

  if (loadedTextures.has(cacheKey)) {
    return loadedTextures.get(cacheKey)!
  }

  let path: string | undefined

  if (subKey && typeof ASSET_PATHS[key as keyof AssetManifest] === 'object') {
    const obj = ASSET_PATHS[key as keyof AssetManifest] as Record<string, string>
    path = obj[subKey]
  } else {
    const val = ASSET_PATHS[key as keyof AssetManifest]
    path = typeof val === 'string' ? val : undefined
  }

  if (!path) {
    throw new Error(`Asset not found: ${cacheKey}`)
  }

  try {
    const texture = await Assets.load(path)
    loadedTextures.set(cacheKey, texture)
    return texture
  } catch (err) {
    console.error(`Failed to load asset ${cacheKey} from ${path}:`, err)
    const fallback = Texture.WHITE
    loadedTextures.set(cacheKey, fallback)
    return fallback
  }
}

export async function loadAssets(
  keys: Array<keyof AssetManifest | [keyof AssetManifest, string]>,
): Promise<Texture[]> {
  const promises = keys.map((k) => {
    if (Array.isArray(k)) {
      return loadAsset(k[0], k[1])
    }
    return loadAsset(k)
  })
  return Promise.all(promises)
}

export function getTexture(
  key: keyof AssetManifest | string,
  subKey?: string,
): Texture | undefined {
  const cacheKey = subKey ? `${key}.${subKey}` : key
  return loadedTextures.get(cacheKey)
}

export function hasTexture(key: keyof AssetManifest | string, subKey?: string): boolean {
  const cacheKey = subKey ? `${key}.${subKey}` : key
  return loadedTextures.has(cacheKey)
}

export function releaseAsset(key: keyof AssetManifest | string, subKey?: string): void {
  const cacheKey = subKey ? `${key}.${subKey}` : key
  const texture = loadedTextures.get(cacheKey)
  if (texture && texture !== Texture.WHITE) {
    texture.destroy(true)
    loadedTextures.delete(cacheKey)
  }
}

export function releaseAllAssets(): void {
  for (const [, texture] of loadedTextures) {
    if (texture !== Texture.WHITE) {
      texture.destroy(true)
    }
  }
  loadedTextures.clear()
  Assets.reset()
}

export async function preloadSceneAssets(
  scene: 'sea' | 'harbor' | 'squero' | 'market' | 'title',
): Promise<void> {
  const sceneAssets: Record<string, Array<keyof AssetManifest | [keyof AssetManifest, string]>> = {
    sea: [
      ['ui', 'boat'],
      ['ui', 'boatStorm'],
      ['ui', 'boatPaired1'],
      ['ui', 'boatPaired2'],
      ['particles', 'bubble'],
      ['particles', 'foam'],
      ['particles', 'spray'],
      ['particles', 'splash'],
      ['displacement', 'water'],
      ['displacement', 'storm'],
      ['weather', 'fog'],
    ],
    harbor: [
      ['ui', 'harborNight1'],
      ['ui', 'harborNight2'],
      ['ui', 'harborNight3'],
      ['particles', 'bubble'],
      ['displacement', 'water'],
    ],
    squero: [
      ['ui', 'squero'],
      ['particles', 'spark'],
      ['particles', 'dust'],
    ],
    market: [
      ['ui', 'market1'],
      ['ui', 'market2'],
      ['particles', 'dust'],
    ],
    title: [
      ['ui', 'titleHero'],
      ['particles', 'dust'],
    ],
  }

  const assets = sceneAssets[scene] || []
  await loadAssets(assets)
}
