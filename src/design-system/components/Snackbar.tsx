export interface SnackbarProps {
  /** Past tense, names the thing: "Logged $300 for Hotel credit". */
  message: string
  /** Usually "Undo". One action at most. */
  actionLabel?: string
  onAction?: () => void
  /** Render in the flow instead of fixed to the bottom of the screen. For docs and tests. */
  inline?: boolean
}

/**
 * Confirms a write and offers Undo. Every change the user makes gets one, instead of a
 * confirmation dialog beforehand. Shows for about 6 seconds; the caller owns the timer.
 */
export function Snackbar({ message, actionLabel, onAction, inline }: SnackbarProps) {
  return (
    <div className={inline ? 'ds-snackbar ds-snackbar--inline' : 'ds-snackbar'} role="status">
      <span className="ds-snackbar__message">{message}</span>
      {actionLabel && onAction && (
        <button type="button" className="ds-snackbar__action" onClick={onAction}>{actionLabel}</button>
      )}
    </div>
  )
}
