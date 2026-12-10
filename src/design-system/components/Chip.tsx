import type { ReactNode } from 'react'

export type ChipTone = 'neutral' | 'primary' | 'error' | 'warning' | 'success'

export interface ChipProps {
  /**
   * What the chip means, which decides its color:
   * - `neutral`: a plain fact, like a deadline more than 30 days out, "Off", "Next in 2028".
   * - `primary`: worth a look, like a deadline 8 to 30 days out, or "Edited".
   * - `error`: urgent, a deadline 7 days or fewer out.
   * - `warning`: blocks a payout. Only "Not enrolled" and "Verify" use it.
   * - `success`: used, covered, or confirmed by a posted credit.
   */
  tone?: ChipTone
  /** Optional 14px icon before the label. */
  icon?: ReactNode
  children: ReactNode
}

/** A short status label. Never more than two chips of different colors on one card. */
export function Chip({ tone = 'neutral', icon, children }: ChipProps) {
  return (
    <span className={tone === 'neutral' ? 'ds-chip' : `ds-chip ds-chip--${tone}`}>
      {icon}
      {children}
    </span>
  )
}
