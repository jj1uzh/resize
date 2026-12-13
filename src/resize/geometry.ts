import type { Dimensions, DragMode, PixelRect, Point, RotationAngle } from './types'

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function clientPointToImagePoint(
  clientX: number,
  clientY: number,
  displayRect: { left: number; top: number; width: number; height: number },
  imageSize: Dimensions,
): Point {
  if (displayRect.width <= 0 || displayRect.height <= 0) {
    return { x: 0, y: 0 }
  }
  const relX = clamp(clientX - displayRect.left, 0, displayRect.width)
  const relY = clamp(clientY - displayRect.top, 0, displayRect.height)

  return {
    x: clamp(Math.round((relX / displayRect.width) * imageSize.width), 0, imageSize.width),
    y: clamp(Math.round((relY / displayRect.height) * imageSize.height), 0, imageSize.height),
  }
}

export function clampRectToBounds(rect: PixelRect, bounds: Dimensions): PixelRect | null {
  const x1 = clamp(Math.round(rect.x), 0, bounds.width)
  const y1 = clamp(Math.round(rect.y), 0, bounds.height)
  const x2 = clamp(Math.round(rect.x + rect.width), 0, bounds.width)
  const y2 = clamp(Math.round(rect.y + rect.height), 0, bounds.height)

  const width = x2 - x1
  const height = y2 - y1
  if (width < 1 || height < 1) {
    return null
  }
  return { x: x1, y: y1, width, height }
}

export function selectionFromPoints(a: Point, b: Point, bounds?: Dimensions): PixelRect | null {
  const x1 = Math.min(a.x, b.x)
  const y1 = Math.min(a.y, b.y)
  const x2 = Math.max(a.x, b.x)
  const y2 = Math.max(a.y, b.y)

  const rect: PixelRect = {
    x: x1,
    y: y1,
    width: x2 - x1,
    height: y2 - y1,
  }

  if (bounds) {
    return clampRectToBounds(rect, bounds)
  }

  return rect.width >= 1 && rect.height >= 1 ? rect : null
}

export function computeDraggedSelection({
  mode,
  startPoint,
  currentPoint,
  initialSelection,
  imageSize,
}: {
  mode: DragMode
  startPoint: Point
  currentPoint: Point
  initialSelection: PixelRect | null
  imageSize: Dimensions
}): PixelRect | null {
  if (mode === 'create' || !initialSelection) {
    return selectionFromPoints(startPoint, currentPoint, imageSize)
  }

  if (mode === 'move') {
    const dx = currentPoint.x - startPoint.x
    const dy = currentPoint.y - startPoint.y
    const maxX = Math.max(0, imageSize.width - initialSelection.width)
    const maxY = Math.max(0, imageSize.height - initialSelection.height)
    return {
      x: clamp(initialSelection.x + dx, 0, maxX),
      y: clamp(initialSelection.y + dy, 0, maxY),
      width: initialSelection.width,
      height: initialSelection.height,
    }
  }

  const left = initialSelection.x
  const top = initialSelection.y
  const right = initialSelection.x + initialSelection.width
  const bottom = initialSelection.y + initialSelection.height

  switch (mode) {
    case 'nw':
      return selectionFromPoints({ x: right, y: bottom }, currentPoint, imageSize)
    case 'ne':
      return selectionFromPoints({ x: left, y: bottom }, currentPoint, imageSize)
    case 'sw':
      return selectionFromPoints({ x: right, y: top }, currentPoint, imageSize)
    case 'se':
      return selectionFromPoints({ x: left, y: top }, currentPoint, imageSize)
    case 'n':
      return selectionFromPoints(
        { x: left, y: bottom },
        { x: right, y: currentPoint.y },
        imageSize,
      )
    case 's':
      return selectionFromPoints(
        { x: left, y: top },
        { x: right, y: currentPoint.y },
        imageSize,
      )
    case 'w':
      return selectionFromPoints(
        { x: right, y: top },
        { x: currentPoint.x, y: bottom },
        imageSize,
      )
    case 'e':
      return selectionFromPoints(
        { x: left, y: top },
        { x: currentPoint.x, y: bottom },
        imageSize,
      )
  }
}

export function computeProportionalHeight(newWidth: number, baseSize: Dimensions): number {
  if (baseSize.width <= 0 || baseSize.height <= 0) {
    return Math.max(1, Math.round(newWidth))
  }
  return Math.max(1, Math.round((newWidth * baseSize.height) / baseSize.width))
}

export function computeProportionalWidth(newHeight: number, baseSize: Dimensions): number {
  if (baseSize.width <= 0 || baseSize.height <= 0) {
    return Math.max(1, Math.round(newHeight))
  }
  return Math.max(1, Math.round((newHeight * baseSize.width) / baseSize.height))
}

export function getRotatedDimensions(size: Dimensions, rotation: RotationAngle): Dimensions {
  if (rotation % 180 === 0) {
    return { width: size.width, height: size.height }
  }
  return { width: size.height, height: size.width }
}

export function rotateAngle(current: RotationAngle, delta: 90 | -90): RotationAngle {
  return (((current + delta) % 360 + 360) % 360) as RotationAngle
}
