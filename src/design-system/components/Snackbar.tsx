import type { HTMLAttributes } from 'react'
import { cn } from '../lib/utils'

export interface SnackbarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'role'> {
  /** Past tense, names the thing: "Logged $300 for Lodging credit". */
  message: string
  /** Usually "Undo". One action at most. */
  actionLabel?: string
  onAction?: () => void
  /** Accessible name for the action when the label alone is vague, e.g. "Undo: Logged $300". */
  actionAriaLabel?: string
  /** Keyboard shortcut for the action, e.g. "Control+Z Meta+Z". */
  actionKeyShortcuts?: string
  /**
   * Leave true unless the screen keeps its own always-mounted live region, which
   * announces more reliably than a region that appears and disappears.
   */
  announce?: boolean
  /** Render in the flow instead of fixed to the bottom of the screen. For docs and tests. */
  inline?: boolean
}

/**
 * Confirms a write and offers Undo. Every change the user makes gets one, instead of a
 * confirmation dialog beforehand. The caller owns the timer and should pause it while the
 * pointer or focus is on the snackbar. Sits above the phone navigation bar.
 */
export function Snackbar({
  message, actionLabel, onAction, actionAriaLabel, actionKeyShortcuts, announce = true, inline, className, ...rest
}: SnackbarProps) {
  return (
    <div
      role={announce ? 'status' : undefined}
      className={cn(
        'flex min-w-[min(344px,calc(100vw-32px))] max-w-[calc(100vw-32px)] items-center gap-4 rounded-md bg-inverse-surface py-1.5 pr-2 pl-4 text-body text-inverse-on-surface shadow-elevation-3',
        !inline && 'fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-snack-in max-[600px]:bottom-[calc(24px+env(safe-area-inset-bottom))]',
        className,
      )}
      {...rest}
    >
      <span className="flex-1 py-2" aria-hidden={announce ? undefined : true}>{message}</span>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} aria-label={actionAriaLabel} aria-keyshortcuts={actionKeyShortcuts}
          className="rounded-full px-3 py-2 font-semibold text-inverse-primary hover:bg-inverse-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inverse-primary">
          {actionLabel}
        </button>
      )}
    </div>
  )
}
