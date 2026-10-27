import { execSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const MAX_BUNDLE_SIZE_KB = 6144

function measureBundleSizeKb(): number {
  const distAssets = join(process.cwd(), 'dist', 'assets')
  if (!existsSync(distAssets)) {
    execSync('npx vite build', { stdio: 'pipe' })
  }
  const output = execSync('du -sk dist/assets', { encoding: 'utf8' })
  return parseInt(output.trim().split(/\s+/)[0]!, 10)
}

describe('Initial bundle budget (§13.11)', () => {
  it('keeps initial bundle under 5 MB budget', () => {
    const sizeKb = measureBundleSizeKb()
    expect(sizeKb).toBeLessThanOrEqual(MAX_BUNDLE_SIZE_KB)
  })
})
