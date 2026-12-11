import type { ReactNode } from 'react'
import { cn } from '../lib/utils'

export type ChipTone = 'neutral' | 'primary' | 'error' | 'warning' | 'success'

/**
 * Only error and warning keep a colored pill, because only they need the user to act.
 * Warning is the gray fill (`.chip-gem`), the one filled chip.
 * Everything else is a neutral pill with colored text, so a list of cards reads as
 * one surface instead of a row of colored blocks.
 */
const TONE: Record<ChipTone, string> = {
  neutral: 'bg-surface-high text-text-secondary',
  primary: 'bg-surface-high text-primary-text',
  error: 'bg-error-container text-error',
  warning: 'chip-gem',
  success: 'bg-surface-high text-success',
}

export interface ChipProps {
  /**
   * What the chip means, which decides its color:
   * - `neutral`: a plain fact, like a deadline more than 30 days out, "Off", "Next in 2028".
   * - `primary`: worth a look, like a deadline 8 to 30 days out, or "Edited".
   * - `error`: urgent, a deadline 7 days or fewer out.
   * - `warning`: blocks a payout. Only "Not enrolled" uses it.
   * - `success`: used, covered, or confirmed by a posted credit.
   */
  tone?: ChipTone
  /** Optional 14px icon before the label. */
  icon?: ReactNode
  className?: string
  children: ReactNode
}

/** A short status label. Never more than two chips of different colors on one card. */
export function Chip({ tone = 'neutral', icon, className, children }: ChipProps) {
  return (
    <span className={cn(
      'inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-label font-medium whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0',
      TONE[tone], className,
    )}>
      {icon}
      {children}
    </span>
  )
}
