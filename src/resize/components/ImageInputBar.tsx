import { useRef, type ChangeEvent } from 'react'
import { SUPPORTED_IMAGE_TYPES } from '../imageProcessor'

interface ImageInputBarProps {
  hasImage: boolean
  canUndo: boolean
  canRedo: boolean
  isModified: boolean
  onPasteFromClipboard: () => void
  onSelectFile: (file: File) => void
  onUndo: () => void
  onRedo: () => void
  onResetAll: () => void
  onCopyOutput: () => void
  onDownloadOutput: () => void
}

export function ImageInputBar({
  hasImage,
  canUndo,
  canRedo,
  isModified,
  onPasteFromClipboard,
  onSelectFile,
  onUndo,
  onRedo,
  onResetAll,
  onCopyOutput,
  onDownloadOutput,
}: ImageInputBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) {
      onSelectFile(file)
    }
    event.target.value = ''
  }

  return (
    <div className="editor-toolbar">
      <div className="editor-toolbar__group">
        <button type="button" onClick={onPasteFromClipboard}>
          Paste from clipboard
        </button>
        <span className="toolbar-hint">or Ctrl+V / ⌘V</span>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
        >
          Open file
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept={SUPPORTED_IMAGE_TYPES.join(',')}
          onChange={handleFileChange}
          hidden
          aria-label="Open image file"
        />
      </div>

      {hasImage && (
        <div className="editor-toolbar__group">
          <button type="button" onClick={onUndo} disabled={!canUndo}>
            Undo
          </button>
          <button type="button" onClick={onRedo} disabled={!canRedo}>
            Redo
          </button>
          <button type="button" onClick={onResetAll} disabled={!isModified}>
            Reset All
          </button>
          <button type="button" onClick={onCopyOutput}>
            Copy image
          </button>
          <button type="button" onClick={onDownloadOutput}>
            Download
          </button>
        </div>
      )}
    </div>
  )
}
