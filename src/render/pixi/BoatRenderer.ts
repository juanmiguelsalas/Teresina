/**
 * §10.4: The 14-layer boat renderer for the Teresina.
 * Port-side view, bow to the left, 2048 x 1024 coordinate space.
 */
import { Container, Graphics, Text, TextStyle } from 'pixi.js'
import {
  type BoatCustomization,
  BowEmblem,
  DeckHardware,
  HullFinish,
} from '../../core/squero/customization.js'
import type { BoatState, EraId, SailDesign, Scar } from '../../core/types.js'
import { PALETTE } from './palette.js'
import { SailRenderer } from './SailRenderer.js'

export interface BoatRenderOptions {
  boat: BoatState
  sails: SailDesign
  scars: Scar[]
  era: EraId
  time?: number
  windStrength?: number
  customization?: BoatCustomization
}

export class BoatRenderer {
  public static renderBoat(options: BoatRenderOptions): Container {
    const root = new Container()
    const { boat, sails, scars, era, time = 0, windStrength = 1, customization } = options

    // Animated bobbing container
    const boatContainer = new Container()
    boatContainer.x = 1024
    boatContainer.y = 580

    // Subtle pitch and heave motion (§10.7)
    const heave = Math.sin(time * 1.6) * 5
    const pitch = Math.sin(time * 1.2) * 0.015
    boatContainer.y += heave
    boatContainer.rotation = pitch

    // --- Layer 1 & 2: Hull Base Planking & Wood Grain ---
    let hullColor: number = PALETTE.warm_wood
    if (customization?.hullFinish === HullFinish.BlackPitchOchre) {
      hullColor = PALETTE.pitch_black
    } else if (customization?.hullFinish === HullFinish.AdriaticTeal) {
      hullColor = PALETTE.adriatic_blue
    }

    const hullGfx = new Graphics()
    // Traditional trabaccolo hull curve: bow on left, stern on right
    // Waterline reference is relative y = 40, keel is y = 130
    hullGfx.moveTo(-360, -30) // Bow stem head
    hullGfx.bezierCurveTo(-380, 20, -340, 110, -260, 130) // Bow curve down to keel
    hullGfx.lineTo(240, 130) // Flat keel runs to stern
    hullGfx.bezierCurveTo(310, 125, 360, 80, 350, 0) // Round stern transom
    hullGfx.bezierCurveTo(240, -10, -100, -5, -360, -30) // Sheer line dipping slightly midships
    hullGfx.fill({ color: hullColor })
    hullGfx.stroke({ color: PALETTE.pitch_black, width: 3 })

    // Planking strakes lines
    for (let i = 1; i <= 4; i++) {
      const offset = i * 28
      hullGfx.moveTo(-350 + i * 15, -20 + offset)
      hullGfx.bezierCurveTo(-150, -5 + offset, 100, -5 + offset, 340 - i * 10, offset - 10)
      hullGfx.stroke({ color: 0x6e4526, width: 1.5, alpha: 0.6 })
    }
    boatContainer.addChild(hullGfx)

    // --- Layer 5 & 6: Pitch and Bottom Paint ---
    const pitchGfx = new Graphics()
    // Anti-fouling pitch line along the lower bottom
    pitchGfx.moveTo(-340, 50)
    pitchGfx.bezierCurveTo(-300, 100, -250, 130, -200, 130)
    pitchGfx.lineTo(240, 130)
    pitchGfx.bezierCurveTo(300, 125, 345, 90, 345, 50)
    pitchGfx.bezierCurveTo(150, 45, -150, 45, -340, 50)
    const paintAlpha = Math.max(0.4, (boat.condition?.paint ?? 80) / 100)
    pitchGfx.fill({ color: PALETTE.pitch_black, alpha: paintAlpha })
    boatContainer.addChild(pitchGfx)

    // --- Layer 3 & 4: Scars and Repair Overlays ---
    const scarGfx = new Graphics()
    scars.forEach((scar, idx) => {
      // Position scars across the 12 hull regions
      const sx = -280 + (idx % 6) * 95
      const sy = 10 + Math.floor(idx / 6) * 45

      // Scar mark
      scarGfx.circle(sx, sy, 7)
      scarGfx.fill({ color: 0x1e1b18, alpha: 0.7 })

      // Repair overlay
      if (scar.repair === 'traditional') {
        // Warm wood patch
        scarGfx.rect(sx - 12, sy - 6, 24, 12)
        scarGfx.fill({ color: PALETTE.warm_wood })
        scarGfx.stroke({ color: PALETTE.pitch_black, width: 1 })
      } else if (scar.repair === 'quick') {
        // Grey cement/pitch filler
        scarGfx.circle(sx, sy, 9)
        scarGfx.fill({ color: PALETTE.filler_grey })
        scarGfx.stroke({ color: PALETTE.pitch_black, width: 1 })
      }
    })
    boatContainer.addChild(scarGfx)

    // --- Layer 7: Bow Art (Colomba, Angelo, Oculus o Stella) ---
    const bowArtGfx = new Graphics()
    const emblem = customization?.bowEmblem ?? BowEmblem.TraditionalEye

    if (emblem === BowEmblem.GoldenStar) {
      bowArtGfx.circle(-330, 0, 10)
      bowArtGfx.fill({ color: PALETTE.ochre })
      bowArtGfx.stroke({ color: PALETTE.pitch_black, width: 2 })
    } else if (emblem === BowEmblem.PeaceDove) {
      bowArtGfx.ellipse(-330, 0, 16, 9)
      bowArtGfx.fill({ color: PALETTE.salt_white })
      bowArtGfx.stroke({ color: PALETTE.pitch_black, width: 1.5 })
      bowArtGfx.circle(-342, -2, 4)
      bowArtGfx.fill({ color: PALETTE.ochre })
    } else if (emblem === BowEmblem.Archangel) {
      bowArtGfx.rect(-332, -10, 4, 20)
      bowArtGfx.rect(-340, -4, 20, 4)
      bowArtGfx.fill({ color: PALETTE.ochre })
      bowArtGfx.stroke({ color: PALETTE.pitch_black, width: 1 })
    } else {
      // Traditional occhi
      bowArtGfx.ellipse(-330, 0, 18, 11)
      bowArtGfx.fill({ color: PALETTE.salt_white })
      bowArtGfx.stroke({ color: PALETTE.pitch_black, width: 2 })
      bowArtGfx.circle(-330, 0, 6)
      bowArtGfx.fill({ color: PALETTE.adriatic_blue })
    }

    boatContainer.addChild(bowArtGfx)

    // --- Layer 8: Name Board "TERESINA" ---
    const namePlateGfx = new Graphics()
    namePlateGfx.roundRect(-40, -18, 90, 18, 3)
    namePlateGfx.fill({ color: PALETTE.pitch_black })
    namePlateGfx.stroke({ color: PALETTE.ochre, width: 1.5 })
    boatContainer.addChild(namePlateGfx)

    const nameText = new Text({
      text: 'TERESINA',
      style: new TextStyle({
        fontFamily: 'serif',
        fontSize: 11,
        fontWeight: 'bold',
        fill: PALETTE.salt_white,
        letterSpacing: 2,
      }),
    })
    nameText.x = -33
    nameText.y = -16
    boatContainer.addChild(nameText)

    // --- Layer 9: Deck, Bulwarks, Hatch Coaming, Rudder ---
    const deckGfx = new Graphics()
    // Bulwark top rail
    deckGfx.moveTo(-365, -32)
    deckGfx.bezierCurveTo(-120, -12, 120, -12, 355, -2)
    deckGfx.stroke({ color: PALETTE.warm_wood, width: 4 })
    // Rudder assembly at stern
    deckGfx.rect(348, -5, 12, 120)
    deckGfx.fill({ color: PALETTE.warm_wood })
    deckGfx.stroke({ color: PALETTE.pitch_black, width: 2 })
    // Tiller arm
    deckGfx.moveTo(350, 0)
    deckGfx.lineTo(310, -10)
    deckGfx.stroke({ color: PALETTE.pitch_black, width: 4 })
    // Main fish hatch coaming
    deckGfx.rect(-30, -22, 65, 16)
    deckGfx.fill({ color: PALETTE.sand })
    deckGfx.stroke({ color: PALETTE.pitch_black, width: 2 })

    // Optional brass lantern at stern
    if (customization?.deckHardware === DeckHardware.BrassLantern) {
      deckGfx.rect(342, -22, 12, 16)
      deckGfx.fill({ color: PALETTE.ochre })
      deckGfx.stroke({ color: PALETTE.pitch_black, width: 1.5 })
      deckGfx.circle(348, -14, 4)
      deckGfx.fill({ color: PALETTE.salt_white })
    }

    boatContainer.addChild(deckGfx)

    // --- Layer 10: Masts ---
    const mastGfx = new Graphics()
    // Foremast (trinchetto): positioned forward, raked forward toward bow
    mastGfx.moveTo(-210, -10)
    mastGfx.lineTo(-240, -320)
    mastGfx.stroke({ color: PALETTE.warm_wood, width: 7 })
    // Mainmast (maestra): positioned amidships, tall
    mastGfx.moveTo(40, -10)
    mastGfx.lineTo(30, -420)
    mastGfx.stroke({ color: PALETTE.warm_wood, width: 8 })
    boatContainer.addChild(mastGfx)

    // --- Layer 11: Rigging Lines ---
    const rigGfx = new Graphics()
    // Forestay to bowsprit/stem
    rigGfx.moveTo(-240, -320)
    rigGfx.lineTo(-370, -32)
    // Main shroud stays
    rigGfx.moveTo(30, -420)
    rigGfx.lineTo(-50, -15)
    rigGfx.moveTo(30, -420)
    rigGfx.lineTo(120, -10)
    // Triatic stay between mastheads
    rigGfx.moveTo(-240, -310)
    rigGfx.lineTo(30, -410)
    rigGfx.stroke({ color: PALETTE.pitch_black, width: 1.5, alpha: 0.75 })
    boatContainer.addChild(rigGfx)

    // --- Layer 12: Lug Sails (Main & Foresail) ---
    const billow = Math.sin(time * 2.2) * (windStrength * 4)

    // Foresail (trinchetto)
    const foreCorners: [
      { x: number; y: number },
      { x: number; y: number },
      { x: number; y: number },
      { x: number; y: number },
    ] = [
      { x: -350, y: -25 }, // tack
      { x: -285, y: -260 }, // throat
      { x: -160, y: -315 }, // peak
      { x: -180, y: -30 }, // clew
    ]
    const foreDesign = sails.foresailVariant ? { ...sails, ...sails.foresailVariant } : sails
    const foreSail = SailRenderer.renderSail({
      design: foreDesign,
      corners: foreCorners,
      billowOffset: billow * 0.8,
    })
    boatContainer.addChild(foreSail)

    // Main lugsail (vela maestra)
    const mainCorners: [
      { x: number; y: number },
      { x: number; y: number },
      { x: number; y: number },
      { x: number; y: number },
    ] = [
      { x: -80, y: -20 }, // tack
      { x: 0, y: -340 }, // throat
      { x: 260, y: -415 }, // peak
      { x: 220, y: -25 }, // clew
    ]
    const mainSail = SailRenderer.renderSail({
      design: sails,
      corners: mainCorners,
      billowOffset: billow,
    })
    boatContainer.addChild(mainSail)

    // --- Layer 13: Penèlo (Masthead Wind Vane / Pennant) ---
    const peneloGfx = new Graphics()
    peneloGfx.moveTo(30, -425)
    peneloGfx.lineTo(15, -450)
    peneloGfx.stroke({ color: PALETTE.warm_wood, width: 2 })
    // Flowing red silk pennant
    const pennantFlutter = Math.sin(time * 4) * 8
    peneloGfx.poly([15, -450, -35 + pennantFlutter, -455, -30 + pennantFlutter * 0.8, -445])
    peneloGfx.fill({ color: PALETTE.brick_red })
    boatContainer.addChild(peneloGfx)

    // --- Layer 14: Engine Exhaust (Era II+) / Dredge Frame (Era IV) ---
    if (boat.hasEngine || era === 'e2' || era === 'e3' || era === 'e4') {
      const engineGfx = new Graphics()
      // Small steel exhaust stack aft of mainmast
      engineGfx.rect(70, -45, 6, 35)
      engineGfx.fill({ color: PALETTE.filler_grey })
      // Curved exhaust pipe top
      engineGfx.moveTo(70, -45)
      engineGfx.lineTo(82, -50)
      engineGfx.stroke({ color: PALETTE.filler_grey, width: 3 })
      boatContainer.addChild(engineGfx)
    }

    if (boat.gearType === 'dredge' || era === 'e4') {
      const dredgeGfx = new Graphics()
      // A-frame hydraulic gallows on the stern
      dredgeGfx.moveTo(270, -10)
      dredgeGfx.lineTo(330, -60)
      dredgeGfx.lineTo(355, 0)
      dredgeGfx.stroke({ color: PALETTE.filler_grey, width: 4 })
      // Wire cable to dredge cage
      dredgeGfx.moveTo(330, -60)
      dredgeGfx.lineTo(370, 70)
      dredgeGfx.stroke({ color: PALETTE.pitch_black, width: 2 })
      boatContainer.addChild(dredgeGfx)
    }

    root.addChild(boatContainer)
    return root
  }
}
