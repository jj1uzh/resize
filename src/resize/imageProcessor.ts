import { clampRectToBounds, getRotatedDimensions } from './geometry'
import type {
  Dimensions,
  ImageAsset,
  ImageMimeType,
  PixelRect,
  RenderedImage,
  TransformParams,
} from './types'

export const SUPPORTED_IMAGE_TYPES: readonly ImageMimeType[] = [
  'image/png',
  'image/jpeg',
  'image/webp',
]

export function isSupportedImageType(type: string): type is ImageMimeType {
  return (SUPPORTED_IMAGE_TYPES as readonly string[]).includes(type)
}

export function getExportQuality(mimeType: ImageMimeType): number | undefined {
  return mimeType === 'image/png' ? undefined : 0.95
}

function safeCanvasToDataUrl(canvas: HTMLCanvasElement, mimeType: ImageMimeType): string {
  try {
    return canvas.toDataURL(mimeType, getExportQuality(mimeType))
  } catch {
    return ''
  }
}

export function canvasToDataUrl(canvas: HTMLCanvasElement, mimeType: ImageMimeType): string {
  return canvas.toDataURL(mimeType, getExportQuality(mimeType))
}

export async function loadImageAssetFromBlob(blob: Blob): Promise<ImageAsset> {
  if (!isSupportedImageType(blob.type)) {
    throw new Error('Not a supported image file (PNG, JPEG, or WebP)')
  }

  const objectUrl = URL.createObjectURL(blob)

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('Failed to decode image'))
      element.src = objectUrl
    })

    const width = img.naturalWidth || img.width
    const height = img.naturalHeight || img.height
    if (width <= 0 || height <= 0) {
      throw new Error('Loaded image has invalid dimensions')
    }

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.drawImage(img, 0, 0, width, height)
      return { source: canvas, width, height, mimeType: blob.type }
    }

    // Fallback when 2D canvas context is unavailable (e.g., unmocked test DOM)
    return { source: img, width, height, mimeType: blob.type }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export function renderTransformsToCanvas(
  base: ImageAsset,
  transforms: TransformParams,
): RenderedImage {
  const targetWidth = Math.max(1, Math.round(transforms.width))
  const targetHeight = Math.max(1, Math.round(transforms.height))
  const outSize = getRotatedDimensions(
    { width: targetWidth, height: targetHeight },
    transforms.rotation,
  )

  const canvas = document.createElement('canvas')
  canvas.width = outSize.width
  canvas.height = outSize.height

  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.translate(outSize.width / 2, outSize.height / 2)
    if (transforms.rotation !== 0) {
      ctx.rotate((transforms.rotation * Math.PI) / 180)
    }
    ctx.drawImage(
      base.source,
      -targetWidth / 2,
      -targetHeight / 2,
      targetWidth,
      targetHeight,
    )
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }

  return {
    canvas,
    previewSrc: safeCanvasToDataUrl(canvas, base.mimeType),
    width: outSize.width,
    height: outSize.height,
    mimeType: base.mimeType,
  }
}

export function cropImageSource(
  source: CanvasImageSource,
  sourceSize: Dimensions,
  region: PixelRect,
  mimeType: ImageMimeType,
): ImageAsset {
  const clamped = clampRectToBounds(region, sourceSize)
  if (!clamped) {
    throw new Error('Crop region is empty or outside the image bounds')
  }

  const canvas = document.createElement('canvas')
  canvas.width = clamped.width
  canvas.height = clamped.height

  const ctx = canvas.getContext('2d')
  ctx?.drawImage(
    source,
    clamped.x,
    clamped.y,
    clamped.width,
    clamped.height,
    0,
    0,
    clamped.width,
    clamped.height,
  )

  return {
    source: canvas,
    width: clamped.width,
    height: clamped.height,
    mimeType,
  }
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: ImageMimeType,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('Failed to encode image'))
        }
      },
      mimeType,
      getExportQuality(mimeType),
    )
  })
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return canvasToBlob(canvas, 'image/png')
}
