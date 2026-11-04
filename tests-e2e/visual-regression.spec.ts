/**
 * Visual Regression Tests for Teresina.
 *
 * Captures screenshots at 5 key moments (dawn, noon, dusk, night, storm)
 * and compares against baselines using pixelmatch with 0.1% threshold.
 */

import { test, expect } from '@playwright/test'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const BASELINE_DIR = join(__dirname, '../tests/visual/baselines')
const OUTPUT_DIR = join(__dirname, '../tests/visual/output')
const DIFF_DIR = join(__dirname, '../tests/visual/diff')
const THRESHOLD = 0.001 // 0.1%

const SCENES = [
  { name: 'dawn', time: '04:00', era: 'e1' },
  { name: 'noon', time: '12:00', era: 'e2' },
  { name: 'dusk', time: '18:00', era: 'e3' },
  { name: 'night', time: '00:00', era: 'e4' },
  { name: 'storm', time: '14:00', era: 'e2', weather: 'storm' },
]

function ensureDir(dir: string): void {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
}

function compareImages(
  baselinePath: string,
  currentPath: string,
  diffPath: string,
): { passed: boolean; diffPercent: number } {
  const baseline = PNG.sync.read(readFileSync(baselinePath))
  const current = PNG.sync.read(readFileSync(currentPath))

  if (baseline.width !== current.width || baseline.height !== current.height) {
    return { passed: false, diffPercent: 1 }
  }

  const diff = new PNG({ width: baseline.width, height: baseline.height })
  const diffPixels = pixelmatch(
    baseline.data,
    current.data,
    diff.data,
    baseline.width,
    baseline.height,
    {
      threshold: 0.1,
      includeAA: true,
    },
  )

  const diffPercent = diffPixels / (baseline.width * baseline.height)

  if (diffPercent > THRESHOLD) {
    writeFileSync(diffPath, PNG.sync.write(diff))
  }

  return { passed: diffPercent <= THRESHOLD, diffPercent }
}

test.describe('Visual Regression - Scene Moments', () => {
  test.beforeAll(async () => {
    ensureDir(BASELINE_DIR)
    ensureDir(OUTPUT_DIR)
    ensureDir(DIFF_DIR)
  })

  for (const scene of SCENES) {
    test(`Scene: ${scene.name} (${scene.time})`, async ({ page }) => {
      await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })

      await page.waitForFunction(
        () => {
          return (window as Record<string, unknown>).game?.initialized === true
        },
        { timeout: 10000 },
      )

      await page.evaluate((scene) => {
        const game = (window as Record<string, unknown>).game
        if (game) {
          game.setTime(scene.time)
          game.setEra(scene.era)
          if (scene.weather) {
            game.setWeather(scene.weather)
          }
        }
      }, scene)

      await page.waitForTimeout(1000)

      const screenshot = await page.screenshot({ fullPage: false })
      const outputPath = join(OUTPUT_DIR, `${scene.name}.png`)
      writeFileSync(outputPath, screenshot)

      const baselinePath = join(BASELINE_DIR, `${scene.name}.png`)

      if (!existsSync(baselinePath)) {
        writeFileSync(baselinePath, screenshot)
        console.log(`Created baseline: ${baselinePath}`)
        expect(true).toBe(true)
        return
      }

      const diffPath = join(DIFF_DIR, `${scene.name}-diff.png`)
      const { passed, diffPercent } = compareImages(baselinePath, outputPath, diffPath)

      if (!passed) {
        console.log(
          `Visual diff detected for ${scene.name}: ${(diffPercent * 100).toFixed(3)}% (threshold: ${THRESHOLD * 100}%)`,
        )
        console.log(`Baseline: ${baselinePath}`)
        console.log(`Current: ${outputPath}`)
        console.log(`Diff: ${diffPath}`)
      }

      expect(
        passed,
        `Visual regression detected for ${scene.name}: ${(diffPercent * 100).toFixed(3)}% difference`,
      ).toBe(true)
    })
  }
})

test.describe('Visual Regression - Era Grading', () => {
  const ERAS = ['prologue', 'e1', 'e2', 'e3', 'e4', 'epilogue']

  for (const era of ERAS) {
    test(`Era grading: ${era}`, async ({ page }) => {
      await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })

      await page.waitForFunction(
        () => {
          return (window as Record<string, unknown>).game?.initialized === true
        },
        { timeout: 10000 },
      )

      await page.evaluate((era) => {
        const game = (window as Record<string, unknown>).game
        if (game) {
          game.setEra(era)
          game.setTime('12:00')
        }
      }, era)

      await page.waitForTimeout(500)

      const screenshot = await page.screenshot({ fullPage: false })
      const outputPath = join(OUTPUT_DIR, `era-${era}.png`)
      writeFileSync(outputPath, screenshot)

      const baselinePath = join(BASELINE_DIR, `era-${era}.png`)

      if (!existsSync(baselinePath)) {
        writeFileSync(baselinePath, screenshot)
        console.log(`Created era baseline: ${baselinePath}`)
        expect(true).toBe(true)
        return
      }

      const diffPath = join(DIFF_DIR, `era-${era}-diff.png`)
      const { passed, diffPercent } = compareImages(baselinePath, outputPath, diffPath)

      if (!passed) {
        console.log(`Era grading diff for ${era}: ${(diffPercent * 100).toFixed(3)}%`)
      }

      expect(passed, `Era grading regression for ${era}: ${(diffPercent * 100).toFixed(3)}%`).toBe(
        true,
      )
    })
  }
})
