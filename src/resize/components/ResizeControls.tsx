import { useEffect, useState } from 'react'
import { ToolSection } from './ToolSection'

interface ResizeControlsProps {
  width: number
  height: number
  keepRatio: boolean
  baseWidth: number
  baseHeight: number
  onChangeWidth: (width: number) => void
  onChangeHeight: (height: number) => void
  onChangeKeepRatio: (keepRatio: boolean) => void
  onResetSize: () => void
}

export function ResizeControls({
  width,
  height,
  keepRatio,
  baseWidth,
  baseHeight,
  onChangeWidth,
  onChangeHeight,
  onChangeKeepRatio,
  onResetSize,
}: ResizeControlsProps) {
  const [widthDraft, setWidthDraft] = useState(String(width))
  const [heightDraft, setHeightDraft] = useState(String(height))

  useEffect(() => {
    setWidthDraft(String(width))
  }, [width])

  useEffect(() => {
    setHeightDraft(String(height))
  }, [height])

  function handleWidthChange(value: string) {
    setWidthDraft(value)
    const parsed = Number.parseInt(value, 10)
    if (Number.isFinite(parsed) && parsed > 0) {
      onChangeWidth(parsed)
    }
  }

  function handleHeightChange(value: string) {
    setHeightDraft(value)
    const parsed = Number.parseInt(value, 10)
    if (Number.isFinite(parsed) && parsed > 0) {
      onChangeHeight(parsed)
    }
  }

  const isResized = width !== baseWidth || height !== baseHeight

  return (
    <ToolSection title="Resize">
      <div className="dimension-grid">
        <label className="field-label">
          <span>Width</span>
          <input
            type="number"
            min={1}
            value={widthDraft}
            onChange={(e) => handleWidthChange(e.target.value)}
            onBlur={() => setWidthDraft(String(width))}
          />
        </label>
        <label className="field-label">
          <span>Height</span>
          <input
            type="number"
            min={1}
            value={heightDraft}
            onChange={(e) => handleHeightChange(e.target.value)}
            onBlur={() => setHeightDraft(String(height))}
          />
        </label>
      </div>
      <div className="button-row">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={keepRatio}
            onChange={(e) => onChangeKeepRatio(e.target.checked)}
          />
          <span>Keep Ratio</span>
        </label>
        <button type="button" onClick={onResetSize} disabled={!isResized}>
          Reset
        </button>
      </div>
    </ToolSection>
  )
}
