import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '../lib/utils'

export interface ListProps {
  /** Accessible name for the list, when the heading above it does not already give one. */
  label?: string
  className?: string
  children: ReactNode
}

/** A run of ListRows divided by hairlines. Sits inside a Surface. */
export function List({ label, className, children }: ListProps) {
  return (
    <div role="list" aria-label={label}
      className={cn('-mx-2 flex flex-col [&>*+*]:border-t [&>*+*]:border-outline-variant', className)}>
      {children}
    </div>
  )
}

export interface ListRowProps {
  /**
   * A 20px status icon before the title, in a fixed column so a run of rows aligns.
   * Use it when every row in the list has one, so the column reads as a state column.
   */
  leading?: ReactNode
  title: ReactNode
  /** Secondary line. May hold text and Chips side by side. */
  subtitle?: ReactNode
  /** Right-hand content: a Switch, a Select, a Button. Ignored when `onClick` is set. */
  trailing?: ReactNode
  /**
   * Non-interactive right-hand content, such as an amount. Unlike `trailing` this is
   * allowed on a tappable row, because reading it is not a second action.
   */
  meta?: ReactNode
  /** Makes the whole row a button with a chevron, for rows that open a Sheet. */
  onClick?: (el: HTMLButtonElement) => void
  /** Accessible name when the row is a button, e.g. "Edit Uber Cash". */
  actionLabel?: string
  /** Dims the title, for items that are turned off. */
  muted?: boolean
  /** Renders the row as a <label>, so tapping anywhere toggles the Switch in `trailing`. */
  asLabel?: boolean
}

const ROW = 'flex w-full items-center gap-3 rounded-sm bg-transparent px-2 py-3 text-left text-text'

/**
 * One settings or sync row. Tappable rows open a Sheet; never put a second action
 * inside a tappable row.
 */
export function ListRow({ leading, title, subtitle, trailing, meta, onClick, actionLabel, muted, asLabel }: ListRowProps) {
  const lead = leading ? (
    <span className="flex size-5 shrink-0 items-center justify-center [&_svg]:size-5" aria-hidden>{leading}</span>
  ) : null
  const body = (
    <div className={cn('min-w-0 flex-1', muted && 'opacity-60')}>
      <div className="text-body font-medium">{title}</div>
      {subtitle && (
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-body-sm text-text-secondary">{subtitle}</div>
      )}
    </div>
  )
  if (onClick) {
    return (
      <button type="button" role="listitem" aria-label={actionLabel} onClick={(e) => onClick(e.currentTarget)}
        className={cn(ROW, 'transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand')}>
        {lead}
        {body}
        {meta && <div className="shrink-0 text-right">{meta}</div>}
        <ChevronRight className="size-5 shrink-0 text-text-secondary" aria-hidden />
      </button>
    )
  }
  const Tag = asLabel ? 'label' : 'div'
  return (
    <Tag role="listitem" className={cn(ROW, asLabel && 'cursor-pointer')}>
      {lead}
      {body}
      {meta && <div className="shrink-0 text-right">{meta}</div>}
      {trailing && <div className="flex shrink-0 items-center gap-2">{trailing}</div>}
    </Tag>
  )
}
