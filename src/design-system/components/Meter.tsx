export interface MeterProps {
  value: number
  max: number
  /** Spoken by screen readers, e.g. "40 percent of the annual fee logged". */
  label: string
  /** `small` (6px) inside a stat tile; `medium` (12px) on its own or in the hero. */
  size?: 'small' | 'medium'
  /** Set when the meter sits on the hero's blue container, so the track stays visible. */
  onHero?: boolean
}

/**
 * Progress toward a goal. Fills in the brand blue and turns green once the goal is met.
 * Decorative copies (where the number is already in text) should pass `label=""`.
 */
export function Meter({ value, max, label, size = 'medium', onHero }: MeterProps) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))
  const cls = [
    'ds-meter',
    size === 'small' && 'ds-meter--small',
    onHero && 'ds-meter--on-hero',
    value >= max && 'ds-meter--complete',
    value <= 0 && 'ds-meter--empty',
  ].filter(Boolean).join(' ')
  const a11y = label
    ? { role: 'progressbar', 'aria-valuenow': Math.round(pct), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label }
    : { 'aria-hidden': true }
  return (
    <div className={cls} {...a11y}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}
