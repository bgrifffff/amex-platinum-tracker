import type { ReactNode } from 'react'
import { cn } from '../lib/utils'

export interface StatTileProps {
  /** One or two words: "Logged", "Expired", "Available". */
  label: string
  /** The number, already formatted. */
  value: string
  /** A short line under the value that finishes the thought: "of $895 fee", "never used". */
  sub?: ReactNode
  /** `error` only when the value is money already lost. */
  tone?: 'default' | 'error'
  /** Extra content under the sub line, usually a small Meter. */
  children?: ReactNode
}

/** One number with its label. Put two to four in a StatTiles row. */
export function StatTile({ label, value, sub, tone = 'default', children }: StatTileProps) {
  return (
    <div className="min-w-0 rounded-lg bg-surface-low p-4 max-[600px]:p-3 dark:bg-surface-mid">
      <div className="text-body-sm text-text-secondary">{label}</div>
      <div className={cn('num mt-1 text-title-lg font-medium max-[600px]:text-[20px]', tone === 'error' && 'text-error')}>{value}</div>
      {sub && <div className="mt-0.5 text-label text-text-secondary">{sub}</div>}
      {children && <div className="mt-2.5">{children}</div>}
    </div>
  )
}

export interface StatTilesProps {
  /** Columns at every width. Three fits a phone; four only on wide screens. */
  columns?: 2 | 3 | 4
  children: ReactNode
}

const COLS = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' }

export function StatTiles({ columns = 3, children }: StatTilesProps) {
  return <div className={cn('grid gap-3 max-[600px]:gap-2', COLS[columns])}>{children}</div>
}
