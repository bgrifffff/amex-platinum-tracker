import { useId, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '../lib/utils'

export interface ListProps {
  /** Accessible name for the list, when the heading above it does not already give one. */
  label?: string
  /**
   * Render each row as its own small glass tile with an icon square, instead of hairline
   * rows inside a Surface. Use for the credit lists; don't wrap a tile list in a Surface.
   */
  tiles?: boolean
  className?: string
  children: ReactNode
}

/** A run of ListRows: hairline rows inside a Surface, or glass tiles on the page. */
export function List({ label, tiles, className, children }: ListProps) {
  return (
    <div role="list" aria-label={label}
      className={cn(tiles ? 'ds-tiles flex flex-col gap-2.5'
        : '-mx-2 flex flex-col [&>*+*>[data-row]]:border-t [&>*+*>[data-row]]:border-outline-variant', className)}>
      {children}
    </div>
  )
}

export interface ListRowProps {
  /**
   * An icon before the title, in a fixed column so a run of rows aligns. In a tile list it
   * sits in a 38px square and names what the row is, such as a plane for an airline credit.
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
  /**
   * A stable id for the thing this row is about, unique in the page. Two jobs, both of
   * which need the row to be recognisable across a re-render: it is the hook the app uses
   * to put keyboard focus back on a row that moved to another section, and it gives the
   * row a view-transition-name, so a browser that supports them animates the row from
   * where it used to be instead of cross-fading the whole list.
   */
  identity?: string
  /** Makes the whole row a button with a chevron, for rows that open a Sheet. */
  onClick?: (el: HTMLButtonElement) => void
  /**
   * What pressing the row does, e.g. "Edit Uber Cash". Screen readers read it after the
   * row's own text, which stays the button's name so voice control can say what's on screen.
   */
  actionLabel?: string
  /** A small bar under the subtitle, such as a Meter showing how much of a credit is used. */
  progress?: ReactNode
  /** Flashes a soft green wash once, for a row that just moved here because it was used. */
  arrived?: boolean
  /** Dims the title, for items that are turned off. */
  muted?: boolean
  /**
   * Marks a finished item, such as a credit used in full. In a tile list the tile goes
   * quiet and its icon square shows a check, so finished and outstanding rows
   * differ at a glance, not only by which heading they sit under.
   */
  done?: boolean
  /** Renders the row as a <label>, so tapping anywhere toggles the Switch in `trailing`. */
  asLabel?: boolean
}

// Wraps rather than crushing: a row whose trailing control cannot sit beside a title of
// at least 10rem puts that control on its own line instead.
const ROW = 'flex w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-sm bg-transparent px-2 py-3 text-left text-text'

/**
 * One settings or sync row. Tappable rows open a Sheet; never put a second action
 * inside a tappable row.
 */
export function ListRow({ leading, title, subtitle, progress, trailing, meta, onClick, actionLabel, muted, asLabel, arrived, done, identity }: ListRowProps) {
  const hintId = useId()
  // Prefixed because a view-transition-name is a custom ident: an id starting with a digit
  // is not one, and the browser drops the whole name rather than complaining.
  const named = identity ? { 'data-card': identity, style: { viewTransitionName: `row-${identity}` } } : {}
  const lead = leading ? (
    <span data-leading className={cn('flex size-5 shrink-0 items-center justify-center [&_svg]:size-5', muted && 'opacity-50 saturate-50')} aria-hidden>{leading}</span>
  ) : null
  const body = (
    <div className={cn('min-w-[10rem] flex-1', muted && 'opacity-60')}>
      <div className="text-body font-medium">{title}</div>
      {subtitle && (
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-body-sm text-text-secondary">{subtitle}</div>
      )}
      {progress && <div className="mt-2">{progress}</div>}
    </div>
  )
  if (onClick) {
    return (
      // The list item is a wrapper: a button or label can't take the listitem role itself.
      <div role="listitem" className="contents">
      <button type="button" data-row {...named} aria-describedby={actionLabel ? hintId : undefined} data-done={done || undefined} onClick={(e) => onClick(e.currentTarget)}
        className={cn(ROW, arrived && 'row-arrive', 'transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand')}>
        {lead}
        {body}
        {meta && <div className="shrink-0 text-right">{meta}</div>}
        <ChevronRight className="size-5 shrink-0 text-text-secondary" aria-hidden />
      </button>
      {actionLabel && <span id={hintId} hidden>{actionLabel}</span>}
      </div>
    )
  }
  const Tag = asLabel ? 'label' : 'div'
  return (
    <div role="listitem" className="contents">
      <Tag data-row {...named} className={cn(ROW, asLabel && 'cursor-pointer')}>
        {lead}
        {body}
        {meta && <div className="shrink-0 text-right">{meta}</div>}
        {trailing && <div className="flex shrink-0 items-center gap-2">{trailing}</div>}
      </Tag>
    </div>
  )
}
