import type { ReactNode } from 'react'

export interface ListProps {
  /** Accessible name for the list, when the heading above it does not already give one. */
  label?: string
  children: ReactNode
}

/** A run of ListRows that reads as one rounded block. */
export function List({ label, children }: ListProps) {
  return <div className="ds-list" role="list" aria-label={label}>{children}</div>
}

const Chevron = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.5 6l6 6-6 6" />
  </svg>
)

export interface ListRowProps {
  title: ReactNode
  /** Secondary line. May hold text and Chips side by side. */
  subtitle?: ReactNode
  /** Right-hand content: a Switch, a Select, a Button. Ignored when `onClick` is set. */
  trailing?: ReactNode
  /** Makes the whole row a button with a chevron, for rows that open a Sheet. */
  onClick?: (el: HTMLButtonElement) => void
  /** Accessible name when the row is a button, e.g. "Edit Uber Cash". */
  actionLabel?: string
  /** Dims the title, for items that are turned off. */
  muted?: boolean
}

/**
 * One settings or sync row. Tappable rows open a Sheet; never put a second action
 * inside a tappable row.
 */
export function ListRow({ title, subtitle, trailing, onClick, actionLabel, muted }: ListRowProps) {
  const body = (
    <div className="ds-row__main">
      <div className="ds-row__title">{title}</div>
      {subtitle && <div className="ds-row__sub">{subtitle}</div>}
    </div>
  )
  const cls = muted ? 'ds-row ds-row--muted' : 'ds-row'
  if (onClick) {
    return (
      <button type="button" role="listitem" className={cls} aria-label={actionLabel}
        onClick={(e) => onClick(e.currentTarget)}>
        {body}
        <span className="ds-row__trailing"><Chevron /></span>
      </button>
    )
  }
  return (
    <div role="listitem" className={cls}>
      {body}
      {trailing && <div className="ds-row__trailing">{trailing}</div>}
    </div>
  )
}
