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
    <section aria-label={label} className="rounded-lg bg-warning-container px-5 py-4">
      <div className="text-title-md font-medium text-text">{title}</div>
      {body && <div className="mt-0.5 text-body text-text-secondary">{body}</div>}
      {children && <div className="mt-2">{children}</div>}
    </section>
  )
}

/** One item inside a Banner: a name on the left, an action on the right. */
export function BannerRow({ children, action }: { children: ReactNode; action: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-warning/20 py-2 text-body [&+&]:border-t">
      <span>{children}</span>
      {action}
    </div>
  )
}
