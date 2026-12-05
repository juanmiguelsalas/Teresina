/**
 * Procedural CanvasTexture for the Bragozzo's traditional Romagna lugsail.
 *
 * Paints the player's SailDesign (base color, pattern, heraldic symbol, and
 * optional monogram) onto a 256x256 offscreen canvas so the 3D sail mirrors
 * every Sail Studio edit in real time.
 */

import * as THREE from 'three'
import type { SailColorName, SailDesign, SailPattern, SailSymbol } from '../core/types.js'

const TEX_SIZE = 256

const SAIL_HEX: Record<SailColorName, string> = {
  ochre: '#C8902E',
  brick_red: '#9E3B26',
  pitch_black: '#24201C',
  salt_white: '#EFE8DA',
  adriatic_blue: '#2F5D7C',
  sail_blue: '#3E6E86',
  synthetic_red: '#D2362A',
  synthetic_orange: '#E07A22',
  synthetic_green: '#3F7F4A',
}

export function sailColorHex(name: SailColorName): string {
  return SAIL_HEX[name] ?? SAIL_HEX.ochre
}

function drawPattern(ctx: CanvasRenderingContext2D, pattern: SailPattern, color: string): void {
  if (pattern === 'none') {
    return
  }

  ctx.fillStyle = color
  const s = TEX_SIZE

  switch (pattern) {
    case 'bands_2':
      ctx.fillRect(0, s * 0.2, s, s * 0.18)
      ctx.fillRect(0, s * 0.62, s, s * 0.18)
      return
    case 'bands_3':
      ctx.fillRect(0, s * 0.12, s, s * 0.14)
      ctx.fillRect(0, s * 0.43, s, s * 0.14)
      ctx.fillRect(0, s * 0.74, s, s * 0.14)
      return
    case 'vertical_split':
      ctx.fillRect(s * 0.5, 0, s * 0.5, s)
      return
    case 'diagonal':
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(s, 0)
      ctx.lineTo(0, s)
      ctx.closePath()
      ctx.fill()
      return
    case 'quarters':
      ctx.fillRect(0, 0, s * 0.5, s * 0.5)
      ctx.fillRect(s * 0.5, s * 0.5, s * 0.5, s * 0.5)
      return
    case 'border':
      ctx.strokeStyle = color
      ctx.lineWidth = s * 0.1
      ctx.strokeRect(s * 0.05, s * 0.05, s * 0.9, s * 0.9)
      return
  }
}

function drawSymbol(
  ctx: CanvasRenderingContext2D,
  symbol: SailSymbol,
  color: string,
  yRatio: number,
  monogram?: string,
): void {
  const cx = TEX_SIZE * 0.5
  const cy = TEX_SIZE * yRatio
  const r = TEX_SIZE * 0.16

  ctx.save()
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineWidth = 8
  ctx.lineCap = 'round'

  switch (symbol) {
    case 'cross':
      ctx.fillRect(cx - r * 0.18, cy - r, r * 0.36, r * 2)
      ctx.fillRect(cx - r * 0.85, cy - r * 0.18, r * 1.7, r * 0.36)
      break
    case 'star':
    case 'pentacle':
      drawStar(ctx, cx, cy, 5, r, r * 0.42, symbol === 'pentacle')
      break
    case 'sun_wheel':
      ctx.beginPath()
      ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2)
      ctx.stroke()
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.65)
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
        ctx.stroke()
      }
      break
    case 'moon': {
      const off = document.createElement('canvas')
      off.width = TEX_SIZE
      off.height = TEX_SIZE
      const octx = off.getContext('2d')
      if (octx) {
        octx.fillStyle = color
        octx.beginPath()
        octx.arc(cx, cy, r * 0.85, 0, Math.PI * 2)
        octx.fill()
        octx.globalCompositeOperation = 'destination-out'
        octx.beginPath()
        octx.arc(cx + r * 0.38, cy - r * 0.1, r * 0.72, 0, Math.PI * 2)
        octx.fill()
        ctx.drawImage(off, 0, 0)
      }
      break
    }
    case 'heart':
      ctx.beginPath()
      ctx.moveTo(cx, cy + r * 0.75)
      ctx.bezierCurveTo(cx - r * 1.1, cy, cx - r * 0.6, cy - r * 0.9, cx, cy - r * 0.3)
      ctx.bezierCurveTo(cx + r * 0.6, cy - r * 0.9, cx + r * 1.1, cy, cx, cy + r * 0.75)
      ctx.fill()
      break
    case 'anchor':
      ctx.beginPath()
      ctx.moveTo(cx, cy - r * 0.8)
      ctx.lineTo(cx, cy + r * 0.8)
      ctx.moveTo(cx - r * 0.45, cy - r * 0.4)
      ctx.lineTo(cx + r * 0.45, cy - r * 0.4)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx, cy + r * 0.2, r * 0.65, 0.2, Math.PI - 0.2)
      ctx.stroke()
      break
    case 'oculus':
      ctx.beginPath()
      ctx.ellipse(cx, cy, r, r * 0.55, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx, cy, r * 0.28, 0, Math.PI * 2)
      ctx.fill()
      break
    case 'fish':
      ctx.beginPath()
      ctx.ellipse(cx - r * 0.15, cy, r * 0.75, r * 0.4, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(cx + r * 0.5, cy)
      ctx.lineTo(cx + r, cy - r * 0.45)
      ctx.lineTo(cx + r, cy + r * 0.45)
      ctx.closePath()
      ctx.fill()
      break
    case 'initials':
      ctx.font = 'bold 56px Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText((monogram || 'T').slice(0, 3).toUpperCase(), cx, cy)
      break
  }

  ctx.restore()
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  points: number,
  outerR: number,
  innerR: number,
  strokeOnly: boolean,
): void {
  ctx.beginPath()

  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? outerR : innerR
    const angle = (i * Math.PI) / points - Math.PI / 2
    const x = cx + Math.cos(angle) * rad
    const y = cy + Math.sin(angle) * rad

    if (i === 0) {
      ctx.moveTo(x, y)
    } else {
      ctx.lineTo(x, y)
    }
  }

  ctx.closePath()
  if (strokeOnly) {
    ctx.stroke()
  } else {
    ctx.fill()
  }
}

/** Paint a SailDesign onto a CanvasTexture. Returns null if 2D canvas is unavailable. */
export function buildSailTexture(design: SailDesign): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') {
    return null
  }

  const canvas = document.createElement('canvas')
  canvas.width = TEX_SIZE
  canvas.height = TEX_SIZE

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return null
  }

  ctx.fillStyle = sailColorHex(design.baseColor)
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE)

  drawPattern(ctx, design.pattern, sailColorHex(design.patternColor))

  const yMap = { upper: 0.34, center: 0.5, lower: 0.66 } as const
  const yRatio = yMap[design.symbolPosition] ?? 0.5

  drawSymbol(ctx, design.symbol, sailColorHex(design.symbolColor), yRatio, design.monogram)

  // Subtle vertical canvas seam lines so the sail reads as stitched cloth.
  ctx.strokeStyle = 'rgba(30, 27, 24, 0.14)'
  ctx.lineWidth = 2
  for (let x = 42; x < TEX_SIZE; x += 42) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, TEX_SIZE)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true

  return tex
}
