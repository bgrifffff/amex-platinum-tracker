import { cn } from '../lib/utils'

export interface MeterProps {
  value: number
  max: number
  /** Spoken by screen readers, e.g. "40 percent of the annual fee logged". Pass "" when the number is already in text. */
  label: string
  /** `small` (6px) inside a stat tile; `medium` (12px) on its own or in the hero. */
  size?: 'small' | 'medium'
  /** Set when the meter sits on the hero's blue container, so the track stays visible. */
  onHero?: boolean
  /**
   * `goal` (default) fills lilac to lavender and turns green when met: the fee, a total.
   * `used` is always lilac to lavender, for money already used from a credit.
   */
  tone?: 'goal' | 'used'
}

/** Progress toward a goal. Fills lilac to lavender and turns green once the goal is met. */
export function Meter({ value, max, label, size = 'medium', onHero, tone = 'goal' }: MeterProps) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))
  const a11y = label
    ? { role: 'progressbar', 'aria-valuenow': Math.round(pct), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label }
    : { 'aria-hidden': true }
  return (
    <div
      className={cn(
        'overflow-hidden rounded-full',
        size === 'small' ? 'h-1.5' : 'h-3',
        onHero ? 'bg-on-primary-container/12' : 'bg-surface-high',
      )}
      {...a11y}
    >
      <span
        className={cn(
          'block h-full rounded-full transition-[width] duration-long ease-standard',
          tone === 'used' ? 'fill-glow' : value >= max ? 'bg-success-fill' : 'fill-glow',
          value > 0 && (size === 'small' ? 'min-w-1.5' : 'min-w-3'),
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
