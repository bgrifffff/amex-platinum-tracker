import { cn } from '../lib/utils'

export interface CountProps {
  value: number
  /** Read by screen readers instead of the bare number, e.g. "3 open". */
  label: string
  /** `primary` on the phone nav bar, where the badge sits over an icon. */
  tone?: 'neutral' | 'primary'
  className?: string
}

/** A small number badge for tabs and nav items. Renders nothing at zero. */
export function Count({ value, label, tone = 'neutral', className }: CountProps) {
  if (value <= 0) return null
  return (
    <span
      aria-label={label}
      className={cn(
        'num inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-label font-semibold',
        tone === 'primary' ? 'bg-primary text-on-primary' : 'bg-surface-high text-text',
        className,
      )}
    >
      {value}
    </span>
  )
}
