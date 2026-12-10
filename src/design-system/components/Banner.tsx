import type { ReactNode } from 'react'

export interface BannerProps {
  /** Says what to do, not what is wrong: "Enroll in 7 credits before you spend". */
  title: string
  /** One sentence of why. */
  body?: ReactNode
  /** Rows or a button under the body. */
  children?: ReactNode
  /** Landmark name for screen readers. */
  label: string
}

/**
 * Something blocks a payout and needs the user to act outside the app. One banner per
 * screen at most, placed above the content it affects. Amber is reserved for this.
 */
export function Banner({ title, body, children, label }: BannerProps) {
  return (
    <section className="ds-banner" aria-label={label}>
      <div className="ds-banner__title">{title}</div>
      {body && <div className="ds-banner__body">{body}</div>}
      {children && <div className="ds-banner__content">{children}</div>}
    </section>
  )
}
