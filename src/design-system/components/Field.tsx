import type { ReactNode } from 'react'
import { cn } from '../lib/utils'

export interface FieldProps {
  /** Sentence case, no colon: "Annual fee". */
  label: string
  /** The id of the input inside, so the label is tied to it. */
  htmlFor: string
  hint?: ReactNode
  /** Says how to fix it, not just that it failed. */
  error?: ReactNode
  className?: string
  children: ReactNode
}

/** A label above an input, with an optional hint or error below. Labels always sit above. */
export function Field({ label, htmlFor, hint, error, className, children }: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label className="text-body-sm text-text-secondary" htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <div className="text-body-sm text-error" role="alert">{error}</div>
        : hint ? <div className="text-body-sm text-text-secondary">{hint}</div> : null}
    </div>
  )
}
