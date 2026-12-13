import type { RotationAngle } from '../types'
import { ToolSection } from './ToolSection'

interface RotateControlsProps {
  rotation: RotationAngle
  onRotateLeft: () => void
  onRotateRight: () => void
  onResetRotation: () => void
}

export function RotateControls({
  rotation,
  onRotateLeft,
  onRotateRight,
  onResetRotation,
}: RotateControlsProps) {
  return (
    <ToolSection title="Rotate">
      <div className="button-row">
        <button type="button" onClick={onRotateLeft}>
          Rotate Left
        </button>
        <button type="button" onClick={onRotateRight}>
          Rotate Right
        </button>
      </div>
      {rotation !== 0 && (
        <div className="button-row">
          <span className="tool-hint">Rotation: {rotation}°</span>
          <button type="button" onClick={onResetRotation}>
            Reset Rotation
          </button>
        </div>
      )}
    </ToolSection>
  )
}
