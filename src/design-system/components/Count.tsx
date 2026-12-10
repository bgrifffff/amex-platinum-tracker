export interface CountProps {
  value: number
  /** Read by screen readers instead of the bare number, e.g. "3 open". */
  label: string
  /** `primary` on the phone nav bar, where the badge sits over an icon. */
  tone?: 'neutral' | 'primary'
}

/** A small number badge for tabs and nav items. Renders nothing at zero. */
export function Count({ value, label, tone = 'neutral' }: CountProps) {
  if (value <= 0) return null
  return (
    <span className={tone === 'primary' ? 'ds-count ds-count--primary' : 'ds-count'} aria-label={label}>
      {value}
    </span>
  )
}
