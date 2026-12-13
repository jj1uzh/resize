import {
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import {
  clientPointToImagePoint,
  computeDraggedSelection,
} from '../geometry'
import type {
  Dimensions,
  DragHandle,
  DragMode,
  PixelRect,
  Point,
  RenderedImage,
} from '../types'

const HANDLES: readonly DragHandle[] = [
  'nw',
  'n',
  'ne',
  'e',
  'se',
  's',
  'sw',
  'w',
]

interface DragState {
  pointerId: number
  mode: DragMode
  startPoint: Point
  initialSelection: PixelRect | null
  hasMoved: boolean
}

interface ImageStageProps {
  renderedOutput: RenderedImage | null
  originalSize: Dimensions | null
  selection: PixelRect | null
  onChangeSelection: (rect: PixelRect | null) => void
  onClearSelection: () => void
}

export function ImageStage({
  renderedOutput,
  originalSize,
  selection,
  onChangeSelection,
  onClearSelection,
}: ImageStageProps) {
  const imgRef = useRef<HTMLImageElement>(null)
  const dragStateRef = useRef<DragState | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  if (!renderedOutput) {
    return (
      <div className="image-workspace image-workspace--empty">
        <div className="empty-state">
          <p className="empty-state__title">No image loaded</p>
          <p className="empty-state__hint">
            Paste from clipboard (Ctrl+V / ⌘V), open an image file, or drop a
            PNG, JPEG, or WebP here.
          </p>
        </div>
      </div>
    )
  }

  const imageSize: Dimensions = {
    width: renderedOutput.width,
    height: renderedOutput.height,
  }

  function resolveImagePoint(clientX: number, clientY: number): Point | null {
    const img = imgRef.current
    if (!img) {
      return null
    }
    const rect = img.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) {
      return null
    }
    return clientPointToImagePoint(clientX, clientY, rect, imageSize)
  }

  function resolveDragMode(target: EventTarget | null): DragMode {
    if (target instanceof HTMLElement) {
      const handleEl = target.closest<HTMLElement>('[data-handle]')
      const handle = handleEl?.dataset.handle as DragHandle | undefined
      if (handle) {
        return handle
      }
      if (target.closest('[data-selection-box]')) {
        return 'move'
      }
    }
    return 'create'
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) {
      return
    }
    const point = resolveImagePoint(event.clientX, event.clientY)
    if (!point) {
      return
    }

    const mode = resolveDragMode(event.target)
    event.preventDefault()
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture?.(event.pointerId)

    dragStateRef.current = {
      pointerId: event.pointerId,
      mode,
      startPoint: point,
      initialSelection: selection,
      hasMoved: false,
    }
    setIsDragging(true)
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragStateRef.current
    if (!drag || drag.pointerId !== event.pointerId) {
      return
    }
    const point = resolveImagePoint(event.clientX, event.clientY)
    if (!point) {
      return
    }

    if (
      !drag.hasMoved &&
      point.x === drag.startPoint.x &&
      point.y === drag.startPoint.y
    ) {
      return
    }
    drag.hasMoved = true

    const nextSelection = computeDraggedSelection({
      mode: drag.mode,
      startPoint: drag.startPoint,
      currentPoint: point,
      initialSelection: drag.initialSelection,
      imageSize,
    })
    onChangeSelection(nextSelection)
  }

  function finishPointerDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = dragStateRef.current
    if (!drag || drag.pointerId !== event.pointerId) {
      return
    }

    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture?.(event.pointerId)
    }

    if (drag.mode === 'create' && !drag.hasMoved) {
      onClearSelection()
    }

    dragStateRef.current = null
    setIsDragging(false)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && selection) {
      event.preventDefault()
      onClearSelection()
    }
  }

  return (
    <div className="image-workspace">
      <div className="image-meta">
        <span>
          Output: {renderedOutput.width} × {renderedOutput.height} px
        </span>
        {originalSize &&
          (originalSize.width !== renderedOutput.width ||
            originalSize.height !== renderedOutput.height) && (
            <span className="image-meta__muted">
              Original: {originalSize.width} × {originalSize.height} px
            </span>
          )}
      </div>

      <div
        className={`image-stage${isDragging ? ' image-stage--dragging' : ''}`}
        data-testid="image-stage"
        tabIndex={0}
        aria-label="Image canvas. Drag to select a crop region, press Escape to clear selection."
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointerDrag}
        onPointerCancel={finishPointerDrag}
      >
        <img
          ref={imgRef}
          id="preview-resized"
          className="image-stage__img"
          src={renderedOutput.previewSrc || undefined}
          alt="Edited preview"
          draggable={false}
        />

        {selection && (
          <div
            className="crop-selection"
            data-testid="crop-selection"
            data-selection-box="true"
            style={{
              left: `${(selection.x / renderedOutput.width) * 100}%`,
              top: `${(selection.y / renderedOutput.height) * 100}%`,
              width: `${(selection.width / renderedOutput.width) * 100}%`,
              height: `${(selection.height / renderedOutput.height) * 100}%`,
            }}
          >
            <div className="crop-selection__grid" aria-hidden="true" />
            <span className="crop-selection__badge">
              {selection.width} × {selection.height}
            </span>
            {HANDLES.map((handle) => (
              <div
                key={handle}
                className={`crop-handle crop-handle--${handle}`}
                data-handle={handle}
                aria-hidden="true"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
