import { useEffect, useState } from 'react'
import { TextField } from '@radix-ui/themes'

/** A card can't have been opened before Amex issued the Platinum, or after today. */
const MIN_YEAR = 1984

export function validOpenedDate(v: string, today: Date): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(v + 'T00:00:00')
  if (Number.isNaN(d.getTime())) return false
  return d.getFullYear() >= MIN_YEAR && d.getTime() <= today.getTime()
}

/**
 * A date input that commits only when the user leaves it or presses Enter, and only
 * a complete, plausible date. Chrome reports "0002-11-17" while the year is half typed,
 * so committing on every change saved nonsense.
 */
export function DateField({ id, value, onCommit, label, today }: {
  id: string
  value: string | null
  onCommit: (v: string | null) => void
  label?: string
  today: Date
}) {
  const [draft, setDraft] = useState(value ?? '')
  const [error, setError] = useState(false)
  useEffect(() => setDraft(value ?? ''), [value])

  function commit() {
    if (draft === (value ?? '')) { setError(false); return }
    if (draft === '') { setError(false); onCommit(null); return }
    if (!validOpenedDate(draft, today)) { setError(true); return }
    setError(false)
    onCommit(draft)
  }

  return (
    <div>
      <TextField.Root
        id={id}
        type="date"
        size="3"
        aria-label={label}
        aria-invalid={error || undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        min={`${MIN_YEAR}-01-01`}
        max={today.toISOString().slice(0, 10)}
        style={{ width: 200 }}
        value={draft}
        onChange={(e) => { setDraft(e.target.value); setError(false) }}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') commit() }}
      />
      {error && (
        <p id={`${id}-error`} className="field-error" role="alert">
          Enter a date between {MIN_YEAR} and today.
        </p>
      )}
    </div>
  )
}
