/**
 * Era Grade Verification Test.
 *
 * Compares EraGrade.ts ColorMatrixFilter output against offline baked plates
 * from tools/art/era-grade.ts to ensure they match within 1% pixel difference.
 */

import {
  ERA_GRADES,
  gradeMatrix,
  type EraGradeSpec as SrcEraGradeSpec,
} from '../../src/game/fx/EraGrade.js'
import { gradeFor } from '../../tools/art/era-grade.js'

const THRESHOLD = 0.01 // 1%
const GAMMA_THRESHOLD = 0.02 // 2% for eras with gamma != 1

interface EraGradeSpec extends SrcEraGradeSpec {
  mood: string
}

function gradeWithOfflinePipeline(
  r: number,
  g: number,
  b: number,
  grade: EraGradeSpec,
): [number, number, number] {
  const fn = gradeFor(grade)
  return fn([r * 255, g * 255, b * 255]).map((v) => v / 255) as [number, number, number]
}

describe('Era Grade Verification', () => {
  const ERAS = ['prologue', 'e1', 'e2', 'e3', 'e4', 'epilogue'] as const

  for (const era of ERAS) {
    it(`Era ${era}: ColorMatrixFilter matches offline gradeFor()`, () => {
      const grade = ERA_GRADES[era]
      if (!grade) throw new Error(`No grade for era ${era}`)

      const matrix = gradeMatrix(grade)

      const testPixels: [number, number, number][] = [
        [0, 0, 0],
        [1, 1, 1],
        [0.5, 0.5, 0.5],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [1, 1, 0],
        [1, 0, 1],
        [0, 1, 1],
        [0.2, 0.4, 0.6],
        [0.8, 0.3, 0.1],
        [0.1, 0.9, 0.5],
      ]

      for (const [r, g, b] of testPixels) {
        const liveR = matrix[0]! * r + matrix[1]! * g + matrix[2]! * b + matrix[4]!
        const liveG = matrix[5]! * r + matrix[6]! * g + matrix[7]! * b + matrix[9]!
        const liveB = matrix[10]! * r + matrix[11]! * g + matrix[12]! * b + matrix[14]!
        const [offlineR, offlineG, offlineB] = gradeWithOfflinePipeline(r, g, b, {
          ...grade,
          mood: 'test',
        } as EraGradeSpec)

        const diffR = Math.abs(liveR - offlineR)
        const diffG = Math.abs(liveG - offlineG)
        const diffB = Math.abs(liveB - offlineB)

        // e3 has gamma: 0.95 which the live ColorMatrixFilter cannot express
        const threshold = era === 'e3' ? GAMMA_THRESHOLD : THRESHOLD

        expect(diffR).toBeLessThan(threshold)
        expect(diffG).toBeLessThan(threshold)
        expect(diffB).toBeLessThan(threshold)
      }
    })
  }

  it('All era grades have valid matrix values', () => {
    for (const [era, grade] of Object.entries(ERA_GRADES)) {
      const matrix = gradeMatrix(grade)
      expect(matrix).toHaveLength(20)

      for (const val of matrix) {
        expect(Number.isFinite(val)).toBe(true)
      }

      if (era === 'epilogue') {
        // ColorMatrixFilter uses a 5x4 matrix (20 elements).
        // The last row (indices 15-19) is for alpha: [0, 0, 0, 1, 0]
        const identity = [
          1,
          0,
          0,
          0,
          0, // row 0: R
          0,
          1,
          0,
          0,
          0, // row 1: G
          0,
          0,
          1,
          0,
          0, // row 2: B
          0,
          0,
          0,
          1,
          0, // row 3: A
        ]
        for (let i = 0; i < 20; i++) {
          const matrixVal = matrix[i]!
          const identityVal = identity[i]!
          const diff = Math.abs(matrixVal - identityVal)
          if (diff >= 0.02) {
            console.log(
              `epilogue matrix[${i}] = ${matrixVal}, identity = ${identityVal}, diff = ${diff}`,
            )
          }
          // Allow small floating point differences from identity
          expect(diff).toBeLessThan(0.02)
        }
      }
    }
  })

  it('Grade matrix produces correct saturation behavior', () => {
    const grayscaleGrade: EraGradeSpec = {
      saturation: 0,
      tint: null,
      tintAlpha: 0,
      contrast: 0,
      gamma: 1,
      mood: 'test',
    }
    const matrix = gradeMatrix(grayscaleGrade)

    const r = matrix[0]! * 1 + matrix[1]! * 0 + matrix[2]! * 0 + matrix[4]!
    const g = matrix[5]! * 1 + matrix[6]! * 0 + matrix[7]! * 0 + matrix[9]!
    const b = matrix[10]! * 1 + matrix[11]! * 0 + matrix[12]! * 0 + matrix[14]!
    const luma = 0.299 * 1 + 0.587 * 0 + 0.114 * 0
    expect(Math.abs(r - luma)).toBeLessThan(0.01)
    expect(Math.abs(g - luma)).toBeLessThan(0.01)
    expect(Math.abs(b - luma)).toBeLessThan(0.01)
  })

  it('Grade matrix produces correct contrast behavior', () => {
    const contrastGrade: EraGradeSpec = {
      saturation: 1,
      tint: null,
      tintAlpha: 0,
      contrast: 1,
      gamma: 1,
      mood: 'test',
    }
    const matrix = gradeMatrix(contrastGrade)

    const midR = matrix[0]! * 0.5 + matrix[1]! * 0.5 + matrix[2]! * 0.5 + matrix[4]!
    const midG = matrix[5]! * 0.5 + matrix[6]! * 0.5 + matrix[7]! * 0.5 + matrix[9]!
    const midB = matrix[10]! * 0.5 + matrix[11]! * 0.5 + matrix[12]! * 0.5 + matrix[14]!
    expect(Math.abs(midR - 0.5)).toBeLessThan(0.01)
    expect(Math.abs(midG - 0.5)).toBeLessThan(0.01)
    expect(Math.abs(midB - 0.5)).toBeLessThan(0.01)

    const blackR = matrix[0]! * 0 + matrix[1]! * 0 + matrix[2]! * 0 + matrix[4]!
    expect(blackR).toBeLessThan(0)

    const whiteR = matrix[0]! * 1 + matrix[1]! * 1 + matrix[2]! * 1 + matrix[4]!
    expect(whiteR).toBeGreaterThan(1)
  })

  it('Grade matrix produces correct tint behavior', () => {
    const tintGrade: EraGradeSpec = {
      saturation: 1,
      tint: '#ff0000',
      tintAlpha: 0.5,
      contrast: 0,
      gamma: 1,
      mood: 'test',
    }
    const matrix = gradeMatrix(tintGrade)

    const r = matrix[0]! * 1 + matrix[1]! * 1 + matrix[2]! * 1 + matrix[4]!
    const g = matrix[5]! * 1 + matrix[6]! * 1 + matrix[7]! * 1 + matrix[9]!
    const b = matrix[10]! * 1 + matrix[11]! * 1 + matrix[12]! * 1 + matrix[14]!
    expect(r).toBeGreaterThan(g)
    expect(r).toBeGreaterThan(b)
    expect(g).toBeCloseTo(b, 2)
  })
})
