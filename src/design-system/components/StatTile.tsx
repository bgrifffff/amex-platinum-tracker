import type { ReactNode } from 'react'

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
    <div className="ds-tile">
      <div className="ds-tile__label">{label}</div>
      <div className={tone === 'error' ? 'ds-tile__value ds-tile__value--error' : 'ds-tile__value'}>{value}</div>
      {sub && <div className="ds-tile__sub">{sub}</div>}
      {children && <div className="ds-tile__extra">{children}</div>}
    </div>
  )
}

export interface StatTilesProps {
  /** Columns at every width. Three fits a phone; four only on wide screens. */
  columns?: 2 | 3 | 4
  children: ReactNode
}

export function StatTiles({ columns = 3, children }: StatTilesProps) {
  return <div className="ds-tiles" style={{ ['--ds-tiles-columns' as string]: columns }}>{children}</div>
}
