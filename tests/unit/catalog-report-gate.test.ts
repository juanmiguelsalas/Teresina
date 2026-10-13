/**
 * The report cannot be merged stale.
 *
 * `catalog-coverage.test.ts` proves the file on disk and the generator agree —
 * but only inside the run it belongs to, and only where somebody runs it. This
 * file is the other half: that the barrier around it exists and still points at
 * the same check. It is small on purpose, and so is what it protects, but all of
 * it fails silently: a deleted hook, a `prepare` that stopped installing it, or
 * a CI step dropped in a refactor leave every other file in the repository green.
 *
 * What it cannot do is prove the barrier *works* — that is what running the
 * commands does. It was verified by hand, in both directions: the check fails on
 * a report edited by hand and passes again once the generator rewrites it.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const read = (path: string): string => readFileSync(join(root, path), 'utf8')

/** The check the hook and the CI step both have to be running. */
const CHECK = 'catalog:coverage:check'
const HOOK = '.githooks/pre-push'

describe('the gate that keeps the coverage report current', () => {
  it('has an executable pre-push hook, and git is told where it lives', () => {
    const hook = join(root, HOOK)

    expect(
      statSync(hook).mode & 0o111,
      `${HOOK} is not executable, so git would ignore it`,
    ).toBeGreaterThan(0)
    expect(read(HOOK), `${HOOK} does not run the report check`).toContain(CHECK)
    // `core.hooksPath` is the only thing that makes git read a hook outside
    // `.git/hooks`, which is not versioned: the install path has to stay.
    expect(read('package.json')).toContain('core.hooksPath .githooks')
  })

  it('keeps the check the hook and CI call a real one', () => {
    const { scripts } = JSON.parse(read('package.json')) as {
      scripts: Record<string, string | undefined>
    }

    expect(scripts[CHECK], `${CHECK} is not a script any more`).toBeDefined()
    expect(scripts[CHECK], `${CHECK} no longer checks the report`).toContain('--check')
    expect(scripts.prepare, 'prepare does not install the hooks').toContain('hooks:install')
    expect(scripts['hooks:install'], 'hooks:install does not point git at .githooks').toContain(
      'core.hooksPath',
    )
  })

  it('runs the check in CI, on the events that decide a merge', () => {
    const workflow = read('.github/workflows/ci.yml')

    expect(workflow, 'CI does not run the report check').toContain(`npm run ${CHECK}`)
    expect(workflow, 'the workflow no longer runs on pull requests').toMatch(/^\s*pull_request:/m)
    expect(workflow, 'the workflow no longer runs on pushes').toMatch(/^\s*push:/m)
  })

  it('runs, and passes with the report in date', () => {
    // The wiring above says the barrier is there; this says it is not broken —
    // and it is the same command CI runs, so a drift between the two shows up
    // here rather than on somebody's push.
    const output = execFileSync('sh', [join(root, HOOK)], { encoding: 'utf8' })

    expect(output).toContain('al día')
  })
})
