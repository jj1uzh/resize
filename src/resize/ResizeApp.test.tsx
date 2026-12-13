import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage'
import ResizeApp from './ResizeApp'
import type { ImageAsset } from './types'

function createMockAsset(width = 400, height = 200): ImageAsset {
  const source = document.createElement('canvas')
  source.width = width
  source.height = height
  return {
    source,
    width,
    height,
    mimeType: 'image/png',
  }
}

function renderResizeApp(initialAsset?: ImageAsset) {
  return render(
    <MemoryRouter>
      <ResizeApp initialAsset={initialAsset} />
    </MemoryRouter>,
  )
}

function mockStageImageRect(rect: { left: number; top: number; width: number; height: number }) {
  const img = document.getElementById('preview-resized') as HTMLImageElement | null
  if (!img) {
    throw new Error('preview-resized image not found')
  }
  vi.spyOn(img, 'getBoundingClientRect').mockReturnValue({
    ...rect,
    right: rect.left + rect.width,
    bottom: rect.top + rect.height,
    x: rect.left,
    y: rect.top,
    toJSON: () => rect,
  })
}

function dragOnStage(
  stage: HTMLElement,
  from: { clientX: number; clientY: number },
  to: { clientX: number; clientY: number },
) {
  fireEvent.pointerDown(stage, { ...from, button: 0, pointerId: 1 })
  fireEvent.pointerMove(stage, { ...to, button: 0, pointerId: 1 })
  fireEvent.pointerUp(stage, { ...to, button: 0, pointerId: 1 })
}

describe('ErrorMessage component', () => {
  it('renders error message correctly', () => {
    const testMessage = 'Test error message'
    const handleClose = vi.fn()

    render(<ErrorMessage message={testMessage} onClose={handleClose} />)

    expect(screen.getByText(testMessage)).toBeInTheDocument()
    expect(screen.getByLabelText('Close error message')).toBeInTheDocument()
  })

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup()
    const testMessage = 'Test error message'
    const handleClose = vi.fn()

    render(<ErrorMessage message={testMessage} onClose={handleClose} />)

    await user.click(screen.getByLabelText('Close error message'))
    expect(handleClose).toHaveBeenCalledTimes(1)
  })
})

describe('ResizeApp', () => {
  const originalClipboard = navigator.clipboard

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      return {
        translate: vi.fn(),
        rotate: vi.fn(),
        drawImage: vi.fn(),
        setTransform: vi.fn(),
      } as unknown as CanvasRenderingContext2D
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(
      (type?: string) => `data:${type || 'image/png'};base64,MOCK`,
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
    Object.defineProperty(navigator, 'clipboard', {
      value: originalClipboard,
      configurable: true,
    })
  })

  it('shows error message when clipboard operation fails and allows dismissal', async () => {
    const user = userEvent.setup()
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        read: vi.fn().mockRejectedValue(new Error('Clipboard access denied')),
      },
      configurable: true,
    })

    renderResizeApp()

    await user.click(screen.getByRole('button', { name: 'Paste from clipboard' }))

    expect(await screen.findByText('Clipboard access denied')).toBeInTheDocument()

    await user.click(screen.getByLabelText('Close error message'))
    expect(screen.queryByText('Clipboard access denied')).not.toBeInTheDocument()
  })

  it('allows dragging to select a region and clearing it with "Clear region"', async () => {
    const user = userEvent.setup()
    renderResizeApp(createMockAsset(400, 200))

    const cropButton = screen.getByRole('button', { name: 'Crop' })
    const clearButton = screen.getByRole('button', { name: 'Clear region' })
    expect(cropButton).toBeDisabled()
    expect(clearButton).toBeDisabled()

    mockStageImageRect({ left: 0, top: 0, width: 200, height: 100 })
    const stage = screen.getByTestId('image-stage')
    dragOnStage(stage, { clientX: 25, clientY: 20 }, { clientX: 125, clientY: 70 })

    expect(screen.getByTestId('crop-selection')).toBeInTheDocument()
    expect(screen.getByText('Selected: 200 × 100 px at (50, 40)')).toBeInTheDocument()
    expect(cropButton).toBeEnabled()
    expect(clearButton).toBeEnabled()

    await user.click(clearButton)

    expect(screen.queryByTestId('crop-selection')).not.toBeInTheDocument()
    expect(cropButton).toBeDisabled()
    expect(clearButton).toBeDisabled()
    expect(screen.getByText('Output: 400 × 200 px')).toBeInTheDocument()
  })

  it('crops the selected region, updates dimensions, and supports Undo/Redo', async () => {
    const user = userEvent.setup()
    renderResizeApp(createMockAsset(400, 200))

    mockStageImageRect({ left: 0, top: 0, width: 200, height: 100 })
    const stage = screen.getByTestId('image-stage')
    dragOnStage(stage, { clientX: 25, clientY: 20 }, { clientX: 125, clientY: 70 })

    await user.click(screen.getByRole('button', { name: 'Crop' }))

    expect(screen.queryByTestId('crop-selection')).not.toBeInTheDocument()
    expect(screen.getByText('Output: 200 × 100 px')).toBeInTheDocument()
    expect(screen.getByText('Original: 400 × 200 px')).toBeInTheDocument()

    const widthInput = screen.getByLabelText('Width') as HTMLInputElement
    const heightInput = screen.getByLabelText('Height') as HTMLInputElement
    expect(widthInput.value).toBe('200')
    expect(heightInput.value).toBe('100')

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByText('Output: 400 × 200 px')).toBeInTheDocument()
    expect(widthInput.value).toBe('400')
    expect(heightInput.value).toBe('200')

    await user.click(screen.getByRole('button', { name: 'Redo' }))
    expect(screen.getByText('Output: 200 × 100 px')).toBeInTheDocument()
  })

  it('supports moving/resizing a selection and clearing it with Escape', async () => {
    renderResizeApp(createMockAsset(400, 200))

    mockStageImageRect({ left: 0, top: 0, width: 200, height: 100 })
    const stage = screen.getByTestId('image-stage')
    dragOnStage(stage, { clientX: 25, clientY: 20 }, { clientX: 75, clientY: 70 })
    expect(screen.getByText('Selected: 100 × 100 px at (50, 40)')).toBeInTheDocument()

    const selectionBox = screen.getByTestId('crop-selection')
    dragOnStage(selectionBox, { clientX: 50, clientY: 45 }, { clientX: 75, clientY: 55 })
    expect(screen.getByText('Selected: 100 × 100 px at (100, 60)')).toBeInTheDocument()

    const seHandle = selectionBox.querySelector('[data-handle="se"]') as HTMLElement
    expect(seHandle).not.toBeNull()
    dragOnStage(seHandle, { clientX: 100, clientY: 80 }, { clientX: 150, clientY: 90 })
    expect(screen.getByText('Selected: 200 × 120 px at (100, 60)')).toBeInTheDocument()

    fireEvent.keyDown(stage, { key: 'Escape' })
    expect(screen.queryByTestId('crop-selection')).not.toBeInTheDocument()
  })

  it('clears an active selection when resizing or rotating', async () => {
    const user = userEvent.setup()
    renderResizeApp(createMockAsset(400, 200))

    mockStageImageRect({ left: 0, top: 0, width: 200, height: 100 })
    const stage = screen.getByTestId('image-stage')
    dragOnStage(stage, { clientX: 10, clientY: 10 }, { clientX: 60, clientY: 60 })
    expect(screen.getByTestId('crop-selection')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Rotate Right' }))
    expect(screen.queryByTestId('crop-selection')).not.toBeInTheDocument()
    expect(screen.getByText('Output: 200 × 400 px')).toBeInTheDocument()

    mockStageImageRect({ left: 0, top: 0, width: 100, height: 200 })
    dragOnStage(stage, { clientX: 10, clientY: 10 }, { clientX: 50, clientY: 50 })
    expect(screen.getByTestId('crop-selection')).toBeInTheDocument()

    const widthInput = screen.getByLabelText('Width')
    await user.clear(widthInput)
    await user.type(widthInput, '200')

    await waitFor(() => {
      expect(screen.queryByTestId('crop-selection')).not.toBeInTheDocument()
      expect(screen.getByText('Output: 100 × 200 px')).toBeInTheDocument()
    })
  })
})
