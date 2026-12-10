import type { ReactNode } from 'react'

export interface FieldProps {
  /** Sentence case, no colon: "Annual fee". */
  label: string
  /** The id of the input inside, so the label is tied to it. */
  htmlFor: string
  hint?: ReactNode
  /** Says how to fix it, not just that it failed. */
  error?: ReactNode
  children: ReactNode
}

/** A label above an input, with an optional hint or error below. Labels always sit above. */
export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  return (
    <div className="ds-field">
      <label className="ds-field__label" htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <div className="ds-field__error" role="alert">{error}</div>
        : hint ? <div className="ds-field__hint">{hint}</div> : null}
    </div>
  )
}
