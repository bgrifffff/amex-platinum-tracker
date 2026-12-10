import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../lib/utils'

const VARIANT = {
  card: 'rounded-lg bg-surface-card shadow-[inset_0_0_0_1px_var(--ds-color-outline-variant)] dark:shadow-none',
  tonal: 'rounded-lg bg-surface-low dark:bg-surface-mid',
  hero: 'rounded-xl bg-surface-card shadow-[inset_0_0_0_1px_var(--ds-color-outline-variant)] dark:shadow-none',
  warning: 'rounded-lg bg-surface-card shadow-[inset_0_0_0_1px_var(--ds-color-outline-variant)] dark:shadow-none',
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
 * A container that separates content by surface and hairline, not by a color fill.
 * Nest a `card` in the page, never a card in a card. Color belongs to the small
 * elements inside, never to the panel itself.
 */
export function Surface({ variant = 'card', compact, as: Tag = 'div', className, children, ...rest }: SurfaceProps) {
  const pad = variant === 'hero' ? 'p-6' : compact ? 'px-5 py-4' : 'p-5'
  return <Tag className={cn(VARIANT[variant], pad, className)} {...rest}>{children}</Tag>
}
