import { forwardRef } from 'react'
import { Button as RadixButton } from '@radix-ui/themes'
import type { ComponentPropsWithoutRef } from 'react'

type RadixProps = ComponentPropsWithoutRef<typeof RadixButton>

export interface ButtonProps extends Omit<RadixProps, 'variant' | 'color' | 'size'> {
  /**
   * - `filled`: the one main action in a card, sheet or dialog. At most one per container.
   * - `tonal`: a secondary action that still deserves weight, like "Log part of it".
   * - `text`: low-emphasis actions, Cancel, and destructive triggers that open a confirmation.
   * - `outlined`: a secondary action on a tonal or colored surface, where tonal would vanish.
   */
  variant?: 'filled' | 'tonal' | 'text' | 'outlined'
  /** `danger` only for the confirm button of a destructive dialog, or the text button that opens one. */
  tone?: 'default' | 'danger' | 'neutral'
  /** `medium` (32px, 40px on touch) inside cards; `large` (40px) in sheets and dialogs. */
  size?: 'small' | 'medium' | 'large'
}

const VARIANT = { filled: 'solid', tonal: 'soft', text: 'ghost', outlined: 'outline' } as const
const SIZE = { small: '1', medium: '2', large: '3' } as const

/** Pill button. Pick the variant by emphasis, not by looks. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'filled', tone = 'default', size = 'medium', ...rest }, ref,
) {
  const color = tone === 'danger' ? 'red' : tone === 'neutral' ? 'gray' : undefined
  return <RadixButton ref={ref} variant={VARIANT[variant]} size={SIZE[size]} color={color} {...rest} />
})
