import './ResizeApp.css'
import { useCallback, useEffect, useState, type DragEvent } from 'react'
import { Header } from '../components/Header'
import { ErrorMessage } from '../components/ErrorMessage'
import { CropControls } from './components/CropControls'
import { ImageInputBar } from './components/ImageInputBar'
import { ImageStage } from './components/ImageStage'
import { ResizeControls } from './components/ResizeControls'
import { RotateControls } from './components/RotateControls'
import {
  canvasToBlob,
  canvasToPngBlob,
  SUPPORTED_IMAGE_TYPES,
} from './imageProcessor'
import type { ImageAsset, ImageMimeType } from './types'
import { useImageEditor } from './useImageEditor'

interface ResizeAppProps {
  initialAsset?: ImageAsset
}

function getFileExtension(mimeType: ImageMimeType): string {
  switch (mimeType) {
    case 'image/jpeg':
      return 'jpg'
    case 'image/webp':
      return 'webp'
    case 'image/png':
    default:
      return 'png'
  }
}

export default function ResizeApp({ initialAsset }: ResizeAppProps = {}) {
  const editor = useImageEditor()
  const { loadAsset, loadBlob, setErrorMessage } = editor
  const [isFileDragOver, setIsFileDragOver] = useState(false)

  useEffect(() => {
    if (initialAsset) {
      loadAsset(initialAsset)
    }
  }, [initialAsset, loadAsset])

  useEffect(() => {
    function handleWindowPaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items
      if (!items) {
        return
      }

      for (const item of items) {
        if ((SUPPORTED_IMAGE_TYPES as readonly string[]).includes(item.type)) {
          const file = item.getAsFile()
          if (file) {
            event.preventDefault()
            void loadBlob(file)
            return
          }
        }
      }
    }

    window.addEventListener('paste', handleWindowPaste)
    return () => {
      window.removeEventListener('paste', handleWindowPaste)
    }
  }, [loadBlob])

  const handleDragOver = useCallback((event: DragEvent<HTMLElement>) => {
    if (event.dataTransfer?.types?.includes('Files')) {
      event.preventDefault()
      setIsFileDragOver(true)
    }
  }, [])

  const handleDragLeave = useCallback((event: DragEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsFileDragOver(false)
    }
  }, [])

  const handleDrop = useCallback(
    (event: DragEvent<HTMLElement>) => {
      setIsFileDragOver(false)
      const file = event.dataTransfer?.files?.[0]
      if (!file) {
        return
      }
      event.preventDefault()
      void loadBlob(file)
    },
    [loadBlob],
  )

  const handleCopyOutput = useCallback(async () => {
    if (!editor.renderedOutput) {
      return
    }
    try {
      const blob = await canvasToPngBlob(editor.renderedOutput.canvas)
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ])
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to copy image to clipboard',
      )
    }
  }, [editor.renderedOutput, setErrorMessage])

  const handleDownloadOutput = useCallback(async () => {
    if (!editor.renderedOutput) {
      return
    }
    try {
      const { canvas, mimeType } = editor.renderedOutput
      const blob = await canvasToBlob(canvas, mimeType)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `edited.${getFileExtension(mimeType)}`
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to download image',
      )
    }
  }, [editor.renderedOutput, setErrorMessage])

  return (
    <>
      <Header />
      <main
        className={`resize-page${isFileDragOver ? ' resize-page--file-drag' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <title>Resize</title>
        <div className="resize-page__header">
          <h1>Resize</h1>
        </div>

        {editor.errorMessage && (
          <ErrorMessage
            message={editor.errorMessage}
            onClose={editor.dismissError}
          />
        )}

        <ImageInputBar
          hasImage={editor.renderedOutput !== null}
          canUndo={editor.canUndo}
          canRedo={editor.canRedo}
          isModified={editor.isModified}
          onPasteFromClipboard={() => void editor.pasteFromClipboard()}
          onSelectFile={(file) => void loadBlob(file)}
          onUndo={editor.undo}
          onRedo={editor.redo}
          onResetAll={editor.resetAll}
          onCopyOutput={() => void handleCopyOutput()}
          onDownloadOutput={() => void handleDownloadOutput()}
        />

        <div className="resize-workspace">
          {editor.workingBase && (
            <aside className="tool-panel" aria-label="Image editing tools">
              <CropControls
                selection={editor.selection}
                disabled={!editor.renderedOutput}
                onCrop={editor.cropSelection}
                onClearRegion={editor.clearSelection}
              />

              <ResizeControls
                width={editor.transforms.width}
                height={editor.transforms.height}
                keepRatio={editor.transforms.keepRatio}
                baseWidth={editor.workingBase.width}
                baseHeight={editor.workingBase.height}
                onChangeWidth={editor.setWidth}
                onChangeHeight={editor.setHeight}
                onChangeKeepRatio={editor.setKeepRatio}
                onResetSize={editor.resetSize}
              />

              <RotateControls
                rotation={editor.transforms.rotation}
                onRotateLeft={editor.rotateLeft}
                onRotateRight={editor.rotateRight}
                onResetRotation={editor.resetRotation}
              />
            </aside>
          )}

          <ImageStage
            renderedOutput={editor.renderedOutput}
            originalSize={editor.originalAsset}
            selection={editor.selection}
            onChangeSelection={editor.setSelection}
            onClearSelection={editor.clearSelection}
          />
        </div>
      </main>
    </>
  )
}
