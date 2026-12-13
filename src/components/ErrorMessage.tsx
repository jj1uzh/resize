interface ErrorMessageProps {
  message: string
  onClose: () => void
}

export function ErrorMessage({ message, onClose }: ErrorMessageProps) {
  return (
    <div className="error-message" role="alert">
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Close error message">
        ×
      </button>
    </div>
  )
}
