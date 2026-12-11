import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../lib/utils'

const VARIANT = {
  card: 'glass rounded-lg',
  tonal: 'glass rounded-lg',
  hero: 'glass rounded-xl',
  warning: 'glass rounded-lg',
}

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  /**
   * - `card`: the default container for a section or a list item.
   * - `tonal`: a quieter grouping, like an explainer or a stat.
   * - `hero`: the one summary panel at the top of a screen. One per screen. Its weight
   *   comes from type size, not from a color fill.
   * - `warning`: something blocks a payout. Prefer the Banner component.
   */
  variant?: keyof typeof VARIANT
  /** Tighter padding (16px by 20px) for dense content. */
  compact?: boolean
  /** The element to render. Use `section` with an aria-label or aria-labelledby for landmarks. */
  as?: 'div' | 'section' | 'article' | 'aside'
  children: ReactNode
}

/**
 * A frosted glass panel. It has no outline: its edge is a soft light just inside it.
 * Nest a `card` in the page, never a card in a card. Color belongs to the small
 * elements inside, never to the panel itself.
 */
export function Surface({ variant = 'card', compact, as: Tag = 'div', className, children, ...rest }: SurfaceProps) {
  const pad = variant === 'hero' ? 'p-6' : compact ? 'px-5 py-4' : 'p-5'
  return <Tag className={cn(VARIANT[variant], pad, className)} {...rest}>{children}</Tag>
}
