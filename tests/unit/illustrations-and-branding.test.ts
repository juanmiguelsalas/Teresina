/**
 * Tests for public illustration assets and unified branding.
 * Asserts static assets exist for Vite and components use new design plates.
 */

import { existsSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AppTab, useGameStore } from '../../src/app/store.js'
import { TopNav } from '../../src/ui/components/TopNav.js'
import { SqueroBlueprint } from '../../src/ui/screens/squero/SqueroBlueprint.js'

const PUBLIC_ILLUSTRATIONS_DIR = join(process.cwd(), 'public', 'assets', 'illustrations')

const EXPECTED_ILLUSTRATIONS = [
  'logo_emblem.svg',
  'bragozzo_teresina_chioggia_1952.webp',
  'portocanale_bellaria_1952.webp',
  'squero_murano_1948.webp',
  'mending_nets_1952.webp',
  'teresina_elevation_profile.webp',
] as const

describe('Public illustrations and branding', () => {
  it('has all illustration assets in public directory for Vite', () => {
    for (const filename of EXPECTED_ILLUSTRATIONS) {
      const filePath = join(PUBLIC_ILLUSTRATIONS_DIR, filename)
      expect(existsSync(filePath)).toBe(true)
    }
  })

  it('renders logo on title screen minimal topnav', () => {
    useGameStore.setState({ activeTab: AppTab.Title })

    const html = renderToString(React.createElement(TopNav))

    expect(html).toContain('/assets/illustrations/logo_emblem.svg')
    expect(html).toContain('TERESINA')
  })

  it('renders elevation plate in squero blueprint instead of old svg drawing', () => {
    const html = renderToString(
      React.createElement(SqueroBlueprint, {
        activePin: null,
        onSelectPin: () => {},
        hullCond: 90,
        sailCond: 90,
        riggingCond: 90,
        gearCond: 90,
      }),
    )

    // Must use new elevation webp plate
    expect(html).toContain('teresina_elevation_profile.webp')

    // Must not contain the old hardcoded SVG boat line drawing viewBox
    expect(html).not.toContain('80 40 760 460')
  })
})
