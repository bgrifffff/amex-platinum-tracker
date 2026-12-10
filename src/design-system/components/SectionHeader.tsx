import type { ReactNode } from 'react'

export interface SectionHeaderProps {
  title: ReactNode
  /** Heading level. Screens use h2 for sections, h3 inside them. */
  level?: 2 | 3
  id?: string
  /** A control on the right, like a SegmentedButton or a tonal Select. */
  action?: ReactNode
}

/** The title above a group of cards. Sentence case, no trailing punctuation. */
export function SectionHeader({ title, level = 2, id, action }: SectionHeaderProps) {
  const H = level === 2 ? 'h2' : 'h3'
  return (
    <div className="mx-1 mb-2.5 flex items-center justify-between gap-3">
      <H className="m-0 text-title-md font-medium" id={id}>{title}</H>
      {action}
    </div>
  )
}
