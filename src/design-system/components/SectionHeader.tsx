import type { ReactNode } from 'react'

export interface SectionHeaderProps {
  title: ReactNode
  /** Heading level. Screens use h2 for sections, h3 inside them. */
  level?: 2 | 3
  id?: string
  /** A control on the right, like a SegmentedControl or a Select. */
  action?: ReactNode
}

/** The title above a group of cards. Sentence case, no trailing punctuation. */
export function SectionHeader({ title, level = 2, id, action }: SectionHeaderProps) {
  const H = level === 2 ? 'h2' : 'h3'
  return (
    <div className="ds-section-header">
      <H className="ds-title-medium" id={id}>{title}</H>
      {action}
    </div>
  )
}
