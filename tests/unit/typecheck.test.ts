import { execSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

describe('TypeScript compiler checks', () => {
  it('passes tsc --noEmit without errors', () => {
    expect(() => {
      execSync('npx tsc --noEmit', { stdio: 'pipe' })
    }).not.toThrow()
  })
})
