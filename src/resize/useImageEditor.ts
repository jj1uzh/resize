import { useCallback, useMemo, useState } from 'react'
import {
  computeProportionalHeight,
  computeProportionalWidth,
  rotateAngle,
} from './geometry'
import {
  cropImageSource,
  isSupportedImageType,
  loadImageAssetFromBlob,
  renderTransformsToCanvas,
  SUPPORTED_IMAGE_TYPES,
} from './imageProcessor'
import type {
  EditorSnapshot,
  ImageAsset,
  PixelRect,
  RegionMutator,
  RenderedImage,
  TransformParams,
} from './types'

const DEFAULT_TRANSFORMS: TransformParams = {
  width: 0,
  height: 0,
  keepRatio: true,
  rotation: 0,
}

export interface UseImageEditorResult {
  originalAsset: ImageAsset | null
  workingBase: ImageAsset | null
  transforms: TransformParams
  renderedOutput: RenderedImage | null
  selection: PixelRect | null
  canUndo: boolean
  canRedo: boolean
  isModified: boolean
  errorMessage: string | null
  loadAsset: (asset: ImageAsset) => void
  loadBlob: (blob: Blob) => Promise<void>
  pasteFromClipboard: () => Promise<void>
  setWidth: (width: number) => void
  setHeight: (height: number) => void
  setKeepRatio: (keepRatio: boolean) => void
  resetSize: () => void
  rotateLeft: () => void
  rotateRight: () => void
  resetRotation: () => void
  setSelection: (rect: PixelRect | null) => void
  clearSelection: () => void
  applyRegionMutation: (
    mutator: RegionMutator,
    options?: { resetTransforms?: boolean },
  ) => void
  cropSelection: () => void
  undo: () => void
  redo: () => void
  resetAll: () => void
  setErrorMessage: (message: string | null) => void
  dismissError: () => void
}

export function useImageEditor(): UseImageEditorResult {
  const [originalAsset, setOriginalAsset] = useState<ImageAsset | null>(null)
  const [workingBase, setWorkingBase] = useState<ImageAsset | null>(null)
  const [transforms, setTransforms] = useState<TransformParams>(DEFAULT_TRANSFORMS)
  const [selection, setSelection] = useState<PixelRect | null>(null)
  const [undoStack, setUndoStack] = useState<EditorSnapshot[]>([])
  const [redoStack, setRedoStack] = useState<EditorSnapshot[]>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const renderedOutput = useMemo(() => {
    if (!workingBase || transforms.width <= 0 || transforms.height <= 0) {
      return null
    }
    return renderTransformsToCanvas(workingBase, transforms)
  }, [workingBase, transforms])

  const loadAsset = useCallback((asset: ImageAsset) => {
    setOriginalAsset(asset)
    setWorkingBase(asset)
    setTransforms({
      width: asset.width,
      height: asset.height,
      keepRatio: true,
      rotation: 0,
    })
    setSelection(null)
    setUndoStack([])
    setRedoStack([])
    setErrorMessage(null)
  }, [])

  const loadBlob = useCallback(
    async (blob: Blob) => {
      try {
        const asset = await loadImageAssetFromBlob(blob)
        loadAsset(asset)
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Failed to load image',
        )
      }
    },
    [loadAsset],
  )

  const pasteFromClipboard = useCallback(async () => {
    try {
      const contents = await navigator.clipboard.read()
      for (const content of contents) {
        const imageType = SUPPORTED_IMAGE_TYPES.find((type) =>
          content.types.includes(type),
        )
        if (!imageType) {
          throw new Error('Not a supported image file (PNG, JPEG, or WebP)')
        }
        const blob = await content.getType(imageType)
        await loadBlob(blob)
        return
      }
      throw new Error('No image found in clipboard')
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to paste image from clipboard',
      )
    }
  }, [loadBlob])

  const setWidth = useCallback(
    (rawWidth: number) => {
      if (!workingBase || !Number.isFinite(rawWidth) || rawWidth <= 0) {
        return
      }
      const nextWidth = Math.max(1, Math.round(rawWidth))
      setTransforms((prev) => ({
        ...prev,
        width: nextWidth,
        height: prev.keepRatio
          ? computeProportionalHeight(nextWidth, workingBase)
          : prev.height,
      }))
      setSelection(null)
    },
    [workingBase],
  )

  const setHeight = useCallback(
    (rawHeight: number) => {
      if (!workingBase || !Number.isFinite(rawHeight) || rawHeight <= 0) {
        return
      }
      const nextHeight = Math.max(1, Math.round(rawHeight))
      setTransforms((prev) => ({
        ...prev,
        width: prev.keepRatio
          ? computeProportionalWidth(nextHeight, workingBase)
          : prev.width,
        height: nextHeight,
      }))
      setSelection(null)
    },
    [workingBase],
  )

  const setKeepRatio = useCallback(
    (keepRatio: boolean) => {
      setTransforms((prev) => {
        if (keepRatio && workingBase && prev.width > 0) {
          const syncedHeight = computeProportionalHeight(prev.width, workingBase)
          if (syncedHeight !== prev.height) {
            setSelection(null)
          }
          return { ...prev, keepRatio, height: syncedHeight }
        }
        return { ...prev, keepRatio }
      })
    },
    [workingBase],
  )

  const resetSize = useCallback(() => {
    if (!workingBase) {
      return
    }
    setTransforms((prev) => ({
      ...prev,
      width: workingBase.width,
      height: workingBase.height,
    }))
    setSelection(null)
  }, [workingBase])

  const rotateLeft = useCallback(() => {
    setTransforms((prev) => ({
      ...prev,
      rotation: rotateAngle(prev.rotation, -90),
    }))
    setSelection(null)
  }, [])

  const rotateRight = useCallback(() => {
    setTransforms((prev) => ({
      ...prev,
      rotation: rotateAngle(prev.rotation, 90),
    }))
    setSelection(null)
  }, [])

  const resetRotation = useCallback(() => {
    setTransforms((prev) => ({
      ...prev,
      rotation: 0,
    }))
    setSelection(null)
  }, [])

  const clearSelection = useCallback(() => {
    setSelection(null)
  }, [])

  const applyRegionMutation = useCallback(
    (mutator: RegionMutator, options?: { resetTransforms?: boolean }) => {
      if (!workingBase || !renderedOutput || !selection) {
        return
      }

      const resetTransforms = options?.resetTransforms ?? true
      const nextBase = mutator(
        renderedOutput.canvas,
        { width: renderedOutput.width, height: renderedOutput.height },
        selection,
        renderedOutput.mimeType,
      )

      setUndoStack((prev) => [...prev, { workingBase, transforms }])
      setRedoStack([])
      setWorkingBase(nextBase)
      if (resetTransforms) {
        setTransforms((prev) => ({
          width: nextBase.width,
          height: nextBase.height,
          keepRatio: prev.keepRatio,
          rotation: 0,
        }))
      }
      setSelection(null)
      setErrorMessage(null)
    },
    [workingBase, renderedOutput, selection, transforms],
  )

  const cropSelection = useCallback(() => {
    applyRegionMutation(cropImageSource, { resetTransforms: true })
  }, [applyRegionMutation])

  const undo = useCallback(() => {
    if (!workingBase || undoStack.length === 0) {
      return
    }
    const previous = undoStack[undoStack.length - 1]
    setUndoStack((prev) => prev.slice(0, -1))
    setRedoStack((prev) => [...prev, { workingBase, transforms }])
    setWorkingBase(previous.workingBase)
    setTransforms(previous.transforms)
    setSelection(null)
  }, [workingBase, transforms, undoStack])

  const redo = useCallback(() => {
    if (!workingBase || redoStack.length === 0) {
      return
    }
    const next = redoStack[redoStack.length - 1]
    setRedoStack((prev) => prev.slice(0, -1))
    setUndoStack((prev) => [...prev, { workingBase, transforms }])
    setWorkingBase(next.workingBase)
    setTransforms(next.transforms)
    setSelection(null)
  }, [workingBase, transforms, redoStack])

  const resetAll = useCallback(() => {
    if (!originalAsset || !workingBase) {
      return
    }
    setUndoStack((prev) => [...prev, { workingBase, transforms }])
    setRedoStack([])
    setWorkingBase(originalAsset)
    setTransforms({
      width: originalAsset.width,
      height: originalAsset.height,
      keepRatio: true,
      rotation: 0,
    })
    setSelection(null)
  }, [originalAsset, workingBase, transforms])

  const dismissError = useCallback(() => {
    setErrorMessage(null)
  }, [])

  const isModified = Boolean(
    originalAsset &&
      workingBase &&
      (workingBase !== originalAsset ||
        transforms.width !== originalAsset.width ||
        transforms.height !== originalAsset.height ||
        transforms.rotation !== 0),
  )

  return {
    originalAsset,
    workingBase,
    transforms,
    renderedOutput,
    selection,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    isModified,
    errorMessage,
    loadAsset,
    loadBlob,
    pasteFromClipboard,
    setWidth,
    setHeight,
    setKeepRatio,
    resetSize,
    rotateLeft,
    rotateRight,
    resetRotation,
    setSelection,
    clearSelection,
    applyRegionMutation,
    cropSelection,
    undo,
    redo,
    resetAll,
    setErrorMessage,
    dismissError,
  }
}

export { isSupportedImageType }
