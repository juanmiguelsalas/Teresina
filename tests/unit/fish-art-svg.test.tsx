/**
 * Test suite for FishArtSvg component.
 * Verifies rendering of all 14 Adriatic marine species.
 */

import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { FishArtSvg, FishSvgSize } from '../../src/ui/components/svg/FishArtSvg.js'
import type { SpeciesId } from '../../src/core/types.js'

const ALL_SPECIES: readonly SpeciesId[] = [
  'mixed_fish',
  'anchovy',
  'sardine',
  'cuttlefish',
  'mantis_shrimp',
  'red_mullet',
  'hake',
  'musky_octopus',
  'squid',
  'prawn',
  'sole',
  'turbot',
  'striped_venus',
  'smooth_clam',
]

describe('FishArtSvg Component', () => {
  it.each(ALL_SPECIES)('renders valid SVG for species: %s', (speciesId) => {
    const html = renderToString(<FishArtSvg speciesId={speciesId} size={FishSvgSize.Medium} />)

    expect(html).toContain('<svg')
    expect(html).toContain(`data-species="${speciesId}"`)
    expect(html).toContain('viewBox="0 0 120 60"')
  })

  it('applies custom className and size variations', () => {
    const htmlSm = renderToString(
      <FishArtSvg
        speciesId="red_mullet"
        size={FishSvgSize.Small}
        className="custom-marine-class"
      />,
    )
    expect(htmlSm).toContain('custom-marine-class')
    expect(htmlSm).toContain('w-8 h-4')

    const htmlLg = renderToString(<FishArtSvg speciesId="turbot" size={FishSvgSize.Large} />)
    expect(htmlLg).toContain('w-28 h-14')
  })

  it('renders anatomical details for pelagic, demersal, cephalopod and shellfish species', () => {
    // Anchovy: inferior mouth cleft and protruding snout
    const anchovyHtml = renderToString(<FishArtSvg speciesId="anchovy" />)
    expect(anchovyHtml).toContain('data-part="snout-inferior-mouth"')

    // Sardine: opercular fan grooves and lateral ocelli
    const sardineHtml = renderToString(<FishArtSvg speciesId="sardine" />)
    expect(sardineHtml).toContain('data-part="opercular-striations"')

    // Cuttlefish: cuttlebone mantle, W-pupil eyes and undulating fin skirt
    const cuttlefishHtml = renderToString(<FishArtSvg speciesId="cuttlefish" />)
    expect(cuttlefishHtml).toContain('data-part="w-pupil"')

    // Mantis shrimp: raptorial dactylar spines and paired telson ocelli
    const mantisHtml = renderToString(<FishArtSvg speciesId="mantis_shrimp" />)
    expect(mantisHtml).toContain('data-part="telson-ocelli"')

    // Red mullet: tactile chin barbels and separated spiny dorsals
    const redMulletHtml = renderToString(<FishArtSvg speciesId="red_mullet" />)
    expect(redMulletHtml).toContain('data-part="chin-barbels"')

    // Hake: voracious mouth with sharp teeth and notched 2nd dorsal
    const hakeHtml = renderToString(<FishArtSvg speciesId="hake" />)
    expect(hakeHtml).toContain('data-part="predatory-teeth"')

    // Musky octopus: single-row suckers and curling arms
    const octopusHtml = renderToString(<FishArtSvg speciesId="musky_octopus" />)
    expect(octopusHtml).toContain('data-part="single-row-suckers"')

    // Squid: rhombic fins and tentacular clubs
    const squidHtml = renderToString(<FishArtSvg speciesId="squid" />)
    expect(squidHtml).toContain('data-part="rhombic-fins"')

    // Prawn: serrated rostrum spines and abdominal zebra bands
    const prawnHtml = renderToString(<FishArtSvg speciesId="prawn" />)
    expect(prawnHtml).toContain('data-part="serrated-rostrum"')

    // Sole: dextral eyes, hooked mouth and continuous fringing fins
    const soleHtml = renderToString(<FishArtSvg speciesId="sole" />)
    expect(soleHtml).toContain('data-part="hooked-snout"')

    // Turbot: sinistral eyes and conical bony tubercles
    const turbotHtml = renderToString(<FishArtSvg speciesId="turbot" />)
    expect(turbotHtml).toContain('data-part="bony-tubercles"')

    // Striped venus: concentric cordons and radiating color rays
    const venusHtml = renderToString(<FishArtSvg speciesId="striped_venus" />)
    expect(venusHtml).toContain('data-part="concentric-ridges"')

    // Smooth clam: glossy growth bands and dark dorsal hinge ligament
    const clamHtml = renderToString(<FishArtSvg speciesId="smooth_clam" />)
    expect(clamHtml).toContain('data-part="hinge-ligament"')
  })
})
