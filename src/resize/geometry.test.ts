import { describe, expect, it } from 'vitest'
import {
  clampRectToBounds,
  clientPointToImagePoint,
  computeDraggedSelection,
  computeProportionalHeight,
  computeProportionalWidth,
  getRotatedDimensions,
  rotateAngle,
  selectionFromPoints,
} from './geometry'

describe('geometry', () => {
  describe('clientPointToImagePoint', () => {
    const displayRect = { left: 100, top: 50, width: 200, height: 100 }
    const imageSize = { width: 400, height: 200 }

    it('maps display coordinates to scaled image pixel coordinates', () => {
      expect(clientPointToImagePoint(150, 75, displayRect, imageSize)).toEqual({
        x: 100,
        y: 50,
      })
    })

    it('clamps points outside display bounds to [0, imageSize]', () => {
      expect(clientPointToImagePoint(20, 10, displayRect, imageSize)).toEqual({
        x: 0,
        y: 0,
      })
      expect(clientPointToImagePoint(450, 300, displayRect, imageSize)).toEqual({
        x: 400,
        y: 200,
      })
    })
  })

  describe('selectionFromPoints', () => {
    const bounds = { width: 400, height: 300 }

    it('supports all four drag directions', () => {
      expect(selectionFromPoints({ x: 10, y: 20 }, { x: 110, y: 120 }, bounds)).toEqual({
        x: 10,
        y: 20,
        width: 100,
        height: 100,
      })
      expect(selectionFromPoints({ x: 110, y: 120 }, { x: 10, y: 20 }, bounds)).toEqual({
        x: 10,
        y: 20,
        width: 100,
        height: 100,
      })
      expect(selectionFromPoints({ x: 110, y: 20 }, { x: 10, y: 120 }, bounds)).toEqual({
        x: 10,
        y: 20,
        width: 100,
        height: 100,
      })
      expect(selectionFromPoints({ x: 10, y: 120 }, { x: 110, y: 20 }, bounds)).toEqual({
        x: 10,
        y: 20,
        width: 100,
        height: 100,
      })
    })

    it('returns null for zero-width or zero-height regions', () => {
      expect(selectionFromPoints({ x: 50, y: 50 }, { x: 50, y: 120 }, bounds)).toBeNull()
      expect(selectionFromPoints({ x: 50, y: 50 }, { x: 120, y: 50 }, bounds)).toBeNull()
    })
  })

  describe('computeDraggedSelection', () => {
    const imageSize = { width: 400, height: 200 }
    const initial = { x: 50, y: 40, width: 100, height: 60 }

    it('creates a selection in create mode', () => {
      expect(
        computeDraggedSelection({
          mode: 'create',
          startPoint: { x: 20, y: 30 },
          currentPoint: { x: 120, y: 90 },
          initialSelection: null,
          imageSize,
        }),
      ).toEqual({ x: 20, y: 30, width: 100, height: 60 })
    })

    it('moves an existing selection while clamping within image bounds', () => {
      expect(
        computeDraggedSelection({
          mode: 'move',
          startPoint: { x: 80, y: 60 },
          currentPoint: { x: 400, y: 200 },
          initialSelection: initial,
          imageSize,
        }),
      ).toEqual({ x: 300, y: 140, width: 100, height: 60 })

      expect(
        computeDraggedSelection({
          mode: 'move',
          startPoint: { x: 80, y: 60 },
          currentPoint: { x: 0, y: 0 },
          initialSelection: initial,
          imageSize,
        }),
      ).toEqual({ x: 0, y: 0, width: 100, height: 60 })
    })

    it('resizes via corner handles and supports dragging past the opposite corner', () => {
      expect(
        computeDraggedSelection({
          mode: 'se',
          startPoint: { x: 150, y: 100 },
          currentPoint: { x: 200, y: 150 },
          initialSelection: initial,
          imageSize,
        }),
      ).toEqual({ x: 50, y: 40, width: 150, height: 110 })

      expect(
        computeDraggedSelection({
          mode: 'se',
          startPoint: { x: 150, y: 100 },
          currentPoint: { x: 20, y: 10 },
          initialSelection: initial,
          imageSize,
        }),
      ).toEqual({ x: 20, y: 10, width: 30, height: 30 })
    })

    it('resizes via edge handles along a single axis', () => {
      expect(
        computeDraggedSelection({
          mode: 'e',
          startPoint: { x: 150, y: 70 },
          currentPoint: { x: 250, y: 180 },
          initialSelection: initial,
          imageSize,
        }),
      ).toEqual({ x: 50, y: 40, width: 200, height: 60 })

      expect(
        computeDraggedSelection({
          mode: 'n',
          startPoint: { x: 100, y: 40 },
          currentPoint: { x: 180, y: 10 },
          initialSelection: initial,
          imageSize,
        }),
      ).toEqual({ x: 50, y: 10, width: 100, height: 90 })
    })
  })

  describe('dimension & rotation helpers', () => {
    it('clamps rects to bounds', () => {
      expect(
        clampRectToBounds({ x: -10, y: 10, width: 50, height: 30 }, { width: 100, height: 100 }),
      ).toEqual({ x: 0, y: 10, width: 40, height: 30 })
    })

    it('computes proportional dimensions rounded to positive integers', () => {
      expect(computeProportionalHeight(200, { width: 400, height: 300 })).toBe(150)
      expect(computeProportionalWidth(150, { width: 400, height: 300 })).toBe(200)
    })

    it('computes rotated dimensions and angle wraparound', () => {
      expect(getRotatedDimensions({ width: 400, height: 200 }, 90)).toEqual({
        width: 200,
        height: 400,
      })
      expect(getRotatedDimensions({ width: 400, height: 200 }, 180)).toEqual({
        width: 400,
        height: 200,
      })
      expect(rotateAngle(0, -90)).toBe(270)
      expect(rotateAngle(270, 90)).toBe(0)
    })
  })
})
