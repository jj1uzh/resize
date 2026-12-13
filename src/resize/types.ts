export type ImageMimeType = 'image/png' | 'image/jpeg' | 'image/webp'

export type RotationAngle = 0 | 90 | 180 | 270

export interface Dimensions {
  width: number
  height: number
}

export interface Point {
  x: number
  y: number
}

export interface PixelRect {
  x: number
  y: number
  width: number
  height: number
}

export type DragHandle = 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se'

export type DragMode = 'create' | 'move' | DragHandle

export interface ImageAsset {
  source: CanvasImageSource
  width: number
  height: number
  mimeType: ImageMimeType
}

export interface RenderedImage {
  canvas: HTMLCanvasElement
  previewSrc: string
  width: number
  height: number
  mimeType: ImageMimeType
}

export interface TransformParams {
  width: number
  height: number
  keepRatio: boolean
  rotation: RotationAngle
}

export interface EditorSnapshot {
  workingBase: ImageAsset
  transforms: TransformParams
}

export type RegionMutator = (
  source: CanvasImageSource,
  sourceSize: Dimensions,
  region: PixelRect,
  mimeType: ImageMimeType,
) => ImageAsset
