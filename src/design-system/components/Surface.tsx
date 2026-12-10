import type { HTMLAttributes, ReactNode } from 'react'

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  /**
   * - `card`: the default container for a section or a list item.
   * - `tonal`: a quieter grouping, like an explainer or a stat.
   * - `hero`: the one summary panel at the top of a screen. One per screen.
   * - `warning`: something blocks a payout. Prefer the Banner component.
   */
  variant?: 'card' | 'tonal' | 'hero' | 'warning'
  /** Tighter padding (16px by 20px) for dense content. */
  compact?: boolean
  /** The element to render. Use `section` with an aria-label or aria-labelledby for landmarks. */
  as?: 'div' | 'section' | 'article' | 'aside'
  children: ReactNode
}

/**
 * A container that separates content by tone rather than by border. Nest a `card`
 * in the page, never a card in a card.
 */
export function Surface({ variant = 'card', compact, as: Tag = 'div', className, children, ...rest }: SurfaceProps) {
  const cls = ['ds-surface', `ds-surface--${variant}`, compact && 'ds-surface--compact', className]
    .filter(Boolean).join(' ')
  return <Tag className={cls} {...rest}>{children}</Tag>
}
