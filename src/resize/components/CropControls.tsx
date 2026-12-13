import type { PixelRect } from '../types'
import { ToolSection } from './ToolSection'

interface CropControlsProps {
  selection: PixelRect | null
  disabled: boolean
  onCrop: () => void
  onClearRegion: () => void
}

export function CropControls({
  selection,
  disabled,
  onCrop,
  onClearRegion,
}: CropControlsProps) {
  const hasSelection = selection !== null && !disabled

  return (
    <ToolSection title="Crop">
      <p className="tool-hint">
        {selection
          ? `Selected: ${selection.width} × ${selection.height} px at (${selection.x}, ${selection.y})`
          : 'Drag on the image to select a region'}
      </p>
      <div className="button-row">
        <button
          type="button"
          className="btn-primary"
          onClick={onCrop}
          disabled={!hasSelection}
        >
          Crop
        </button>
        <button
          type="button"
          onClick={onClearRegion}
          disabled={!hasSelection}
        >
          Clear region
        </button>
      </div>
    </ToolSection>
  )
}
